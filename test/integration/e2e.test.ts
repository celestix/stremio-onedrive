import { describe, it, expect, vi, beforeEach } from "vitest";
import { route } from "../../src/router";
import { buildContext } from "../../src/context";
import { resetTokenCache } from "../../src/context";

const env = { CLIENT_ID: "a", CLIENT_SECRET: "b", REFRESH_TOKEN: "c" };

// A single fetch fake that routes by URL — exercises the full stack end to end.
function fakeFetch(handlers: Array<[RegExp, () => Response]>) {
  return vi.fn(async (input: any) => {
    const url = String(typeof input === "string" ? input : input.url ?? input);
    for (const [re, fn] of handlers) if (re.test(url)) return fn();
    return new Response("unmatched: " + url, { status: 500 });
  });
}

beforeEach(() => resetTokenCache());

describe("end-to-end movie streaming", () => {
  it("resolves a movie to a stream, then redirects playback to the download url", async () => {
    const fetchMock = fakeFetch([
      [/oauth2\/v2\.0\/token/, () => new Response(JSON.stringify({ access_token: "AT", expires_in: 3600, token_type: "Bearer" }), { status: 200 })],
      [/v3-cinemeta\.strem\.io/, () => new Response(JSON.stringify({ meta: { name: "The Matrix", year: "1999" } }), { status: 200 })],
      [/\/me\/drive\/root\/search/, () => new Response(JSON.stringify({ value: [{ id: "i1", name: "The.Matrix.1999.1080p.BluRay.x264.mkv", size: 1500000000, file: { mimeType: "video/x-matroska" }, parentReference: { driveId: "d1" } }] }), { status: 200 })],
      [/\/drives\/d1\/items\/i1\?\$select=@microsoft\.graph\.downloadUrl/, () => new Response(JSON.stringify({ "@microsoft.graph.downloadUrl": "https://cdn.1drv/matrix" }), { status: 200 })],
    ]);

    // 1. Stream request
    const ctx1 = buildContext(new Request("https://addon.test/"), env, fetchMock as any);
    const streamRes = await route(ctx1, new Request("https://addon.test/stream/movie/tt0133093.json"));
    expect(streamRes.status).toBe(200);
    const body = await streamRes.json() as { streams: Array<{ url: string; behaviorHints: { filename: string } }> };
    expect(body.streams.length).toBe(1);
    expect(body.streams[0]!.behaviorHints.filename).toBe("The.Matrix.1999.1080p.BluRay.x264.mkv");
    const playbackPath = new URL(body.streams[0]!.url).pathname; // /playback/d1/i1/<name>
    expect(playbackPath).toMatch(/^\/playback\/d1\/i1\//);

    // 2. Playback request → 302 to the fresh download url
    const ctx2 = buildContext(new Request("https://addon.test/"), env, fetchMock as any);
    const pbRes = await route(ctx2, new Request(`https://addon.test${playbackPath}`));
    expect(pbRes.status).toBe(302);
    expect(pbRes.headers.get("location")).toBe("https://cdn.1drv/matrix");
  });
});
