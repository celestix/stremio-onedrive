import type { RequestContext } from "../context";
import type { ContentType } from "../metadata/types";
import type { StreamRequest } from "../matching/types";
import { getMetadata } from "../metadata/index";
import { searchFiles } from "../onedrive/search";
import { getItem } from "../onedrive/item";
import { parseFile } from "../matching/parse";
import { buildSearchTerm } from "../matching/query";
import { filterFiles } from "../matching/filter";
import { sortFiles } from "../matching/sort";
import { createStream } from "./build";
import { createErrorStream, type Stream } from "../http/errors";
import type { ClientDeps } from "../onedrive/client";

export interface ParsedStreamId {
  base: string;
  season?: number;
  episode?: number;
}

export function parseStreamId(type: ContentType, id: string): ParsedStreamId {
  const parts = id.split(":");
  if (id.startsWith("kitsu")) {
    const episode = type === "series" ? Number(parts[parts.length - 1]) : undefined;
    return { base: parts.slice(0, 2).join(":"), season: type === "series" ? 1 : undefined, episode };
  }
  if (type === "series" && parts.length >= 3) {
    const season = Number(parts[parts.length - 2]);
    const episode = Number(parts[parts.length - 1]);
    if (Number.isNaN(season) || Number.isNaN(episode)) {
      return { base: parts[0]!, season: undefined, episode: undefined };
    }
    return { base: parts[0]!, season, episode };
  }
  // Note: `base` is only meaningful for plain `tt` ids; callers of parseStreamId use season/episode only.
  return { base: parts[0]!, season: undefined, episode: undefined };
}

export async function handleStream(
  ctx: RequestContext,
  type: ContentType,
  id: string,
  deps: ClientDeps = {},
): Promise<{ streams: Stream[] }> {
  if (id.startsWith("onedrive:")) {
    const [, driveId, itemId] = id.split(":");
    if (!itemId) return { streams: [createErrorStream("Malformed OneDrive id")] };
    const it = await getItem(ctx, { driveId: driveId === "me" ? "" : driveId ?? "", itemId }, deps);
    return { streams: [createStream(ctx, it, parseFile(it))] };
  }

  const meta = await getMetadata(ctx, type, id);
  if (!meta) return { streams: [createErrorStream("Could not resolve title metadata")] };

  const { season, episode } = parseStreamId(type, id);
  const request: StreamRequest = { type, id, season, episode, meta };

  const items = await searchFiles(ctx, buildSearchTerm(request), deps);
  const parsed = items.map(parseFile);
  const filtered = filterFiles(parsed, request, ctx.config);
  const sorted = sortFiles(filtered, ctx.config);

  if (sorted.length === 0) {
    return { streams: [createErrorStream("No matching files found in your OneDrive")] };
  }
  return { streams: sorted.map((p) => createStream(ctx, p.item, p)) };
}
