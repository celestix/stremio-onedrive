import { CORS_HEADERS, cacheHeaders } from "./headers";

export interface JsonOptions {
  status?: number;
  cacheMaxAge?: number;
}

export function json(body: unknown, opts: JsonOptions = {}): Response {
  const headers: Record<string, string> = {
    "content-type": "application/json; charset=utf-8",
    ...CORS_HEADERS,
  };
  if (opts.cacheMaxAge !== undefined) Object.assign(headers, cacheHeaders(opts.cacheMaxAge));
  return new Response(JSON.stringify(body), { status: opts.status ?? 200, headers });
}

export function redirect(location: string): Response {
  return new Response(null, {
    status: 302,
    headers: { location, ...CORS_HEADERS },
  });
}

export function notFound(): Response {
  return json({ error: "Not found" }, { status: 404 });
}

export function badRequest(message = "Bad request"): Response {
  return json({ error: message }, { status: 400 });
}
