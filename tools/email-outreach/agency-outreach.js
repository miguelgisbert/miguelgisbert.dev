#!/usr/bin/env node
/**
 * Enviament d'emails a agències.
 *
 *   node tools/email-outreach/agency-outreach.js --test [email]
 *   node tools/email-outreach/agency-outreach.js --dry-run
 *   node tools/email-outreach/agency-outreach.js --send --confirm --limit 5
 *
 * Sense --send no envia a cap agència. El mode --test només envia una prova
 * a l'adreça indicada (per defecte TEST_EMAIL o info@miguelgisbert.dev).
 */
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

const {
  getSql,
  closeSql,
  isSuppressed,
  hasSentEmail,
  recordSentEmail,
} = await import('./lib/db.js');
const { renderBody, renderHtmlBody } = await import('./lib/render.js');
const { sendEmail } = await import('./lib/send.js');
const { unsubscribeToken } = await import('./lib/sign.js');

const agencies = JSON.parse(readFileSync(join(ROOT, 'tools', 'email-outreach', 'agencies.json'), 'utf8'));
const args = process.argv.slice(2);
const testMode = args.includes('--test');
const samplesMode = args.includes('--test-samples');
const testEsMode = args.includes('--test-es');
const scheduleMode = args.includes('--schedule') && args.includes('--confirm');
const sendMode = args.includes('--send') && args.includes('--confirm');
const dryRun = args.includes('--dry-run');
const limitArg = args.find((arg) => arg.startsWith('--limit='));
const limit = limitArg ? Math.max(1, Number(limitArg.split('=')[1]) || 1) : 5;

const TEMPLATE_EN = `{greeting}

I'm Miguel Gisbert, a Computer Engineering graduate with 10+ years of experience building web and mobile products with React, Next.js, Node and TypeScript. I'm based in Alicante, Spain, working remotely, with full-day overlap with {overlap}.

I work as a freelance/contractor and I'm open to different arrangements: embedded in your team, white-label delivery, a defined project, contract-to-hire or a permanent role if it's the right fit. I adapt to your process and tools.

- React/Next.js, React Native, Node/PostgreSQL
- Remote; full-day overlap with {overlap}
- More about my work: https://miguelgisbert.dev

Would it be useful to have a {booking_link} to see if there's a fit?

{signature}

If this isn't relevant: {unsubscribe_url}`;

const TEMPLATE_ES = `{greeting}

Soy Miguel Gisbert, Ingeniero Informático por la Universidad de Alicante con más de 10 años de experiencia construyendo productos web y móviles con React, Next.js, Node y TypeScript.

Estoy abierto a distintas formas de colaboración: freelance, contractor embebido, entrega white-label, un proyecto concreto, contract-to-hire o apoyo a tiempo parcial. Me adapto a vuestro proceso y herramientas.

- React/Next.js, React Native, Node/PostgreSQL
- Remoto con opción a reuniones presenciales
- Más sobre mi trabajo: https://miguelgisbert.dev

¿Os parece bien una {booking_link} corta para valorar encaje?

{signature}

Si no es relevante: {unsubscribe_url}`;

function build(a, recipientEmail = a.email) {
  const lang = a.lang === 'es' ? 'es' : 'en';
  const overlap = a.overlap || (a.country === 'UK' ? 'the UK' : (a.country || 'your team'));
  const tpl = (lang === 'es' ? TEMPLATE_ES : TEMPLATE_EN).replaceAll('{overlap}', overlap);
  const bookingUrl = 'https://cal.com/miguel-gisbert/30min';
  const bookingLabel = lang === 'es' ? 'llamada' : 'short call';
  const vars = {
    company: a.name,
    contactName: '',
    lang,
    jobTitle: '',
    jobUrl: '',
    unsubscribeUrl: `${SITE}/api/unsubscribe?token=${unsubscribeToken(recipientEmail)}`,
  };
  return {
    lang,
    subject: lang === 'es' ? 'Ingeniero React/Node — colaboración con ' + a.name : 'React/Node engineer — collaboration with ' + a.name,
    text: renderBody(tpl.replaceAll('{booking_link}', `${bookingLabel} (${bookingUrl})`), vars),
    html: renderHtmlBody(tpl, vars).replaceAll(
      '{booking_link}',
      `<a href="${bookingUrl}" style="color:#0b57d0;text-decoration:underline;">${bookingLabel}</a>`,
    ),
    unsubscribeUrl: vars.unsubscribeUrl,
  };
}

