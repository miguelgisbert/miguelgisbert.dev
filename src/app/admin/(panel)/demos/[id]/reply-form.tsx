'use client';

import { useActionState } from 'react';
import { AdminSelect } from '../../../_components/AdminSelect';
import { addDemoReplyFormAction } from '../actions';

const CHANNELS = [
  { value: 'email', label: 'Email' },
  { value: 'whatsapp', label: 'WhatsApp' },
];

export function DemoReplyForm({ id, defaultSubject }: { id: number; defaultSubject: string }) {
  const [state, action, pending] = useActionState(addDemoReplyFormAction, null);
  return (
    <>
      {state?.error ? <div className="adm-error">{state.error}</div> : null}
      {state?.ok ? <div className="adm-ok">{state.ok}</div> : null}
      <form action={action} className="adm-form">
        <input type="hidden" name="id" value={id} />
        <div className="adm-field">
          <label htmlFor="demo-reply-channel">Canal</label>
          <AdminSelect id="demo-reply-channel" name="channel" label="Canal" defaultValue="email" options={CHANNELS} />
        </div>
        <label className="adm-field grow">
          Assumpte
          <input className="adm-input" name="subject" defaultValue={defaultSubject} />
        </label>
        <label className="adm-field grow">
          Resposta rebuda
          <textarea
            className="adm-input demo-area demo-area-sm"
            name="body"
            rows={5}
            required
            placeholder="Enganxa ací la resposta…"
          />
        </label>
        <button className="adm-btn" type="submit" disabled={pending}>
          {pending ? 'Registrant…' : 'Registrar resposta'}
        </button>
      </form>
    </>
  );
}
