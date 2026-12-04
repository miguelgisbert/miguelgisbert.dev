'use server';

import { revalidatePath } from 'next/cache';
import { spawn } from 'node:child_process';
import { join } from 'node:path';
import { isAdmin } from '@/lib/adminAuth';
import {
  getDemoSql,
  closeDemoSql,
  getDemoProject,
  updateDemoProject,
  markDemoContacted,
  markDemoReplied,
  addDemoMessage,
  archiveDemoProject,
} from '../../../../../tools/demos/lib/db.js';
import { sendEmail } from '../../../../../tools/email-outreach/lib/send.js';
import { renderDemoEmail, renderDemoWhatsApp } from '../../../../../tools/demos/templates.js';
import type { ActionResult, DemoProject } from './types';

async function guard() {
  if (!(await isAdmin())) throw new Error('No autoritzat.');
}

function revalidateDemo(id?: number) {
  revalidatePath('/admin/demos');
  revalidatePath('/admin');
  if (id) revalidatePath(`/admin/demos/${id}`);
}

const proposalSyncQueue = new Map<string, { running: boolean; pending: boolean }>();

function scheduleProposalSync(slug: string) {
  if (process.env.NODE_ENV === 'production') return false;
  const state = proposalSyncQueue.get(slug) ?? { running: false, pending: false };
  if (state.running) {
    state.pending = true;
    proposalSyncQueue.set(slug, state);
    return true;
  }
  state.running = true;
  proposalSyncQueue.set(slug, state);
  const script = join(process.cwd(), 'tools', 'demos', 'update-proposal.js');
  const child = spawn(process.execPath, [script, slug], {
    cwd: process.cwd(),
    detached: true,
    stdio: 'ignore',
  });
  child.on('exit', () => {
    state.running = false;
    if (state.pending) {
      state.pending = false;
      scheduleProposalSync(slug);
    }
  });
  child.unref();
  return true;
}

export async function updateDemoProjectFormAction(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  await guard();
  const id = Number(formData.get('id'));
  if (!Number.isInteger(id)) return { error: 'Projecte no vàlid.' };
  const email = String(formData.get('email') || '').trim();
  if (email && !email.includes('@')) return { error: 'Email no vàlid.' };
  const sql = getDemoSql();
  const contactedEmail = formData.get('contactedEmail') === 'on';
  const contactedWhatsapp = formData.get('contactedWhatsapp') === 'on';
  let status = String(formData.get('status') || 'new');
  if ((contactedEmail || contactedWhatsapp) && status === 'new') status = 'contacted';
  const price = Number(formData.get('price') || 480);
  const maintenance = Number(formData.get('maintenance') || 58);
  try {
    const before = (await getDemoProject(sql, id)) as DemoProject | null;
    const row = await updateDemoProject(sql, id, {
      email: email || null,
      whatsapp: String(formData.get('whatsapp') || '').trim() || null,
      contactName: String(formData.get('contactName') || '').trim() || null,
      status,
      contactedEmail,
      contactedWhatsapp,
      notes: String(formData.get('notes') || '').trim() || null,
      emailSubject: String(formData.get('emailSubject') || '').trim() || null,
      emailBody: String(formData.get('emailBody') || '').trim() || null,
      whatsappBody: String(formData.get('whatsappBody') || '').trim() || null,
      replyText: String(formData.get('replyText') || '').trim() || null,
      price,
      maintenance,
    });
    if (!row) return { error: 'Projecte no trobat.' };
    const priceChanged =
      Boolean(before) && (Number(before?.price) !== price || Number(before?.maintenance) !== maintenance);
    const scheduled = priceChanged && before ? scheduleProposalSync(before.slug) : false;
    revalidateDemo(id);
    return { ok: scheduled ? 'Projecte desat. Regenerant i desplegant el PDF…' : 'Projecte desat.' };
  } catch (e) {
    return { error: e instanceof Error ? e.message : String(e) };
  } finally {
    await closeDemoSql(sql);
  }
}

