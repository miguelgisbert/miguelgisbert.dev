'use client';

import { useActionState } from 'react';
import { AdminSelect } from '../../../_components/AdminSelect';
import { updateOutreachContactFormAction } from '../actions';
import type { OutreachContact } from '../types';

const KINDS = [
  { value: 'agency', label: 'Agència' },
  { value: 'recruiter', label: 'Recruiter' },
];

const STATUSES = [
  { value: 'new', label: 'Nou' },
  { value: 'contacted', label: 'Contactat' },
  { value: 'follow_up', label: 'Seguiment' },
  { value: 'replied', label: 'Ha respost' },
  { value: 'call', label: 'Call' },
  { value: 'won', label: 'Guanyat' },
  { value: 'lost', label: 'Perdut' },
  { value: 'suppressed', label: 'Suprimit' },
];

const LANGS = [
  { value: 'en', label: 'Anglès' },
  { value: 'es', label: 'Castellà' },
];

function dateValue(value: string | Date | null) {
  if (!value) return '';
  const d = value instanceof Date ? value : new Date(value);
  return Number.isNaN(d.getTime()) ? '' : d.toISOString().slice(0, 10);
}

export function OutreachEditForm({ contact }: { contact: OutreachContact }) {
  const [state, formAction, pending] = useActionState(updateOutreachContactFormAction, null);
  return (
    <>
      {state?.error ? <div className="adm-error">{state.error}</div> : null}
      {state?.ok ? <div className="adm-ok">{state.ok}</div> : null}
      <form action={formAction} className="adm-form">
        <input type="hidden" name="id" value={contact.id} />
        <label className="adm-field grow">
          Empresa
          <input className="adm-input" name="company" defaultValue={contact.company} required />
        </label>
        <label className="adm-field grow">
          Email
          <input className="adm-input" name="email" type="email" defaultValue={contact.email} required />
        </label>
        <div className="adm-field">
          <label htmlFor="outreach-edit-kind">Tipus</label>
          <AdminSelect id="outreach-edit-kind" name="kind" label="Tipus" defaultValue={contact.kind} options={KINDS} />
        </div>
        <div className="adm-field">
          <label htmlFor="outreach-edit-lang">Idioma</label>
          <AdminSelect id="outreach-edit-lang" name="lang" label="Idioma" defaultValue={contact.lang} options={LANGS} />
        </div>
        <div className="adm-field">
          <label htmlFor="outreach-edit-status">Estat</label>
          <AdminSelect
            id="outreach-edit-status"
            name="status"
            label="Estat"
            defaultValue={contact.status}
            options={STATUSES}
          />
        </div>
        <label className="adm-field">
          Seguiment
          <input className="adm-input" name="nextFollowUp" type="date" defaultValue={dateValue(contact.next_follow_up)} />
        </label>
        <label className="adm-field">
          Persona
          <input className="adm-input" name="contactName" defaultValue={contact.contact_name || ''} />
        </label>
        <label className="adm-field">
          País
          <input className="adm-input" name="country" defaultValue={contact.country || ''} />
        </label>
        <label className="adm-field grow">
          Web
          <input className="adm-input" name="website" defaultValue={contact.website || ''} />
        </label>
        <label className="adm-field grow">
          Notes
          <textarea className="adm-input" name="notes" rows={3} defaultValue={contact.notes || ''} />
        </label>
        <label className="adm-field grow">
          Resposta
          <textarea className="adm-input" name="response" rows={4} defaultValue={contact.response || ''} />
        </label>
        <button className="adm-btn" type="submit" disabled={pending}>
          {pending ? 'Desant…' : 'Desar contacte'}
        </button>
      </form>
    </>
  );
}
