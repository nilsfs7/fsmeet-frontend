'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { useTranslations } from 'next-intl';
import { Toaster, toast } from 'sonner';
import { AppDataStateEmpty } from '@/components/shared/app-data-state-empty';
import { TrickForm, type TrickFormValues } from '@/components/trickpedia/trick-form';
import { Button } from '@/components/ui/button';
import { routeTrickProposals } from '@/domain/constants/routes';
import { createTrickProposal, updateTrickProposalVideo } from '@/infrastructure/clients/trickpedia.client';

export function ProposeTrick() {
  const t = useTranslations('/tricks');
  const { data: session } = useSession();
  const [result, setResult] = useState<{ videoError?: string }>();

  const handleSubmit = async ({ details, difficulty, video }: TrickFormValues) => {
    if (difficulty === null) return;

    try {
      const { id } = await createTrickProposal({ ...details, difficulty }, session);

      // the proposal exists from here on, so a failed upload must not lead to a second attempt with the same short name
      let videoError: string | undefined;
      if (video) {
        await updateTrickProposalVideo(id, video, session).catch((error: Error) => {
          videoError = error.message;
          console.error(error.message);
        });
      }

      setResult({ videoError });
    } catch (error: any) {
      toast.error(error.message);
      console.error(error.message);
    }
  };

  if (result) {
    return (
      <AppDataStateEmpty className="mx-auto" title={t('proposedTitle')} description={t('proposedText')}>
        {result.videoError && (
          <p className="text-sm font-medium text-critical" role="alert">
            {t('videoFailed', { error: result.videoError })}
          </p>
        )}
        <div className="mt-2 flex flex-wrap justify-center gap-2">
          <Button type="button" variant="action" onClick={() => setResult(undefined)}>
            {t('btnPropose')}
          </Button>
          <Button asChild variant="outline">
            <Link href={routeTrickProposals}>{t('proposalsOwnTitle')}</Link>
          </Button>
        </div>
      </AppDataStateEmpty>
    );
  }

  return (
    <>
      <Toaster richColors />
      <TrickForm withDifficulty difficultyHint={t('difficultyHint')} submitLabel={t('btnSubmit')} onSubmit={handleSubmit} />
    </>
  );
}
