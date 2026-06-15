import { describe, it, expect, vi, beforeEach } from "vitest";
import { route } from "../src/router";
import { buildContext } from "../src/context";
import * as streamH from "../src/stream/handler";
import * as playbackH from "../src/stream/playback";
import * as catalogH from "../src/catalog/handler";
import * as metaH from "../src/catalog/meta";

const env = { CLIENT_ID: "a", CLIENT_SECRET: "b", REFRESH_TOKEN: "c" };
function ctx(e = env) { return buildContext(new Request("https://addon.test/"), e, vi.fn() as any); }
beforeEach(() => vi.restoreAllMocks());

describe("route", () => {
  it("answers CORS preflight with 204", async () => {
    const res = await route(ctx(), new Request("https://addon.test/manifest.json", { method: "OPTIONS" }));
    expect(res.status).toBe(204);
    expect(res.headers.get("access-control-allow-origin")).toBe("*");
  });
  it("redirects / to /manifest.json", async () => {
    const res = await route(ctx(), new Request("https://addon.test/"));
    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toBe("https://addon.test/manifest.json");
  });
  it("serves the manifest", async () => {
    const res = await route(ctx(), new Request("https://addon.test/manifest.json"));
    expect(res.status).toBe(200);
    expect((await res.json() as { id: string }).id).toBe("community.stremio.onedrive");
  });
  it("dispatches a stream request", async () => {
    const spy = vi.spyOn(streamH, "handleStream").mockResolvedValue({ streams: [{ url: "u" }] });
    const res = await route(ctx(), new Request("https://addon.test/stream/series/tt0903747%3A1%3A5.json"));
    expect(res.status).toBe(200);
    expect((await res.json() as { streams: { url: string }[] }).streams[0]!.url).toBe("u");
    expect(spy).toHaveBeenCalledWith(expect.anything(), "series", "tt0903747:1:5");
  });
  it("dispatches a catalog request with parsed search extra", async () => {
    const spy = vi.spyOn(catalogH, "handleCatalog").mockResolvedValue({ metas: [] });
    await route(ctx(), new Request("https://addon.test/catalog/movie/onedrive_search/search=Matrix.json"));
    expect(spy).toHaveBeenCalledWith(expect.anything(), "movie", "onedrive_search", { search: "Matrix" });
  });
  it("dispatches a meta request", async () => {
    const spy = vi.spyOn(metaH, "handleMeta").mockResolvedValue({ meta: { id: "x", type: "movie", name: "n" } });
    await route(ctx(), new Request("https://addon.test/meta/movie/onedrive:d1:i1.json"));
    expect(spy).toHaveBeenCalledWith(expect.anything(), "movie", "onedrive:d1:i1");
  });
  it("dispatches playback, forwarding the Range header", async () => {
    const spy = vi.spyOn(playbackH, "handlePlayback").mockResolvedValue(new Response(null, { status: 302 }));
    await route(ctx(), new Request("https://addon.test/playback/d1/i1/file.mkv", { headers: { Range: "bytes=0-1" } }));
    expect(spy).toHaveBeenCalledWith(expect.anything(), "d1", "i1", "bytes=0-1");
  });
  it("returns 404 for unknown paths", async () => {
    expect((await route(ctx(), new Request("https://addon.test/nope"))).status).toBe(404);
  });
  it("returns an error stream (200) when config is invalid on a stream route", async () => {
    const res = await route(ctx({ CLIENT_ID: "a" } as any), new Request("https://addon.test/stream/movie/tt1.json"));
    expect(res.status).toBe(200);
    const body = await res.json() as { streams: { name: string }[] };
    expect(body.streams[0]!.name).toContain("OneDrive");
  });
  it("returns 502 when config is invalid on a playback route", async () => {
    const res = await route(ctx({ CLIENT_ID: "a" } as any), new Request("https://addon.test/playback/d1/i1/x.mkv"));
    expect(res.status).toBe(502);
  });

  it("returns 500 when catalog handler throws", async () => {
    vi.spyOn(catalogH, "handleCatalog").mockRejectedValue(new Error("catalog boom"));
    const res = await route(ctx(), new Request("https://addon.test/catalog/movie/onedrive_list.json"));
    expect(res.status).toBe(500);
    const body = await res.json() as { metas: unknown[]; error: string };
    expect(body.error).toBe("catalog boom");
  });

  it("returns 500 when meta handler throws", async () => {
    vi.spyOn(metaH, "handleMeta").mockRejectedValue(new Error("meta boom"));
    const res = await route(ctx(), new Request("https://addon.test/meta/movie/onedrive:d1:i1.json"));
    expect(res.status).toBe(500);
    const body = await res.json() as { error: string };
    expect(body.error).toBe("meta boom");
  });

  it("stringifies a non-Error rejection in the error response", async () => {
    vi.spyOn(metaH, "handleMeta").mockRejectedValue("string-throw");
    const res = await route(ctx(), new Request("https://addon.test/meta/movie/onedrive:d1:i1.json"));
    expect(res.status).toBe(500);
    const body = await res.json() as { error: string };
    expect(body.error).toBe("string-throw");
  });

  it("dispatches catalog request without extra segment (no extra)", async () => {
    const spy = vi.spyOn(catalogH, "handleCatalog").mockResolvedValue({ metas: [] });
    await route(ctx(), new Request("https://addon.test/catalog/movie/onedrive_list.json"));
    expect(spy).toHaveBeenCalledWith(expect.anything(), "movie", "onedrive_list", {});
  });

  it("parses skip param from catalog extra", async () => {
    const spy = vi.spyOn(catalogH, "handleCatalog").mockResolvedValue({ metas: [] });
    await route(ctx(), new Request("https://addon.test/catalog/movie/onedrive_list/skip=10.json"));
    expect(spy).toHaveBeenCalledWith(expect.anything(), "movie", "onedrive_list", { skip: "10" });
  });
});
