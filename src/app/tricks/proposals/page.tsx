import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { Toaster } from 'sonner';
import { auth } from '@/auth';
import ActionButton from '@/components/common/action-button';
import { PageInset } from '@/components/layout/page-inset';
import Navigation from '@/components/navigation';
import PageTitle from '@/components/page-title';
import { AppDataStateEmpty } from '@/components/shared/app-data-state-empty';
import { AppDataStateError } from '@/components/shared/app-data-state-error';
import { routeTricks } from '@/domain/constants/routes';
import { Action } from '@/domain/enums/action';
import { getTrickpediaAccess } from '@/functions/get-trickpedia-access';
import { getTrickProposals } from '@/infrastructure/clients/trickpedia.client';
import { ProposalsList } from './components/proposals-list';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('/tricks');
  return { title: t('proposalsTitle'), robots: { index: false } };
}

/** Admin and maintainers review all proposals here, everybody else sees the own ones. */
export default async function TrickProposals() {
  const session = await auth();
  const [t, access, proposals] = await Promise.all([getTranslations('/tricks'), getTrickpediaAccess(session), getTrickProposals(session).catch((error: Error) => error)]);

  return (
    <div className="min-h-0 flex-1 flex flex-col">
      {/* outside the list, so that a toast survives the last proposal */}
      <Toaster richColors />

      <div className="min-h-0 flex-1 overflow-y-auto">
        <PageTitle
          title={access.isReviewer ? t('proposalsTitle') : t('proposalsOwnTitle')}
          description={access.isReviewer ? t('proposalsDescription') : t('proposalsOwnDescription')}
        />
        <PageInset className="max-w-3xl">
          {proposals instanceof Error ? (
            <AppDataStateError className="mx-auto" message={proposals.message} />
          ) : proposals.length === 0 ? (
            <AppDataStateEmpty className="mx-auto" description={t('proposalsEmpty')} />
          ) : (
            <ProposalsList proposals={proposals} isReviewer={access.isReviewer} />
          )}
        </PageInset>
      </div>

      <Navigation>
        <ActionButton href={routeTricks} action={Action.BACK} />
      </Navigation>
    </div>
  );
}
