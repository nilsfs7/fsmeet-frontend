'use client';

import { useEffect, useMemo, useState } from 'react';
import { IconVideo } from '@tabler/icons-react';
import { useTranslations } from 'next-intl';
import { FileDropzone } from '@/components/common/file-dropzone';
import { Button } from '@/components/ui/button';
import { TRICK_VIDEO_MAX_BYTES, TRICK_VIDEO_MAX_DURATION_SEC } from '@/domain/constants/trickpedia';
import { TRICK_VIDEO_ACCEPT, validateTrickVideo, type TrickVideoError } from '@/functions/validate-trick-video';

const videoLimits = { seconds: TRICK_VIDEO_MAX_DURATION_SEC, size: Math.floor(TRICK_VIDEO_MAX_BYTES / 1024 / 1024) };

interface ITrickVideoInput {
  /** Newly picked video. */
  video: File | null;
  /** Url of the already uploaded video. */
  currentVideoUrl?: string | null;
  onChange: (video: File | null) => void;
  required?: boolean;
}

/** Video picker with preview. Files that break a limit are refused right away. */
export function TrickVideoInput({ video, currentVideoUrl, onChange, required }: ITrickVideoInput) {
  const t = useTranslations('/tricks');
  const [error, setError] = useState<TrickVideoError>();

  const videoObjectUrl = useMemo(() => (video ? URL.createObjectURL(video) : null), [video]);
  useEffect(() => {
    return () => {
      if (videoObjectUrl) URL.revokeObjectURL(videoObjectUrl);
    };
  }, [videoObjectUrl]);

  const previewUrl = videoObjectUrl ?? currentVideoUrl;
  const handleFile = async (picked: File) => {
    const result = await validateTrickVideo(picked);
    setError(result.error);
    if (result.file) onChange(result.file);
  };

  const handleRemove = () => {
    setError(undefined);
    if (video) onChange(null);
  };

  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm font-medium leading-none">
        {t('inputVideo')}
        {required && (
          <span className="ms-0.5 text-critical" aria-hidden="true">
            *
          </span>
        )}
      </span>

      {previewUrl && (
        <>
          <video key={previewUrl} src={previewUrl} controls playsInline preload="metadata" className="max-h-64 w-full rounded-xl bg-black" />
          {video && (
            <Button type="button" variant="outline" size="sm" className="self-start" onClick={handleRemove}>
              {t('btnRemoveVideo')}
            </Button>
          )}
        </>
      )}

      <FileDropzone
        // remount after a change so that the same file can be picked again
        key={video ? video.name : 'empty'}
        label={t('btnChooseVideo')}
        hint={t('videoHint', videoLimits)}
        fileName={video?.name}
        accept={TRICK_VIDEO_ACCEPT}
        icon={<IconVideo stroke={1.75} aria-hidden />}
        onFile={handleFile}
      />

      {error && (
        <p className="text-xs font-medium text-critical" role="alert">
          {t(error, videoLimits)}
        </p>
      )}
    </div>
  );
}
