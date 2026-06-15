import { describe, it, expect, vi, beforeEach } from "vitest";
import { handleMeta } from "../../src/catalog/meta";
import { buildContext } from "../../src/context";
import * as item from "../../src/onedrive/item";

const env = { CLIENT_ID: "a", CLIENT_SECRET: "b", REFRESH_TOKEN: "c" };
function ctx() { return buildContext(new Request("https://addon.test/"), env, vi.fn() as any); }
beforeEach(() => vi.restoreAllMocks());

describe("handleMeta", () => {
  it("builds a meta object from a onedrive: id", async () => {
    vi.spyOn(item, "getItem").mockResolvedValue({ id: "i1", name: "Movie.1080p.mkv", size: 2_147_483_648, file: { mimeType: "video/x-matroska" }, createdDateTime: "2024-01-02T00:00:00Z" });
    const res = await handleMeta(ctx(), "movie", "onedrive:d1:i1");
    expect(res.meta.id).toBe("onedrive:d1:i1");
    expect(res.meta.name).toBe("Movie.1080p.mkv");
    expect(res.meta.description).toContain("2.00 GB");
  });
  it("throws/returns gracefully for malformed ids", async () => {
    await expect(handleMeta(ctx(), "movie", "onedrive:")).rejects.toThrow();
  });
});
