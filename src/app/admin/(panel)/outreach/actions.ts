'use server';

import { revalidatePath } from 'next/cache';
import { isAdmin } from '@/lib/adminAuth';
import {
  getSql,
  closeSql,
  insertOutreachContact,
  getOutreachContact,
  updateOutreachContact,
  markOutreachSent,
  addOutreachMessage,
  deleteOutreachContact,
  isSuppressed,
  hasSentEmail,
} from '../../../../../tools/email-outreach/lib/db.js';
import { buildOutreachEmail } from '../../../../../tools/email-outreach/lib/agencyEmail.js';
import { sendEmail } from '../../../../../tools/email-outreach/lib/send.js';
import { unsubscribeToken } from '../../../../../tools/email-outreach/lib/sign.js';

const SITE = process.env.PUBLIC_SITE_URL || 'https://miguelgisbert.dev';

async function guard() {
  if (!(await isAdmin())) throw new Error('No autoritzat.');
}

function domainOf(email: string) {
  return String(email || '').split('@')[1]?.toLowerCase() || null;
}

export async function addOutreachContactAction(_prev: { error?: string; ok?: string } | null, formData: FormData) {
  await guard();
  const company = String(formData.get('company') || '').trim();
  const email = String(formData.get('email') || '').trim().toLowerCase();
  if (!company || !email || !email.includes('@')) return { error: 'Cal empresa i email vàlid.' };
  const sql = getSql();
  try {
    if (await isSuppressed(sql, email, domainOf(email))) {
      return { error: `${email} està a la llista de supressió; no s'ha afegit.` };
    }
    const row = await insertOutreachContact(sql, {
      kind: String(formData.get('kind') || 'agency'),
      company,
      contactName: String(formData.get('contactName') || '').trim(),
      email,
      domain: domainOf(email),
      website: String(formData.get('website') || '').trim(),
      country: String(formData.get('country') || '').trim(),
      lang: String(formData.get('lang') || 'en'),
      notes: String(formData.get('notes') || '').trim(),
    });
    if (!row) return { error: `${email} ja existeix a la llista.` };
    revalidatePath('/admin/outreach');
    revalidatePath('/admin');
    return { ok: `Afegit ${company}.` };
  } catch (e) {
    return { error: e instanceof Error ? e.message : String(e) };
  } finally {
    await closeSql();
  }
}

export async function updateOutreachContactAction(id: number, _prev: { error?: string; ok?: string } | null, formData: FormData) {
  await guard();
  const email = String(formData.get('email') || '').trim().toLowerCase();
  if (!email.includes('@')) return { error: 'Email no vàlid.' };
  const sql = getSql();
  try {
    const contact = await getOutreachContact(sql, id);
    if (!contact) return { error: 'Contacte no trobat.' };
    const suppressed = await isSuppressed(sql, email, domainOf(email));
    const status = suppressed ? 'suppressed' : String(formData.get('status') || 'new');
    await updateOutreachContact(sql, id, {
      kind: String(formData.get('kind') || contact.kind),
      company: String(formData.get('company') || '').trim(),
      contactName: String(formData.get('contactName') || '').trim(),
      email,
      domain: domainOf(email),
      website: String(formData.get('website') || '').trim(),
      country: String(formData.get('country') || '').trim(),
      lang: String(formData.get('lang') || 'en'),
      status,
      notes: String(formData.get('notes') || '').trim(),
      response: String(formData.get('response') || '').trim(),
      nextFollowUp: String(formData.get('nextFollowUp') || '').trim() || null,
    });
    revalidatePath('/admin/outreach');
    revalidatePath(`/admin/outreach/${id}`);
    return { ok: suppressed ? 'Desat. Email suprimit: no s’enviarà.' : 'Desat.' };
  } catch (e) {
    return { error: e instanceof Error ? e.message : String(e) };
  } finally {
    await closeSql();
  }
}

export async function updateOutreachContactFormAction(_prev: { error?: string; ok?: string } | null, formData: FormData) {
  const id = Number(formData.get('id'));
  return updateOutreachContactAction(id, _prev, formData);
}

export async function addOutreachResponseAction(id: number, _prev: { error?: string; ok?: string } | null, formData: FormData) {
  await guard();
  const subject = String(formData.get('subject') || '').trim() || null;
  const body = String(formData.get('body') || '').trim();
  if (!body) return { error: 'Escriu el contingut de la resposta.' };
  const sql = getSql();
  try {
    const contact = await getOutreachContact(sql, id);
    if (!contact) return { error: 'Contacte no trobat.' };
    await addOutreachMessage(sql, { contactId: id, direction: 'inbound', subject, body });
    await sql`
      UPDATE outreach_contacts
      SET status = 'replied', response = ${body}, last_contact_at = now(), updated_at = now()
      WHERE id = ${id}
    `;
    revalidatePath('/admin/outreach');
    revalidatePath(`/admin/outreach/${id}`);
    return { ok: 'Resposta registrada.' };
  } catch (e) {
    return { error: e instanceof Error ? e.message : String(e) };
  } finally {
    await closeSql();
  }
}

export async function sendOutreachContactAction(id: number) {
  await guard();
  const sql = getSql();
  try {
    const contact = await getOutreachContact(sql, id);
    if (!contact) return { error: 'Contacte no trobat.' };
    if (contact.sent_at) return { error: 'Ja s’ha enviat un correu a este contacte.' };
    if (contact.status === 'suppressed') return { error: 'Este contacte està suprimit.' };
    if (await isSuppressed(sql, contact.email, contact.domain)) {
      await sql`UPDATE outreach_contacts SET status = 'suppressed', updated_at = now() WHERE id = ${id}`;
      revalidatePath('/admin/outreach');
      revalidatePath(`/admin/outreach/${id}`);
      return { error: 'L’adreça o el domini està a la llista de supressió.' };
    }
    if (await hasSentEmail(sql, contact.email)) {
      return { error: 'Esta adreça ja té un enviament registrat.' };
    }
    const unsubscribeUrl = `${SITE}/api/unsubscribe?token=${unsubscribeToken(contact.email)}`;
    const mail = buildOutreachEmail({
      company: contact.company,
      lang: contact.lang,
      country: contact.country,
      kind: contact.kind,
      unsubscribeUrl,
    });
    const resendId = await sendEmail(sql, {
      to: contact.email,
      subject: mail.subject,
      text: mail.text,
      html: mail.html,
      unsubscribeUrl,
      idempotencyKey: `outreach-contact-${id}`,
      tags: [
        { name: 'campaign', value: contact.kind === 'recruiter' ? 'recruiter-outreach' : 'agency-outreach' },
      ],
    });
    await markOutreachSent(sql, id, {
      resendId,
      email: contact.email,
      domain: contact.domain,
      subject: mail.subject,
    });
    await addOutreachMessage(sql, {
      contactId: id,
      direction: 'outbound',
      subject: mail.subject,
      body: mail.text,
      bodyHtml: mail.html,
      resendId,
    });
    revalidatePath('/admin/outreach');
    revalidatePath(`/admin/outreach/${id}`);
    return { ok: `Enviat a ${contact.email}.` };
  } catch (e) {
    return { error: e instanceof Error ? e.message : String(e) };
  } finally {
    await closeSql();
  }
}

export async function deleteOutreachContactAction(id: number) {
  await guard();
  const sql = getSql();
  try {
    await deleteOutreachContact(sql, id);
    revalidatePath('/admin/outreach');
    revalidatePath('/admin');
  } finally {
    await closeSql();
  }
}
