'use client';

import { imgUserDefaultImg } from '@/domain/constants/images';
import { routeAccountImage, routeUsers } from '@/domain/constants/routes';
import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { FieldLabel, FieldVisibilityIcon } from '@/components/common/field-label';
import { IconCamera, IconUserCircle } from '@tabler/icons-react';

interface IProfilePicture {
  username: string;
  displayName?: string;
  /** Server-side image URL; the locally cached one (set after an upload) wins. */
  imageUrl?: string;
  /** Public WFFA ID assigned by the federation; omitted or empty hides the chip. */
  wffaId?: string | null;
}

/** Shows "WFFA-ID 10428" even when the stored value is "WFFA-10428". */
function wffaChipId(raw: string): string {
  return raw.trim().replace(/^wffa[-–—\s]*/i, '');
}

/** Account header: avatar (links to picture upload), name, username and quick actions. */
export const ProfilePicture = ({ username, displayName, imageUrl: initialImageUrl, wffaId }: IProfilePicture) => {
  const t = useTranslations('/account');

  const [imageUrl, setImageUrl] = useState(initialImageUrl || '');

  useEffect(() => {
    const cached = localStorage.getItem('imageUrl');
    if (cached) setImageUrl(cached);
  }, []);

  return (
    <section className="flex w-full max-w-2xl flex-col items-center gap-4 self-center rounded-3xl border border-border bg-background p-5 shadow-xs sm:flex-row sm:p-6">
      <Link
        href={routeAccountImage}
        className="group relative block shrink-0 rounded-full focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-brand"
        aria-label={t('btnChangePicture')}
      >
        <img src={imageUrl || imgUserDefaultImg} alt="" className="h-24 w-24 rounded-full bg-muted object-cover ring-1 ring-border sm:h-20 sm:w-20" />
        <span className="absolute -bottom-0.5 -right-0.5 flex h-8 w-8 items-center justify-center rounded-full border-2 border-background bg-brand text-brand-foreground shadow-sm transition-transform group-hover:scale-105">
          <IconCamera className="h-4 w-4" stroke={2} aria-hidden />
        </span>
      </Link>

      <div className="min-w-0 flex-1 text-center sm:text-left">
        <div className="flex items-center justify-center gap-1 sm:justify-start">
          <div className="truncate text-xl font-semibold text-foreground">{displayName || username}</div>
          <FieldVisibilityIcon visibility="public" tooltip={t('visibilityPublic')} />
        </div>
        <div className="truncate text-sm text-muted-foreground">@{username}</div>
        {wffaId?.trim() && (
          <div className="mt-2 flex justify-center sm:justify-start">
            <span className="inline-flex h-6 items-center gap-1 rounded-full border border-border bg-muted/70 px-2.5 leading-none">
              <FieldLabel
                id="wffaId"
                label={t('tabGeneralWffaId', { id: wffaChipId(wffaId) })}
                tooltip={t('tabGeneralWffaIdTooltip')}
                className="inline-flex h-4 items-center self-center text-xs font-medium leading-none text-foreground"
              />
              <FieldVisibilityIcon visibility="public" tooltip={t('visibilityPublic')} className="p-0 self-center" />
            </span>
          </div>
        )}
        {!imageUrl && <div className="mt-1 text-xs text-muted-foreground">{t('profilePictureAddPicture')}</div>}
      </div>

      <div className="flex flex-wrap justify-center gap-2">
        <Button asChild variant="outline" className="h-10 rounded-xl px-4">
          <Link href={`${routeUsers}/${username}`}>
            <IconUserCircle className="h-4 w-4" stroke={1.75} aria-hidden />
            {t('btnViewProfile')}
          </Link>
        </Button>
      </div>
    </section>
  );
};
