export type StatusTone = 'ok' | 'warn' | 'err' | 'guess' | 'neutral';

type Meta = { label: string; tone: StatusTone; hint?: string };

const META: Record<string, Meta> = {
  pending: {
    label: 'Pendent',
    tone: 'warn',
    hint: "Té una adreça real; s'enviarà en la propera finestra de matí.",
  },
  sent: { label: 'Enviat', tone: 'ok', hint: 'Enviat amb el CV adjunt.' },
  new: { label: 'Nou', tone: 'neutral', hint: 'Contacte afegit; encara no s’ha enviat.' },
  contacted_email: { label: 'Email enviat', tone: 'warn', hint: 'S’ha registrat el contacte per email.' },
  contacted_whatsapp: { label: 'WhatsApp enviat', tone: 'warn', hint: 'S’ha registrat el contacte per WhatsApp.' },
  meeting: { label: 'Reunió', tone: 'ok', hint: 'Reunió concertada o feta.' },
  paused: { label: 'Pausat', tone: 'neutral', hint: 'Contacte aturat temporalment.' },
  contacted: { label: 'Contactat', tone: 'warn', hint: 'Correu enviat; esperant resposta.' },
  follow_up: { label: 'Seguiment', tone: 'warn', hint: 'Cal fer seguiment.' },
  replied: { label: 'Ha respost', tone: 'ok', hint: 'Ha contestat; cal continuar la conversa.' },
  call: { label: 'Call', tone: 'ok', hint: 'Reunió concertada.' },
  won: { label: 'Guanyat', tone: 'ok', hint: 'Projecte o col·laboració tancada.' },
  lost: { label: 'Rebutjat', tone: 'neutral', hint: 'Projecte rebutjat o perdut; no apareix a Tots.' },
  archived: { label: 'Arxivat', tone: 'neutral', hint: 'Projecte arxivat; no apareix a Tots.' },
  suppressed: { label: 'Suprimit', tone: 'err', hint: 'No s’hi envia res per supressió.' },
  failed: { label: 'Fallit', tone: 'err', hint: 'Resend ha retornat un error en aquest enviament.' },
  guessed: {
    label: 'Endevinat',
    tone: 'guess',
    hint: 'Adreça genèrica o deduïda. No s’envia mai automàticament.',
  },
  no_email: { label: 'Sense email', tone: 'neutral', hint: 'Oferta freelance sense cap email publicat a la descripció.' },
  review: {
    label: 'Revisar',
    tone: 'warn',
    hint: 'Hi ha un email genèric o ambigu; revisa’l abans d’enviar res.',
  },
  platform: {
    label: 'Plataforma',
    tone: 'neutral',
    hint: 'Projecte d’una plataforma freelance; aplica-hi des de l’enllaç.',
  },
  skipped: { label: 'Descartat', tone: 'neutral', hint: 'Descartat per supressió, cooldown o filtre.' },
  unsubscribe: { label: 'Baixa', tone: 'ok', hint: 'L’adreça ha sol·licitat no rebre més correus.' },
  send_failure: { label: 'Error d’enviament', tone: 'err', hint: 'Resend ha retornat un error; l’adreça s’ha suprimit.' },
  bounce: { label: 'Rebot', tone: 'err', hint: 'El correu ha rebotat; l’adreça s’ha suprimit.' },
  complaint: { label: 'Spam', tone: 'err', hint: 'L’adreça ha marcat el correu com a spam.' },
  manual: { label: 'Manual', tone: 'neutral', hint: 'Afegit manualment des del panell.' },
  employer: { label: 'Empleador', tone: 'warn', hint: 'Domini de l’ocupador actual.' },
  client_past: { label: 'Client anterior', tone: 'warn', hint: 'Domini d’un client anterior.' },
};

export function statusMeta(status: string): Meta {
  return META[status] ?? { label: status, tone: 'neutral' };
}

export function StatusBadge({ status, className = '' }: { status: string; className?: string }) {
  const meta = statusMeta(status);
  return (
    <span
      className={`adm-badge tone-${meta.tone} ${className}`.trim()}
      title={meta.hint}
    >
      {meta.label}
    </span>
  );
}
