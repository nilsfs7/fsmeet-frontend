import type { MetadataRoute } from 'next';
import {
  routeAbout,
  routeAds,
  routeContributors,
  routeDataProtection,
  routeDonate,
  routeEvents,
  routeHome,
  routeImprint,
  routeMap,
  routeStatistics,
  routeTermsOfService,
  routeTricks,
  routeUsers,
} from '@/domain/constants/routes';
import { EventState } from '@/domain/enums/event-state';
import { JobProfileState } from '@/domain/enums/job-profile-state';
import { UserType } from '@/domain/enums/user-type';
import { UserVerificationState } from '@/domain/enums/user-verification-state';
import { getEvents } from '@/infrastructure/clients/event.client';
import { getTricks } from '@/infrastructure/clients/trickpedia.client';
import { getUsers } from '@/infrastructure/clients/user.client';
import { getSiteUrl } from '@/lib/site-url';
import type { Trick } from '@/domain/types/trick';
import type { User } from '@/domain/types/user';

const STATIC_PATHS: { path: string; changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency']; priority: number }[] = [
  { path: routeHome, changeFrequency: 'daily', priority: 1 },
  { path: routeEvents, changeFrequency: 'daily', priority: 0.9 },
  { path: routeUsers, changeFrequency: 'daily', priority: 0.8 },
  { path: routeTricks, changeFrequency: 'weekly', priority: 0.7 },
  { path: routeMap, changeFrequency: 'weekly', priority: 0.7 },
  { path: routeAbout, changeFrequency: 'monthly', priority: 0.5 },
  { path: routeContributors, changeFrequency: 'monthly', priority: 0.4 },
  { path: routeDonate, changeFrequency: 'monthly', priority: 0.4 },
  { path: routeStatistics, changeFrequency: 'weekly', priority: 0.4 },
  { path: routeAds, changeFrequency: 'weekly', priority: 0.3 },
  { path: routeImprint, changeFrequency: 'yearly', priority: 0.2 },
  { path: routeTermsOfService, changeFrequency: 'yearly', priority: 0.2 },
  { path: routeDataProtection, changeFrequency: 'yearly', priority: 0.2 },
];

const PUBLIC_EVENT_STATES = new Set<EventState>([EventState.APPROVED, EventState.ARCHIVED_PUBLIC]);

function isSitemapUser(user: User): boolean {
  if (!user.username) return false;
  if (user.type === UserType.ADMINISTRATIVE || user.type === UserType.FAN) return false;
  return user.verificationState === UserVerificationState.VERIFIED || user.jobProfileState === JobProfileState.APPROVED;
}

async function getAllTricks(): Promise<Trick[]> {
  const pageSize = 100;
  const tricks: Trick[] = [];
  let total = 0;

  do {
    const page = await getTricks({}, pageSize, tricks.length);
    if (page.tricks.length === 0) break;
    tricks.push(...page.tricks);
    total = page.total;
  } while (tricks.length < total);

  return tricks;
}

/** Revalidate sitemap at most once per hour. */
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl();
  const now = new Date();

  const staticEntries: MetadataRoute.Sitemap = STATIC_PATHS.map(({ path, changeFrequency, priority }) => ({
    url: `${siteUrl}${path === '/' ? '' : path}`,
    lastModified: now,
    changeFrequency,
    priority,
  }));

  const [eventsResult, usersResult, tricksResult] = await Promise.allSettled([getEvents(null, null, null, null, null), getUsers(), getAllTricks()]);

  const eventEntries: MetadataRoute.Sitemap = [];
  if (eventsResult.status === 'fulfilled' && Array.isArray(eventsResult.value)) {
    for (const event of eventsResult.value) {
      if (!event.id || !PUBLIC_EVENT_STATES.has(event.state)) continue;
      eventEntries.push({
        url: `${siteUrl}${routeEvents}/${encodeURIComponent(event.id)}`,
        lastModified: event.dateTo ? new Date(event.dateTo) : now,
        changeFrequency: 'weekly',
        priority: event.state === EventState.APPROVED ? 0.8 : 0.5,
      });
    }
  } else if (eventsResult.status === 'rejected') {
    console.error('sitemap: failed to load events', eventsResult.reason);
  }

  const userEntries: MetadataRoute.Sitemap = [];
  if (usersResult.status === 'fulfilled' && Array.isArray(usersResult.value)) {
    for (const user of usersResult.value) {
      if (!isSitemapUser(user)) continue;
      userEntries.push({
        url: `${siteUrl}${routeUsers}/${encodeURIComponent(user.username)}`,
        lastModified: now,
        changeFrequency: 'weekly',
        priority: 0.6,
      });
    }
  } else if (usersResult.status === 'rejected') {
    console.error('sitemap: failed to load users', usersResult.reason);
  }

  const trickEntries: MetadataRoute.Sitemap = [];
  if (tricksResult.status === 'fulfilled') {
    for (const trick of tricksResult.value) {
      trickEntries.push({
        url: `${siteUrl}${routeTricks}/${trick.id}`,
        lastModified: new Date(trick.updatedAt),
        changeFrequency: 'weekly',
        priority: 0.6,
      });
    }
  } else {
    console.error('sitemap: failed to load tricks', tricksResult.reason);
  }

  return [...staticEntries, ...eventEntries, ...userEntries, ...trickEntries];
}
