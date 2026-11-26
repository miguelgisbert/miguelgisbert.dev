'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { sendDemoEmailAction } from '../actions';
import { AdminIcon } from '../../../_components/Icons';

export function SendDemoEmail({
  id,
  enabled,
  hasEmail,
  contacted,
  email,
  subject,
}: {
  id: number;
  enabled: boolean;
  hasEmail: boolean;
  contacted: boolean;
  email: string | null;
  subject: string | null;
}) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState('');

  const disabled = pending || !enabled || !hasEmail || contacted;

  function openDialog() {
    setMessage('');
    dialogRef.current?.showModal();
  }

  function closeDialog() {
    if (pending) return;
    dialogRef.current?.close();
  }

  async function run() {
    setPending(true);
    setMessage('');
    try {
      const result = await sendDemoEmailAction(id);
      if (result?.error) {
        setMessage(result.error);
      } else {
        setMessage(result?.ok || 'Enviat.');
        dialogRef.current?.close();
        router.refresh();
      }
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="demo-send">
      <button className="adm-btn" type="button" onClick={openDialog} disabled={disabled}>
        {pending ? 'Enviant…' : contacted ? 'Email ja registrat' : !enabled ? 'Enviar email (desactivat)' : 'Enviar email amb Resend'}
      </button>
      {!enabled ? (
        <p className="adm-muted demo-action-note">
          Enviament desactivat. Posa <code>DEMO_SEND_ENABLED=true</code> quan ho autoritzes.
        </p>
      ) : null}
      {enabled && !hasEmail ? <p className="adm-muted demo-action-note">Este projecte no té email.</p> : null}

      <dialog
        ref={dialogRef}
        className="demo-dialog"
        aria-labelledby="demo-send-title"
        aria-describedby="demo-send-desc"
        onCancel={(event) => {
          if (pending) event.preventDefault();
          else setMessage('');
        }}
      >
        <div className="demo-dialog__inner">
          <p className="demo-dialog__kicker">
            <AdminIcon name="mail" size={14} /> Resend · enviament real
          </p>
          <h2 id="demo-send-title">Enviar este email amb Resend?</h2>
          <p id="demo-send-desc">
            El correu s’enviarà des del compte de l’estudi. Revisa el destinatari i el text abans de confirmar.
          </p>
          <dl className="demo-dialog__meta">
            <div>
              <dt>Per a</dt>
              <dd>{email || '—'}</dd>
            </div>
            <div>
              <dt>Assumpte</dt>
              <dd>{subject || 'Sense assumpte'}</dd>
            </div>
          </dl>
          {message ? <div className="adm-error">{message}</div> : null}
          <div className="demo-dialog__actions">
            <button className="adm-btn ghost" type="button" onClick={closeDialog} disabled={pending}>
              Cancel·lar
            </button>
            <button className="adm-btn" type="button" onClick={run} disabled={pending}>
              {pending ? 'Enviant…' : 'Enviar amb Resend'}
            </button>
          </div>
        </div>
      </dialog>
    </div>
  );
}
