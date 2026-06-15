import type { StreamRequest } from "./types";

export function sanitiseTitle(name: string): string {
  return name
    .replace(/[''']/g, "")              // strip apostrophes without inserting a space
    .replace(/[^\p{L}\p{N}\s]/gu, " ") // other punctuation/symbols → space
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Graph `search(q=)` is a single relevance-ranked full-text term and cannot
 * express Drive's boolean grammar, so we search by sanitised title only and
 * enforce year/episode/quality constraints in post-filtering (see filter.ts).
 */
export function buildSearchTerm(request: StreamRequest): string {
  return sanitiseTitle(request.meta.name);
}
