'use client';

import { useState, type FormEvent, type ReactNode } from 'react';
import { useLocale, useTranslations } from 'next-intl';
import CheckBox from '@/components/common/check-box';
import { FieldLabel } from '@/components/common/field-label';
import TextInput from '@/components/common/text-input';
import { Button, ctaActionButtonClassName } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { TRICK_NAME_MAX_LENGTH, TRICK_OPEN_CATEGORIES, TRICK_REVOLUTIONS, TRICK_SHORT_NAME_MAX_LENGTH } from '@/domain/constants/trickpedia';
import { TrickCategory } from '@/domain/enums/trickpedia/trick-category';
import { TrickInOut } from '@/domain/enums/trickpedia/trick-in-out';
import type { Trick, TrickDetails } from '@/domain/types/trick';
import { formatDecimal } from '@/functions/format-decimal';
import { getYouTubeVideoId } from '@/functions/youtube';
import { cn } from '@/lib/utils';
import { DifficultyScale } from './difficulty-scale';
import { TRICK_CATEGORY_LABEL_KEY, TRICK_IN_OUT_LABEL_KEY } from './trick-labels';
import { TrickVideoInput } from './trick-video-input';
import { TrickVideoRules } from './trick-video-rules';

const UNSPECIFIED = 'unspecified';

export type TrickFormValues = {
  details: TrickDetails;
  /** Null if the form has no difficulty field. */
  difficulty: number | null;
  video: File | null;
  /** The uploaded video should be deleted (never set together with a new video). */
  removeVideo: boolean;
};

interface ITrickForm {
  /** Trick to edit; empty form if omitted. */
  trick?: Trick;
  withDifficulty: boolean;
  difficultyHint?: string;
  submitLabel: string;
  cancelButton?: ReactNode;
  onSubmit: (values: TrickFormValues) => Promise<void>;
}

