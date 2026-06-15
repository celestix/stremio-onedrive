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

  it("omits date suffix when createdDateTime is absent", async () => {
    vi.spyOn(item, "getItem").mockResolvedValue({ id: "i2", name: "File.mkv", size: 1_048_576, file: { mimeType: "video/x-matroska" } });
    const res = await handleMeta(ctx(), "movie", "onedrive:d1:i2");
    expect(res.meta.description).toBe("1.00 MB");
    expect(res.meta.description).not.toContain("•");
  });

  it("uses empty driveId when 'me' segment is provided", async () => {
    const spy = vi.spyOn(item, "getItem").mockResolvedValue({ id: "i3", name: "Film.mp4", size: 500_000, file: { mimeType: "video/mp4" } });
    await handleMeta(ctx(), "movie", "onedrive:me:i3");
    expect(spy).toHaveBeenCalledWith(expect.anything(), { driveId: "", itemId: "i3" }, expect.anything());
  });

  it("uses empty driveId for item with empty drive segment in id", async () => {
    // id like "onedrive::i4" has empty driveId segment (not "me"), exercising driveId ?? "" fallback
    const spy = vi.spyOn(item, "getItem").mockResolvedValue({ id: "i4", name: "Short.mp4", size: 2048, file: { mimeType: "video/mp4" } });
    await handleMeta(ctx(), "movie", "onedrive::i4");
    expect(spy).toHaveBeenCalledWith(expect.anything(), { driveId: "", itemId: "i4" }, expect.anything());
  });
});
