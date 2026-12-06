import { afterEach, describe, expect, it, vi } from "vitest";
import { checkYouTube, parseYouTubeId } from "../lib/youtube";

const ID = "aqz-KE-bpKQ";

describe("parseYouTubeId", () => {
  it.each([
    `https://www.youtube.com/watch?v=${ID}`,
    `https://www.youtube.com/watch?feature=share&v=${ID}&t=42s`,
    `https://m.youtube.com/watch?v=${ID}`,
    `https://youtu.be/${ID}?si=abc123`,
    `youtu.be/${ID}`,
    `https://www.youtube.com/shorts/${ID}`,
    `https://www.youtube.com/embed/${ID}?start=10`,
    `https://www.youtube-nocookie.com/embed/${ID}`,
    `https://www.youtube.com/live/${ID}?feature=shared`,
    `  https://youtu.be/${ID}  `,
  ])("reads the video ID from %s", (link) => {
    expect(parseYouTubeId(link)).toBe(ID);
  });

  it.each([
    `https://vimeo.com/${ID}`,
    `https://www.youtube.com.evil.example/watch?v=${ID}`,
    "https://www.youtube.com/playlist?list=PL1234567890",
    "https://www.youtube.com/watch?v=tooShort",
    "https://youtu.be/aqz-KE-bpKQ%3Cscript",
    "not a link",
    "",
  ])("rejects %s", (link) => {
    expect(parseYouTubeId(link)).toBeNull();
  });
});

describe("checkYouTube", () => {
  afterEach(() => vi.unstubAllGlobals());
  const respond = (status: number) => vi.stubGlobal("fetch", vi.fn(async () => new Response("{}", { status })));

  it("accepts an embeddable video and asks oEmbed about that video only", async () => {
    respond(200);
    expect(await checkYouTube(`https://youtu.be/${ID}`)).toEqual({ ok: true, youtubeId: ID });
    const url = new URL(String(vi.mocked(fetch).mock.calls[0][0]));
    expect(url.origin + url.pathname).toBe("https://www.youtube.com/oembed");
    expect(url.searchParams.get("url")).toBe(`https://www.youtube.com/watch?v=${ID}`);
  });

  it("reports a video whose owner turned off embedding", async () => {
    respond(401);
    expect(await checkYouTube(`https://youtu.be/${ID}`)).toEqual({ ok: false, reason: "embedding-off" });
  });

  it.each([404, 400])("reports a missing or private video (oEmbed %i)", async (status) => {
    respond(status);
    expect(await checkYouTube(`https://youtu.be/${ID}`)).toEqual({ ok: false, reason: "unavailable" });
  });

  it("reports a failed check when YouTube cannot be reached", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => Promise.reject(new TypeError("fetch failed"))));
    expect(await checkYouTube(`https://youtu.be/${ID}`)).toEqual({ ok: false, reason: "check-failed" });
  });

  it("rejects a non-YouTube link without calling YouTube", async () => {
    respond(200);
    expect(await checkYouTube("https://vimeo.com/123")).toEqual({ ok: false, reason: "not-youtube" });
    expect(fetch).not.toHaveBeenCalled();
  });
});
