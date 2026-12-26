'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { IconAward, IconBook2, IconCheck, IconGavel, IconHeartHandshake, IconTournament, IconTrophy } from '@tabler/icons-react';
import type { Icon } from '@tabler/icons-react';
import LoadingSpinner from '@/components/animation/loading-spinner';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { getAchievements } from '@/infrastructure/clients/achievements';
import { AchievementThresholds, ReadAchievementResponseDto } from '@/infrastructure/clients/dtos/achievements/read-achievement.response.dto';
import { AchievementLevel } from '@/domain/enums/achievement-level';
import { cn } from '@/lib/utils';

interface ProfileAchievementsProps {
  username: string;
}

/** Map known backend achievement artwork (by file name) to a Tabler icon. Unknown achievements fall back to the backend image. */
const achievementIcons: Record<string, Icon> = {
  'supporter-donation': IconHeartHandshake,
  competition: IconTrophy,
  tournament: IconTournament,
  judge: IconGavel,
  'trickpedia-contributor': IconBook2,
};

const getAchievementIcon = (imageUrl?: string): Icon | undefined => {
  if (!imageUrl) return IconAward;
  const base = imageUrl.split('?')[0].split('/').pop()?.replace(/\.[a-z0-9]+$/i, '');
  return base ? achievementIcons[base] : undefined;
};

/** Backend achievement names that have a translation, keyed by the English name the API returns. */
const achievementNameKeys: Record<string, string> = {
  'Trickpedia Contributor': 'achievementTrickpediaContributor',
};

const achievementDescriptionKeys: Record<string, string> = {
  'Trickpedia Contributor': 'achievementTrickpediaContributorDescription',
};

const levelTileClass: Record<AchievementLevel, string> = {
  [AchievementLevel.BASIC]: 'bg-muted text-foreground/80 ring-border',
  [AchievementLevel.BRONZE]: 'bg-bronze/15 text-bronze ring-bronze/50',
  [AchievementLevel.SILVER]: 'bg-silver/20 text-foreground/70 ring-silver',
  [AchievementLevel.GOLD]: 'bg-gold/20 text-amber-700 ring-gold dark:text-gold',
};

const levelBarClass: Record<AchievementLevel, string> = {
  [AchievementLevel.BASIC]: 'bg-foreground/40',
  [AchievementLevel.BRONZE]: 'bg-bronze',
  [AchievementLevel.SILVER]: 'bg-silver',
  [AchievementLevel.GOLD]: 'bg-gold',
};

const levelNameKeys: Record<AchievementLevel.BRONZE | AchievementLevel.SILVER | AchievementLevel.GOLD, string> = {
  [AchievementLevel.BRONZE]: 'achievementLevelBronze',
  [AchievementLevel.SILVER]: 'achievementLevelSilver',
  [AchievementLevel.GOLD]: 'achievementLevelGold',
};

const thresholdLevels = [AchievementLevel.BRONZE, AchievementLevel.SILVER, AchievementLevel.GOLD] as const;

const hasThresholds = (thresholds?: AchievementThresholds): thresholds is AchievementThresholds =>
  !!thresholds && [thresholds.bronzeMin, thresholds.silverMin, thresholds.goldMin].every(value => typeof value === 'number' && Number.isFinite(value));

interface AchievementProgress {
  count: number;
  /** Minimum of the next level; undefined when gold is reached. */
  nextMin?: number;
  nextLevel?: (typeof thresholdLevels)[number];
  /** Progress from the current level's minimum to the next level's minimum, 0..100. */
  percent: number;
}

const getAchievementProgress = (achievement: ReadAchievementResponseDto): AchievementProgress | undefined => {
  const { thresholds, level } = achievement;
  if (!hasThresholds(thresholds)) return undefined;

  const count = achievement.achievementTimes?.length ?? 0;
  if (level === AchievementLevel.GOLD) return { count, percent: 100 };

  const ranges: Record<string, { from: number; to: number; nextLevel: (typeof thresholdLevels)[number] }> = {
    [AchievementLevel.BASIC]: { from: 0, to: thresholds.bronzeMin, nextLevel: AchievementLevel.BRONZE },
    [AchievementLevel.BRONZE]: { from: thresholds.bronzeMin, to: thresholds.silverMin, nextLevel: AchievementLevel.SILVER },
    [AchievementLevel.SILVER]: { from: thresholds.silverMin, to: thresholds.goldMin, nextLevel: AchievementLevel.GOLD },
  };
  const range = ranges[level] ?? ranges[AchievementLevel.BASIC];
  const span = range.to - range.from;
  const percent = span > 0 ? Math.min(100, Math.max(0, ((count - range.from) / span) * 100)) : 0;

  return { count, nextMin: range.to, nextLevel: range.nextLevel, percent };
};

