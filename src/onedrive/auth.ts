import type { RequestContext } from "../context";
import type { TokenResponse } from "./types";

const SCOPE = "offline_access Files.Read.All";
const EXPIRY_SKEW_MS = 60_000; // refresh 60s early
const KV_KEY = "refresh_token";

function tokenEndpoint(tenant: string): string {
  return `https://login.microsoftonline.com/${tenant}/oauth2/v2.0/token`;
}

async function currentRefreshToken(ctx: RequestContext): Promise<string> {
  const kv = ctx.env.TOKENS;
  if (kv) {
    const stored = await kv.get(KV_KEY);
    if (stored) return stored;
  }
  return ctx.config.refreshToken;
}

export async function getAccessToken(ctx: RequestContext): Promise<string> {
  const cached = ctx.tokenCache.current;
  if (cached && cached.expiresAt - EXPIRY_SKEW_MS > Date.now()) {
    return cached.accessToken;
  }

  const refreshToken = await currentRefreshToken(ctx);
  const body = new URLSearchParams({
    client_id: ctx.config.clientId,
    client_secret: ctx.config.clientSecret,
    refresh_token: refreshToken,
    grant_type: "refresh_token",
    scope: SCOPE,
  });

  const res = await ctx.fetch(tokenEndpoint(ctx.config.tenant), {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body,
  });
  if (!res.ok) {
    throw new Error(`OneDrive token request failed: ${res.status} ${res.statusText}`);
  }
  const data = (await res.json()) as TokenResponse;

  ctx.tokenCache.current = {
    accessToken: data.access_token,
    expiresAt: Date.now() + data.expires_in * 1000,
  };

  if (data.refresh_token && ctx.env.TOKENS) {
    await ctx.env.TOKENS.put(KV_KEY, data.refresh_token);
  }
  return data.access_token;
}
