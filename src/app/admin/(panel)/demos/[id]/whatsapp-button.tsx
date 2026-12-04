'use client';

import { useState } from 'react';
import { AdminIcon } from '../../../_components/Icons';

export function WhatsAppButton({ phone, text }: { phone: string; text: string }) {
  const [message, setMessage] = useState('');
  const digits = phone.replace(/\D/g, '');

  async function open() {
    if (!digits) return;
    // Obrim el xat sense text: el text preomplert per URL pot corrompre els emojis
    // en l'app d'escriptori de WhatsApp. Copiem el missatge perquè es puga enganxar.
    window.open(`https://wa.me/${digits}`, '_blank', 'noopener');
    try {
      await navigator.clipboard.writeText(text);
      setMessage('Missatge copiat. Enganxa’l al xat de WhatsApp.');
    } catch {
      setMessage('No s’ha pogut copiar automàticament; usa “Copiar WhatsApp”.');
    }
  }

  return (
    <span className="adm-action-group">
      <button className="adm-btn ghost small" type="button" onClick={open} disabled={!digits}>
        Obrir WhatsApp <AdminIcon name="external" size={12} />
      </button>
      {message ? <span className="adm-action-status ok">{message}</span> : null}
    </span>
  );
}
