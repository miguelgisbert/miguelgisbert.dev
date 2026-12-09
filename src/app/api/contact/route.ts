import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;
const MIN_INTERVAL_MS = 10 * 1000;

type Attempts = Map<string, number[]>;
const attempts: Attempts = new Map();

function clientIp(request: Request) {
  const forwarded = request.headers.get('x-forwarded-for');
  if (forwarded) return forwarded.split(',')[0].trim();
  return request.headers.get('x-real-ip') || 'unknown';
}

function isRateLimited(ip: string) {
  const now = Date.now();
  const recent = (attempts.get(ip) || []).filter((ts) => now - ts < WINDOW_MS);
  const tooSoon = recent.length > 0 && now - recent[recent.length - 1] < MIN_INTERVAL_MS;
  recent.push(now);
  attempts.set(ip, recent);

  if (attempts.size > 5000) {
    for (const [key, timestamps] of attempts) {
      if (!timestamps.some((ts) => now - ts < WINDOW_MS)) attempts.delete(key);
    }
  }

  return tooSoon || recent.length > MAX_PER_WINDOW;
}

function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function asString(value: unknown) {
  return typeof value === 'string' ? value.trim() : '';
}

export async function POST(request: Request) {
  const ip = clientIp(request);
  if (isRateLimited(ip)) {
    return NextResponse.json({ error: 'rate_limited' }, { status: 429 });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'invalid_json' }, { status: 400 });
  }

  // Camp trampa: els humans no el veuen ni l'omplen. Si arriba amb valor,
  // simulem èxit perquè el bot no reintente sense enviar res.
  if (asString(body.website)) {
    return NextResponse.json({ ok: true });
  }

  const name = asString(body.name);
  const email = asString(body.email);
  const message = asString(body.message);

  if (!name || name.length > 100) {
    return NextResponse.json({ error: 'invalid_name' }, { status: 400 });
  }
  if (!EMAIL_RE.test(email) || email.length > 254) {
    return NextResponse.json({ error: 'invalid_email' }, { status: 400 });
  }
  if (message.length < 10 || message.length > 5000) {
    return NextResponse.json({ error: 'invalid_message' }, { status: 400 });
  }

  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM || 'Miguel Gisbert <info@miguelgisbert.dev>';
  const to = process.env.CONTACT_TO || 'info@miguelgisbert.dev';
  if (!apiKey) {
    console.error('Contact form: falta RESEND_API_KEY');
    return NextResponse.json({ error: 'not_configured' }, { status: 500 });
  }

  const text = `Nom: ${name}\nCorreu: ${email}\n\n${message}`;
  const html = `<p><strong>Nom:</strong> ${escapeHtml(name)}<br /><strong>Correu:</strong> ${escapeHtml(email)}</p><p style="white-space:pre-wrap">${escapeHtml(message)}</p>`;

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [to],
        reply_to: email,
        subject: `Nou missatge de ${name}`,
        text,
        html,
        tags: [{ name: 'source', value: 'contact_form' }],
      }),
      signal: AbortSignal.timeout(15000),
    });

    if (!res.ok) {
      const detail = await res.text().catch(() => '');
      console.error(`Contact form: Resend ${res.status} ${detail.slice(0, 200)}`);
      return NextResponse.json({ error: 'send_failed' }, { status: 502 });
    }
  } catch (error) {
    console.error('Contact form: error enviant', error);
    return NextResponse.json({ error: 'send_failed' }, { status: 502 });
  }

  return NextResponse.json({ ok: true });
}
