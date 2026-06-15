import type { RequestContext } from "../context";
import { getDownloadUrl } from "../onedrive/download";
import { redirect } from "../http/responses";
import { CORS_HEADERS } from "../http/headers";
import type { ClientDeps } from "../onedrive/client";

export async function handlePlayback(
  ctx: RequestContext,
  driveSeg: string,
  itemId: string,
  range: string | null,
  deps: ClientDeps = {},
): Promise<Response> {
  const ref = { driveId: driveSeg === "me" ? "" : driveSeg, itemId };
  const downloadUrl = await getDownloadUrl(ctx, ref, deps);

  if (!ctx.config.proxiedPlayback) {
    return redirect(downloadUrl);
  }

  const upstream = await ctx.fetch(downloadUrl, {
    headers: range ? { Range: range } : {},
  });
  const headers: Record<string, string> = { ...CORS_HEADERS, "Accept-Ranges": "bytes" };
  const cr = upstream.headers.get("content-range");
  const cl = upstream.headers.get("content-length");
  const ct = upstream.headers.get("content-type");
  if (cr) headers["Content-Range"] = cr;
  if (cl) headers["Content-Length"] = cl;
  if (ct) headers["Content-Type"] = ct;
  return new Response(upstream.body, { status: upstream.status, headers });
}
