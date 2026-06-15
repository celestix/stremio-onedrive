import type { RequestContext } from "../context";
import type { ContentType, Meta } from "./types";
import { getCinemetaMeta } from "./cinemeta";
import { getTmdbMeta } from "./tmdb";
import { getKitsuMeta } from "./kitsu";
import { getImdbSuggestionMeta } from "./imdb";

/** Strip the trailing :season:episode (or :episode) from a stremio video id. */
export function baseId(id: string): string {
  // kitsu:<id> and tmdb:<id> are two-segment bases; strip only trailing :season:episode.
  if (id.startsWith("kitsu:") || id.startsWith("tmdb:")) return id.split(":").slice(0, 2).join(":");
  return id.split(":")[0] ?? id;
}

export async function getMetadata(ctx: RequestContext, type: ContentType, id: string): Promise<Meta | null> {
  const base = baseId(id);

  if (base.startsWith("kitsu")) {
    return getKitsuMeta(ctx, type, base);
  }

  if (ctx.config.tmdbApiKey) {
    const tmdb = await getTmdbMeta(ctx, type, base);
    if (tmdb) return tmdb;
  }

  const cine = await getCinemetaMeta(ctx, type, base);
  if (cine) return cine;

  if (base.startsWith("tt")) {
    return getImdbSuggestionMeta(ctx, base);
  }
  return null;
}
