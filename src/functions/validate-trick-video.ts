import { TRICK_VIDEO_MAX_BYTES, TRICK_VIDEO_MAX_DURATION_SEC } from '@/domain/constants/trickpedia';

export type TrickVideoError = 'errorVideoType' | 'errorVideoTooLarge' | 'errorVideoTooLong' | 'errorVideoUnreadable';

const MIME_TYPE_BY_EXTENSION: Record<string, string> = {
  mp4: 'video/mp4',
  mov: 'video/quicktime',
  webm: 'video/webm',
};

export const TRICK_VIDEO_ACCEPT = 'video/mp4,video/quicktime,video/webm,.mp4,.mov,.webm';

/** Containers round the length, the backend allows the same tolerance. */
const DURATION_TOLERANCE_SEC = 0.1;

/** Length in seconds, or null if this browser cannot decode the file. */
function readDuration(file: File): Promise<number | null> {
  return new Promise(resolve => {
    const url = URL.createObjectURL(file);
    const video = document.createElement('video');

    const finish = (duration: number | null) => {
      clearTimeout(timeout);
      URL.revokeObjectURL(url);
      resolve(duration);
    };
    const timeout = setTimeout(() => finish(null), 10000);

    video.preload = 'metadata';
    video.onloadedmetadata = () => finish(video.duration);
    video.onerror = () => finish(null);
    video.src = url;
  });
}

/**
 * Checks type, size and length before the upload.
 * A file this browser cannot decode (e.g. MOV in Firefox) is let through, the backend checks the length again.
 */
export async function validateTrickVideo(file: File): Promise<{ file: File; error?: undefined } | { file?: undefined; error: TrickVideoError }> {
  // some systems report no type for MOV files
  const type = file.type || MIME_TYPE_BY_EXTENSION[file.name.split('.').pop()?.toLowerCase() ?? ''];

  if (!type || !Object.values(MIME_TYPE_BY_EXTENSION).includes(type)) return { error: 'errorVideoType' };
  if (file.size > TRICK_VIDEO_MAX_BYTES) return { error: 'errorVideoTooLarge' };

  const duration = await readDuration(file);
  if (duration !== null) {
    if (!Number.isFinite(duration)) return { error: 'errorVideoUnreadable' };
    if (duration > TRICK_VIDEO_MAX_DURATION_SEC + DURATION_TOLERANCE_SEC) return { error: 'errorVideoTooLong' };
  }

  return { file: file.type ? file : new File([file], file.name, { type }) };
}
