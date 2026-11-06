import Link from 'next/link';
import {
  getSql,
  listOutreachContacts,
  outreachCountries,
  outreachStats,
  closeSql,
} from '../../../../../tools/email-outreach/lib/db.js';
import { StatusBadge } from '../../_components/StatusBadge';
import { formatDate } from '../../_components/format';
import { OutreachForm } from './OutreachForm';
import type { OutreachContact } from './types';

export const dynamic = 'force-dynamic';

const KIND_LABEL: Record<string, string> = {
  agency: 'Agència',
  recruiter: 'Recruiter',
};

const STATUS_LABEL: Record<string, string> = {
  new: 'Nous',
  contacted: 'Contactats',
  follow_up: 'Seguiment',
  replied: 'Respostes',
  call: 'Calls',
  won: 'Guanyats',
  lost: 'Perduts',
  suppressed: 'Suprimits',
};

export default async function OutreachPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; status?: string; country?: string; kind?: string }>;
}) {
  const params = await searchParams;
  const q = String(params.q || '').trim().slice(0, 100) || null;
  const status = params.status && STATUS_LABEL[params.status] ? params.status : null;
  const country = String(params.country || '').trim().slice(0, 80) || null;
  const kind = params.kind === 'agency' || params.kind === 'recruiter' ? params.kind : null;
  const filtered = Boolean(q || status || country || kind);

  const sql = getSql();
  try {
    const [rows, stats, countries] = await Promise.all([
      listOutreachContacts(sql, { limit: 500, q, status, country, kind }),
      outreachStats(sql),
      outreachCountries(sql),
    ]);
    const contacts = rows as unknown as OutreachContact[];
    return (
      <>
        <header className="adm-head">
          <div>
            <h1>Contactes</h1>
            <p className="adm-sub">
              Agències i recruiters contactats a mà. Registra respostes, seguiments i l’estat de cada conversa.
              Els correus respecten sempre la llista de supressió.
            </p>
          </div>
        </header>

        <div className="adm-summary">
          {Object.entries(STATUS_LABEL).map(([statusKey, label]) => {
            const row = stats.find((s: { status: string; n: number }) => s.status === statusKey);
            return (
              <Link
                className={`adm-summary-item${status === statusKey ? ' is-active' : ''}`}
                key={statusKey}
                href={`/admin/outreach?status=${statusKey}`}
              >
                <strong>{row?.n ?? 0}</strong>
                <span>{label}</span>
              </Link>
            );
          })}
        </div>

        <form className="adm-filterbar" method="get">
          <input
            className="adm-input grow"
            type="search"
            name="q"
            defaultValue={q || ''}
            placeholder="Cercar empresa, email, país, notes o resposta…"
            aria-label="Cercar contactes"
          />
          <select className="adm-input" name="status" defaultValue={status || ''} aria-label="Filtrar per estat">
            <option value="">Tots els estats</option>
            {Object.entries(STATUS_LABEL).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
          <select className="adm-input" name="kind" defaultValue={kind || ''} aria-label="Filtrar per tipus">
            <option value="">Tots els tipus</option>
            <option value="agency">Agències</option>
            <option value="recruiter">Recruiters</option>
          </select>
          <select className="adm-input" name="country" defaultValue={country || ''} aria-label="Filtrar per país">
            <option value="">Tots els països</option>
            {countries.map((row: { country: string }) => (
              <option key={row.country} value={row.country}>{row.country}</option>
            ))}
          </select>
          <button className="adm-btn" type="submit">Filtrar</button>
          {filtered ? <Link className="adm-quiet-link" href="/admin/outreach">Netejar</Link> : null}
          <span className="adm-filter-count">{contacts.length} resultats</span>
        </form>

        <section className="adm-card" style={{ marginBottom: 24 }}>
          <div className="adm-card-head">
            <div>
              <h2 className="adm-card-title">Afegir agència o recruiter</h2>
              <p className="adm-card-sub">El correu s’envia des del detall del contacte, mai automàticament en afegir-lo.</p>
            </div>
          </div>
          <div className="adm-card-body">
            <OutreachForm />
          </div>
        </section>

        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead>
              <tr>
                <th>Contacte</th>
                <th>Tipus</th>
                <th>País</th>
                <th>Estat</th>
                <th>Últim contacte</th>
                <th>Seguiment</th>
                <th>Resposta</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {contacts.length === 0 ? (
                <tr>
                  <td colSpan={8}>
                    <div className="adm-empty">
                      <strong>Cap contacte amb estos filtres</strong>
                      {filtered ? 'Prova de netejar la cerca o canviar els filtres.' : 'Afegeix una agència o un recruiter per començar el seguiment.'}
                    </div>
                  </td>
                </tr>
              ) : (
                contacts.map((contact) => (
                  <tr key={contact.id}>
                    <td>
                      <Link className="adm-lead-link" href={`/admin/outreach/${contact.id}`}>
                        {contact.company}
                      </Link>
                      <div className="adm-mono adm-muted">{contact.email}</div>
                    </td>
                    <td>
                      <span className="adm-chip">{KIND_LABEL[contact.kind] || contact.kind}</span>
                    </td>
                    <td>{contact.country || '—'}</td>
                    <td>
                      <StatusBadge status={contact.status} />
                    </td>
                    <td className="adm-num">{formatDate(contact.last_contact_at || contact.sent_at)}</td>
                    <td className="adm-num">{contact.next_follow_up ? new Date(contact.next_follow_up).toLocaleDateString('ca-ES') : '—'}</td>
                    <td className="adm-muted">
                      {contact.response ? String(contact.response).slice(0, 80) : '—'}
                    </td>
                    <td>
                      <Link className="adm-btn ghost small" href={`/admin/outreach/${contact.id}`}>
                        Veure
                      </Link>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </>
    );
  } finally {
    await closeSql();
  }
}
