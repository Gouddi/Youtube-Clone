const YT_ID_RE = /^[a-zA-Z0-9_-]{11}$/;

/**
 * If the URL is a recognized YouTube watch/share/embed link, returns the embed iframe src.
 * Otherwise returns null (treat as direct file URL for <video>).
 */
export function getYouTubeEmbedSrc(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  let url;
  try {
    url = new URL(trimmed);
  } catch {
    return null;
  }

  const host = url.hostname.replace(/^www\./, '');

  if (host === 'youtu.be') {
    const id = url.pathname.split('/').filter(Boolean)[0];
    return id && YT_ID_RE.test(id) ? `https://www.youtube.com/embed/${id}` : null;
  }

  if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'music.youtube.com') {
    const v = url.searchParams.get('v');
    if (v && YT_ID_RE.test(v)) return `https://www.youtube.com/embed/${v}`;

    const embedMatch = url.pathname.match(/^\/embed\/([a-zA-Z0-9_-]{11})/);
    if (embedMatch) return `https://www.youtube.com/embed/${embedMatch[1]}`;

    const shortMatch = url.pathname.match(/^\/shorts\/([a-zA-Z0-9_-]{11})/);
    if (shortMatch) return `https://www.youtube.com/embed/${shortMatch[1]}`;

    const liveMatch = url.pathname.match(/^\/live\/([a-zA-Z0-9_-]{11})/);
    if (liveMatch) return `https://www.youtube.com/embed/${liveMatch[1]}`;
  }

  return null;
}

export function parseHttpUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  try {
    const u = new URL(rawUrl.trim());
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
    return u;
  } catch {
    return null;
  }
}

/**
 * Used on upload/update: require a usable YouTube link or a valid http(s) URL for direct playback.
 */
export function validateVideoUrlForUpload(rawUrl) {
  if (!rawUrl || !String(rawUrl).trim()) {
    return { ok: false, message: 'Video URL is required.' };
  }
  if (getYouTubeEmbedSrc(rawUrl)) {
    return { ok: true, kind: 'youtube' };
  }
  if (!parseHttpUrl(rawUrl)) {
    return { ok: false, message: 'Enter a valid http(s) URL (direct .mp4/.webm) or a YouTube link.' };
  }
  return { ok: true, kind: 'direct' };
}
