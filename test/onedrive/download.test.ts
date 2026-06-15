import { describe, it, expect, vi, beforeEach } from "vitest";
import { getDownloadUrl } from "../../src/onedrive/download";
import { buildContext, resetTokenCache } from "../../src/context";

const env = { CLIENT_ID: "id", CLIENT_SECRET: "s", REFRESH_TOKEN: "rt" };
const noSleep = { sleep: () => Promise.resolve() };
function tokenResponse() {
  return new Response(JSON.stringify({ access_token: "AT", expires_in: 3600, token_type: "Bearer" }), { status: 200 });
}

beforeEach(() => { resetTokenCache(); });

describe("getDownloadUrl", () => {
  it("resolves a fresh pre-authenticated url via /drives/{driveId}/items/{itemId}", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(tokenResponse())
      .mockResolvedValueOnce(new Response(JSON.stringify({ id: "i1", "@microsoft.graph.downloadUrl": "https://cdn.1drv/x" }), { status: 200 }));
    const ctx = buildContext(new Request("https://a.test/"), env, fetchMock as any);
    const url = await getDownloadUrl(ctx, { driveId: "d1", itemId: "i1" }, noSleep);
    expect(url).toBe("https://cdn.1drv/x");
    expect(String(fetchMock.mock.calls[1]![0])).toContain("/drives/d1/items/i1?$select=@microsoft.graph.downloadUrl");
  });

  it("falls back to /me/drive/items when driveId is empty", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(tokenResponse())
      .mockResolvedValueOnce(new Response(JSON.stringify({ "@microsoft.graph.downloadUrl": "https://cdn/y" }), { status: 200 }));
    const ctx = buildContext(new Request("https://a.test/"), env, fetchMock as any);
    const url = await getDownloadUrl(ctx, { driveId: "", itemId: "i9" }, noSleep);
    expect(url).toBe("https://cdn/y");
    expect(String(fetchMock.mock.calls[1]![0])).toContain("/me/drive/items/i9");
  });

  it("throws when no download url is returned", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(tokenResponse())
      .mockResolvedValueOnce(new Response(JSON.stringify({ id: "i1" }), { status: 200 }));
    const ctx = buildContext(new Request("https://a.test/"), env, fetchMock as any);
    await expect(getDownloadUrl(ctx, { driveId: "d1", itemId: "i1" }, noSleep)).rejects.toThrow(/download url/i);
  });

  it("throws when the item fetch is non-ok", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(tokenResponse())
      .mockResolvedValueOnce(new Response("Forbidden", { status: 403 }));
    const ctx = buildContext(new Request("https://a.test/"), env, fetchMock as any);
    await expect(getDownloadUrl(ctx, { driveId: "d1", itemId: "i1" }, noSleep)).rejects.toThrow(/resolve item/i);
  });
});
