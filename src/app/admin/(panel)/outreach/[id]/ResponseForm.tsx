'use client';

import { useActionState } from 'react';
import { addOutreachResponseAction } from '../actions';

export function ResponseForm({ id, defaultSubject }: { id: number; defaultSubject: string }) {
  const [state, formAction, pending] = useActionState(addOutreachResponseAction.bind(null, id), null);
  return (
    <>
      {state?.error ? <div className="adm-error">{state.error}</div> : null}
      {state?.ok ? <div className="adm-ok">{state.ok}</div> : null}
      <form action={formAction} className="adm-form">
        <label className="adm-field grow">
          Assumpte
          <input className="adm-input" name="subject" defaultValue={defaultSubject} />
        </label>
        <label className="adm-field grow">
          Resposta rebuda
          <textarea className="adm-input" name="body" rows={6} required placeholder="Enganxa ací la resposta…" />
        </label>
        <button className="adm-btn" type="submit" disabled={pending}>
          {pending ? 'Registrant…' : 'Registrar resposta'}
        </button>
      </form>
    </>
  );
}