async function scheduleAgencies() {
  const now = new Date();
  const base = new Date(now);
  base.setDate(base.getDate() + 1);
  base.setHours(8, 0, 0, 0);
  const slots = {
    UK: base,
    Spain: new Date(base.getTime() + 20 * 60000),
    EU: new Date(base.getTime() + 40 * 60000),
  };
  const sql = getSql();
  let scheduled = 0;
  try {
    for (const agency of agencies) {
      const group = agency.country === 'UK' ? 'UK' : agency.country === 'Spain' ? 'Spain' : 'EU';
      const scheduledAt = slots[group];
      if (await isSuppressed(sql, agency.email, null)) {
        console.log(`- ${agency.name}: suprimit`);
        continue;
      }
      if (await hasSentEmail(sql, agency.email)) {
        console.log(`- ${agency.name}: ja enviat/programat`);
        continue;
      }
      const mail = build(agency, agency.email);
      const resendId = await sendEmail(sql, {
        to: agency.email,
        subject: mail.subject,
        text: mail.text,
        html: mail.html,
        unsubscribeUrl: mail.unsubscribeUrl,
        idempotencyKey: `agency-scheduled-${agency.email}`,
        scheduledAt: scheduledAt.toISOString(),
        tags: [
          { name: 'campaign', value: 'agency-outreach' },
          { name: 'group', value: group.toLowerCase() },
        ],
      });
      await recordSentEmail(sql, {
        email: agency.email,
        domain: agency.email.split('@')[1],
        resendId,
        subject: mail.subject,
      });
      scheduled += 1;
      console.log(`✔ ${group} ${scheduledAt.toLocaleString('ca-ES')} — ${agency.name} <${agency.email}>`);
      await new Promise((resolve) => setTimeout(resolve, 1200));
    }
    console.log(`Programats: ${scheduled}`);
  } finally {
    await closeSql();
  }
}

async function testEs() {
  const idx = args.indexOf('--test-es');
  const explicit = args[idx + 1] && !args[idx + 1].startsWith('--') ? args[idx + 1] : null;
  const to = explicit || process.env.TEST_EMAIL || 'info@miguelgisbert.dev';
  const sample = agencies.find((a) => a.name === 'SkyDev') || agencies.find((a) => a.lang === 'es');
  if (!sample) throw new Error('No hi ha cap agència ES al fitxer.');
  const mail = build(sample, to);
  const sql = getSql();
  try {
    if (await isSuppressed(sql, to, null)) throw new Error(`${to} està a la llista de supressió.`);
    if (await hasSentEmail(sql, to)) throw new Error(`Ja s'ha enviat un correu a ${to}.`);
    await sendEmail(sql, {
      to,
      subject: `[PROVA ES] ${mail.subject}`,
      text: mail.text,
      html: mail.html,
      unsubscribeUrl: mail.unsubscribeUrl,
      tags: [{ name: 'campaign', value: 'agency-test-es' }],
    });
    console.log(`Prova ES enviada a ${to} (mostra: ${sample.name})`);
  } finally {
    await closeSql();
  }
}

