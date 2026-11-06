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

const SITE = process.env.PUBLIC_SITE_URL || 'https://miguelgisbert.dev';
const { getSql, closeSql, isSuppressed, addOutreachMessage } = await import('./lib/db.js');
const { sendEmail } = await import('./lib/send.js');
const { buildFollowUpEmail } = await import('./lib/agencyEmail.js');
const { unsubscribeToken } = await import('./lib/sign.js');

const target = process.argv.includes('--at')
  ? process.argv[process.argv.indexOf('--at') + 1]
  : '2026-11-10T07:00:00.000Z'; // Tue 10 Nov, 08:00 Europe/Madrid

const sql = getSql();
let scheduled = 0;
try {
  const contacts = await sql`
    SELECT oc.* FROM outreach_contacts oc
    WHERE oc.sent_at IS NOT NULL
      AND oc.status NOT IN ('replied', 'won', 'lost', 'suppressed')
      AND NOT EXISTS (
        SELECT 1 FROM outreach_messages om
        WHERE om.contact_id = oc.id
          AND om.direction = 'outbound'
          AND om.subject LIKE 'Re:%'
      )
    ORDER BY oc.id
  `;
  console.log(`Contactes per fer seguiment: ${contacts.length}`);
  for (const contact of contacts) {
    if (await isSuppressed(sql, contact.email, contact.domain)) {
      console.log(`- ${contact.company}: suprimit`);
      continue;
    }
    const unsubscribeUrl = `${SITE}/api/unsubscribe?token=${unsubscribeToken(contact.email)}`;
    const mail = buildFollowUpEmail({ company: contact.company, lang: contact.lang, unsubscribeUrl });
    const resendId = await sendEmail(sql, {
      to: contact.email,
      subject: mail.subject,
      text: mail.text,
      html: mail.html,
      unsubscribeUrl,
      allowResend: true,
      attachCv: false,
      scheduledAt: target,
      idempotencyKey: `followup-contact-${contact.id}`,
      tags: [{ name: 'campaign', value: 'agency-followup' }],
    });
    await addOutreachMessage(sql, {
      contactId: contact.id,
      direction: 'outbound',
      subject: mail.subject,
      body: mail.text,
      bodyHtml: mail.html,
      resendId,
      scheduledAt: target,
    });
    scheduled += 1;
    console.log(`✔ ${contact.company} <${contact.email}>`);
    await new Promise((resolve) => setTimeout(resolve, 1200));
  }
  console.log(`Seguiments programats: ${scheduled} per a ${target}`);
} finally {
  await closeSql();
}
