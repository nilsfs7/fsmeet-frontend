const YOUTUBE_HOSTS = ['youtube.com', 'www.youtube.com', 'm.youtube.com', 'music.youtube.com'];

/** Returns the id of a YouTube video (watch, shorts, live, embed or youtu.be link), null if the url is none. */
export function getYouTubeVideoId(url: string | null | undefined): string | null {
  if (!url?.trim()) return null;

  let parsed: URL;
  try {
    parsed = new URL(/^https?:\/\//i.test(url.trim()) ? url.trim() : `https://${url.trim()}`);
  } catch {
    return null;
  }

  let id: string | null | undefined = null;
  if (parsed.hostname === 'youtu.be') {
    id = parsed.pathname.split('/')[1];
  } else if (YOUTUBE_HOSTS.includes(parsed.hostname)) {
    const [, type, pathId] = parsed.pathname.split('/');
    if (type === 'watch') id = parsed.searchParams.get('v');
    else if (['shorts', 'embed', 'live'].includes(type)) id = pathId;
  }

  return id && /^[\w-]{11}$/.test(id) ? id : null;
}
