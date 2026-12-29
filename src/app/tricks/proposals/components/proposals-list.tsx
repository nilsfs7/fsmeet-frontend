'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { useLocale, useTranslations } from 'next-intl';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/trickpedia/confirm-dialog';
import { EditTrickDialog } from '@/components/trickpedia/edit-trick-dialog';
import { TrickFacts } from '@/components/trickpedia/trick-facts';
import { TrickVideoInput } from '@/components/trickpedia/trick-video-input';
import { TrickVideoRules } from '@/components/trickpedia/trick-video-rules';
import { TrickVideos } from '@/components/trickpedia/trick-videos';
import { Button } from '@/components/ui/button';
import { routeUsers } from '@/domain/constants/routes';
import type { Trick } from '@/domain/types/trick';
import { formatDecimal } from '@/functions/format-decimal';
import { acceptTrickProposal, rejectTrickProposal, updateTrickProposalVideo } from '@/infrastructure/clients/trickpedia.client';

export function ProposalsList({ proposals, isReviewer }: { proposals: Trick[]; isReviewer: boolean }) {
  return (
    <ul className="flex flex-col gap-4">
      {proposals.map(proposal => (
        <li key={proposal.id}>
          <ProposalCard proposal={proposal} isReviewer={isReviewer} />
        </li>
      ))}
    </ul>
  );
}

function ProposalCard({ proposal, isReviewer }: { proposal: Trick; isReviewer: boolean }) {
  const t = useTranslations('/tricks');
  const locale = useLocale();

  return (
    <article className="flex flex-col gap-4 rounded-2xl border border-border bg-background p-4 shadow-xs sm:p-5">
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold leading-snug wrap-break-word">{proposal.name}</h2>
        {isReviewer && (
          <p className="text-sm text-muted-foreground">
            {t('proposedBy')}{' '}
            <Link href={`${routeUsers}/${encodeURIComponent(proposal.proposer)}`} className="font-medium text-foreground hover:underline">
              {proposal.proposer}
            </Link>
          </p>
        )}
      </div>

      <TrickFacts trick={proposal} />
      {proposal.difficulty !== null && (
        <p className="text-sm">
          {t('filterDifficulty')}: <span className="font-medium">{t('ratingAverage', { difficulty: formatDecimal(proposal.difficulty, locale) })}</span>
        </p>
      )}

      <TrickVideos trick={proposal} />

      {isReviewer && <TrickVideoRules />}

      {isReviewer ? <ReviewActions proposal={proposal} /> : <VideoUpload proposalId={proposal.id} />}
    </article>
  );
}

function ReviewActions({ proposal }: { proposal: Trick }) {
  const t = useTranslations('/tricks');
  const { data: session } = useSession();
  const router = useRouter();
  const [dialog, setDialog] = useState<'edit' | 'reject'>();
  const [busy, setBusy] = useState(false);

  const closeDialog = () => setDialog(undefined);

  const run = async (action: () => Promise<void>, successMessage: string) => {
    setBusy(true);
    try {
      await action();
      toast.success(successMessage);
    } catch (error: any) {
      toast.error(error.message);
      console.error(error.message);
    } finally {
      setBusy(false);
      closeDialog();
      // also after an error: somebody else may have handled the proposal in the meantime
      router.refresh();
    }
  };

  return (
    <div className="flex flex-wrap justify-end gap-2">
      <Button type="button" variant="outline" disabled={busy} onClick={() => setDialog('reject')}>
        {t('btnReject')}
      </Button>
      <Button type="button" variant="outline" disabled={busy} onClick={() => setDialog('edit')}>
        {t('btnEdit')}
      </Button>
      <Button type="button" variant="action" disabled={busy} onClick={() => run(() => acceptTrickProposal(proposal.id, session), t('toastAccepted'))}>
        {t('btnAccept')}
      </Button>

      <EditTrickDialog trick={proposal} open={dialog === 'edit'} onClose={closeDialog} />
      <ConfirmDialog
        open={dialog === 'reject'}
        title={t('rejectTitle')}
        text={t('rejectText')}
        confirmLabel={t('btnReject')}
        onConfirm={() => run(() => rejectTrickProposal(proposal.id, session), t('toastRejected'))}
        onClose={closeDialog}
      />
    </div>
  );
}

/** Lets proposers add or replace the video while the proposal waits for its review. */
function VideoUpload({ proposalId }: { proposalId: string }) {
  const t = useTranslations('/tricks');
  const { data: session } = useSession();
  const router = useRouter();
  const [video, setVideo] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);

  const handleUpload = async () => {
    if (!video) return;

    setSaving(true);
    try {
      await updateTrickProposalVideo(proposalId, video, session);
      setVideo(null);
      toast.success(t('toastVideoUploaded'));
      router.refresh();
    } catch (error: any) {
      toast.error(error.message);
      console.error(error.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <TrickVideoRules />
      <TrickVideoInput video={video} onChange={setVideo} />
      {video && (
        <Button type="button" variant="action" className="self-end" disabled={saving} onClick={handleUpload}>
          {saving ? t('saving') : t('btnUploadVideo')}
        </Button>
      )}
    </div>
  );
}
