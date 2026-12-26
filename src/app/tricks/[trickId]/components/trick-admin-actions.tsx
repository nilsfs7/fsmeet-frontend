'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import ActionButton from '@/components/common/action-button';
import { ConfirmDialog } from '@/components/trickpedia/confirm-dialog';
import { EditTrickDialog } from '@/components/trickpedia/edit-trick-dialog';
import { routeTricks } from '@/domain/constants/routes';
import { Action } from '@/domain/enums/action';
import type { Trick } from '@/domain/types/trick';
import { deleteTrick } from '@/infrastructure/clients/trickpedia.client';

/** Edit for admin and maintainers, delete only for the admin. Toasts show in the Toaster of the rating. */
export function TrickAdminActions({ trick, canDelete }: { trick: Trick; canDelete: boolean }) {
  const t = useTranslations('/tricks');
  const { data: session } = useSession();
  const router = useRouter();
  const [dialog, setDialog] = useState<'edit' | 'delete'>();

  const closeDialog = () => setDialog(undefined);

  const handleDelete = async () => {
    try {
      await deleteTrick(trick.id, session);
      router.replace(routeTricks);
      router.refresh();
    } catch (error: any) {
      closeDialog();
      toast.error(error.message);
      console.error(error.message);
    }
  };

  return (
    <div className="flex gap-1">
      {canDelete && <ActionButton action={Action.DELETE} tooltip={t('btnDelete')} onClick={() => setDialog('delete')} />}
      <ActionButton action={Action.EDIT} tooltip={t('btnEdit')} onClick={() => setDialog('edit')} />

      <EditTrickDialog trick={trick} open={dialog === 'edit'} onClose={closeDialog} />
      <ConfirmDialog open={dialog === 'delete'} title={t('deleteTitle')} text={t('deleteText')} confirmLabel={t('btnDelete')} onConfirm={handleDelete} onClose={closeDialog} />
    </div>
  );
}
