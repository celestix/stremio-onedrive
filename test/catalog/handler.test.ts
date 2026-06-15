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
    expect(res.metas[0].id).toBe("onedrive:d1:1");
    expect(res.metas[0].type).toBe("movie");
    expect(res.metas[0].name).toBe("Movie.1080p.mp4");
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
});
