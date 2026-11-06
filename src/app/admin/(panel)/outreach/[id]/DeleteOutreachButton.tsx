'use client';

import { useRouter } from 'next/navigation';
import { deleteOutreachContactAction } from '../actions';

export function DeleteOutreachButton({ id }: { id: number }) {
  const router = useRouter();
  return (
    <button
      className="adm-btn danger small"
      type="button"
      onClick={async () => {
        if (!confirm('Eliminar este contacte?')) return;
        await deleteOutreachContactAction(id);
        router.push('/admin/outreach');
        router.refresh();
      }}
    >
      Eliminar
    </button>
  );
}
