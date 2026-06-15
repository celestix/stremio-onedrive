import { describe, it, expect, vi, beforeEach } from "vitest";
import { getItem } from "../../src/onedrive/item";
import { buildContext, resetTokenCache } from "../../src/context";

const env = { CLIENT_ID: "a", CLIENT_SECRET: "b", REFRESH_TOKEN: "c" };
const noSleep = { sleep: () => Promise.resolve() };
beforeEach(() => { resetTokenCache(); });
function tokenResponse() {
  return new Response(JSON.stringify({ access_token: "AT", expires_in: 3600, token_type: "Bearer" }), { status: 200 });
}

describe("getItem", () => {
  it("fetches a drive item with the expected select fields", async () => {
    const item = { id: "i1", name: "Movie.mkv", size: 5, file: { mimeType: "video/x-matroska" } };
    const m = vi.fn().mockResolvedValueOnce(tokenResponse()).mockResolvedValueOnce(new Response(JSON.stringify(item), { status: 200 }));
    const ctx = buildContext(new Request("https://a.test/"), env, m as any);
    const got = await getItem(ctx, { driveId: "d1", itemId: "i1" }, noSleep);
    expect(got.name).toBe("Movie.mkv");
    const url = String(m.mock.calls[1]![0]);
    expect(url).toContain("/drives/d1/items/i1?$select=");
    expect(url).toContain("name");
  });
  it("throws on a non-200", async () => {
    const m = vi.fn().mockResolvedValueOnce(tokenResponse()).mockResolvedValueOnce(new Response("", { status: 404 }));
    const ctx = buildContext(new Request("https://a.test/"), env, m as any);
    await expect(getItem(ctx, { driveId: "d1", itemId: "x" }, noSleep)).rejects.toThrow(/item/i);
  });

  it("uses /me/drive/items path when driveId is empty", async () => {
    const item = { id: "i2", name: "File.mp4", size: 1, file: { mimeType: "video/mp4" } };
    const m = vi.fn().mockResolvedValueOnce(tokenResponse()).mockResolvedValueOnce(new Response(JSON.stringify(item), { status: 200 }));
    const ctx = buildContext(new Request("https://a.test/"), env, m as any);
    await getItem(ctx, { driveId: "", itemId: "i2" }, noSleep);
    const url = String(m.mock.calls[1]![0]);
    expect(url).toContain("/me/drive/items/i2?$select=");
  });
});
