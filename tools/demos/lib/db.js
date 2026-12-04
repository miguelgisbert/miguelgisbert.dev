import postgres from 'postgres';
import { getSql, closeSql } from '../../email-outreach/lib/db.js';

export { getSql, closeSql };

export function getDemoSql() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error('Falta DATABASE_URL a .env');
  return postgres(url, { max: 2, idle_timeout: 10, connect_timeout: 15, prepare: false });
}

export async function closeDemoSql(sql) {
  try {
    await sql.end({ timeout: 5 });
  } catch {}
}

/**
 * @param {any} sql
 * @param {{status?: string|null}} [opts]
 */
export async function listDemoProjects(sql, { status = null } = {}) {
  const rows = status === 'contacted_email'
    ? await sql`
        SELECT * FROM demo_projects
        WHERE contacted_email = true
          AND archived_at IS NULL
          AND status NOT IN ('lost', 'rejected')
        ORDER BY updated_at DESC, name ASC
      `
    : status === 'contacted_whatsapp'
      ? await sql`
          SELECT * FROM demo_projects
          WHERE contacted_whatsapp = true
            AND archived_at IS NULL
            AND status NOT IN ('lost', 'rejected')
          ORDER BY updated_at DESC, name ASC
        `
      : status === 'rejected'
        ? await sql`
            SELECT * FROM demo_projects
            WHERE archived_at IS NULL
              AND status IN ('lost', 'rejected')
            ORDER BY updated_at DESC, name ASC
          `
        : status === 'archived'
          ? await sql`
              SELECT * FROM demo_projects
              WHERE archived_at IS NOT NULL
              ORDER BY archived_at DESC, name ASC
            `
          : status
            ? await sql`
                SELECT * FROM demo_projects
                WHERE archived_at IS NULL AND status = ${status}
                ORDER BY updated_at DESC, name ASC
              `
            : await sql`
        SELECT * FROM demo_projects
        WHERE archived_at IS NULL
          AND status NOT IN ('lost', 'rejected')
        ORDER BY
          CASE status
            WHEN 'new' THEN 0
            WHEN 'contacted' THEN 1
            WHEN 'contacted_email' THEN 1
            WHEN 'contacted_whatsapp' THEN 1
            WHEN 'replied' THEN 2
            WHEN 'meeting' THEN 3
            WHEN 'won' THEN 4
            ELSE 5
          END,
          updated_at DESC,
          name ASC
      `;
  return rows;
}

export async function getDemoProject(sql, id) {
  const rows = await sql`SELECT * FROM demo_projects WHERE id = ${id} LIMIT 1`;
  return rows[0] || null;
}

export async function listDemoMessages(sql, projectId) {
  return sql`
    SELECT * FROM demo_messages
    WHERE project_id = ${projectId}
    ORDER BY created_at ASC, id ASC
  `;
}

/**
 * @param {any} sql
 * @param {{projectId: number, channel: string, direction?: string, subject?: string|null, body?: string|null}} message
 */
export async function addDemoMessage(sql, { projectId, channel, direction = 'outbound', subject = null, body = null }) {
  const rows = await sql`
    INSERT INTO demo_messages (project_id, channel, direction, subject, body)
    VALUES (${projectId}, ${channel}, ${direction}, ${subject}, ${body})
    RETURNING *
  `;
  return rows[0] || null;
}

/**
 * @param {any} sql
 * @param {number} id
 * @param {any} project
 */
export async function updateDemoProject(sql, id, project) {
  const rows = await sql`
    UPDATE demo_projects SET
      email = ${project.email || null},
      whatsapp = ${project.whatsapp || null},
      contact_name = ${project.contactName || null},
      status = ${project.status || 'new'},
      contacted_email = ${Boolean(project.contactedEmail)},
      contacted_whatsapp = ${Boolean(project.contactedWhatsapp)},
      contacted_email_at = CASE WHEN ${Boolean(project.contactedEmail)} THEN COALESCE(contacted_email_at, now()) ELSE NULL END,
      contacted_whatsapp_at = CASE WHEN ${Boolean(project.contactedWhatsapp)} THEN COALESCE(contacted_whatsapp_at, now()) ELSE NULL END,
      notes = ${project.notes || null},
      email_subject = ${project.emailSubject || null},
      email_body = ${project.emailBody || null},
      whatsapp_body = ${project.whatsappBody || null},
      reply_text = ${project.replyText || null},
      price = ${Number(project.price) || 480},
      maintenance = ${Number(project.maintenance) || 58},
      updated_at = now()
    WHERE id = ${id}
    RETURNING *
  `;
  return rows[0] || null;
}

export async function archiveDemoProject(sql, id, archived) {
  const rows = await sql`
    UPDATE demo_projects
    SET archived_at = CASE WHEN ${Boolean(archived)} THEN COALESCE(archived_at, now()) ELSE NULL END,
        updated_at = now()
    WHERE id = ${id}
    RETURNING *
  `;
  return rows[0] || null;
}

