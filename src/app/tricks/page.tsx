import type { Metadata } from 'next';
import Link from 'next/link';
import { IconChevronLeft, IconChevronRight, IconPlus } from '@tabler/icons-react';
import { getTranslations } from 'next-intl/server';
import { auth } from '@/auth';
import ActionButton from '@/components/common/action-button';
import { SiteFooter } from '@/components/footer/site-footer';
import { PageInset } from '@/components/layout/page-inset';
import Navigation from '@/components/navigation';
import PageTitle from '@/components/page-title';
import { AppDataStateEmpty } from '@/components/shared/app-data-state-empty';
import { AppDataStateError } from '@/components/shared/app-data-state-error';
import { Button } from '@/components/ui/button';
import { routeHome, routeTrickProposals, routeTricks, routeTricksPropose } from '@/domain/constants/routes';
import { TRICKS_PER_PAGE } from '@/domain/constants/trickpedia';
import { Action } from '@/domain/enums/action';
import { getTrickpediaAccess } from '@/functions/get-trickpedia-access';
import { getTricks } from '@/infrastructure/clients/trickpedia.client';
import { truncateMetaDescription } from '@/lib/site-url';
import { TrickCard } from './components/trick-card';
import { TrickFilterBar } from './components/trick-filter-bar';
import { buildTricksUrl, parseTrickSearchParams } from './trick-search-params';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('/tricks');
  const title = t('pageTitle');
  const description = truncateMetaDescription(t('pageDescription'));

  return {
    title,
    description,
    alternates: { canonical: routeTricks },
    openGraph: { type: 'website', title, description, url: routeTricks },
    twitter: { card: 'summary', title, description },
  };
}

export default async function Tricks(props: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const { filter, page } = parseTrickSearchParams(await props.searchParams);

  const [t, access, result] = await Promise.all([
    getTranslations('/tricks'),
    auth().then(getTrickpediaAccess),
    getTricks(filter, TRICKS_PER_PAGE, (page - 1) * TRICKS_PER_PAGE).catch((error: Error) => error),
  ]);

  const pages = result instanceof Error ? 1 : Math.max(1, Math.ceil(result.total / TRICKS_PER_PAGE));

  return (
    <div className="min-h-0 flex-1 flex flex-col">
      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        <PageTitle title={t('pageTitle')} description={t('pageDescription')} />

        <PageInset className="flex flex-1 flex-col gap-4">
          {access.canPropose && (
            <div className="flex flex-wrap justify-center gap-2">
              <Button asChild variant="action">
                <Link href={routeTricksPropose}>
                  <IconPlus className="h-4 w-4" stroke={2} aria-hidden />
                  {t('btnPropose')}
                </Link>
              </Button>
              <Button asChild variant="outline">
                <Link href={routeTrickProposals}>{access.isReviewer ? t('btnProposals') : t('proposalsOwnTitle')}</Link>
              </Button>
            </div>
          )}

          <TrickFilterBar filter={filter} />

          {result instanceof Error ? (
            <AppDataStateError className="mx-auto" message={result.message} />
          ) : (
            <>
              <p className="px-1 text-sm text-muted-foreground" aria-live="polite">
                {t('count', { count: result.total })}
              </p>

              {result.total === 0 && <AppDataStateEmpty className="mx-auto" description={t('emptyDescription')} />}

              {result.tricks.length > 0 && (
                <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {result.tricks.map(trick => (
                    <li key={trick.id} className="min-w-0">
                      <TrickCard trick={trick} />
                    </li>
                  ))}
                </ul>
              )}

              {pages > 1 && (
                <div className="flex items-center justify-center gap-3 pt-2 text-sm">
                  {page > 1 && (
                    <Button asChild variant="outline" size="icon">
                      <Link href={buildTricksUrl(filter, Math.min(page - 1, pages))} aria-label={t('pagePrevious')}>
                        <IconChevronLeft className="h-4 w-4 rtl:rotate-180" aria-hidden />
                      </Link>
                    </Button>
                  )}
                  <span>{t('pageCurrent', { page: String(page), pages: String(pages) })}</span>
                  {page < pages && (
                    <Button asChild variant="outline" size="icon">
                      <Link href={buildTricksUrl(filter, page + 1)} aria-label={t('pageNext')}>
                        <IconChevronRight className="h-4 w-4 rtl:rotate-180" aria-hidden />
                      </Link>
                    </Button>
                  )}
                </div>
              )}
            </>
          )}

          <SiteFooter />
        </PageInset>
      </div>

      <Navigation>
        <ActionButton href={routeHome} action={Action.BACK} />
      </Navigation>
    </div>
  );
}
