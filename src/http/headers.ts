export const CORS_HEADERS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "*",
};

export function cacheHeaders(maxAgeSeconds: number): Record<string, string> {
  if (maxAgeSeconds <= 0) {
    return { "Cache-Control": "no-cache, no-store, must-revalidate" };
  }
  return { "Cache-Control": `max-age=${maxAgeSeconds}, public` };
}
