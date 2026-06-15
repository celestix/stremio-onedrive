import type { ContentType, Meta } from "../metadata/types";

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Build a fuzzy title regex: each run of non-alphanumerics becomes an optional separator. */
function titleRegex(name: string): RegExp {
  const tokens = name.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean).map(escapeRegex);
  const pattern = tokens.join("[^a-z0-9]*");
  return new RegExp(pattern, "i");
}

export function titleMatches(name: string, meta: Meta, type: ContentType): boolean {
  if (!titleRegex(meta.name).test(name)) return false;
  if (type === "movie" && meta.year) {
    // Use only the 4-digit year to keep the RegExp safe from malformed metadata.
    const year = meta.year.match(/\d{4}/)?.[0];
    if (year) return new RegExp(`(?<![0-9])${year}(?![0-9])`).test(name);
  }
  return true;
}
