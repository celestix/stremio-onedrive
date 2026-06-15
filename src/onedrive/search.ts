import type { RequestContext } from "../context";
import type { DriveItem, DriveRef } from "./types";
import { getAccessToken } from "./auth";
import { followPages, type ClientDeps } from "./client";

const SELECT = "id,name,size,file,video,parentReference,remoteItem,createdDateTime,@microsoft.graph.downloadUrl";

export function toDriveRef(item: DriveItem): DriveRef {
  if (item.remoteItem) {
    return {
      driveId: item.remoteItem.parentReference?.driveId ?? "",
      itemId: item.remoteItem.id,
    };
  }
  return { driveId: item.parentReference?.driveId ?? "", itemId: item.id };
}

function escapeTerm(term: string): string {
  return term.replace(/'/g, "''");
}

function searchPath(driveSegment: string, term: string): string {
  const q = escapeTerm(term);
  return `${driveSegment}/root/search(q='${q}')?$select=${SELECT}&$top=200`;
}

export async function searchFiles(
  ctx: RequestContext,
  term: string,
  deps: ClientDeps = {},
): Promise<DriveItem[]> {
  const token = await getAccessToken(ctx);
  const cap = ctx.config.maxFilesToFetch;
  const segments = ["/me/drive", ...ctx.config.driveIds.map((id) => `/drives/${id}`)];

  const all: DriveItem[] = [];
  for (const seg of segments) {
    if (all.length >= cap) break;
    const remaining = cap - all.length;
    const page = (await followPages(ctx, searchPath(seg, term), token, remaining, deps)) as DriveItem[];
    all.push(...page);
  }

  // dedupe by (driveId,itemId)
  const seen = new Set<string>();
  const out: DriveItem[] = [];
  for (const item of all) {
    const ref = toDriveRef(item);
    const key = `${ref.driveId}:${ref.itemId}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(item);
  }
  return out.slice(0, cap);
}
