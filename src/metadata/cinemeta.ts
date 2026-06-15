import type { RequestContext } from "../context";
import type { ContentType, Meta } from "./types";

export async function getCinemetaMeta(ctx: RequestContext, type: ContentType, id: string): Promise<Meta | null> {
  const res = await ctx.fetch(`https://v3-cinemeta.strem.io/meta/${type}/${id}.json`);
  if (!res.ok) return null;
  const data = (await res.json()) as { meta?: { name?: string; year?: string; releaseInfo?: string } };
  const meta = data.meta;
  if (!meta?.name) return null;
  const year = meta.year ?? meta.releaseInfo?.match(/\d{4}/)?.[0];
  return { name: meta.name, year };
}
