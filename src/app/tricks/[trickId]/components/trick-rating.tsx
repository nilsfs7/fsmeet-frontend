'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { IconRosetteDiscountCheck } from '@tabler/icons-react';
import { useSession } from 'next-auth/react';
import { useLocale, useTranslations } from 'next-intl';
import { Toaster, toast } from 'sonner';
import { DifficultyScale } from '@/components/trickpedia/difficulty-scale';
import { Button } from '@/components/ui/button';
import { routeAccount, routeLogin, routeTricks } from '@/domain/constants/routes';
import type { TrickpediaAccess } from '@/domain/types/trickpedia-access';
import { formatDecimal } from '@/functions/format-decimal';
import { updateTrickRating } from '@/infrastructure/clients/trickpedia.client';

interface ITrickRating {
  trickId: string;
  access: TrickpediaAccess;
  ownRating: number | null;
}

/** Everybody sees the scale, only verified freestylers can use it. The others learn how to get there. */
export function TrickRating({ trickId, access, ownRating }: ITrickRating) {
  const t = useTranslations('/tricks');
  const locale = useLocale();
  const router = useRouter();
  const { data: session } = useSession();

  const [rating, setRating] = useState(ownRating);
  const [saving, setSaving] = useState(false);

  const handleRate = async (difficulty: number) => {
    const previousRating = rating;
    setRating(difficulty);
    setSaving(true);
    try {
      await updateTrickRating(trickId, difficulty, session);
      toast.success(t('ratingSaved'));
      router.refresh();
    } catch (error: any) {
      setRating(previousRating);
      toast.error(error.message);
      console.error(error.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <Toaster richColors />

      <div className="flex flex-col gap-1.5">
        {rating !== null && <p className="text-sm font-medium">{t('ratingOwn', { difficulty: formatDecimal(rating, locale) })}</p>}
        <DifficultyScale id="trick-rating" label={t('filterDifficulty')} value={rating} disabled={!access.canRate || saving} onChange={handleRate} />
        <p className="text-xs text-muted-foreground">{t('ratingHint')}</p>
      </div>

      {!access.canRate && <RatingHint trickId={trickId} access={access} />}
    </div>
  );
}

function RatingHint({ trickId, access }: { trickId: string; access: TrickpediaAccess }) {
  const t = useTranslations('/tricks');

  if (access.isLoggedIn && !access.isFreestyler) {
    return <p className="text-sm text-muted-foreground">{t('ratingOnlyFreestylers')}</p>;
  }

  if (access.isVerificationPending) {
    return <p className="text-sm text-muted-foreground">{t('ratingPending')}</p>;
  }

  return (
    <div className="flex flex-col gap-3 rounded-xl bg-brand-soft/60 p-4">
      <div className="flex items-start gap-2.5">
        <IconRosetteDiscountCheck className="mt-0.5 h-5 w-5 shrink-0 text-brand-strong" stroke={1.75} aria-hidden />
        <div className="flex min-w-0 flex-col gap-1">
          <p className="text-sm font-semibold">{t('ratingVerifyTitle')}</p>
          <p className="text-sm text-muted-foreground">{t('ratingVerifyText')}</p>
          {!access.isLoggedIn && <p className="text-sm text-muted-foreground">{t('ratingLogin')}</p>}
        </div>
      </div>
      <Button asChild variant="action" size="sm" className="self-start">
        {access.isLoggedIn ? (
          <Link href={`${routeAccount}?tab=account`}>{t('btnVerify')}</Link>
        ) : (
          <Link href={`${routeLogin}?callbackUrl=${encodeURIComponent(`${routeTricks}/${trickId}`)}`}>{t('btnLogin')}</Link>
        )}
      </Button>
    </div>
  );
}