export function TrickForm({ trick, withDifficulty, difficultyHint, submitLabel, cancelButton, onSubmit }: ITrickForm) {
  const t = useTranslations('/tricks');
  const locale = useLocale();

  const [shortName, setShortName] = useState(trick?.shortName ?? '');
  const [name, setName] = useState(trick?.name ?? '');
  const [category, setCategory] = useState<TrickCategory>(trick?.category ?? TrickCategory.LOWERS);
  const [revolutions, setRevolutions] = useState<number | null>(trick?.revolutions ?? null);
  const [inOut, setInOut] = useState<TrickInOut | null>(trick?.inOut ?? null);
  const [lastInOut, setLastInOut] = useState<TrickInOut | null>(trick?.lastInOut ?? null);
  const [alternative, setAlternative] = useState(trick?.alternative ?? false);
  const [includesCrossover, setIncludesCrossover] = useState(trick?.includesCrossover ?? false);
  const [difficulty, setDifficulty] = useState<number | null>(withDifficulty ? (trick?.difficulty ?? null) : null);
  const [videoUrlYouTube, setVideoUrlYouTube] = useState(trick?.videoUrlYouTube ?? '');
  const [video, setVideo] = useState<File | null>(null);
  const [removeVideo, setRemoveVideo] = useState(false);

  const [showErrors, setShowErrors] = useState(false);
  const [saving, setSaving] = useState(false);

  const isLower = category === TrickCategory.LOWERS;
  const showLastInOut = isLower && revolutions !== null && revolutions >= 1.5;
  const missing = {
    shortName: isLower && !shortName.trim(),
    name: !name.trim(),
    revolutions: isLower && revolutions === null,
    difficulty: withDifficulty && difficulty === null,
  };
  const invalidYouTube = !!videoUrlYouTube.trim() && !getYouTubeVideoId(videoUrlYouTube);

  // a proposal or trick needs a video or a YouTube link; older entries without
  // either can still be edited as long as no medium is removed
  const hadMedium = !!trick && (!!trick.videoUrl || !!trick.videoUrlYouTube);
  const hasVideo = !!video || (!!trick?.videoUrl && !removeVideo);
  const hasYouTube = !!getYouTubeVideoId(videoUrlYouTube);
  const missingMedium = (!trick || hadMedium) && !hasVideo && !hasYouTube;
  // the stored video is the only medium
  const storedVideoIsLastMedium = !!trick?.videoUrl && !trick.videoUrlYouTube;
  const requiredError = (isMissing: boolean) => (showErrors && isMissing ? t('errorRequired') : undefined);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (saving) return;

    if (Object.values(missing).some(Boolean) || invalidYouTube || missingMedium) {
      setShowErrors(true);
      return;
    }

    setSaving(true);
    try {
      await onSubmit({
        details: {
          shortName: shortName.trim() || null,
          name: name.trim(),
          category,
          revolutions: isLower ? revolutions : null,
          alternative: isLower && alternative,
          inOut: isLower ? inOut : null,
          lastInOut: showLastInOut ? lastInOut : null,
          includesCrossover: isLower && includesCrossover,
          videoUrlYouTube: videoUrlYouTube.trim() || null,
        },
        difficulty,
        video,
        removeVideo: removeVideo && !video,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form noValidate onSubmit={handleSubmit} className="flex w-full min-w-0 flex-col gap-5">
      {!trick && <TrickVideoRules />}
      <TextInput
        id="trick-name"
        label={t('inputName')}
        required
        value={name}
        maxInputLength={TRICK_NAME_MAX_LENGTH}
        error={requiredError(missing.name)}
        onChange={e => setName(e.target.value.slice(0, TRICK_NAME_MAX_LENGTH))}
      />
      <TextInput
        id="trick-short-name"
        label={t('inputShortName')}
        required={isLower}
        value={shortName}
        maxInputLength={TRICK_SHORT_NAME_MAX_LENGTH}
        error={requiredError(missing.shortName)}
        onChange={e => setShortName(e.target.value.slice(0, TRICK_SHORT_NAME_MAX_LENGTH))}
      />

      <div className="flex flex-col gap-1.5">
        <FieldLabel id="trick-category" label={t('filterCategory')} required className="text-sm font-medium leading-none" />
        <Select value={category} onValueChange={value => setCategory(value as TrickCategory)}>
          <SelectTrigger id="trick-category" className="h-10 w-full rounded-xl">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Object.values(TrickCategory).map(value => {
              const open = TRICK_OPEN_CATEGORIES.includes(value);
              return (
                <SelectItem key={value} value={value} disabled={!open}>
                  {t(TRICK_CATEGORY_LABEL_KEY[value])}
                  {!open && ` (${t('comingSoon')})`}
                </SelectItem>
              );
            })}
          </SelectContent>
        </Select>
      </div>

      {isLower && (
        <>
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <FieldLabel id="trick-revolutions" label={t('filterRevolutions')} required className="text-sm font-medium leading-none" />
              <Select value={revolutions !== null ? String(revolutions) : ''} onValueChange={value => setRevolutions(Number(value))}>
                <SelectTrigger
                  id="trick-revolutions"
                  aria-required
                  aria-invalid={requiredError(missing.revolutions) ? true : undefined}
                  className={cn('h-10 w-full rounded-xl', requiredError(missing.revolutions) && 'border-critical')}
                >
                  <SelectValue placeholder="–" />
                </SelectTrigger>
                <SelectContent>
                  {TRICK_REVOLUTIONS.map(value => (
                    <SelectItem key={value} value={String(value)}>
                      {formatDecimal(value, locale)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FieldError message={requiredError(missing.revolutions)} />
            </div>

            <div className="flex flex-col gap-1.5">
              <FieldLabel id="trick-in-out" label={t('factInOut')} className="text-sm font-medium leading-none" />
              <Select value={inOut ?? UNSPECIFIED} onValueChange={value => setInOut(value === UNSPECIFIED ? null : (value as TrickInOut))}>
                <SelectTrigger id="trick-in-out" className="h-10 w-full rounded-xl">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={UNSPECIFIED}>{t('optionUnspecified')}</SelectItem>
                  {Object.values(TrickInOut).map(value => (
                    <SelectItem key={value} value={value}>
                      {t(TRICK_IN_OUT_LABEL_KEY[value])}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {showLastInOut && (
              <div className="flex flex-col gap-1.5">
                <FieldLabel id="trick-last-in-out" label={t('factLastInOut')} className="text-sm font-medium leading-none" />
                <Select value={lastInOut ?? UNSPECIFIED} onValueChange={value => setLastInOut(value === UNSPECIFIED ? null : (value as TrickInOut))}>
                  <SelectTrigger id="trick-last-in-out" className="h-10 w-full rounded-xl">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={UNSPECIFIED}>{t('optionUnspecified')}</SelectItem>
                    {Object.values(TrickInOut).map(value => (
                      <SelectItem key={value} value={value}>
                        {t(TRICK_IN_OUT_LABEL_KEY[value])}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <CheckBox id="trick-alternative" label={t('factAlternative')} value={alternative} onChange={() => setAlternative(value => !value)} />
            <CheckBox id="trick-crossover" label={t('factCrossover')} value={includesCrossover} onChange={() => setIncludesCrossover(value => !value)} />
          </div>
        </>
      )}

      {withDifficulty && (
        <div className="flex flex-col gap-1.5">
          <span className="text-sm font-medium leading-none">
            {t('filterDifficulty')}
            {trick?.difficulty != null && difficulty === trick.difficulty && `: ${formatDecimal(trick.difficulty, locale)}`}
            <span className="ms-0.5 text-critical" aria-hidden="true">
              *
            </span>
          </span>
          <DifficultyScale id="trick-difficulty" label={t('filterDifficulty')} value={difficulty} invalid={showErrors && missing.difficulty} onChange={setDifficulty} />
          <FieldError message={requiredError(missing.difficulty)} />
          <p className="text-xs text-muted-foreground">{[t('ratingHint'), difficultyHint].filter(Boolean).join(' · ')}</p>
        </div>
      )}

      {trick && <TrickVideoRules />}
      <TrickVideoInput
        video={video}
        currentVideoUrl={removeVideo ? null : trick?.videoUrl}
        onChange={setVideo}
        onRemoveCurrent={trick?.videoUrl ? () => setRemoveVideo(true) : undefined}
        removeCurrentDisabled={storedVideoIsLastMedium && !hasYouTube}
      />
      <p className="-mt-3 text-xs text-muted-foreground">{t('mediaHint')}</p>

      <TextInput
        id="trick-youtube"
        label={t('inputYouTube')}
        type="url"
        placeholder="https://www.youtube.com/watch?v=..."
        value={videoUrlYouTube}
        error={showErrors && invalidYouTube ? t('errorYouTube') : showErrors && missingMedium ? t('errorMedium') : undefined}
        onChange={e => setVideoUrlYouTube(e.target.value)}
      />

      <div className="flex flex-wrap justify-end gap-2">
        {cancelButton}
        <Button type="submit" variant="action" className={ctaActionButtonClassName} disabled={saving}>
          {saving ? t('saving') : submitLabel}
        </Button>
      </div>
    </form>
  );
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p className="text-xs font-medium text-critical" role="alert">
      {message}
    </p>
  );
}
