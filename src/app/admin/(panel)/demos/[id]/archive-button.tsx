'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { archiveDemoAction } from '../actions';

export function ArchiveDemoButton({ id, archived }: { id: number; archived: boolean }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState('');

  async function run() {
    if (!confirm(archived ? 'Desarxivar este projecte?' : 'Arxivar este projecte?')) return;
    setPending(true);
    setMessage('');
    try {
      const result = await archiveDemoAction(id, !archived);
      if (result?.error) setMessage(result.error);
      else {
        setMessage(result?.ok || 'Fet.');
        router.refresh();
      }
    } finally {
      setPending(false);
    }
  }

  return (
    <span className="adm-action-group">
      <button className="adm-btn ghost small" type="button" onClick={run} disabled={pending}>
        {pending ? 'Desant…' : archived ? 'Desarxivar' : 'Arxivar'}
      </button>
      {message ? <span className="adm-action-status ok">{message}</span> : null}
    </span>
  );
}
