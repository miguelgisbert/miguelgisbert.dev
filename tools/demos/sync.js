import { readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { demos, emailTemplate, whatsappTemplate } from './seed-data.js';
import { upsertDemoProject } from './lib/db.js';

export const DEMOS_DIR = process.env.DEMOS_DIR || '/home/miguel/dev/demos';

export const SCHEMA = `
CREATE TABLE IF NOT EXISTS demo_projects (
  id                     serial PRIMARY KEY,
  slug                   text NOT NULL UNIQUE,
  name                   text NOT NULL,
  folder                 text NOT NULL,
  city                   text,
  price                  int NOT NULL DEFAULT 480,
  maintenance            int NOT NULL DEFAULT 58,
  email                  text,
  whatsapp               text,
  contact_name           text,
  demo_url               text,
  local_url              text,
  proposal_url            text,
  local_proposal_url     text,
  status                 text NOT NULL DEFAULT 'new',
  contacted_email        boolean NOT NULL DEFAULT false,
  contacted_whatsapp     boolean NOT NULL DEFAULT false,
  contacted_email_at     timestamptz,
  contacted_whatsapp_at  timestamptz,
  replied_at             timestamptz,
  reply_text             text,
  notes                  text,
  email_subject          text,
  email_body             text,
  whatsapp_body          text,
  created_at             timestamptz NOT NULL DEFAULT now(),
  updated_at             timestamptz NOT NULL DEFAULT now(),
  archived_at            timestamptz
);
ALTER TABLE demo_projects ADD COLUMN IF NOT EXISTS archived_at timestamptz;
CREATE INDEX IF NOT EXISTS demo_projects_status_idx ON demo_projects (status);
ALTER TABLE demo_projects ADD COLUMN IF NOT EXISTS contacted_email boolean NOT NULL DEFAULT false;
ALTER TABLE demo_projects ADD COLUMN IF NOT EXISTS contacted_whatsapp boolean NOT NULL DEFAULT false;
CREATE TABLE IF NOT EXISTS demo_messages (
  id          serial PRIMARY KEY,
  project_id  int NOT NULL REFERENCES demo_projects(id) ON DELETE CASCADE,
  channel     text NOT NULL DEFAULT 'email',
  direction   text NOT NULL DEFAULT 'outbound',
  subject     text,
  body        text,
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS demo_messages_project_idx ON demo_messages (project_id, created_at);
`;

function titleFromFolder(folder) {
  return folder
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function projectFromFolder(folder, seed) {
  const name = seed?.name || titleFromFolder(folder);
  const demoUrl = seed?.demoUrl || null;
  const proposalUrl =
    seed && Object.prototype.hasOwnProperty.call(seed, 'proposalUrl')
      ? seed.proposalUrl
      : demoUrl
        ? `${demoUrl.replace(/\/+$/, '')}/propuesta.pdf`
        : null;
  const legacyEmail = seed?.status === 'contacted_email';
  const legacyWhatsapp = seed?.status === 'contacted_whatsapp';
  const project = {
    slug: folder,
    name,
    folder,
    city: seed?.city || 'Mutxamel',
    price: seed?.price || 480,
    maintenance: 58,
    email: seed?.email ?? null,
    whatsapp: seed?.whatsapp ?? null,
    contactName: seed?.contactName ?? null,
    status: legacyEmail || legacyWhatsapp ? 'contacted' : seed?.status || 'new',
    contactedEmail: seed?.contactedEmail ?? legacyEmail,
    contactedWhatsapp: seed?.contactedWhatsapp ?? legacyWhatsapp,
    notes: seed?.notes || null,
    demoUrl,
    localUrl: `http://localhost:8123/${folder}/`,
    proposalUrl,
    localProposalUrl: `http://localhost:8123/${folder}/propuesta.pdf`,
  };
  project.emailSubject = `Web para ${name} — demo y propuesta`;
  project.emailBody = emailTemplate(project);
  project.whatsappBody = whatsappTemplate(project);
  return project;
}

export async function syncDemos(sql, { demosDir = DEMOS_DIR } = {}) {
  await sql.unsafe(SCHEMA);
  await sql`UPDATE demo_projects SET contacted_email = true WHERE status = 'contacted_email' AND contacted_email = false`;
  await sql`UPDATE demo_projects SET contacted_whatsapp = true WHERE status = 'contacted_whatsapp' AND contacted_whatsapp = false`;
  await sql`UPDATE demo_projects SET status = 'contacted' WHERE status IN ('contacted_email', 'contacted_whatsapp')`;
  const seeds = new Map(demos.map((d) => [d.slug, d]));
  const folders = existsSync(demosDir)
    ? readdirSync(/* turbopackIgnore: true */ demosDir, { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .map((entry) => entry.name)
        .filter((name) => !name.startsWith('.') && name !== 'node_modules' && name !== 'dashboard')
        .filter((name) => existsSync(join(demosDir, name, 'index.html')))
    : [];
  const rows = [];
  for (const folder of folders) {
    const seed = seeds.get(folder);
    const project = projectFromFolder(folder, seed);
    const row = await upsertDemoProject(sql, project);
    rows.push(row);
  }
  return { rows, demosDir };
}
