'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { sendOutreachContactAction } from '../actions';

export function SendOutreachButton({ id, disabled, sent }: { id: number; disabled: boolean; sent: boolean }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState('');

  async function run() {
    if (!confirm(sent ? 'Ja s’ha enviat. Vols tornar-ho a provar?' : 'Enviar este correu ara?')) return;
    setPending(true);
    setMessage('');
    try {
      const result = await sendOutreachContactAction(id);
      if ('error' in result) setMessage(result.error || 'Error');
      else {
        setMessage(result.ok || 'Enviat.');
        router.refresh();
      }
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="adm-action-group">
      <button className="adm-btn" type="button" onClick={run} disabled={pending || disabled}>
        {pending ? 'Enviant…' : sent ? 'Reenviar' : 'Enviar correu'}
      </button>
      {message ? <span className="adm-action-status ok">{message}</span> : null}
    </div>
  );
}
