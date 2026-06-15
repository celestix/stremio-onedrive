import { describe, it, expect, vi, beforeEach } from "vitest";
import { handleStream, parseStreamId } from "../../src/stream/handler";
import { buildContext } from "../../src/context";
import * as metadata from "../../src/metadata/index";
import * as search from "../../src/onedrive/search";
import * as item from "../../src/onedrive/item";

const env = { CLIENT_ID: "a", CLIENT_SECRET: "b", REFRESH_TOKEN: "c" };
function ctx() { return buildContext(new Request("https://addon.test/x"), env, vi.fn() as any); }
function di(id: string, name: string, driveId = "d1") {
  return { id, name, size: 100, file: { mimeType: "video/x-matroska" }, parentReference: { driveId } };
}
beforeEach(() => vi.restoreAllMocks());

describe("parseStreamId", () => {
  it("parses a movie id", () => {
    expect(parseStreamId("movie", "tt0133093")).toMatchObject({ base: "tt0133093", season: undefined, episode: undefined });
  });
  it("parses a series id season:episode", () => {
    expect(parseStreamId("series", "tt0903747:1:5")).toMatchObject({ base: "tt0903747", season: 1, episode: 5 });
  });
  it("forces season 1 for kitsu ids", () => {
    expect(parseStreamId("series", "kitsu:11:5")).toMatchObject({ season: 1, episode: 5 });
  });
  it("yields undefined season/episode for a malformed (non-numeric) series id", () => {
    expect(parseStreamId("series", "tt123:abc:xyz")).toMatchObject({ base: "tt123", season: undefined, episode: undefined });
  });
});

describe("handleStream", () => {
  it("returns sorted matching streams for a movie", async () => {
    vi.spyOn(metadata, "getMetadata").mockResolvedValue({ name: "The Matrix", year: "1999" });
    vi.spyOn(search, "searchFiles").mockResolvedValue([
      di("1", "The.Matrix.1999.720p.WEB-DL.mkv"),
      di("2", "The.Matrix.1999.2160p.BluRay.mkv"),
      di("3", "Inception.2010.1080p.mkv"),
    ]);
    const res = await handleStream(ctx(), "movie", "tt0133093");
    expect(res.streams.length).toBe(2); // Inception filtered out
    expect(res.streams[0]!.name).toContain("2160p"); // sorted best-first
    expect(res.streams[0]!.url).toContain("/playback/");
  });

  it("returns an error stream when metadata cannot be resolved", async () => {
    vi.spyOn(metadata, "getMetadata").mockResolvedValue(null);
    const res = await handleStream(ctx(), "movie", "tt0");
    expect(res.streams.length).toBe(1);
    expect(res.streams[0]!.name).toContain("OneDrive");
    expect(res.streams[0]!.externalUrl).toBeTruthy();
  });

  it("returns an error stream when no files match", async () => {
    vi.spyOn(metadata, "getMetadata").mockResolvedValue({ name: "X", year: "2000" });
    vi.spyOn(search, "searchFiles").mockResolvedValue([]);
    const res = await handleStream(ctx(), "movie", "tt1");
    expect(res.streams[0]!.title).toMatch(/no/i);
  });

  it("resolves an onedrive: direct id to a single stream", async () => {
    vi.spyOn(item, "getItem").mockResolvedValue(di("i9", "Clip.1080p.mp4", "dX"));
    const res = await handleStream(ctx(), "movie", "onedrive:dX:i9");
    expect(res.streams.length).toBe(1);
    expect(res.streams[0]!.url).toContain("/playback/dX/i9/");
  });

  it("resolves onedrive:me: id to /me/drive path via empty driveId", async () => {
    const spy = vi.spyOn(item, "getItem").mockResolvedValue(di("i10", "Film.mp4", ""));
    await handleStream(ctx(), "movie", "onedrive:me:i10");
    expect(spy).toHaveBeenCalledWith(expect.anything(), { driveId: "", itemId: "i10" }, expect.anything());
  });

  it("returns an error stream for a malformed onedrive id with no item id", async () => {
    const spy = vi.spyOn(item, "getItem");
    const res = await handleStream(ctx(), "movie", "onedrive:dX:");
    expect(res.streams[0]!.name).toContain("OneDrive");
    expect(spy).not.toHaveBeenCalled();
  });

  it("handles kitsu movie id (no season/episode)", () => {
    const parsed = parseStreamId("movie", "kitsu:123");
    expect(parsed.season).toBeUndefined();
    expect(parsed.episode).toBeUndefined();
    expect(parsed.base).toBe("kitsu:123");
  });
});
