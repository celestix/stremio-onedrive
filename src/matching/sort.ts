import type { Config, SortField } from "../config/config";
import type { ParsedFile } from "./types";

function rank(value: string, order: readonly string[]): number {
  const i = order.indexOf(value);
  return i === -1 ? order.length : i; // unknown sorts last
}

function bestVisualTagRank(tags: string[], order: readonly string[], hdrEqual: boolean): number {
  if (tags.length === 0) return order.length;
  const normalized = hdrEqual ? tags.map((t) => (t.startsWith("HDR") ? "HDR" : t)) : tags;
  const ord = hdrEqual ? order.map((t) => (t.startsWith("HDR") ? "HDR" : t)) : order;
  return Math.min(...normalized.map((t) => rank(t, ord)));
}

function languageRank(file: ParsedFile, priority?: string): number {
  if (priority && file.languages.includes(priority)) return 0;
  if (file.languages.includes("Multi")) return 1;
  return 2;
}

function compareField(a: ParsedFile, b: ParsedFile, field: SortField, config: Config): number {
  switch (field) {
    case "resolution": return rank(a.resolution, config.resolutions) - rank(b.resolution, config.resolutions);
    case "quality": return rank(a.quality, config.qualities) - rank(b.quality, config.qualities);
    case "size": return b.size - a.size;
    case "visualTag":
      return bestVisualTagRank(a.visualTags, config.visualTags, config.considerHdrTagsAsEqual)
        - bestVisualTagRank(b.visualTags, config.visualTags, config.considerHdrTagsAsEqual);
  }
}

export function sortFiles(files: ParsedFile[], config: Config): ParsedFile[] {
  return [...files].sort((a, b) => {
    if (a.isAudio !== b.isAudio) return a.isAudio ? 1 : -1;
    const lang = languageRank(a, config.prioritiseLanguage) - languageRank(b, config.prioritiseLanguage);
    if (lang !== 0) return lang;
    for (const field of config.sortBy) {
      const cmp = compareField(a, b, field, config);
      if (cmp !== 0) return cmp;
    }
    return 0;
  });
}
