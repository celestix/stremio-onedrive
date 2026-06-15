import type { RequestContext } from "../context";
import type { DriveItem } from "../onedrive/types";
import { searchFiles, toDriveRef } from "../onedrive/search";
import { sanitiseTitle } from "../matching/query";
import type { ClientDeps } from "../onedrive/client";

const VIDEO_EXTS = ["mp4", "mkv", "avi", "mov", "webm", "m4v"];

export interface MetaPreview { id: string; type: string; name: string; poster?: string }

function isVideo(item: DriveItem): boolean {
  const mime = item.file?.mimeType ?? "";
  if (mime.startsWith("video/")) return true;
  if (item.video) return true;
  return new RegExp(`\\.(${VIDEO_EXTS.join("|")})$`, "i").test(item.name);
}

function toPreview(item: DriveItem): MetaPreview {
  const ref = toDriveRef(item);
  return { id: `onedrive:${ref.driveId || "me"}:${ref.itemId}`, type: "movie", name: item.name };
}

async function listVideos(ctx: RequestContext, deps: ClientDeps): Promise<DriveItem[]> {
  const merged = new Map<string, DriveItem>();
  for (const ext of VIDEO_EXTS) {
    if (merged.size >= ctx.config.maxFilesToFetch) break;
    const items = await searchFiles(ctx, ext, deps);
    for (const it of items) {
      const ref = toDriveRef(it);
      merged.set(`${ref.driveId}:${ref.itemId}`, it);
    }
  }
  return [...merged.values()]
    .filter(isVideo)
    .sort((a, b) => (b.createdDateTime ?? "").localeCompare(a.createdDateTime ?? ""))
    .slice(0, ctx.config.maxFilesToFetch);
}

export async function handleCatalog(
  ctx: RequestContext,
  _type: string,
  id: string,
  extra: { search?: string },
  deps: ClientDeps = {},
): Promise<{ metas: MetaPreview[] }> {
  if (id === "onedrive_search") {
    if (!extra.search) return { metas: [] };
    const items = await searchFiles(ctx, sanitiseTitle(extra.search), deps);
    return { metas: items.filter(isVideo).map(toPreview) };
  }
  if (id === "onedrive_list") {
    const items = await listVideos(ctx, deps);
    return { metas: items.map(toPreview) };
  }
  return { metas: [] };
}
