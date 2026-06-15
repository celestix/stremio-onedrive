import { describe, it, expect, vi } from "vitest";
import { graphFetch, followPages } from "../../src/onedrive/client";
import { buildContext } from "../../src/context";

const env = { CLIENT_ID: "id", CLIENT_SECRET: "s", REFRESH_TOKEN: "rt" };
const noSleep = { sleep: () => Promise.resolve() };

function ctxWith(fetchMock: any) {
  return buildContext(new Request("https://a.test/"), env, fetchMock);
}

describe("graphFetch", () => {
  it("prefixes the graph base, sets bearer + user-agent, forwards range", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response("{}", { status: 200 }));
    const ctx = ctxWith(fetchMock);
    await graphFetch(ctx, "/me/drive/root", { token: "AT", range: "bytes=0-1" }, noSleep);
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(String(url)).toBe("https://graph.microsoft.com/v1.0/me/drive/root");
    expect(init.headers["Authorization"]).toBe("Bearer AT");
    expect(init.headers["User-Agent"]).toContain("StremioOneDrive");
    expect(init.headers["Range"]).toBe("bytes=0-1");
  });

  it("retries on 429 honoring Retry-After, then succeeds", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response("", { status: 429, headers: { "retry-after": "2" } }))
      .mockResolvedValueOnce(new Response("{}", { status: 200 }));
    const sleep = vi.fn().mockResolvedValue(undefined);
    const ctx = ctxWith(fetchMock);
    const res = await graphFetch(ctx, "/x", { token: "AT" }, { sleep });
    expect(res.status).toBe(200);
    expect(sleep).toHaveBeenCalledWith(2000);
  });

  it("throws after exhausting retries", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response("", { status: 503, headers: { "retry-after": "0" } }));
    const ctx = ctxWith(fetchMock);
    await expect(graphFetch(ctx, "/x", { token: "AT" }, noSleep)).rejects.toThrow(/throttled|503/i);
  });
});

describe("followPages", () => {
  it("accumulates value[] across @odata.nextLink up to the cap", async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ value: [{ id: "1" }, { id: "2" }], "@odata.nextLink": "https://graph.microsoft.com/v1.0/next" }), { status: 200 }))
      .mockResolvedValueOnce(new Response(JSON.stringify({ value: [{ id: "3" }] }), { status: 200 }));
    const ctx = ctxWith(fetchMock);
    const items = await followPages(ctx, "/me/drive/root/search(q='x')", "AT", 10, noSleep);
    expect(items.map((i: any) => i.id)).toEqual(["1", "2", "3"]);
  });

  it("stops once the cap is reached", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ value: [{ id: "1" }, { id: "2" }], "@odata.nextLink": "https://graph.microsoft.com/v1.0/next" }), { status: 200 }));
    const ctx = ctxWith(fetchMock);
    const items = await followPages(ctx, "/start", "AT", 2, noSleep);
    expect(items.length).toBe(2);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
