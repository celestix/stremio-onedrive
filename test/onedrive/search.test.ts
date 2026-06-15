import { describe, it, expect, vi, beforeEach } from "vitest";
import { searchFiles, toDriveRef } from "../../src/onedrive/search";
import { buildContext, resetTokenCache } from "../../src/context";

const env = { CLIENT_ID: "id", CLIENT_SECRET: "s", REFRESH_TOKEN: "rt" };
const noSleep = { sleep: () => Promise.resolve() };

function pageResponse(items: any[]) {
  return new Response(JSON.stringify({ value: items }), { status: 200 });
}
function tokenResponse() {
  return new Response(
    JSON.stringify({ access_token: "AT", expires_in: 3600, token_type: "Bearer" }),
    { status: 200 },
  );
}

/**
 * Build a URL-routing fetch fake. Each handler is a [RegExp, () => Response] pair.
 * The first matching pattern wins. Falls back to an empty-value 200 by default,
 * or to a custom fallback if provided.
 */
function routedFetch(
  handlers: Array<[RegExp, () => Response]>,
  fallback?: () => Response,
) {
  return vi.fn(async (input: any) => {
    const url = String(typeof input === "string" ? input : input.url ?? input);
    for (const [re, fn] of handlers) if (re.test(url)) return fn();
    return (fallback ?? (() => new Response(JSON.stringify({ value: [] }), { status: 200 })))();
  });
}

beforeEach(() => {
  resetTokenCache();
});

describe("toDriveRef", () => {
  it("uses parentReference.driveId + id for owned items", () => {
    expect(
      toDriveRef({ id: "i1", name: "a", size: 1, parentReference: { driveId: "d1" } }),
    ).toEqual({ driveId: "d1", itemId: "i1" });
  });
  it("resolves remoteItem for shared items", () => {
    expect(
      toDriveRef({ id: "x", name: "a", size: 1, remoteItem: { id: "r1", parentReference: { driveId: "d2" } } }),
    ).toEqual({ driveId: "d2", itemId: "r1" });
  });
  it("falls back to empty driveId when remoteItem has no parentReference", () => {
    expect(
      toDriveRef({ id: "x", name: "a", size: 1, remoteItem: { id: "r1" } }),
    ).toEqual({ driveId: "", itemId: "r1" });
  });
});

