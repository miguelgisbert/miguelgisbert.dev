import Link from 'next/link';
import { getDemoSql, closeDemoSql, listDemoProjects, demoStats } from '../../../../../tools/demos/lib/db.js';
import { StatusBadge } from '../../_components/StatusBadge';
import { formatDate } from '../../_components/format';
import { AdminIcon } from '../../_components/Icons';
import type { DemoProject } from './types';
import { ArchiveDemoButton } from './[id]/archive-button';

export const dynamic = 'force-dynamic';

const FILTERS = [
  { value: '', label: 'Tots' },
  { value: 'new', label: 'Nous' },
  { value: 'contacted_email', label: 'Email' },
  { value: 'contacted_whatsapp', label: 'WhatsApp' },
  { value: 'replied', label: 'Respostos' },
  { value: 'won', label: 'Guanyats' },
  { value: 'rejected', label: 'Rebutjats' },
  { value: 'archived', label: 'Arxivats' },
];

function waLink(phone: string | null) {
  if (!phone) return null;
  const digits = phone.replace(/\D/g, '');
  return digits ? `https://wa.me/${digits}` : null;
}

function lastContact(project: DemoProject) {
  const values = [project.contacted_email_at, project.contacted_whatsapp_at, project.replied_at, project.updated_at]
    .filter(Boolean)
    .map((value) => new Date(value as string | Date).getTime())
    .filter((value) => !Number.isNaN(value));
  if (!values.length) return null;
  return new Date(Math.max(...values));
}

export default async function DemosPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status = '' } = await searchParams;
  const filter = FILTERS.some((item) => item.value === status) ? status : '';
  let projects: DemoProject[] = [];
  let stats = {
    total: 0,
    rejected: 0,
    archived: 0,
    byStatus: [] as Array<{ status: string; n: number }>,
    email: 0,
    whatsapp: 0,
    contacted: 0,
  };
  try {
    const sql = getDemoSql();
    try {
      [projects, stats] = await Promise.all([
        listDemoProjects(sql, { status: filter || null }) as Promise<DemoProject[]>,
        demoStats(sql),
      ]);
    } finally {
      await closeDemoSql(sql);
    }
  } catch (error) {
    return (
      <div className="adm-empty">
        <strong>No s’ha pogut carregar la base de dades.</strong>
        <p>{error instanceof Error ? error.message : String(error)}</p>
        <p>
          Executa <code>npm run demos:sync</code> per crear les taules i sincronitzar <code>/demos</code>.
        </p>
      </div>
    );
  }

  const counts = new Map<string, number>(stats.byStatus.map((row) => [row.status, row.n]));
  return (
    <>
      <header className="adm-head">
        <div>
          <h1>Projectes demo</h1>
          <p className="adm-sub">
            Tots els projectes de <code>/demos</code>: web, proposta, missatges i estat de contacte. Els enllaços locals
            necessiten <code>python3 -m http.server 8123</code> a la carpeta demos.
          </p>
        </div>
        <div className="adm-head-actions">
          <span className="adm-muted" style={{ fontSize: 12 }}>
            Afegir projectes: <code>npm run demos:sync</code>
          </span>
        </div>
      </header>

      <nav className="adm-tabs" aria-label="Filtrar projectes per estat">
        {FILTERS.map((item) => {
          const count =
            item.value === ''
              ? stats.total
              : item.value === 'contacted_email'
                ? stats.email
                : item.value === 'contacted_whatsapp'
                  ? stats.whatsapp
                  : item.value === 'rejected'
                    ? stats.rejected
                    : item.value === 'archived'
                      ? stats.archived
                      : counts.get(item.value) ?? 0;
          const href = item.value ? `/admin/demos?status=${item.value}` : '/admin/demos';
          return (
            <Link key={item.value || 'all'} href={href} aria-current={filter === item.value ? 'page' : undefined}>
              {item.label} <span className="adm-tab-count">{count}</span>
            </Link>
          );
        })}
      </nav>

      <section className="adm-card" aria-labelledby="demo-list-title">
        <div className="adm-card-head">
          <div>
            <h2 id="demo-list-title" className="adm-card-title">
              {filter ? FILTERS.find((item) => item.value === filter)?.label : 'Tots els projectes'}
            </h2>
            <p className="adm-card-sub">
              {projects.length} {projects.length === 1 ? 'projecte' : 'projectes'}. Fes clic al nom per obrir la fitxa.
            </p>
          </div>
        </div>
        {projects.length ? (
          <div className="adm-list">
            {projects.map((project) => {
              const w = waLink(project.whatsapp);
              const last = lastContact(project);
              return (
                <div className="adm-list-row demo-row" key={project.id}>
                  <div className="adm-list-main demo-main">
                    <Link className="adm-list-title" href={`/admin/demos/${project.id}`}>
                      {project.name}
                    </Link>
                    <span className="adm-list-meta">
                      <span>{project.city || '—'}</span>
                      <span className="adm-sep">·</span>
                      <span className="adm-mono">{project.folder}</span>
                      <span className="adm-sep">·</span>
                      <span>{project.price} € + {project.maintenance} €/any</span>
                      {last ? (
                        <>
                          <span className="adm-sep">·</span>
                          <span>Actualitzat: {formatDate(last, true)}</span>
                        </>
                      ) : null}
                    </span>
                    <div className="demo-links">
                      {project.local_url ? (
                        <a href={project.local_url} target="_blank" rel="noreferrer">Web local</a>
                      ) : null}
                      {project.local_proposal_url ? (
                        <a href={project.local_proposal_url} target="_blank" rel="noreferrer">PDF local</a>
                      ) : null}
                      {project.demo_url ? (
                        <a href={project.demo_url} target="_blank" rel="noreferrer">Web online</a>
                      ) : null}
                      {project.proposal_url ? (
                        <a href={project.proposal_url} target="_blank" rel="noreferrer">PDF online</a>
                      ) : null}
                    </div>
                  </div>
                  <span className="adm-list-side demo-side">
                    <span className="demo-contact">
                      {project.email ? <a href={`mailto:${project.email}`}>{project.email}</a> : <span>Sense email</span>}
                      <span className="adm-sep">·</span>
                      {w ? <a href={w} target="_blank" rel="noreferrer">{project.whatsapp}</a> : <span>Sense WhatsApp</span>}
                    </span>
                    <span className="demo-badges">
                      {project.status !== 'contacted' || (!project.contacted_email && !project.contacted_whatsapp) ? (
                        <StatusBadge status={project.status} />
                      ) : null}
                      {project.contacted_email ? <StatusBadge status="contacted_email" /> : null}
                      {project.contacted_whatsapp ? <StatusBadge status="contacted_whatsapp" /> : null}
                      {project.archived_at ? <StatusBadge status="archived" /> : null}
                    </span>
                    <ArchiveDemoButton id={project.id} archived={Boolean(project.archived_at)} />
                    <Link className="adm-btn ghost small" href={`/admin/demos/${project.id}`}>
                      Obrir <AdminIcon name="arrow" size={12} />
                    </Link>
                  </span>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="adm-empty">
            <strong>No hi ha projectes en este filtre.</strong>
            {filter ? 'Torna a “Tots” o sincronitza /demos.' : 'Sincronitza /demos per importar els projectes.'}
            <p className="adm-muted">Els projectes rebutjats o perduts no apareixen a “Tots”; els tens a la pestanya “Rebutjats”.</p>
          </div>
        )}
      </section>
    </>
  );
}
