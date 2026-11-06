import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getSql, getOutreachContact, listOutreachMessages, closeSql } from '../../../../../../tools/email-outreach/lib/db.js';
import { StatusBadge } from '../../../_components/StatusBadge';
import { OutreachEditForm } from './OutreachEditForm';
import { SendOutreachButton } from './SendOutreachButton';
import { DeleteOutreachButton } from './DeleteOutreachButton';
import { ResponseForm } from './ResponseForm';
import type { OutreachContact } from '../types';

export const dynamic = 'force-dynamic';

export default async function OutreachDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const numericId = Number(id);
  if (!Number.isInteger(numericId)) notFound();
  const sql = getSql();
  try {
    const contact = (await getOutreachContact(sql, numericId)) as OutreachContact | null;
    if (!contact) notFound();
    const messages = await listOutreachMessages(sql, numericId);
    const sent = Boolean(contact.sent_at);
    return (
      <>
        <p style={{ marginBottom: 16 }}>
          <Link className="adm-btn ghost small" href="/admin/outreach">
            Tornar a contactes
          </Link>
        </p>
        <header className="adm-head">
          <div>
            <h1>{contact.company}</h1>
            <p className="adm-sub">
              {contact.kind === 'recruiter' ? 'Recruiter' : 'Agència'} · {contact.email}
              {contact.website ? (
                <>
                  {' · '}
                  <a href={contact.website} target="_blank" rel="noreferrer">
                    {contact.website}
                  </a>
                </>
              ) : null}
            </p>
            <p className="adm-varlist">
              <StatusBadge status={contact.status} />{' '}
              {contact.sent_at ? `Enviat el ${new Date(contact.sent_at).toLocaleString('ca-ES')}` : 'Encara no enviat'}
              {contact.resend_id ? ` · Resend ${contact.resend_id}` : ''}
            </p>
          </div>
          <div className="adm-head-actions">
            {sent ? null : (
              <SendOutreachButton id={contact.id} disabled={contact.status === 'suppressed'} sent={sent} />
            )}
            <DeleteOutreachButton id={contact.id} />
          </div>
        </header>

        {contact.status === 'suppressed' ? (
          <div className="adm-callout" style={{ marginBottom: 24 }}>
            <p>
              <strong>Contacte suprimit.</strong> No s’enviarà cap correu a esta adreça ni al seu domini.
            </p>
          </div>
        ) : null}

        <section className="adm-card" style={{ marginBottom: 24 }}>
          <div className="adm-card-head">
            <div>
              <h2 className="adm-card-title">Emails i respostes</h2>
              <p className="adm-card-sub">Historial de correus enviats i respostes rebudes.</p>
            </div>
          </div>
          <div className="adm-card-body">
            {messages.length === 0 ? (
              <div className="adm-empty">Encara no hi ha missatges.</div>
            ) : (
              <div className="adm-list">
                {messages.map((message: Record<string, unknown>) => {
                  const outbound = message.direction === 'outbound';
                  const scheduledAt = message.scheduled_at ? new Date(String(message.scheduled_at)) : null;
                  const isScheduled = Boolean(scheduledAt && scheduledAt.getTime() > Date.now());
                  return (
                    <div className="adm-list-row" key={String(message.id)} style={{ display: 'block' }}>
                      <div className="adm-list-main">
                        <span className="adm-list-title">
                          {outbound ? (isScheduled ? 'Programat' : 'Enviat') : 'Resposta rebuda'} · {String(message.subject || 'Sense assumpte')}
                        </span>
                        <span className="adm-list-meta">
                          {isScheduled && scheduledAt
                            ? `Per a ${scheduledAt.toLocaleString('ca-ES')}`
                            : message.created_at
                              ? new Date(String(message.created_at)).toLocaleString('ca-ES')
                              : ''}
                        </span>
                      </div>
                      {message.body ? (
                        <details style={{ marginTop: 10 }}>
                          <summary style={{ cursor: 'pointer', color: '#8a8a8a', fontSize: 12 }}>
                            {outbound ? 'Veure email enviat' : 'Veure resposta'}
                          </summary>
                          <pre style={{ whiteSpace: 'pre-wrap', fontSize: 13, lineHeight: 1.55, marginTop: 10 }}>
                            {String(message.body)}
                          </pre>
                        </details>
                      ) : (
                        <p className="adm-muted" style={{ fontSize: 12, marginTop: 8 }}>
                          Cos no desat (enviament anterior al panell).
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
            <div style={{ borderTop: '1px solid #262626', marginTop: 20, paddingTop: 20 }}>
              <h3 className="adm-card-title" style={{ fontSize: 15, marginBottom: 10 }}>Registrar una resposta rebuda</h3>
              <ResponseForm id={contact.id} defaultSubject={`Re: ${contact.company}`} />
            </div>
          </div>
        </section>

        <section className="adm-card">
          <div className="adm-card-head">
            <div>
              <h2 className="adm-card-title">Seguiment</h2>
              <p className="adm-card-sub">Registra l’estat i la propera data de seguiment.</p>
            </div>
          </div>
          <div className="adm-card-body">
            <OutreachEditForm contact={contact} />
          </div>
        </section>
      </>
    );
  } finally {
    await closeSql();
  }
}
