import { describe, it, expect, vi, beforeEach } from "vitest";
import { handlePlayback } from "../../src/stream/playback";
import { buildContext, resetTokenCache } from "../../src/context";

const env = { CLIENT_ID: "a", CLIENT_SECRET: "b", REFRESH_TOKEN: "c" };
const noSleep = { sleep: () => Promise.resolve() };
beforeEach(() => { resetTokenCache(); });
function tokenResponse() {
  return new Response(JSON.stringify({ access_token: "AT", expires_in: 3600, token_type: "Bearer" }), { status: 200 });
}
function itemResponse(url: string) {
  return new Response(JSON.stringify({ "@microsoft.graph.downloadUrl": url }), { status: 200 });
}

describe("handlePlayback", () => {
  it("default mode 302-redirects to a fresh download url", async () => {
    const m = vi.fn().mockResolvedValueOnce(tokenResponse()).mockResolvedValueOnce(itemResponse("https://cdn.1drv/x"));
    const ctx = buildContext(new Request("https://addon.test/"), env, m as any);
    const res = await handlePlayback(ctx, "d1", "i1", null, noSleep);
    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toBe("https://cdn.1drv/x");
  });

  it("maps the 'me' segment to the default drive", async () => {
    const m = vi.fn().mockResolvedValueOnce(tokenResponse()).mockResolvedValueOnce(itemResponse("https://cdn/y"));
    const ctx = buildContext(new Request("https://addon.test/"), env, m as any);
    await handlePlayback(ctx, "me", "i2", null, noSleep);
    expect(String(m.mock.calls[1]![0])).toContain("/me/drive/items/i2");
  });

  it("proxy mode with no Range sends empty headers object", async () => {
    const proxyEnv = { ...env, PROXIED_PLAYBACK: "true" };
    const body = new Response("full", { status: 200 });
    const m = vi.fn()
      .mockResolvedValueOnce(tokenResponse())
      .mockResolvedValueOnce(itemResponse("https://cdn/w"))
      .mockResolvedValueOnce(body);
    const ctx = buildContext(new Request("https://addon.test/"), proxyEnv, m as any);
    const res = await handlePlayback(ctx, "d1", "i1", null, noSleep);
    expect(res.status).toBe(200);
    const downloadCall = m.mock.calls[2]!;
    expect(downloadCall[1]!.headers).toEqual({});
  });

  it("proxy mode forwards Range and relays 206 with content-range", async () => {
    const proxyEnv = { ...env, PROXIED_PLAYBACK: "true" };
    const body = new Response("partial", {
      status: 206,
      headers: { "content-range": "bytes 0-1/100", "content-length": "2" },
    });
    const m = vi.fn()
      .mockResolvedValueOnce(tokenResponse())
      .mockResolvedValueOnce(itemResponse("https://cdn/z"))
      .mockResolvedValueOnce(body);
    const ctx = buildContext(new Request("https://addon.test/"), proxyEnv, m as any);
    const res = await handlePlayback(ctx, "d1", "i1", "bytes=0-1", noSleep);
    expect(res.status).toBe(206);
    expect(res.headers.get("content-range")).toBe("bytes 0-1/100");
    const downloadCall = m.mock.calls[2]!;
    expect((downloadCall[1]!.headers as Record<string, string>)["Range"]).toBe("bytes=0-1");
  });
});
