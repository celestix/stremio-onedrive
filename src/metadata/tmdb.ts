import type { RequestContext } from "../context";
import type { ContentType, Meta } from "./types";

const BASE = "https://api.themoviedb.org/3";

function yearOf(date?: string): string | undefined {
  return date?.match(/\d{4}/)?.[0];
}

export async function getTmdbMeta(ctx: RequestContext, type: ContentType, id: string): Promise<Meta | null> {
  const key = ctx.config.tmdbApiKey;
  if (!key) return null;

  if (id.startsWith("tmdb:")) {
    const tmdbId = id.slice("tmdb:".length);
    const path = type === "movie" ? "movie" : "tv";
    const res = await ctx.fetch(`${BASE}/${path}/${tmdbId}?api_key=${key}`);
    if (!res.ok) return null;
    const d = (await res.json()) as { title?: string; name?: string; release_date?: string; first_air_date?: string };
    const name = d.title ?? d.name;
    if (!name) return null;
    return { name, year: yearOf(d.release_date ?? d.first_air_date) };
  }

  const res = await ctx.fetch(`${BASE}/find/${id}?api_key=${key}&external_source=imdb_id`);
  if (!res.ok) return null;
  const d = (await res.json()) as {
    movie_results?: { title?: string; release_date?: string }[];
    tv_results?: { name?: string; first_air_date?: string }[];
  };
  if (type === "movie" && d.movie_results?.[0]?.title) {
    return { name: d.movie_results[0].title, year: yearOf(d.movie_results[0].release_date) };
  }
  if (type === "series" && d.tv_results?.[0]?.name) {
    return { name: d.tv_results[0].name, year: yearOf(d.tv_results[0].first_air_date) };
  }
  return null;
}
