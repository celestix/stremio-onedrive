import type { RequestContext } from "../context";

const GRAPH_BASE = "https://graph.microsoft.com/v1.0";
const USER_AGENT = "NONISV|celestix|StremioOneDrive/1.0";
const MAX_RETRIES = 4;

export interface GraphFetchOptions {
  token: string;
  range?: string;
  method?: string;
}

export interface ClientDeps {
  sleep?: (ms: number) => Promise<void>;
}

const realSleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

function toUrl(pathOrUrl: string): string {
  return pathOrUrl.startsWith("http") ? pathOrUrl : `${GRAPH_BASE}${pathOrUrl}`;
}

export async function graphFetch(
  ctx: RequestContext,
  pathOrUrl: string,
  opts: GraphFetchOptions,
  deps: ClientDeps = {},
): Promise<Response> {
  const sleep = deps.sleep ?? realSleep;
  const headers: Record<string, string> = {
    Authorization: `Bearer ${opts.token}`,
    "User-Agent": USER_AGENT,
  };
  if (opts.range) headers["Range"] = opts.range;

  let attempt = 0;
  // eslint-disable-next-line no-constant-condition
  while (true) {
    const res = await ctx.fetch(toUrl(pathOrUrl), { method: opts.method ?? "GET", headers });
    if (res.status !== 429 && res.status !== 503) return res;
    if (attempt >= MAX_RETRIES) {
      throw new Error(`OneDrive request throttled (${res.status}) after ${attempt + 1} attempts`);
    }
    const retryAfter = Number(res.headers.get("retry-after") ?? "0");
    const backoff = retryAfter > 0 ? retryAfter * 1000 : Math.min(2 ** attempt * 500, 8000);
    await sleep(backoff);
    attempt++;
  }
}

export async function followPages(
  ctx: RequestContext,
  startPath: string,
  token: string,
  cap: number,
  deps: ClientDeps = {},
): Promise<unknown[]> {
  const items: unknown[] = [];
  let next: string | undefined = startPath;
  while (next && items.length < cap) {
    const res = await graphFetch(ctx, next, { token }, deps);
    if (!res.ok) break;
    const page = (await res.json()) as { value?: unknown[]; "@odata.nextLink"?: string };
    if (Array.isArray(page.value)) items.push(...page.value);
    next = page["@odata.nextLink"];
  }
  return items.slice(0, cap);
}
