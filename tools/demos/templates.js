import { htmlFromText } from '../email-outreach/lib/util.js';

export const SIGNATURE_TEXT = `Miguel Gisbert
Software Engineer · Senior Fullstack
miguelgisbert.dev | +34 655 85 02 43`;

export const SIGNATURE_HTML = `<table cellpadding="0" cellspacing="0" border="0" style="margin-top: 20px; margin-bottom: 32px; font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; font-size: 14px; line-height: 1.5; color: #111827;">
  <tr>
    <td style="padding-right: 14px; vertical-align: top;">
      <div style="width: 4px; height: 48px; background-color: #00F2FE; border-radius: 2px;"></div>
    </td>
    <td style="vertical-align: top;">
      <div style="font-weight: 700; font-size: 16px; color: #111827; letter-spacing: -0.3px;">
        Miguel Gisbert
      </div>
      <div style="font-size: 13px; color: #4b5563; font-weight: 500; margin-bottom: 6px;">
        Software Engineer &middot; Senior Fullstack
      </div>
      <div style="font-size: 13px; color: #111827;">
        <a href="https://miguelgisbert.dev" target="_blank" style="color: #0d9488; text-decoration: none; font-weight: 600;">miguelgisbert.dev</a>
        <span style="color: #d1d5db; padding: 0 4px;">|</span>
        <a href="tel:+34655850243" style="color: #4b5563; text-decoration: none;">+34 655 85 02 43</a>
      </div>
    </td>
  </tr>
</table>`;

export const TEMPLATE_PLACEHOLDERS = ['{name}', '{demoUrl}', '{proposalUrl}', '{price}', '{maintenance}'];

export function renderDemoTemplate(template, project) {
  const values = {
    name: project.name || '',
    demoUrl: project.demo_url || '',
    proposalUrl: project.proposal_url || 'PDF adjunt',
    price: String(project.price ?? 480),
    maintenance: String(project.maintenance ?? 58),
  };
  return String(template || '').replace(/\{(name|demoUrl|proposalUrl|price|maintenance)\}/g, (_, key) => values[key] ?? '');
}

export function renderDemoEmail(project) {
  const body = renderDemoTemplate(project.email_body, project);
  return {
    body,
    text: `${body}\n\n${SIGNATURE_TEXT}`,
    html: `${htmlFromText(body, { lang: 'es', fullUrls: true })}${SIGNATURE_HTML}`,
  };
}

export function renderDemoWhatsApp(project) {
  return renderDemoTemplate(project.whatsapp_body, project);
}
