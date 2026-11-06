import { renderBody, renderHtmlBody } from './render.js';

export const AGENCY_TEMPLATE_EN = `{greeting}

I'm Miguel Gisbert, a Computer Engineering graduate with 10+ years of experience building web and mobile products with React, Next.js, Node and TypeScript. I'm based in Alicante, Spain, working remotely, with full-day overlap with {overlap}.

I work as a freelance/contractor and I'm open to different arrangements: embedded in your team, white-label delivery, a defined project, contract-to-hire or a permanent role if it's the right fit. I adapt to your process and tools.

- React/Next.js, React Native, Node/PostgreSQL
- Remote; full-day overlap with {overlap}
- More about my work: https://miguelgisbert.dev

Would it be useful to have a {booking_link} to see if there's a fit?

{signature}

If this isn't relevant: {unsubscribe_url}`;

export const AGENCY_TEMPLATE_ES = `{greeting}

Soy Miguel Gisbert, Ingeniero Informático por la Universidad de Alicante con más de 10 años de experiencia construyendo productos web y móviles con React, Next.js, Node y TypeScript.

Estoy abierto a distintas formas de colaboración: freelance, contractor embebido, entrega white-label, un proyecto concreto, contract-to-hire o apoyo a tiempo parcial. Me adapto a vuestro proceso y herramientas.

- React/Next.js, React Native, Node/PostgreSQL
- Remoto con opción a reuniones presenciales
- Más sobre mi trabajo: https://miguelgisbert.dev

¿Os parece bien una {booking_link} corta para valorar encaje?

{signature}

Si no es relevante: {unsubscribe_url}`;

export const RECRUITER_TEMPLATE_EN = `{greeting}

I'm Miguel Gisbert, a Computer Engineering graduate with 10+ years of experience building React, Next.js and Node products. I'm based in Alicante, Spain, working remotely, with full-day overlap with the UK.

I'm available for contract roles (3–12 months) and I'm open to contract-to-hire or a permanent role if the fit is right. I adapt quickly to client teams and existing codebases.

- React/Next.js, React Native, Node/PostgreSQL
- Remote; available from the next intake
- More about my work: https://miguelgisbert.dev

Would it be useful to have a {booking_link} to discuss current or upcoming roles?

{signature}

If this isn't relevant: {unsubscribe_url}`;

const BOOKING_URL = 'https://cal.com/miguel-gisbert/30min';

function overlapFor(country) {
  if (!country || country === 'UK') return 'the UK';
  return country;
}

export function buildOutreachEmail({ company, lang = 'en', country = 'UK', kind = 'agency', unsubscribeUrl }) {
  const isRecruiter = kind === 'recruiter';
  const language = lang === 'es' ? 'es' : 'en';
  const template = isRecruiter
    ? RECRUITER_TEMPLATE_EN
    : language === 'es'
      ? AGENCY_TEMPLATE_ES
      : AGENCY_TEMPLATE_EN;
  const overlap = isRecruiter ? 'the UK' : overlapFor(country);
  const bookingLabel = language === 'es' ? 'llamada' : 'short call';
  const vars = {
    company,
    contactName: '',
    lang: language,
    jobTitle: '',
    jobUrl: '',
    unsubscribeUrl,
  };
  const textTemplate = template
    .replaceAll('{overlap}', overlap)
    .replaceAll('{booking_link}', `${bookingLabel} (${BOOKING_URL})`);
  const htmlTemplate = template.replaceAll('{overlap}', overlap);
  const subject = isRecruiter
    ? `React/Node contractor — availability for ${company}`
    : language === 'es'
      ? `Ingeniero React/Node — colaboración con ${company}`
      : `React/Node engineer — collaboration with ${company}`;
  return {
    lang: language,
    subject,
    text: renderBody(textTemplate, vars),
    html: renderHtmlBody(htmlTemplate, vars).replaceAll(
      '{booking_link}',
      `<a href="${BOOKING_URL}" style="color:#0b57d0;text-decoration:underline;">${bookingLabel}</a>`,
    ),
  };
}

const FOLLOWUP_EN = `{greeting}

I wanted to follow up on my note from last week. I'm still open to a conversation about React/Node work — as a freelance/contractor, embedded in your team, white-label or contract-to-hire.

Would it be useful to have a {booking_link}?

Either way, thanks for your time.

{signature}

If this isn't relevant: {unsubscribe_url}`;

const FOLLOWUP_ES = `{greeting}

Quería retomar mi mensaje de la semana pasada. Sigo abierto a hablar de una colaboración con React/Node: como freelance/contractor, integrado en vuestro equipo, white-label o contract-to-hire.

¿Os parece bien una {booking_link}?

Gracias por vuestro tiempo.

{signature}

Si no es relevante: {unsubscribe_url}`;

export function buildFollowUpEmail({ company, lang = 'en', unsubscribeUrl }) {
  const language = lang === 'es' ? 'es' : 'en';
  const template = language === 'es' ? FOLLOWUP_ES : FOLLOWUP_EN;
  const bookingLabel = language === 'es' ? 'llamada' : 'short call';
  const vars = { company, contactName: '', lang: language, jobTitle: '', jobUrl: '', unsubscribeUrl };
  const textTemplate = template.replaceAll('{booking_link}', `${bookingLabel} (${BOOKING_URL})`);
  return {
    lang: language,
    subject: language === 'es'
      ? `Re: Ingeniero React/Node — colaboración con ${company}`
      : `Re: React/Node engineer — collaboration with ${company}`,
    text: renderBody(textTemplate, vars),
    html: renderHtmlBody(template, vars).replaceAll(
      '{booking_link}',
      `<a href="${BOOKING_URL}" style="color:#0b57d0;text-decoration:underline;">${bookingLabel}</a>`,
    ),
  };
}
