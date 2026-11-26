#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { emailTemplate, whatsappTemplate } from './seed-data.js';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
for (const line of readFileSync(join(ROOT, '.env'), 'utf8').split('\n')) {
  const m = line.match(/^\s*([A-Za-z0-9_]+)\s*=\s*(.*)\s*$/);
  if (m && m[2] && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
}

const { getSql, closeSql } = await import('./lib/db.js');
const sql = getSql();
try {
  const rows = await sql`SELECT id, name FROM demo_projects ORDER BY id`;
  const email = emailTemplate();
  const whatsapp = whatsappTemplate();
  for (const row of rows) {
    const subject = `Web para ${row.name} — demo y propuesta`;
    await sql`
      UPDATE demo_projects SET
        email_subject = ${subject},
        email_body = ${email},
        whatsapp_body = ${whatsapp},
        updated_at = now()
      WHERE id = ${row.id}
    `;
  }
  console.log(`Plantilles actualitzades · ${rows.length} projectes`);
} finally {
  await closeSql();
}
