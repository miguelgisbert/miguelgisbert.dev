'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { markDemoContactedAction } from '../actions';

export function MarkContacted({ id, hasEmail, hasWhatsapp }: { id: number; hasEmail: boolean; hasWhatsapp: boolean }) {
  const router = useRouter();
  const [pending, setPending] = useState<'email' | 'whatsapp' | null>(null);
  const [message, setMessage] = useState('');

  async function run(channel: 'email' | 'whatsapp') {
    setPending(channel);
    setMessage('');
    try {
      const result = await markDemoContactedAction(id, channel);
      if (result?.error) setMessage(result.error);
      else {
        setMessage(result?.ok || 'Contacte registrat.');
        router.refresh();
      }
    } finally {
      setPending(null);
    }
  }

  return (
    <div className="demo-contact-actions">
      <button className="adm-btn ghost" type="button" onClick={() => run('email')} disabled={!hasEmail || pending !== null}>
        {pending === 'email' ? 'Registrant…' : 'Marcar email enviat'}
      </button>
      <button
        className="adm-btn ghost"
        type="button"
        onClick={() => run('whatsapp')}
        disabled={!hasWhatsapp || pending !== null}
      >
        {pending === 'whatsapp' ? 'Registrant…' : 'Marcar WhatsApp enviat'}
      </button>
      {message ? <span className="adm-action-status ok">{message}</span> : null}
      <p className="adm-muted demo-action-note">
        Només registra el contacte i guarda el missatge a l’historial. No envia res.
      </p>
    </div>
  );
}
