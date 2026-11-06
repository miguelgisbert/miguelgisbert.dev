#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
function loadEnv() {
  for (const file of [join(ROOT, '.env'), join(ROOT, 'tools', 'email-outreach', '.env')]) {
    try {
      const txt = readFileSync(file, 'utf8');
      for (const line of txt.split('\n')) {
        const m = line.match(/^\s*([A-Za-z0-9_]+)\s*=\s*(.*)\s*$/);
        if (m && m[2] && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
      }
    } catch {}
  }
}
loadEnv();
const { getSql, closeSql } = await import('./lib/db.js');

const agencies = JSON.parse(readFileSync(join(ROOT, 'tools', 'email-outreach', 'agencies.json'), 'utf8'));
const recruiters = JSON.parse(readFileSync(join(ROOT, 'tools', 'email-outreach', 'recruiters.json'), 'utf8'));
const partners = JSON.parse(readFileSync(join(ROOT, 'tools', 'email-outreach', 'partners.json'), 'utf8'));
const sql = getSql();
let inserted = 0;
try {
  for (const [kind, rows] of [['agency', agencies], ['recruiter', recruiters], ['agency', partners]]) {
    for (const c of rows) {
      const sent = await sql`SELECT sent_at, resend_id FROM sent_emails WHERE lower(email) = lower(${c.email}) LIMIT 1`;
      const record = sent[0];
      const result = await sql`
        INSERT INTO outreach_contacts (
          kind, company, email, domain, country, lang, status, notes,
          last_contact_at, sent_at, resend_id
        ) VALUES (
          ${kind}, ${c.name}, ${c.email.toLowerCase()}, ${c.email.split('@')[1]}, ${c.country || null},
          ${c.lang || 'en'}, ${record ? 'contacted' : 'new'}, 'Importat de docs/agencies.md',
          ${record?.sent_at || null}, ${record?.sent_at || null}, ${record?.resend_id || null}
        )
        ON CONFLICT DO NOTHING
        RETURNING id
      `;
      if (result.length) inserted += 1;
    }
  }
  const messages = await sql`
    INSERT INTO outreach_messages (contact_id, direction, subject, body, resend_id, created_at)
    SELECT oc.id, 'outbound', se.subject, NULL, se.resend_id, coalesce(se.sent_at, now())
    FROM outreach_contacts oc
    JOIN sent_emails se ON lower(oc.email) = lower(se.email)
    ON CONFLICT DO NOTHING
    RETURNING id
  `;
  console.log(`Contactes importats: ${inserted} · missatges enviats: ${messages.length}`);
} finally {
  await closeSql();
}
