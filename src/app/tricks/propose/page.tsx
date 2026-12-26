import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { auth } from '@/auth';
import ActionButton from '@/components/common/action-button';
import { PageInset } from '@/components/layout/page-inset';
import Navigation from '@/components/navigation';
import PageTitle from '@/components/page-title';
import { AppDataStateEmpty } from '@/components/shared/app-data-state-empty';
import { routeTricks } from '@/domain/constants/routes';
import { Action } from '@/domain/enums/action';
import { getTrickpediaAccess } from '@/functions/get-trickpedia-access';
import { ProposeTrick } from './components/propose-trick';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('/tricks');
  return { title: t('proposeTitle'), robots: { index: false } };
}

export default async function ProposeTrickPage() {
  const [t, access] = await Promise.all([getTranslations('/tricks'), auth().then(getTrickpediaAccess)]);

  return (
    <div className="min-h-0 flex-1 flex flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto">
        <PageTitle title={t('proposeTitle')} description={t('proposeDescription')} />
        <PageInset variant="narrow">{access.canPropose ? <ProposeTrick /> : <AppDataStateEmpty className="mx-auto" description={t('onlyFreestylers')} />}</PageInset>
      </div>

      <Navigation>
        <ActionButton href={routeTricks} action={Action.BACK} />
      </Navigation>
    </div>
  );
}
