import type { RequestContext } from "../context";
import type { Meta } from "./types";

export async function getImdbSuggestionMeta(ctx: RequestContext, id: string): Promise<Meta | null> {
  const res = await ctx.fetch(`https://v3.sg.media-imdb.com/suggestion/a/${id}.json`);
  if (!res.ok) return null;
  const data = (await res.json()) as { d?: { id?: string; l?: string; y?: number }[] };
  const hit = data.d?.find((e) => e.id?.startsWith("tt") && e.l);
  if (!hit?.l) return null;
  return { name: hit.l, year: hit.y ? String(hit.y) : undefined };
}
