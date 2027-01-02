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
import { createTrickProposal } from '@/infrastructure/clients/trickpedia.client';

export function ProposeTrick() {
  const t = useTranslations('/tricks');
  const { data: session } = useSession();
  const [proposed, setProposed] = useState(false);

  const handleSubmit = async ({ details, difficulty, video }: TrickFormValues) => {
    if (difficulty === null || video === null) return;

    try {
      await createTrickProposal({ ...details, difficulty }, video, session);
      setProposed(true);
    } catch (error: any) {
      toast.error(error.message);
      console.error(error.message);
    }
  };

  if (proposed) {
    return (
      <AppDataStateEmpty className="mx-auto" title={t('proposedTitle')} description={t('proposedText')}>
        <div className="mt-2 flex flex-wrap justify-center gap-2">
          <Button type="button" variant="action" onClick={() => setProposed(false)}>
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
