'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AdminSelect } from '../../../_components/AdminSelect';
import { AdminIcon } from '../../../_components/Icons';
import { updateDemoProjectFormAction } from '../actions';
import type { DemoProject } from '../types';

const STATUSES = [
  { value: 'new', label: 'Nou' },
  { value: 'contacted', label: 'Contactat' },
  { value: 'replied', label: 'Ha respost' },
  { value: 'meeting', label: 'Reunió' },
  { value: 'won', label: 'Guanyat' },
  { value: 'lost', label: 'Rebutjat' },
  { value: 'paused', label: 'Pausat' },
];

type SaveState = 'idle' | 'saving' | 'saved' | 'error';

export function DemoEditForm({ project }: { project: DemoProject }) {
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const savingRef = useRef(false);
  const queuedRef = useRef(false);
  const [saveState, setSaveState] = useState<SaveState>('idle');
  const [message, setMessage] = useState('');
  const emailCheckboxRef = useRef<HTMLInputElement>(null);
  const whatsappCheckboxRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  useEffect(() => {
    if (emailCheckboxRef.current) emailCheckboxRef.current.checked = project.contacted_email;
    if (whatsappCheckboxRef.current) whatsappCheckboxRef.current.checked = project.contacted_whatsapp;
  }, [project.contacted_email, project.contacted_whatsapp]);

  useEffect(() => {
    if (saveState === 'idle' || saveState === 'saving') return;
    const delay = saveState === 'error' ? 12000 : 9000;
    const timer = setTimeout(() => {
      setSaveState('idle');
      setMessage('');
    }, delay);
    return () => clearTimeout(timer);
  }, [saveState, message]);

  async function save() {
    const form = formRef.current;
    if (!form) return;
    if (savingRef.current) {
      queuedRef.current = true;
      return;
    }
    savingRef.current = true;
    setSaveState('saving');
    setMessage('Desant…');
    try {
      const result = await updateDemoProjectFormAction(null, new FormData(form));
      if (result?.error) {
        setSaveState('error');
        setMessage(result.error);
      } else {
        setSaveState('saved');
        setMessage(result?.ok || 'Desat.');
        router.refresh();
      }
    } catch (e) {
      setSaveState('error');
      setMessage(e instanceof Error ? e.message : String(e));
    } finally {
      savingRef.current = false;
      if (queuedRef.current) {
        queuedRef.current = false;
        scheduleSave(0);
      }
    }
  }

  function scheduleSave(delay = 650) {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      void save();
    }, delay);
  }

  return (
    <>
      {saveState !== 'idle' ? (
        <div className={`demo-toast is-${saveState}`} role="status" aria-live="polite">
          <AdminIcon name={saveState === 'saving' ? 'clock' : saveState === 'error' ? 'alert' : 'check'} size={16} />
          <span>{message}</span>
        </div>
      ) : null}
      <form
      ref={formRef}
      className="adm-form demo-form"
      onInput={() => scheduleSave()}
      onChange={() => scheduleSave()}
      onSubmit={(event) => {
        event.preventDefault();
        scheduleSave(0);
      }}
    >
      <input type="hidden" name="id" value={project.id} />
      <input type="hidden" name="replyText" value={project.reply_text || ''} />
      <div className="demo-form-grid">
        <label className="adm-field">
          Email
          <input className="adm-input" name="email" type="email" defaultValue={project.email || ''} />
        </label>
        <label className="adm-field">
          WhatsApp
          <input className="adm-input" name="whatsapp" defaultValue={project.whatsapp || ''} />
        </label>
        <label className="adm-field">
          Persona de contacte
          <input className="adm-input" name="contactName" defaultValue={project.contact_name || ''} />
        </label>
        <div className="adm-field">
          <label htmlFor="demo-status">Estat</label>
          <AdminSelect
            id="demo-status"
            name="status"
            label="Estat"
            defaultValue={project.status}
            options={STATUSES}
            onChange={() => scheduleSave(350)}
          />
        </div>
        <label className="adm-field">
          Preu disseny
          <input className="adm-input" name="price" type="number" min="0" step="1" defaultValue={project.price} />
        </label>
        <label className="adm-field">
          Manteniment / any
          <input className="adm-input" name="maintenance" type="number" min="0" step="1" defaultValue={project.maintenance} />
        </label>
      </div>
      <div className="demo-channels">
        <label className="demo-check">
          <input
            ref={emailCheckboxRef}
            type="checkbox"
            name="contactedEmail"
            defaultChecked={project.contacted_email}
          />
          Email enviat
        </label>
        <label className="demo-check">
          <input
            ref={whatsappCheckboxRef}
            type="checkbox"
            name="contactedWhatsapp"
            defaultChecked={project.contacted_whatsapp}
          />
          WhatsApp enviat
        </label>
        <span className="adm-muted">Els dos canals són independents; pots tindre’ls tots dos.</span>
      </div>
      <label className="adm-field grow">
        Notes internes
        <textarea
          className="adm-input demo-area demo-area-sm"
          name="notes"
          rows={3}
          defaultValue={project.notes || ''}
        />
      </label>
      <label className="adm-field grow">
        Assumpte de l’email
        <input className="adm-input" name="emailSubject" defaultValue={project.email_subject || ''} />
      </label>
      <label className="adm-field grow">
        Cos de l’email
        <textarea
          className="adm-input demo-area"
          name="emailBody"
          rows={12}
          defaultValue={project.email_body || ''}
        />
      </label>
      <p className="adm-muted demo-template-note">
        Placeholders: <code>{'{name}'}</code>, <code>{'{demoUrl}'}</code>, <code>{'{proposalUrl}'}</code>,{' '}
        <code>{'{price}'}</code>, <code>{'{maintenance}'}</code>. La signatura s’afig automàticament en enviar.
      </p>
      <label className="adm-field grow">
        Missatge de WhatsApp
        <textarea
          className="adm-input demo-area demo-area-sm"
          name="whatsappBody"
          rows={6}
          defaultValue={project.whatsapp_body || ''}
        />
      </label>
      </form>
    </>
  );
}
