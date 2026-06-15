import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { getAccessToken } from "../../src/onedrive/auth";
import { buildContext, resetTokenCache } from "../../src/context";

const env = { CLIENT_ID: "id", CLIENT_SECRET: "secret", REFRESH_TOKEN: "rt" };

function tokenResponse(token: string, expiresIn = 3600, refresh?: string) {
  return new Response(
    JSON.stringify({ access_token: token, expires_in: expiresIn, token_type: "Bearer", ...(refresh ? { refresh_token: refresh } : {}) }),
    { status: 200, headers: { "content-type": "application/json" } },
  );
}

function tokenResponseFactory(token: string, expiresIn = 3600, refresh?: string) {
  return () => Promise.resolve(tokenResponse(token, expiresIn, refresh));
}

beforeEach(() => { resetTokenCache(); vi.useFakeTimers(); vi.setSystemTime(0); });
afterEach(() => { vi.useRealTimers(); });

describe("getAccessToken", () => {
  it("exchanges the refresh token and returns the access token", async () => {
    const fetchMock = vi.fn().mockImplementation(tokenResponseFactory("AT1"));
    const ctx = buildContext(new Request("https://a.test/"), env, fetchMock as any);
    expect(await getAccessToken(ctx)).toBe("AT1");
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(String(url)).toBe("https://login.microsoftonline.com/common/oauth2/v2.0/token");
    expect((init.body as URLSearchParams).get("grant_type")).toBe("refresh_token");
    expect((init.body as URLSearchParams).get("scope")).toContain("offline_access");
  });

  it("caches the token across calls until near expiry", async () => {
    const fetchMock = vi.fn().mockImplementation(tokenResponseFactory("AT1", 3600));
    const ctx = buildContext(new Request("https://a.test/"), env, fetchMock as any);
    await getAccessToken(ctx);
    await getAccessToken(ctx);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    vi.setSystemTime(3600 * 1000); // past expiry
    await getAccessToken(ctx);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("persists a rotated refresh token to KV and reuses it", async () => {
    const store = new Map<string, string>();
    const kv = {
      get: (k: string) => Promise.resolve(store.get(k) ?? null),
      put: (k: string, v: string) => { store.set(k, v); return Promise.resolve(); },
    };
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(tokenResponse("AT1", 3600, "rt2"))
      .mockResolvedValueOnce(tokenResponse("AT2", 3600));
    const ctx = buildContext(new Request("https://a.test/"), { ...env, TOKENS: kv as any }, fetchMock as any);
    await getAccessToken(ctx);
    expect(store.get("refresh_token")).toBe("rt2");
    // next refresh uses the rotated token from KV
    resetTokenCache();
    vi.setSystemTime(3600 * 1000);
    await getAccessToken(ctx);
    const body = fetchMock.mock.calls[1]![1].body as URLSearchParams;
    expect(body.get("refresh_token")).toBe("rt2");
  });

  it("throws a clear error when the token endpoint fails", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response("nope", { status: 400 }));
    const ctx = buildContext(new Request("https://a.test/"), env, fetchMock as any);
    await expect(getAccessToken(ctx)).rejects.toThrow(/token request failed/i);
  });
});
