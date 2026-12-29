import { cache } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getLocale, getTranslations } from 'next-intl/server';
import { auth } from '@/auth';
import ActionButton from '@/components/common/action-button';
import { SiteFooter } from '@/components/footer/site-footer';
import { PageInset } from '@/components/layout/page-inset';
import Navigation from '@/components/navigation';
import { JsonLd } from '@/components/seo/json-ld';
import { TrickFacts } from '@/components/trickpedia/trick-facts';
import { TRICK_CATEGORY_LABEL_KEY } from '@/components/trickpedia/trick-labels';
import { TrickVideos } from '@/components/trickpedia/trick-videos';
import { routeTricks, routeUsers } from '@/domain/constants/routes';
import { Action } from '@/domain/enums/action';
import type { Trick } from '@/domain/types/trick';
import { formatDecimal } from '@/functions/format-decimal';
import { getTrickpediaAccess } from '@/functions/get-trickpedia-access';
import { getYouTubeVideoId } from '@/functions/youtube';
import { getTrick, getTrickAcceptance, getTrickRating } from '@/infrastructure/clients/trickpedia.client';
import { htmlLangForLocale } from '@/i18n/locales';
import { buildTrickJsonLd } from '@/lib/json-ld';
import { truncateMetaDescription } from '@/lib/site-url';
import { TrickAdminActions } from './components/trick-admin-actions';
import { TrickRating } from './components/trick-rating';

type PageProps = { params: Promise<{ trickId: string }> };

const loadTrick = cache(getTrick);

async function getDescription(trick: Trick): Promise<string> {
  const [t, locale] = await Promise.all([getTranslations('/tricks'), getLocale()]);

  return truncateMetaDescription(
    [
      trick.shortName ? `${trick.name} (${trick.shortName})` : trick.name,
      t(TRICK_CATEGORY_LABEL_KEY[trick.category]),
      trick.revolutions !== null && `${t('filterRevolutions')}: ${formatDecimal(trick.revolutions, locale)}`,
      trick.difficulty !== null && `${t('filterDifficulty')}: ${t('ratingAverage', { difficulty: formatDecimal(trick.difficulty, locale) })}`,
      t('pageTitle'),
    ]
      .filter(Boolean)
      .join(' · '),
  );
}

export async function generateMetadata(props: PageProps): Promise<Metadata> {
  const { trickId } = await props.params;
  const trick = await loadTrick(trickId).catch(() => null);
  if (!trick) return { title: 'Trickpedia' };

  const title = trick.shortName ? `${trick.name} (${trick.shortName})` : trick.name;
  const description = await getDescription(trick);
  const url = `${routeTricks}/${trick.id}`;
  const youTubeVideoId = getYouTubeVideoId(trick.videoUrlYouTube);
  const images = youTubeVideoId ? [`https://i.ytimg.com/vi/${youTubeVideoId}/hqdefault.jpg`] : undefined;

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { type: 'article', title, description, url, images, ...(trick.videoUrl ? { videos: [trick.videoUrl] } : {}) },
    twitter: { card: images ? 'summary_large_image' : 'summary', title, description, images },
  };
}

export default async function TrickPage(props: PageProps) {
  const { trickId } = await props.params;
  const [t, locale, session, trick] = await Promise.all([getTranslations('/tricks'), getLocale(), auth(), loadTrick(trickId)]);
  if (!trick) notFound();

  const [access, description] = await Promise.all([getTrickpediaAccess(session), getDescription(trick)]);
  const [ownRating, acceptance] = await Promise.all([
    access.canRate ? getTrickRating(trick.id, session).catch(() => null) : null,
    access.isReviewer ? getTrickAcceptance(trick.id, session).catch(() => null) : null,
  ]);

  return (
    <div className="min-h-0 flex-1 flex flex-col">
      <JsonLd data={buildTrickJsonLd(trick, description)} />

      <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
        <PageInset className="flex max-w-content flex-1 flex-col gap-6 pt-4 md:pt-6">
          <header className="flex flex-col gap-1">
            <Link href={routeTricks} className="w-fit text-sm font-medium text-brand-strong hover:underline">
              {t('pageTitle')}
            </Link>
            <h1 className="text-3xl font-bold leading-tight tracking-tight wrap-break-word sm:text-4xl">{trick.name}</h1>
          </header>

          <div className="grid min-w-0 grid-cols-1 gap-6 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] md:items-start">
            <section aria-label={t('videoTitle')} className="min-w-0">
              {trick.videoUrl || trick.videoUrlYouTube ? (
                <TrickVideos trick={trick} />
              ) : (
                <div className="flex aspect-video items-center justify-center rounded-2xl border border-dashed border-border px-4 text-center text-sm text-muted-foreground">{t('videoNone')}</div>
              )}
            </section>

            <div className="flex min-w-0 flex-col gap-4">
              <section className="flex flex-col gap-4 rounded-2xl border border-border bg-background p-4 shadow-xs sm:p-5">
                <TrickFacts trick={trick} className="sm:grid-cols-2" />
                <p className="text-sm text-muted-foreground">
                  {t('proposedBy')}{' '}
                  <Link href={`${routeUsers}/${encodeURIComponent(trick.proposer)}`} className="font-medium text-foreground hover:underline">
                    {trick.proposer}
                  </Link>
                </p>
                {access.isReviewer && acceptance && (
                  <p className="text-sm text-muted-foreground">
                    {t('acceptedBy')}{' '}
                    {acceptance.acceptedBy ? (
                      <Link href={`${routeUsers}/${encodeURIComponent(acceptance.acceptedBy)}`} className="font-medium text-foreground hover:underline">
                        {acceptance.acceptedBy}
                      </Link>
                    ) : (
                      t('acceptedByUnknown')
                    )}
                    {acceptance.acceptedAt && (
                      <>
                        {' · '}
                        <time dateTime={acceptance.acceptedAt}>
                          {new Intl.DateTimeFormat(htmlLangForLocale(locale), { dateStyle: 'medium', timeZone: 'UTC', numberingSystem: 'latn' }).format(new Date(acceptance.acceptedAt))}
                        </time>
                      </>
                    )}
                  </p>
                )}
              </section>

              <section className="flex flex-col gap-4 rounded-2xl border border-border bg-background p-4 shadow-xs sm:p-5">
                <div className="flex flex-col gap-1">
                  <h2 className="text-sm font-semibold">{t('filterDifficulty')}</h2>
                  <p className="text-2xl font-bold leading-tight">{trick.difficulty !== null ? t('ratingAverage', { difficulty: formatDecimal(trick.difficulty, locale) }) : t('notRated')}</p>
                  <p className="text-sm text-muted-foreground">{t('ratingCount', { count: trick.ratingCount })}</p>
                </div>
                <TrickRating trickId={trick.id} access={access} ownRating={ownRating} />
              </section>
            </div>
          </div>

          <SiteFooter />
        </PageInset>
      </div>

      <Navigation>
        <ActionButton href={routeTricks} action={Action.BACK} />
        {access.isReviewer && <TrickAdminActions trick={trick} canDelete={access.isAdmin} />}
      </Navigation>
    </div>
  );
}