export function ProfileAchievements({ username }: ProfileAchievementsProps) {
  const t = useTranslations('/users/username');
  const [achievements, setAchievements] = useState<ReadAchievementResponseDto[]>();

  useEffect(() => {
    getAchievements(username).then(res => {
      setAchievements(res);
    });
  }, [username]);

  if (!achievements) {
    return (
      <section className="flex flex-col gap-3">
        <h2 className="text-lg font-medium">{t('accordionItemAchievements')}</h2>
        <LoadingSpinner centerScreen={false} />
      </section>
    );
  }

  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-lg font-medium">{t('accordionItemAchievements')}</h2>

      {achievements.length === 0 && <div className="text-sm text-muted-foreground">{t('accordionItemAchievementsNoAchievements')}</div>}

      {achievements.length > 0 && (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
          {achievements.map((achievement, i) => {
            const AchievementIcon = getAchievementIcon(achievement.imageUrl);
            const nameKey = achievementNameKeys[achievement.name];
            const descriptionKey = achievementDescriptionKeys[achievement.name];
            const name = nameKey ? t(nameKey) : achievement.name;
            const description = descriptionKey ? t(descriptionKey) : achievement.description;
            const tile = levelTileClass[achievement.level] ?? levelTileClass[AchievementLevel.BASIC];
            const progress = getAchievementProgress(achievement);
            const thresholds = achievement.thresholds;

            const progressLabel = progress
              ? progress.nextLevel && progress.nextMin !== undefined
                ? t('achievementProgressToNext', {
                    count: progress.count,
                    target: progress.nextMin,
                    remaining: Math.max(0, progress.nextMin - progress.count),
                    level: t(levelNameKeys[progress.nextLevel]),
                  })
                : t('achievementProgressGold', { level: t(levelNameKeys[AchievementLevel.GOLD]), count: progress.count })
              : undefined;

            const content = (
              <>
                <div className={cn('flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ring-1 ring-inset', tile)}>
                  {AchievementIcon ? (
                    <AchievementIcon className="h-6 w-6" stroke={1.75} aria-hidden />
                  ) : (
                    <img src={achievement.imageUrl} className="h-7 w-7 object-contain" alt="" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-medium leading-snug text-foreground">{name}</div>
                </div>
              </>
            );

            const tileClass = 'flex min-w-0 items-center gap-3 rounded-xl border border-border bg-background p-2.5';

            if (!progress || !hasThresholds(thresholds)) {
              return (
                <div key={`achievement-${i}`} className={tileClass} title={description || name}>
                  {content}
                </div>
              );
            }

            const thresholdMins: Record<(typeof thresholdLevels)[number], number> = {
              [AchievementLevel.BRONZE]: thresholds.bronzeMin,
              [AchievementLevel.SILVER]: thresholds.silverMin,
              [AchievementLevel.GOLD]: thresholds.goldMin,
            };

            return (
              <Popover key={`achievement-${i}`}>
                <PopoverTrigger className={cn(tileClass, 'cursor-pointer text-start transition-colors hover:bg-muted/40 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring')}>
                  {content}
                </PopoverTrigger>
                <PopoverContent align="start" className="w-64 p-3 text-sm">
                  <div className="font-medium">{name}</div>
                  {description && <p className="mt-1 text-muted-foreground">{description}</p>}
                  <div className="mt-3 text-xs text-muted-foreground">{progressLabel}</div>
                  <div
                    className="mt-1 h-1 w-full overflow-hidden rounded-full bg-muted"
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={Math.round(progress.percent)}
                    aria-label={progressLabel}
                  >
                    <div className={cn('h-full rounded-full', levelBarClass[progress.nextLevel ?? AchievementLevel.GOLD])} style={{ width: `${progress.percent}%` }} />
                  </div>
                  <ul className="mt-3 flex flex-col gap-1">
                    {thresholdLevels.map(level => {
                      const reached = progress.count >= thresholdMins[level];
                      return (
                        <li key={level} className={cn('flex items-center gap-2', reached ? 'text-foreground' : 'text-muted-foreground')}>
                          <span className={cn('h-2 w-2 shrink-0 rounded-full', levelBarClass[level])} aria-hidden />
                          <span className="flex-1">{t('achievementThresholdFrom', { level: t(levelNameKeys[level]), min: thresholdMins[level] })}</span>
                          {reached && <IconCheck className="h-4 w-4 shrink-0 text-foreground" aria-label={t('achievementLevelReached')} />}
                        </li>
                      );
                    })}
                  </ul>
                </PopoverContent>
              </Popover>
            );
          })}
        </div>
      )}
    </section>
  );
}
