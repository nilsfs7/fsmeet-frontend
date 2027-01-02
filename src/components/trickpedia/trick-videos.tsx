import type { Trick } from '@/domain/types/trick';

/** Uploaded video of a trick, played in the page. Renders nothing without a video. */
export function TrickVideos({ trick }: { trick: Pick<Trick, 'name' | 'videoUrl'> }) {
  if (!trick.videoUrl) return null;

  return (
    <div className="flex w-full min-w-0 flex-col gap-4">
      <video key={trick.videoUrl} src={trick.videoUrl} controls playsInline loop preload="metadata" aria-label={trick.name} className="max-h-[70dvh] w-full rounded-2xl bg-black" />
    </div>
  );
}