export async function markDemoContactedAction(id: number, channel: 'email' | 'whatsapp'): Promise<ActionResult> {
  await guard();
  const sql = getDemoSql();
  try {
    const project = (await getDemoProject(sql, id)) as DemoProject | null;
    if (!project) return { error: 'Projecte no trobat.' };
    if (channel === 'email' && !project.email) return { error: 'Este projecte no té email.' };
    if (channel === 'whatsapp' && !project.whatsapp) return { error: 'Este projecte no té WhatsApp.' };
    await markDemoContacted(sql, id, channel);
    await addDemoMessage(sql, {
      projectId: id,
      channel,
      direction: 'outbound',
      subject: channel === 'email' ? project.email_subject : null,
      body: channel === 'email' ? renderDemoEmail(project).text : renderDemoWhatsApp(project),
    });
    revalidateDemo(id);
    return { ok: channel === 'email' ? 'Contacte per email registrat.' : 'Contacte per WhatsApp registrat.' };
  } catch (e) {
    return { error: e instanceof Error ? e.message : String(e) };
  } finally {
    await closeDemoSql(sql);
  }
}

export async function addDemoReplyFormAction(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  await guard();
  const id = Number(formData.get('id'));
  const channel = String(formData.get('channel') || 'email');
  const subject = String(formData.get('subject') || '').trim() || null;
  const body = String(formData.get('body') || '').trim();
  if (!Number.isInteger(id)) return { error: 'Projecte no vàlid.' };
  if (!body) return { error: 'Escriu el contingut de la resposta.' };
  const sql = getDemoSql();
  try {
    const row = await markDemoReplied(sql, id, { channel, subject, body });
    if (!row) return { error: 'Projecte no trobat.' };
    revalidateDemo(id);
    return { ok: 'Resposta registrada.' };
  } catch (e) {
    return { error: e instanceof Error ? e.message : String(e) };
  } finally {
    await closeDemoSql(sql);
  }
}

export async function archiveDemoAction(id: number, archived: boolean): Promise<ActionResult> {
  await guard();
  const sql = getDemoSql();
  try {
    const row = await archiveDemoProject(sql, id, archived);
    if (!row) return { error: 'Projecte no trobat.' };
    revalidateDemo(id);
    return { ok: archived ? 'Projecte arxivat.' : 'Projecte desarxivat.' };
  } catch (e) {
    return { error: e instanceof Error ? e.message : String(e) };
  } finally {
    await closeDemoSql(sql);
  }
}

export async function sendDemoEmailAction(id: number): Promise<ActionResult> {
  await guard();
  if (process.env.DEMO_SEND_ENABLED !== 'true') {
    return { error: 'Enviament desactivat. Posa DEMO_SEND_ENABLED=true quan ho autoritzes.' };
  }
  const sql = getDemoSql();
  try {
    const project = (await getDemoProject(sql, id)) as DemoProject | null;
    if (!project) return { error: 'Projecte no trobat.' };
    if (!project.email) return { error: 'Este projecte no té email.' };
    const already =
      Boolean(project.contacted_email) ||
      Boolean(project.contacted_email_at) ||
      ['contacted_email', 'replied', 'meeting', 'won'].includes(project.status);
    if (already) return { error: 'Ja hi ha un contacte per email registrat; fes seguiment manual.' };
    if (!project.email_subject || !project.email_body) return { error: 'Falten l’assumpte o el cos de l’email.' };
    const rendered = renderDemoEmail(project);
    const resendId = await sendEmail(sql, {
      to: project.email,
      subject: project.email_subject,
      text: rendered.text,
      html: rendered.html,
      attachCv: false,
      tags: [{ name: 'campaign', value: 'demo-outreach' }],
      idempotencyKey: `demo-project-${id}`,
    });
    await markDemoContacted(sql, id, 'email');
    await addDemoMessage(sql, {
      projectId: id,
      channel: 'email',
      direction: 'outbound',
      subject: project.email_subject,
      body: rendered.text,
    });
    revalidateDemo(id);
    return { ok: `Enviat a ${project.email}${resendId ? ` · Resend ${resendId}` : ''}.` };
  } catch (e) {
    return { error: e instanceof Error ? e.message : String(e) };
  } finally {
    await closeDemoSql(sql);
  }
}