export async function markDemoContacted(sql, id, channel) {
  const email = channel === 'email';
  const rows = await sql`
    UPDATE demo_projects SET
      status = CASE WHEN status = 'new' THEN 'contacted' ELSE status END,
      contacted_email = CASE WHEN ${email} THEN true ELSE contacted_email END,
      contacted_email_at = CASE WHEN ${email} THEN COALESCE(contacted_email_at, now()) ELSE contacted_email_at END,
      contacted_whatsapp = CASE WHEN ${email} THEN contacted_whatsapp ELSE true END,
      contacted_whatsapp_at = CASE WHEN ${email} THEN contacted_whatsapp_at ELSE COALESCE(contacted_whatsapp_at, now()) END,
      updated_at = now()
    WHERE id = ${id}
    RETURNING *
  `;
  return rows[0] || null;
}

/**
 * @param {any} sql
 * @param {number} id
 * @param {{channel?: string, subject?: string|null, body: string}} message
 */
export async function markDemoReplied(sql, id, { channel = 'email', subject = null, body }) {
  const rows = await sql`
    UPDATE demo_projects SET
      status = 'replied',
      replied_at = now(),
      reply_text = ${body || null},
      updated_at = now()
    WHERE id = ${id}
    RETURNING *
  `;
  if (rows[0]) {
    await addDemoMessage(sql, { projectId: id, channel, direction: 'inbound', subject, body });
  }
  return rows[0] || null;
}

export async function demoStats(sql) {
  const [rows, totalRows, channelRows] = await Promise.all([
    sql`SELECT status, count(*)::int AS n FROM demo_projects WHERE archived_at IS NULL GROUP BY status`,
    sql`
      SELECT
        count(*) FILTER (WHERE archived_at IS NULL AND status NOT IN ('lost', 'rejected'))::int AS total,
        count(*) FILTER (WHERE archived_at IS NULL AND status IN ('lost', 'rejected'))::int AS rejected,
        count(*) FILTER (WHERE archived_at IS NOT NULL)::int AS archived
      FROM demo_projects
    `,
    sql`
      SELECT
        count(*) FILTER (WHERE archived_at IS NULL AND status NOT IN ('lost', 'rejected') AND contacted_email)::int AS email,
        count(*) FILTER (WHERE archived_at IS NULL AND status NOT IN ('lost', 'rejected') AND contacted_whatsapp)::int AS whatsapp,
        count(*) FILTER (WHERE archived_at IS NULL AND status NOT IN ('lost', 'rejected') AND (contacted_email OR contacted_whatsapp))::int AS contacted
      FROM demo_projects
    `,
  ]);
  return {
    byStatus: rows,
    total: totalRows[0]?.total ?? 0,
    rejected: totalRows[0]?.rejected ?? 0,
    archived: totalRows[0]?.archived ?? 0,
    email: channelRows[0]?.email ?? 0,
    whatsapp: channelRows[0]?.whatsapp ?? 0,
    contacted: channelRows[0]?.contacted ?? 0,
  };
}

export async function demoPendingCount(sql) {
  const rows = await sql`SELECT count(*)::int AS n FROM demo_projects WHERE status = 'new' AND archived_at IS NULL`;
  return rows[0]?.n ?? 0;
}

export async function upsertDemoProject(sql, p) {
  const rows = await sql`
    INSERT INTO demo_projects (
      slug, name, folder, city, price, maintenance,
      email, whatsapp, contact_name, status, contacted_email, contacted_whatsapp, notes,
      demo_url, local_url, proposal_url, local_proposal_url,
      email_subject, email_body, whatsapp_body
    ) VALUES (
      ${p.slug}, ${p.name}, ${p.folder}, ${p.city || null}, ${p.price || 480}, ${p.maintenance || 58},
      ${p.email || null}, ${p.whatsapp || null}, ${p.contactName || null}, ${p.status || 'new'}, ${Boolean(p.contactedEmail)}, ${Boolean(p.contactedWhatsapp)}, ${p.notes || null},
      ${p.demoUrl || null}, ${p.localUrl || null}, ${p.proposalUrl || null}, ${p.localProposalUrl || null},
      ${p.emailSubject || null}, ${p.emailBody || null}, ${p.whatsappBody || null}
    )
    ON CONFLICT (slug) DO UPDATE SET
      name = EXCLUDED.name,
      folder = EXCLUDED.folder,
      city = EXCLUDED.city,
      price = EXCLUDED.price,
      maintenance = EXCLUDED.maintenance,
      demo_url = EXCLUDED.demo_url,
      local_url = EXCLUDED.local_url,
      proposal_url = EXCLUDED.proposal_url,
      local_proposal_url = EXCLUDED.local_proposal_url,
      updated_at = now()
    RETURNING *
  `;
  return rows[0] || null;
}
