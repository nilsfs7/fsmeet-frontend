import { IconChevronDown } from '@tabler/icons-react';
import { getLocale, getTranslations } from 'next-intl/server';
import { StrongFoot } from '@/domain/enums/strong-foot';
import { normalizeSpokenLanguages, spokenLanguageLabel } from '@/domain/constants/spoken-languages';
import type { User } from '@/domain/types/user';

interface ProfileDetailsProps {
  user: User;
}

interface DetailRow {
  key: string;
  label: string;
  value: string;
}

/**
 * Collapsible "Details" section for less prominent public profile info
 * (strong foot, freestyle since, spoken languages).
 *
 * Uses a native <details>/<summary> element, so the content is always
 * server-rendered into the HTML and only visually collapsed (good for SEO),
 * without any client-side JavaScript. Renders nothing if no field is set.
 */
export async function ProfileDetails({ user }: ProfileDetailsProps) {
  const [t, locale] = await Promise.all([getTranslations('/users/username'), getLocale()]);
  const rows: DetailRow[] = [];

  if (user.strongFoot === StrongFoot.LEFT || user.strongFoot === StrongFoot.RIGHT) {
    rows.push({
      key: 'strongFoot',
      label: t('strongFoot'),
      value: user.strongFoot === StrongFoot.LEFT ? t('strongFootLeft') : t('strongFootRight'),
    });
  }

  // The backend stores -1 when "freestyle since" is not specified.
  if (typeof user.freestyleSince === 'number' && user.freestyleSince > 0) {
    rows.push({ key: 'freestyleSince', label: t('detailsFreestyleSince'), value: String(user.freestyleSince) });
  }

  const spokenLanguages = normalizeSpokenLanguages(user.spokenLanguages);
  if (spokenLanguages.length > 0) {
    rows.push({
      key: 'spokenLanguages',
      label: t('detailsSpokenLanguages'),
      value: spokenLanguages.map(code => spokenLanguageLabel(code, locale)).join(', '),
    });
  }

  if (rows.length === 0) return null;

  return (
    <details className="group w-full min-w-0 rounded-3xl border border-border bg-background shadow-xs">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-3xl px-4 py-4 text-lg font-medium select-none sm:px-6 [&::-webkit-details-marker]:hidden">
        <span>{t('detailsSection')}</span>
        <IconChevronDown className="h-5 w-5 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" stroke={1.75} aria-hidden />
      </summary>

      <dl className="grid grid-cols-1 gap-x-6 gap-y-3 border-t border-border px-4 py-4 sm:grid-cols-[max-content_1fr] sm:px-6">
        {rows.map(row => (
          <div key={row.key} className="contents">
            <dt className="text-sm text-muted-foreground sm:text-base">{row.label}</dt>
            <dd className="text-sm font-medium text-foreground sm:text-base">{row.value}</dd>
          </div>
        ))}
      </dl>
    </details>
  );
}