describe("searchFiles", () => {
  it("queries own drive root, dedupes results, and returns drive items", async () => {
    const fetchMock = routedFetch([
      [/oauth2\/v2\.0\/token/, () => tokenResponse()],
      [/sharedWithMe/, () => pageResponse([])],
      [/\/search\(/, () => pageResponse([
        { id: "1", name: "Movie.2008.1080p.mkv", size: 100, parentReference: { driveId: "d1" } },
        { id: "1", name: "dup", size: 100, parentReference: { driveId: "d1" } },
      ])],
    ]);
    const ctx = buildContext(new Request("https://a.test/"), env, fetchMock as any);
    const items = await searchFiles(ctx, "Movie", noSleep);
    expect(items.length).toBe(1);
    expect(items[0]!.id).toBe("1");

    // Verify that the search call hit /me/drive/root/search(q='Movie') with $select and remoteItem
    const calls = (fetchMock.mock.calls as any[][]).map((c) => String(c[0]));
    const searchCall = calls.find((u) => u.includes("/search("));
    expect(searchCall).toBeDefined();
    expect(searchCall).toContain("/me/drive/root/search(q='Movie')");
    expect(searchCall).toContain("$select=");
    expect(searchCall).toContain("remoteItem");
  });

  it("includes a shared item resolved via remoteItem in the search results", async () => {
    const sharedItem = {
      id: "x",
      name: "Shared.mkv",
      size: 500,
      remoteItem: { id: "r1", parentReference: { driveId: "d2" } },
    };
    const fetchMock = routedFetch([
      [/oauth2\/v2\.0\/token/, () => tokenResponse()],
      [/sharedWithMe/, () => pageResponse([])],
      [/\/search\(/, () => pageResponse([sharedItem])],
    ]);
    const ctx = buildContext(new Request("https://a.test/"), env, fetchMock as any);
    const items = await searchFiles(ctx, "Shared", noSleep);
    expect(items.length).toBe(1);
    expect(items[0]!.id).toBe("x");
    // toDriveRef on a remoteItem should yield the remote drive coordinates
    expect(toDriveRef(items[0]!)).toEqual({ driveId: "d2", itemId: "r1" });
  });

  it("returns an owned item with no parentReference, resolving to driveId ''", async () => {
    const noRefItem = { id: "n1", name: "NoRef.mkv", size: 100 };
    const fetchMock = routedFetch([
      [/oauth2\/v2\.0\/token/, () => tokenResponse()],
      [/sharedWithMe/, () => pageResponse([])],
      [/\/search\(/, () => pageResponse([noRefItem])],
    ]);
    const ctx = buildContext(new Request("https://a.test/"), env, fetchMock as any);
    const items = await searchFiles(ctx, "NoRef", noSleep);
    expect(items.length).toBe(1);
    expect(toDriveRef(items[0]!)).toEqual({ driveId: "", itemId: "n1" });
  });

  it("also searches each configured drive id", async () => {
    const cfgEnv = { ...env, DRIVE_IDS: "dX" };
    const fetchMock = routedFetch([
      [/oauth2\/v2\.0\/token/, () => tokenResponse()],
      [/sharedWithMe/, () => pageResponse([])],
      [/\/me\/drive\/root\/search/, () => pageResponse([{ id: "1", name: "a.mkv", size: 1, parentReference: { driveId: "d1" } }])],
      [/\/drives\/dX\/root\/search/, () => pageResponse([{ id: "2", name: "b.mkv", size: 1, parentReference: { driveId: "dX" } }])],
    ]);
    const ctx = buildContext(new Request("https://a.test/"), cfgEnv, fetchMock as any);
    const items = await searchFiles(ctx, "a", noSleep);
    expect(items.map((i) => i.id).sort()).toEqual(["1", "2"]);

    // Verify the configured drive call URL
    const calls = (fetchMock.mock.calls as any[][]).map((c) => String(c[0]));
    const dxCall = calls.find((u) => u.includes("/drives/dX/root/search"));
    expect(dxCall).toBeDefined();
    expect(dxCall).toContain("/drives/dX/root/search(q='a')");
  });

  it("escapes apostrophes in the query term", async () => {
    const fetchMock = routedFetch([
      [/oauth2\/v2\.0\/token/, () => tokenResponse()],
      [/sharedWithMe/, () => pageResponse([])],
      [/\/search\(/, () => pageResponse([])],
    ]);
    const ctx = buildContext(new Request("https://a.test/"), env, fetchMock as any);
    await searchFiles(ctx, "Marvel's Avengers", noSleep);

    const calls = (fetchMock.mock.calls as any[][]).map((c) => String(c[0]));
    const searchCall = calls.find((u) => u.includes("/search("));
    expect(searchCall).toContain("q='Marvel''s Avengers'");
  });

  it("stops searching additional drives once the cap is reached (sharedWithMe skipped too)", async () => {
    // Set MAX_FILES=1 so the cap is filled by the first drive; second drive and sharedWithMe must be skipped
    const cfgEnv = { ...env, DRIVE_IDS: "dX", MAX_FILES: "1" };
    const sharedMock = vi.fn(() => pageResponse([]));
    const fetchMock = routedFetch([
      [/oauth2\/v2\.0\/token/, () => tokenResponse()],
      [/sharedWithMe/, sharedMock],
      [/\/search\(/, () => pageResponse([{ id: "1", name: "a.mkv", size: 1, parentReference: { driveId: "d1" } }])],
    ]);
    const ctx = buildContext(new Request("https://a.test/"), cfgEnv, fetchMock as any);
    const items = await searchFiles(ctx, "a", noSleep);
    expect(items.length).toBe(1);
    // sharedWithMe must NOT have been called because cap was already reached
    expect(sharedMock).not.toHaveBeenCalled();
  });

  // ── I1: folderIds scoping ────────────────────────────────────────────────

  it("searches configured folderIds instead of drive root when folderIds are set", async () => {
    const cfgEnv = { ...env, FOLDER_IDS: "folderA,folderB" };
    const fetchMock = routedFetch([
      [/oauth2\/v2\.0\/token/, () => tokenResponse()],
      [/sharedWithMe/, () => pageResponse([])],
      [/\/me\/drive\/items\/folderA\/search/, () => pageResponse([{ id: "1", name: "x.mkv", size: 1, parentReference: { driveId: "d1" } }])],
      [/\/me\/drive\/items\/folderB\/search/, () => pageResponse([{ id: "2", name: "y.mkv", size: 1, parentReference: { driveId: "d1" } }])],
    ]);
    const ctx = buildContext(new Request("https://a.test/"), cfgEnv, fetchMock as any);
    const items = await searchFiles(ctx, "x", noSleep);
    expect(items.map((i) => i.id).sort()).toEqual(["1", "2"]);

    const calls = (fetchMock.mock.calls as any[][]).map((c) => String(c[0]));
    // Must hit folder-scoped paths
    expect(calls.some((u) => u.includes("/me/drive/items/folderA/search"))).toBe(true);
    expect(calls.some((u) => u.includes("/me/drive/items/folderB/search"))).toBe(true);
    // Must NOT fall back to the drive root
    expect(calls.some((u) => u.includes("/me/drive/root/search"))).toBe(false);
  });

  // ── I2: sharedWithMe ────────────────────────────────────────────────────

  it("returns sharedWithMe items whose name matches the search term", async () => {
    const matchingShared = { id: "s1", name: "Inception 2010.mkv", size: 800, remoteItem: { id: "rs1", parentReference: { driveId: "sharedDrive" } } };
    const nonMatchingShared = { id: "s2", name: "Something Else.avi", size: 200, remoteItem: { id: "rs2", parentReference: { driveId: "sharedDrive" } } };
    const fetchMock = routedFetch([
      [/oauth2\/v2\.0\/token/, () => tokenResponse()],
      [/sharedWithMe/, () => pageResponse([matchingShared, nonMatchingShared])],
      [/\/search\(/, () => pageResponse([])],
    ]);
    const ctx = buildContext(new Request("https://a.test/"), env, fetchMock as any);
    const items = await searchFiles(ctx, "inception", noSleep);
    expect(items.length).toBe(1);
    expect(items[0]!.id).toBe("s1");
    expect(toDriveRef(items[0]!)).toEqual({ driveId: "sharedDrive", itemId: "rs1" });
  });

  it("excludes sharedWithMe items whose name does not match the search term", async () => {
    const nonMatchingShared = { id: "s1", name: "Unrelated File.mkv", size: 200, remoteItem: { id: "rs1", parentReference: { driveId: "d2" } } };
    const fetchMock = routedFetch([
      [/oauth2\/v2\.0\/token/, () => tokenResponse()],
      [/sharedWithMe/, () => pageResponse([nonMatchingShared])],
      [/\/search\(/, () => pageResponse([])],
    ]);
    const ctx = buildContext(new Request("https://a.test/"), env, fetchMock as any);
    const items = await searchFiles(ctx, "Matrix", noSleep);
    expect(items.length).toBe(0);
  });

  it("ignores a non-200 sharedWithMe response without throwing", async () => {
    const fetchMock = routedFetch([
      [/oauth2\/v2\.0\/token/, () => tokenResponse()],
      [/sharedWithMe/, () => new Response("Forbidden", { status: 403 })],
      [/\/search\(/, () => pageResponse([{ id: "1", name: "a.mkv", size: 1, parentReference: { driveId: "d1" } }])],
    ]);
    const ctx = buildContext(new Request("https://a.test/"), env, fetchMock as any);
    let items: any[];
    await expect(
      (async () => { items = await searchFiles(ctx, "a", noSleep); })()
    ).resolves.not.toThrow();
    expect(items!.length).toBe(1);
    expect(items![0].id).toBe("1");
  });

  it("dedupes items that appear both in a drive search and sharedWithMe", async () => {
    const sharedItem = {
      id: "x",
      name: "Shared.mkv",
      size: 500,
      remoteItem: { id: "r1", parentReference: { driveId: "d2" } },
    };
    const fetchMock = routedFetch([
      [/oauth2\/v2\.0\/token/, () => tokenResponse()],
      // sharedWithMe returns the same item (same remoteItem id + drive)
      [/sharedWithMe/, () => pageResponse([sharedItem])],
      // drive search also returns it
      [/\/search\(/, () => pageResponse([sharedItem])],
    ]);
    const ctx = buildContext(new Request("https://a.test/"), env, fetchMock as any);
    const items = await searchFiles(ctx, "Shared", noSleep);
    expect(items.length).toBe(1);
  });
});
