import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  getDemoSql,
  closeDemoSql,
  getDemoProject,
  listDemoMessages,
} from '../../../../../../tools/demos/lib/db.js';
import { StatusBadge } from '../../../_components/StatusBadge';
import { AdminIcon } from '../../../_components/Icons';
import { DemoEditForm } from './demo-edit-form';
import { MarkContacted } from './mark-contacted';
import { DemoReplyForm } from './reply-form';
import { SendDemoEmail } from './send-email';
import { CopyButton } from './copy-button';
import { renderDemoEmail, renderDemoWhatsApp } from '../../../../../../tools/demos/templates.js';
import type { DemoMessage, DemoProject } from '../types';

export const dynamic = 'force-dynamic';

function dateTime(value: string | Date | null | undefined) {
  if (!value) return '—';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('ca-ES');
}

export default async function DemoDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const numericId = Number(id);
  if (!Number.isInteger(numericId)) notFound();
  const sql = getDemoSql();
  try {
    const project = (await getDemoProject(sql, numericId)) as DemoProject | null;
    if (!project) notFound();
    const messages = (await listDemoMessages(sql, numericId)) as DemoMessage[];
    const sendEnabled = process.env.DEMO_SEND_ENABLED === 'true';
    const renderedEmail = renderDemoEmail(project);
    const renderedWhatsapp = renderDemoWhatsApp(project);
    const emailText = [project.email_subject, renderedEmail.text].filter(Boolean).join('\n\n');
    const emailContacted =
      Boolean(project.contacted_email) ||
      Boolean(project.contacted_email_at) ||
      ['contacted_email', 'replied', 'meeting', 'won'].includes(project.status);

    return (
      <>
        <p style={{ marginBottom: 16 }}>
          <Link className="adm-btn ghost small" href="/admin/demos">
            Tornar a projectes
          </Link>
        </p>
        <header className="adm-head">
          <div>
            <h1>{project.name}</h1>
            <p className="adm-sub">
              {project.city || '—'} · <span className="adm-mono">{project.folder}</span> · {project.price} € +{' '}
              {project.maintenance} €/any
            </p>
            <p className="adm-varlist">
              <span className="demo-badges">
                <StatusBadge status={project.status} />
                {project.contacted_email ? <StatusBadge status="contacted_email" /> : null}
                {project.contacted_whatsapp ? <StatusBadge status="contacted_whatsapp" /> : null}
              </span>{' '}
              <span className="adm-muted">
                Email: {dateTime(project.contacted_email_at)} · WhatsApp: {dateTime(project.contacted_whatsapp_at)} ·
                Resposta: {dateTime(project.replied_at)}
              </span>
            </p>
          </div>
          <div className="adm-head-actions demo-head-links">
            {project.local_url ? (
              <a className="adm-btn ghost small" href={project.local_url} target="_blank" rel="noreferrer">
                Web local <AdminIcon name="external" size={12} />
              </a>
            ) : null}
            {project.local_proposal_url ? (
              <a className="adm-btn ghost small" href={project.local_proposal_url} target="_blank" rel="noreferrer">
                PDF local <AdminIcon name="external" size={12} />
              </a>
            ) : null}
            {project.demo_url ? (
              <a className="adm-btn ghost small" href={project.demo_url} target="_blank" rel="noreferrer">
                Web online <AdminIcon name="external" size={12} />
              </a>
            ) : null}
            {project.proposal_url ? (
              <a className="adm-btn ghost small" href={project.proposal_url} target="_blank" rel="noreferrer">
                PDF online <AdminIcon name="external" size={12} />
              </a>
            ) : null}
          </div>
        </header>

        <div className="adm-callout">
          <AdminIcon name="alert" size={16} />
          <div>
            <strong>Enviament automàtic {sendEnabled ? 'actiu' : 'desactivat'}.</strong>{' '}
            {sendEnabled
              ? 'El botó de Resend envia el correu des del compte del estudi. Revisa el text i el destinatari abans de clicar.'
              : 'Ara mateix no s’envia cap correu. El botó “Marcar contactat” només registra l’acció i guarda el missatge a l’historial.'}{' '}
            Les respostes s’han de registrar a mà; Resend no rep els correus de resposta.
          </div>
        </div>

        <div className="demo-detail-grid">
          <section className="adm-card" aria-labelledby="demo-contact-title">
            <div className="adm-card-head">
              <div>
                <h2 id="demo-contact-title" className="adm-card-title">
                  Contacte i missatges
                </h2>
                <p className="adm-card-sub">
                  Edita el contacte, l’estat i els textos. Marca el contacte després de guardar els canvis.
                </p>
              </div>
            </div>
            <div className="adm-card-body">
              <DemoEditForm project={project} />
            </div>
          </section>

          <div className="adm-stack">
            <section className="adm-card" aria-labelledby="demo-actions-title">
              <div className="adm-card-head">
                <div>
                  <h2 id="demo-actions-title" className="adm-card-title">
                    Accions
                  </h2>
                  <p className="adm-card-sub">Registra el contacte o prepara el correu.</p>
                </div>
              </div>
              <div className="adm-card-body">
                <MarkContacted
                  id={project.id}
                  hasEmail={Boolean(project.email)}
                  hasWhatsapp={Boolean(project.whatsapp)}
                />
                <div className="demo-divider" />
                <SendDemoEmail
                  id={project.id}
                  enabled={sendEnabled}
                  hasEmail={Boolean(project.email)}
                  contacted={emailContacted}
                  email={project.email}
                  subject={project.email_subject}
                />
                <div className="demo-divider" />
                <div className="demo-copy-actions">
                  <CopyButton text={emailText} label="Copiar email" />
                  <CopyButton text={renderedWhatsapp} label="Copiar WhatsApp" />
                  {project.whatsapp ? (
                    <a
                      className="adm-btn ghost small"
                      href={`https://wa.me/${project.whatsapp.replace(/\D/g, '')}?text=${encodeURIComponent(renderedWhatsapp)}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Obrir WhatsApp <AdminIcon name="external" size={12} />
                    </a>
                  ) : null}
                  {project.email ? (
                    <a className="adm-btn ghost small" href={`mailto:${project.email}`}>
                      Obrir email <AdminIcon name="mail" size={12} />
                    </a>
                  ) : null}
                </div>
                <details className="demo-preview">
                  <summary>Previsualitzar email</summary>
                  <pre>{emailText}</pre>
                </details>
              </div>
            </section>

            <section className="adm-card" aria-labelledby="demo-reply-title">
              <div className="adm-card-head">
                <div>
                  <h2 id="demo-reply-title" className="adm-card-title">
                    Registrar resposta
                  </h2>
                  <p className="adm-card-sub">Enganxa la resposta rebuda per email o WhatsApp.</p>
                </div>
              </div>
              <div className="adm-card-body">
                <DemoReplyForm id={project.id} defaultSubject={`Re: ${project.name}`} />
              </div>
            </section>
          </div>
        </div>

        <section className="adm-card" style={{ marginTop: 20 }} aria-labelledby="demo-history-title">
          <div className="adm-card-head">
            <div>
              <h2 id="demo-history-title" className="adm-card-title">
                Historial de missatges
              </h2>
              <p className="adm-card-sub">Contactes registrats, WhatsApp i respostes.</p>
            </div>
          </div>
          <div className="adm-card-body">
            {messages.length ? (
              <div className="demo-messages">
                {messages.map((message) => (
                  <details className="demo-message" key={message.id}>
                    <summary>
                      <span>
                        {message.channel === 'whatsapp' ? 'WhatsApp' : 'Email'} ·{' '}
                        {message.direction === 'outbound' ? 'Enviat' : 'Rebut'} · {dateTime(message.created_at)}
                      </span>
                      <strong>{message.subject || 'Sense assumpte'}</strong>
                    </summary>
                    <pre>{message.body || ''}</pre>
                  </details>
                ))}
              </div>
            ) : (
              <div className="adm-empty">Encara no hi ha missatges registrats per a este projecte.</div>
            )}
          </div>
        </section>
      </>
    );
  } finally {
    await closeDemoSql(sql);
  }
}
