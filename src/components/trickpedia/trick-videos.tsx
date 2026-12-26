'use client';

import { useState } from 'react';
import { IconPlayerPlayFilled } from '@tabler/icons-react';
import { useTranslations } from 'next-intl';
import type { Trick } from '@/domain/types/trick';
import { getYouTubeVideoId } from '@/functions/youtube';

/** Uploaded video and YouTube video of a trick, both played in the page. Renders nothing without videos. */
export function TrickVideos({ trick }: { trick: Pick<Trick, 'name' | 'videoUrl' | 'videoUrlYouTube'> }) {
  const youTubeVideoId = getYouTubeVideoId(trick.videoUrlYouTube);
  if (!trick.videoUrl && !youTubeVideoId) return null;

  return (
    <div className="flex w-full min-w-0 flex-col gap-4">
      {trick.videoUrl && <video key={trick.videoUrl} src={trick.videoUrl} controls playsInline loop preload="metadata" aria-label={trick.name} className="max-h-[70dvh] w-full rounded-2xl bg-black" />}
      {youTubeVideoId && <YouTubePlayer key={youTubeVideoId} videoId={youTubeVideoId} title={trick.name} />}
    </div>
  );
}

/** Loads the YouTube player only after a click, so that opening the page sends nothing to YouTube. */
function YouTubePlayer({ videoId, title }: { videoId: string; title: string }) {
  const t = useTranslations('/tricks');
  const [playing, setPlaying] = useState(false);

  return (
    <div className="aspect-video w-full overflow-hidden rounded-2xl bg-neutral-900">
      {playing ? (
        <iframe
          className="h-full w-full border-0"
          src={`https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0`}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        />
      ) : (
        <button
          type="button"
          onClick={() => setPlaying(true)}
          className="flex h-full w-full flex-col items-center justify-center gap-2 px-4 text-center text-white transition-colors hover:bg-neutral-800 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand"
        >
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white/15">
            <IconPlayerPlayFilled className="h-6 w-6" aria-hidden />
          </span>
          <span className="text-sm font-semibold">{t('playYouTube')}</span>
          <span className="text-xs text-white/70">{t('youTubeNotice')}</span>
        </button>
      )}
    </div>
  );
}
