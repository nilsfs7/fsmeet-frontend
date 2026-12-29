'use client';

import { useId } from 'react';
import { useTranslations } from 'next-intl';
import { cn } from '@/lib/utils';

const RULES = [
  'videoRuleClean',
  'videoRuleOwnContent',
  'videoRuleNoFaces',
  'videoRuleNoMinors',
  'videoRuleVisibility',
  'videoRuleNoBranding',
] as const;

/** Video rules for proposers and the reviewers who check their proposals. */
export function TrickVideoRules({ className }: { className?: string }) {
  const t = useTranslations('/tricks');
  const id = useId();

  return (
    <section aria-labelledby={id} className={cn('flex flex-col gap-2 rounded-2xl border border-border bg-muted/50 p-4', className)}>
      <h2 id={id} className="text-sm font-semibold leading-snug">
        {t('videoRulesTitle')}
      </h2>
      <ul className="grid list-disc gap-x-8 gap-y-1 ps-5 text-sm text-muted-foreground sm:grid-cols-2">
        {RULES.map(rule => (
          <li key={rule}>{t(rule)}</li>
        ))}
      </ul>
    </section>
  );
}
