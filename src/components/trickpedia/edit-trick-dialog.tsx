'use client';

import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { TrickState } from '@/domain/enums/trickpedia/trick-state';
import type { Trick } from '@/domain/types/trick';
import {
  deleteTrickProposalVideo,
  deleteTrickVideo,
  updateTrick,
  updateTrickProposal,
  updateTrickProposalVideo,
  updateTrickVideo,
} from '@/infrastructure/clients/trickpedia.client';
import { TrickForm, type TrickFormValues } from './trick-form';

interface IEditTrickDialog {
  /** Approved trick or proposal. */
  trick: Trick;
  open: boolean;
  onClose: () => void;
}

/** Lets admin and maintainers edit a trick or a proposal. The page has to render the Toaster. */
export function EditTrickDialog({ trick, open, onClose }: IEditTrickDialog) {
  const t = useTranslations('/tricks');
  const { data: session } = useSession();
  const router = useRouter();

  const isProposal = trick.state === TrickState.PROPOSED;

  const handleSubmit = async ({ details, difficulty, video, removeVideo }: TrickFormValues) => {
    try {
      // a new video is uploaded first, so that the YouTube link can be cleared afterwards
      if (video) {
        if (isProposal) await updateTrickProposalVideo(trick.id, video, session);
        else await updateTrickVideo(trick.id, video, session);
      }

      if (isProposal) {
        await updateTrickProposal(trick.id, { ...details, ...(difficulty !== null && difficulty !== trick.difficulty ? { difficulty } : {}) }, session);
      } else {
        await updateTrick(trick.id, details, session);
      }

      // the video is deleted last, so that a new YouTube link is stored before
      if (!video && removeVideo) {
        if (isProposal) await deleteTrickProposalVideo(trick.id, session);
        else await deleteTrickVideo(trick.id, session);
      }
      onClose();
    } catch (error: any) {
      toast.error(error.message);
      console.error(error.message);
    }
    // also after an error: the details may have been saved before the video failed
    router.refresh();
  };

  return (
    <Dialog open={open} onOpenChange={next => !next && onClose()}>
      <DialogContent aria-describedby={undefined} className="max-h-[90dvh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t('editTitle')}</DialogTitle>
        </DialogHeader>
        <TrickForm
          trick={trick}
          withDifficulty={isProposal}
          submitLabel={t('btnSave')}
          cancelButton={
            <Button type="button" variant="outline" onClick={onClose}>
              {t('btnCancel')}
            </Button>
          }
          onSubmit={handleSubmit}
        />
      </DialogContent>
    </Dialog>
  );
}
