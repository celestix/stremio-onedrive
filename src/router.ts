import type { RequestContext } from "./context";
import type { ContentType } from "./metadata/types";
import { buildManifest } from "./manifest";
import { validateConfig } from "./config/validate";
import { handleStream } from "./stream/handler";
import { handlePlayback } from "./stream/playback";
import { handleCatalog } from "./catalog/handler";
import { handleMeta } from "./catalog/meta";
import { json, redirect, notFound } from "./http/responses";
import { CORS_HEADERS } from "./http/headers";
import { createErrorStream } from "./http/errors";

const STREAM = /^\/stream\/(movie|series)\/(.+)\.json$/;
const CATALOG = /^\/catalog\/(movie|series)\/([^/]+)(?:\/(.+))?\.json$/;
const META = /^\/meta\/(movie|series)\/(.+)\.json$/;
// The third (name) group is required so the route only matches with a name segment; it is cosmetic and not passed to the handler.
const PLAYBACK = /^\/playback\/([^/]+)\/([^/]+)\/(.+)$/;

function message(err: unknown): string {
  return err instanceof Error ? err.message : String(err);
}

function parseExtra(s?: string): { search?: string; skip?: string } {
  if (!s) return {};
  const params = new URLSearchParams(s);
  const out: { search?: string; skip?: string } = {};
  const search = params.get("search");
  const skip = params.get("skip");
  if (search) out.search = search;
  if (skip) out.skip = skip;
  return out;
}

export async function route(ctx: RequestContext, request: Request): Promise<Response> {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS_HEADERS });

  const path = new URL(request.url).pathname;
  if (path === "/") return redirect(`${ctx.baseUrl}/manifest.json`);
  if (path === "/manifest.json") return json(buildManifest(ctx.config), { cacheMaxAge: 3600 });

  let m: RegExpMatchArray | null;

  if ((m = path.match(STREAM))) {
    const type = m[1] as ContentType;
    const id = decodeURIComponent(m[2]!);
    try {
      validateConfig(ctx.config);
      return json(await handleStream(ctx, type, id), { cacheMaxAge: 300 });
    } catch (err) {
      return json({ streams: [createErrorStream(message(err))] });
    }
  }

  if ((m = path.match(CATALOG))) {
    const id = decodeURIComponent(m[2]!);
    const extra = parseExtra(m[3] ? decodeURIComponent(m[3]) : undefined);
    try {
      validateConfig(ctx.config);
      return json(await handleCatalog(ctx, m[1]!, id, extra), { cacheMaxAge: 300 });
    } catch (err) {
      return json({ metas: [], error: message(err) }, { status: 500 });
    }
  }

  if ((m = path.match(META))) {
    const id = decodeURIComponent(m[2]!);
    try {
      validateConfig(ctx.config);
      return json(await handleMeta(ctx, m[1]!, id), { cacheMaxAge: 300 });
    } catch (err) {
      return json({ error: message(err) }, { status: 500 });
    }
  }

  if ((m = path.match(PLAYBACK))) {
    try {
      validateConfig(ctx.config);
      return await handlePlayback(ctx, decodeURIComponent(m[1]!), decodeURIComponent(m[2]!), request.headers.get("Range"));
    } catch (err) {
      return json({ error: message(err) }, { status: 502 });
    }
  }

  return notFound();
}
