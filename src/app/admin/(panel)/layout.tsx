import { requireAdmin } from '@/lib/adminAuth';
import { getSql, closeSql, pendingLeadsCount, suppressionCount, outreachDueCount } from '../../../../tools/email-outreach/lib/db.js';
import { demoPendingCount } from '../../../../tools/demos/lib/db.js';
import { AdminNav } from '../_components/AdminNav';

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  let pending = 0;
  let suppressed = 0;
  let outreachDue = 0;
  let demosDue = 0;
  try {
    const sql = getSql();
    [pending, suppressed, outreachDue, demosDue] = await Promise.all([
      pendingLeadsCount(sql),
      suppressionCount(sql),
      outreachDueCount(sql),
      demoPendingCount(sql),
    ]);
  } catch {
    // La DB pot no estar accessible; el panell es renderitza igualment.
  } finally {
    await closeSql().catch(() => {});
  }
  return (
    <div className="adm-shell">
      <a className="skip-link" href="#adm-main">
        Vés al contingut
      </a>
      <AdminNav pending={pending} suppressed={suppressed} outreachDue={outreachDue} demosDue={demosDue} />
      <main className="adm-main" id="adm-main">
        {children}
      </main>
    </div>
  );
}
