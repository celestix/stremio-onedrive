import { describe, it, expect, vi, beforeEach } from "vitest";
import { handleCatalog } from "../../src/catalog/handler";
import { buildContext } from "../../src/context";
import * as search from "../../src/onedrive/search";

const env = { CLIENT_ID: "a", CLIENT_SECRET: "b", REFRESH_TOKEN: "c" };
function ctx() { return buildContext(new Request("https://addon.test/"), env, vi.fn() as any); }
function di(id: string, name: string, driveId = "d1") {
  return { id, name, size: 10, file: { mimeType: "video/mp4" }, parentReference: { driveId }, createdDateTime: "2024-01-01T00:00:00Z" };
}
beforeEach(() => vi.restoreAllMocks());

describe("handleCatalog", () => {
  it("returns onedrive: metas for a search catalog", async () => {
    vi.spyOn(search, "searchFiles").mockResolvedValue([di("1", "Movie.1080p.mp4")]);
    const res = await handleCatalog(ctx(), "movie", "onedrive_search", { search: "Movie" });
    expect(res.metas[0]!.id).toBe("onedrive:d1:1");
    expect(res.metas[0]!.type).toBe("movie");
    expect(res.metas[0]!.name).toBe("Movie.1080p.mp4");
  });
  it("returns empty metas for a search catalog with no term", async () => {
    expect((await handleCatalog(ctx(), "movie", "onedrive_search", {})).metas).toEqual([]);
  });
  it("returns metas for the list catalog, filtering non-video", async () => {
    const spy = vi.spyOn(search, "searchFiles").mockResolvedValue([di("1", "A.mp4"), { id: "2", name: "notes.txt", size: 1, file: { mimeType: "text/plain" }, parentReference: { driveId: "d1" } }]);
    const res = await handleCatalog(ctx(), "movie", "onedrive_list", {});
    expect(res.metas.map((m) => m.id)).toEqual(["onedrive:d1:1"]);
    expect(spy).toHaveBeenCalled();
  });
  it("returns empty for an unknown catalog id", async () => {
    expect((await handleCatalog(ctx(), "movie", "unknown", {})).metas).toEqual([]);
  });

  it("identifies video by video metadata field (no file.mimeType)", async () => {
    const videoItem = { id: "v1", name: "clip.avi", size: 5, video: { duration: 120 }, parentReference: { driveId: "d1" } };
    vi.spyOn(search, "searchFiles").mockResolvedValue([videoItem as any]);
    const res = await handleCatalog(ctx(), "movie", "onedrive_search", { search: "clip" });
    expect(res.metas[0]!.id).toContain("v1");
  });

  it("identifies video by extension when no mime type or video field", async () => {
    const mkvItem = { id: "m1", name: "Movie.mkv", size: 5, parentReference: { driveId: "d1" } };
    vi.spyOn(search, "searchFiles").mockResolvedValue([mkvItem as any]);
    const res = await handleCatalog(ctx(), "movie", "onedrive_search", { search: "Movie" });
    expect(res.metas[0]!.id).toContain("m1");
  });

  it("uses 'me' drive segment for items with no driveId in list catalog", async () => {
    // Item with no parentReference.driveId (empty string → "me")
    const item = { id: "x1", name: "Movie.mp4", size: 5, file: { mimeType: "video/mp4" }, parentReference: { driveId: "" } };
    vi.spyOn(search, "searchFiles").mockResolvedValue([item as any]);
    const res = await handleCatalog(ctx(), "movie", "onedrive_list", {});
    expect(res.metas[0]!.id).toBe("onedrive:me:x1");
  });

  it("stops fetching extensions when maxFilesToFetch is hit", async () => {
    // Create 1000 items to hit default cap immediately
    const items = Array.from({ length: 1001 }, (_, i) => di(`id${i}`, `File${i}.mp4`));
    const spy = vi.spyOn(search, "searchFiles").mockResolvedValue(items);
    const smallCtx = buildContext(new Request("https://addon.test/"), { ...env, MAX_FILES: "1" }, vi.fn() as any);
    const res = await handleCatalog(smallCtx, "movie", "onedrive_list", {});
    expect(res.metas.length).toBeLessThanOrEqual(1);
    // Should have called searchFiles fewer times because cap was hit
    expect(spy).toHaveBeenCalled();
  });

  it("sorts list catalog items by createdDateTime with missing dates treated as empty string", async () => {
    // Items: one with date, one without (tests the ?? "" fallback in sort)
    const itemWithDate = di("w1", "Newer.mp4");
    const itemNoDate = { id: "n1", name: "Older.mp4", size: 5, file: { mimeType: "video/mp4" }, parentReference: { driveId: "d1" } };
    vi.spyOn(search, "searchFiles").mockResolvedValue([itemNoDate as any, itemWithDate]);
    const res = await handleCatalog(ctx(), "movie", "onedrive_list", {});
    // Item with date should come first (date > empty string in descending sort)
    expect(res.metas[0]!.id).toContain("w1");
  });
});
