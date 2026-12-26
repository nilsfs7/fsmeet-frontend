import Link from 'next/link';
import { auth } from '@/auth';
import ActionButton from '@/components/common/action-button';
import { PageInset } from '@/components/layout/page-inset';
import Navigation from '@/components/navigation';
import PageTitle from '@/components/page-title';
import { AppDataStateError } from '@/components/shared/app-data-state-error';
import { Button } from '@/components/ui/button';
import { routeAdminOverview, routeTrickProposals } from '@/domain/constants/routes';
import { Action } from '@/domain/enums/action';
import { getTrickpediaMaintainers } from '@/infrastructure/clients/trickpedia.client';
import { MaintainersEditor } from './components/maintainers-editor';

export default async function AdminTrickpedia() {
  const maintainers = await getTrickpediaMaintainers(await auth()).catch((error: Error) => error);

  return (
    <div className="min-h-0 flex-1 flex flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto">
        <PageTitle title="Trickpedia" description="Maintainers can accept, edit and reject proposals and edit tricks. Only the admin can delete tricks." />

        <PageInset variant="narrow" className="flex flex-col gap-6">
          <Button asChild variant="outline" className="self-center">
            <Link href={routeTrickProposals}>Review proposals</Link>
          </Button>

          {maintainers instanceof Error ? <AppDataStateError message={maintainers.message} /> : <MaintainersEditor maintainers={maintainers} />}
        </PageInset>
      </div>

      <Navigation>
        <ActionButton href={routeAdminOverview} action={Action.BACK} />
      </Navigation>
    </div>
  );
}
