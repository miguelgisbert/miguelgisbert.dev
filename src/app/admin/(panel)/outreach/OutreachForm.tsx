'use client';

import { useActionState } from 'react';
import { AdminSelect } from '../../_components/AdminSelect';
import { addOutreachContactAction } from './actions';

const KINDS = [
  { value: 'agency', label: 'Agència' },
  { value: 'recruiter', label: 'Recruiter' },
];

const LANGS = [
  { value: 'en', label: 'Anglès' },
  { value: 'es', label: 'Castellà' },
];

export function OutreachForm() {
  const [state, formAction, pending] = useActionState(addOutreachContactAction, null);
  return (
    <>
      {state?.error ? <div className="adm-error">{state.error}</div> : null}
      {state?.ok ? <div className="adm-ok">{state.ok}</div> : null}
      <form action={formAction} className="adm-form">
        <label className="adm-field grow">
          Empresa *
          <input className="adm-input" name="company" required placeholder="Kyan" />
        </label>
        <label className="adm-field grow">
          Email *
          <input className="adm-input" name="email" type="email" required placeholder="hello@kyan.com" />
        </label>
        <div className="adm-field">
          <label htmlFor="outreach-kind">Tipus</label>
          <AdminSelect id="outreach-kind" name="kind" label="Tipus" defaultValue="agency" options={KINDS} />
        </div>
        <div className="adm-field">
          <label htmlFor="outreach-lang">Idioma</label>
          <AdminSelect id="outreach-lang" name="lang" label="Idioma" defaultValue="en" options={LANGS} />
        </div>
        <label className="adm-field">
          Persona
          <input className="adm-input" name="contactName" placeholder="Nom del contacte" />
        </label>
        <label className="adm-field">
          País
          <input className="adm-input" name="country" placeholder="UK, Spain, Germany…" />
        </label>
        <label className="adm-field grow">
          Web
          <input className="adm-input" name="website" placeholder="https://kyan.com" />
        </label>
        <label className="adm-field grow">
          Notes
          <input className="adm-input" name="notes" placeholder="Com l’has trobat, context…" />
        </label>
        <button className="adm-btn" type="submit" disabled={pending}>
          {pending ? 'Afegint…' : 'Afegir contacte'}
        </button>
      </form>
    </>
  );
}