async function testSamples() {
  const idx = args.indexOf('--test-samples');
  const explicit = args[idx + 1] && !args[idx + 1].startsWith('--') ? args[idx + 1] : null;
  const to = explicit || process.env.TEST_EMAIL || 'info@miguelgisbert.dev';
  const samples = [
    ['UK', agencies.find((a) => a.name === 'Kyan')],
    ['UK', agencies.find((a) => a.name === 'Matter of Form')],
    ['ES', agencies.find((a) => a.name === 'SkyDev')],
    ['ES', agencies.find((a) => a.name === 'NodeX')],
    ['EU', agencies.find((a) => a.name === 'GOLLE IT')],
    ['EU', agencies.find((a) => a.name === 'Dev Everywhere')],
  ].filter(([, agency]) => agency);
  const sql = getSql();
  try {
    if (await isSuppressed(sql, to, null)) throw new Error(`${to} està a la llista de supressió.`);
    if (await hasSentEmail(sql, to)) throw new Error(`Ja s'ha enviat un correu a ${to}.`);
    for (const [group, agency] of samples) {
      const mail = build(agency, to);
      await sendEmail(sql, {
        to,
        subject: `[PROVA ${group}] ${mail.subject}`,
        text: mail.text,
        html: mail.html,
        unsubscribeUrl: mail.unsubscribeUrl,
        tags: [{ name: 'campaign', value: 'agency-test' }],
      });
      console.log(`Prova ${group} enviada a ${to} (mostra: ${agency.name})`);
      await new Promise((resolve) => setTimeout(resolve, 1200));
    }
  } finally {
    await closeSql();
  }
}

async function test() {
  const idx = args.indexOf('--test');
  const explicit = args[idx + 1] && !args[idx + 1].startsWith('--') ? args[idx + 1] : null;
  const to = explicit || process.env.TEST_EMAIL || 'info@miguelgisbert.dev';
  const sample = agencies.find((a) => a.name === 'Kyan') || agencies[0];
  const mail = build(sample, to);
  const sql = getSql();
  try {
    if (await isSuppressed(sql, to, null)) throw new Error(`${to} està a la llista de supressió.`);
    if (await hasSentEmail(sql, to)) throw new Error(`Ja s'ha enviat un correu a ${to}.`);
    await sendEmail(sql, {
      to,
      subject: `[PROVA] ${mail.subject}`,
      text: mail.text,
      html: mail.html,
      unsubscribeUrl: mail.unsubscribeUrl,
      tags: [{ name: 'campaign', value: 'agency-test' }],
    });
    console.log(`Prova enviada a ${to} (mostra: ${sample.name})`);
  } finally {
    await closeSql();
  }
}

async function run() {
  if (scheduleMode) return scheduleAgencies();
  if (testEsMode) return testEs();
  if (samplesMode) return testSamples();
  if (testMode) return test();
  if (!sendMode) {
    console.log(`Mode segur: no s'envia res. ${agencies.length} agències al fitxer.`);
    console.log('Per provar: --test [email]');
    console.log('Per enviar: --send --confirm --limit 5');
    return;
  }

  const sql = getSql();
  let sent = 0;
  try {
    for (const agency of agencies.slice(0, limit)) {
      if (await isSuppressed(sql, agency.email, null)) {
        console.log(`- ${agency.name}: suprimit`);
        continue;
      }
      if (await hasSentEmail(sql, agency.email)) {
        console.log(`- ${agency.name}: ja enviat`);
        continue;
      }
      const mail = build(agency);
      if (dryRun) {
        console.log(`[dry-run] ${agency.name} <${agency.email}>`);
        continue;
      }
      const resendId = await sendEmail(sql, {
        to: agency.email,
        subject: mail.subject,
        text: mail.text,
        html: mail.html,
        unsubscribeUrl: mail.unsubscribeUrl,
        idempotencyKey: `agency-${agency.email}`,
        tags: [{ name: 'campaign', value: 'agency-outreach' }],
      });
      await recordSentEmail(sql, {
        email: agency.email,
        domain: agency.email.split('@')[1],
        resendId,
        subject: mail.subject,
      });
      sent += 1;
      console.log(`✔ ${agency.name} <${agency.email}>`);
      await new Promise((resolve) => setTimeout(resolve, 1200));
    }
    if (!dryRun) console.log(`Enviats: ${sent}`);
  } finally {
    await closeSql();
  }
}

run().catch((e) => {
  console.error('Error:', e.message);
  process.exit(1);
});
