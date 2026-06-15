import type { RequestContext } from "../context";
import type { DriveItem } from "../onedrive/types";
import type { ParsedFile } from "../matching/types";
import { toDriveRef } from "../onedrive/search";
import type { Stream } from "../http/errors";

export function formatBytes(bytes: number): string {
  if (bytes >= 1024 ** 3) return `${(bytes / 1024 ** 3).toFixed(2)} GB`;
  if (bytes >= 1024 ** 2) return `${(bytes / 1024 ** 2).toFixed(2)} MB`;
  return `${(bytes / 1024).toFixed(2)} KB`;
}

export function createStream(ctx: RequestContext, item: DriveItem, parsed: ParsedFile): Stream {
  const ref = toDriveRef(item);
  const driveSeg = ref.driveId || "me";
  const url = `${ctx.baseUrl}/playback/${driveSeg}/${ref.itemId}/${encodeURIComponent(item.name)}`;
  const isMp4 = /\.mp4$/i.test(item.name);

  const tags = [...parsed.visualTags, ...parsed.audioTags];
  const descLines = [
    `📁 ${item.name}`,
    `📺 ${parsed.resolution} ${parsed.quality}`.trim(),
    tags.length ? `🏷️ ${tags.join(", ")}` : "",
    `💾 ${formatBytes(item.size)}`,
  ].filter(Boolean);

  const behaviorHints: Record<string, unknown> = {
    filename: item.name,
    videoSize: item.size,
    bingeGroup: `onedrive|${parsed.resolution}|${parsed.quality}`,
  };
  if (!isMp4) behaviorHints.notWebReady = true;

  return {
    url,
    name: `${ctx.config.addonName} ${parsed.resolution}`,
    description: descLines.join("\n"),
    behaviorHints,
  };
}
