// Turning a pasted YouTube link into a video ID, and checking that YouTube allows the video to be embedded.

const ID = /^[\w-]{11}$/;
const HOSTS = new Set(["youtube.com", "www.youtube.com", "m.youtube.com", "music.youtube.com", "youtube-nocookie.com", "www.youtube-nocookie.com"]);

/** The 11-character video ID in a YouTube watch, share, Shorts, embed or live link; null for anything else. */
export function parseYouTubeId(link: string): string | null {
  let url: URL;
  try {
    const trimmed = link.trim();
    url = new URL(/^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`);
  } catch {
    return null;
  }
  const [first, second] = url.pathname.split("/").filter(Boolean);
  const id =
    url.hostname === "youtu.be"
      ? first
      : !HOSTS.has(url.hostname)
        ? undefined
        : first === "watch"
          ? url.searchParams.get("v")
          : ["shorts", "embed", "live"].includes(first)
            ? second
            : undefined;
  return id && ID.test(id) ? id : null;
}

export type YouTubeCheck =
  | { ok: true; youtubeId: string }
  | { ok: false; reason: "not-youtube" | "embedding-off" | "unavailable" | "check-failed" };

export const YOUTUBE_PROBLEMS: Record<Exclude<YouTubeCheck, { ok: true }>["reason"], string> = {
  "not-youtube": "That isn't a link to a YouTube video. Paste the link from YouTube's Share button.",
  "embedding-off": "This video's owner doesn't allow it to play on other sites, so it can't play on a frame. Choose another video.",
  unavailable: "This video doesn't exist or isn't public. Check the link, or make the video public or unlisted.",
  "check-failed": "Couldn't reach YouTube to check the video. Try again in a moment.",
};

/** Asks YouTube's public oEmbed endpoint whether the linked video exists and may be embedded. */
export async function checkYouTube(link: string): Promise<YouTubeCheck> {
  const youtubeId = parseYouTubeId(link);
  if (!youtubeId) return { ok: false, reason: "not-youtube" };
  const target = `https://www.youtube.com/watch?v=${youtubeId}`;
  try {
    const res = await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(target)}`);
    if (res.ok) return { ok: true, youtubeId };
    if (res.status === 401) return { ok: false, reason: "embedding-off" };
    if (res.status === 400 || res.status === 404) return { ok: false, reason: "unavailable" };
  } catch {
    // network failure: reported below
  }
  return { ok: false, reason: "check-failed" };
}
