import { describe, it, expect, vi, beforeEach } from "vitest";
import { searchFiles, toDriveRef } from "../../src/onedrive/search";
import { buildContext, resetTokenCache } from "../../src/context";

const env = { CLIENT_ID: "id", CLIENT_SECRET: "s", REFRESH_TOKEN: "rt" };
const noSleep = { sleep: () => Promise.resolve() };

function pageResponse(items: any[]) {
  return new Response(JSON.stringify({ value: items }), { status: 200 });
}
function tokenResponse() {
  return new Response(JSON.stringify({ access_token: "AT", expires_in: 3600, token_type: "Bearer" }), { status: 200 });
}

beforeEach(() => { resetTokenCache(); });

describe("toDriveRef", () => {
  it("uses parentReference.driveId + id for owned items", () => {
    expect(toDriveRef({ id: "i1", name: "a", size: 1, parentReference: { driveId: "d1" } })).toEqual({ driveId: "d1", itemId: "i1" });
  });
  it("resolves remoteItem for shared items", () => {
    expect(toDriveRef({ id: "x", name: "a", size: 1, remoteItem: { id: "r1", parentReference: { driveId: "d2" } } })).toEqual({ driveId: "d2", itemId: "r1" });
  });
  it("falls back to empty driveId when remoteItem has no parentReference", () => {
    expect(toDriveRef({ id: "x", name: "a", size: 1, remoteItem: { id: "r1" } })).toEqual({ driveId: "", itemId: "r1" });
  });
});

describe("searchFiles", () => {
  it("queries own drive, dedupes results, and returns drive items", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(tokenResponse())
      .mockResolvedValueOnce(pageResponse([{ id: "1", name: "Movie.2008.1080p.mkv", size: 100, parentReference: { driveId: "d1" } }, { id: "1", name: "dup", size: 100, parentReference: { driveId: "d1" } }]));
    const ctx = buildContext(new Request("https://a.test/"), env, fetchMock as any);
    const items = await searchFiles(ctx, "Movie", noSleep);
    expect(items.length).toBe(1);
    expect(items[0]!.id).toBe("1");
    const searchCall = String(fetchMock.mock.calls[1]![0]);
    expect(searchCall).toContain("/me/drive/root/search(q='Movie')");
    expect(searchCall).toContain("$select=");
    expect(searchCall).toContain("remoteItem");
  });

  it("includes a shared item resolved via remoteItem", async () => {
    const sharedItem = {
      id: "x",
      name: "Shared.mkv",
      size: 500,
      remoteItem: { id: "r1", parentReference: { driveId: "d2" } },
    };
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(tokenResponse())
      .mockResolvedValueOnce(pageResponse([sharedItem]));
    const ctx = buildContext(new Request("https://a.test/"), env, fetchMock as any);
    const items = await searchFiles(ctx, "Shared", noSleep);
    expect(items.length).toBe(1);
    expect(items[0]!.id).toBe("x");
    // toDriveRef on a remoteItem should yield the remote drive coordinates
    expect(toDriveRef(items[0]!)).toEqual({ driveId: "d2", itemId: "r1" });
  });

  it("returns an owned item with no parentReference, resolving to driveId ''", async () => {
    const noRefItem = { id: "n1", name: "NoRef.mkv", size: 100 };
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(tokenResponse())
      .mockResolvedValueOnce(pageResponse([noRefItem]));
    const ctx = buildContext(new Request("https://a.test/"), env, fetchMock as any);
    const items = await searchFiles(ctx, "NoRef", noSleep);
    expect(items.length).toBe(1);
    expect(toDriveRef(items[0]!)).toEqual({ driveId: "", itemId: "n1" });
  });

  it("also searches each configured drive id", async () => {
    const cfgEnv = { ...env, DRIVE_IDS: "dX" };
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(tokenResponse())
      .mockResolvedValueOnce(pageResponse([{ id: "1", name: "a.mkv", size: 1, parentReference: { driveId: "d1" } }]))
      .mockResolvedValueOnce(pageResponse([{ id: "2", name: "b.mkv", size: 1, parentReference: { driveId: "dX" } }]));
    const ctx = buildContext(new Request("https://a.test/"), cfgEnv, fetchMock as any);
    const items = await searchFiles(ctx, "a", noSleep);
    expect(items.map((i) => i.id).sort()).toEqual(["1", "2"]);
    expect(String(fetchMock.mock.calls[2]![0])).toContain("/drives/dX/root/search(q='a')");
  });

  it("escapes apostrophes in the query term", async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(tokenResponse()).mockResolvedValueOnce(pageResponse([]));
    const ctx = buildContext(new Request("https://a.test/"), env, fetchMock as any);
    await searchFiles(ctx, "Marvel's Avengers", noSleep);
    expect(String(fetchMock.mock.calls[1]![0])).toContain("q='Marvel''s Avengers'");
  });

  it("stops searching additional drives once the cap is reached", async () => {
    // Set MAX_FILES=1 so the cap is filled by the first drive; second drive must be skipped
    const cfgEnv = { ...env, DRIVE_IDS: "dX", MAX_FILES: "1" };
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(tokenResponse())
      .mockResolvedValueOnce(pageResponse([{ id: "1", name: "a.mkv", size: 1, parentReference: { driveId: "d1" } }]));
    const ctx = buildContext(new Request("https://a.test/"), cfgEnv, fetchMock as any);
    const items = await searchFiles(ctx, "a", noSleep);
    expect(items.length).toBe(1);
    // Only token + own-drive call; the /drives/dX call must NOT have happened
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
