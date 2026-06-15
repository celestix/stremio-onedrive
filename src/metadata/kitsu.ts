import type { RequestContext } from "../context";
import type { ContentType, Meta } from "./types";

export async function getKitsuMeta(ctx: RequestContext, type: ContentType, id: string): Promise<Meta | null> {
  const res = await ctx.fetch(`https://anime-kitsu.strem.fun/meta/${type}/${id}.json`);
  if (!res.ok) return null;
  const data = (await res.json()) as { meta?: { name?: string; year?: string; releaseInfo?: string } };
  const meta = data.meta;
  if (!meta?.name) return null;
  return { name: meta.name, year: meta.year ?? meta.releaseInfo?.match(/\d{4}/)?.[0] };
}
