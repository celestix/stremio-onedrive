import type { RequestContext } from "../context";
import type { DriveItem, DriveRef } from "./types";
import { getAccessToken } from "./auth";
import { graphFetch, followPages, type ClientDeps } from "./client";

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

function searchPath(base: string, term: string): string {
  return `${base}/search(q='${escapeTerm(term)}')?$select=${SELECT}&$top=200`;
}

// Items shared with the user. The sharedWithMe endpoint has no q= parameter,
// so match the search term against the file name client-side.
async function searchSharedWithMe(
  ctx: RequestContext, token: string, term: string, deps: ClientDeps,
): Promise<DriveItem[]> {
  const res = await graphFetch(ctx, `/me/drive/sharedWithMe?$select=${SELECT}`, { token }, deps);
  if (!res.ok) return [];
  const data = (await res.json()) as { value?: DriveItem[] };
  const lower = term.toLowerCase();
  return (data.value ?? []).filter((it) => it.name?.toLowerCase().includes(lower));
}

export async function searchFiles(
  ctx: RequestContext,
  term: string,
  deps: ClientDeps = {},
): Promise<DriveItem[]> {
  const token = await getAccessToken(ctx);
  const cap = ctx.config.maxFilesToFetch;

  // Scope to configured folders if any, else the whole drive root; plus configured drives.
  const bases: string[] =
    ctx.config.folderIds.length > 0
      ? ctx.config.folderIds.map((f) => `/me/drive/items/${f}`)
      : ["/me/drive/root"];
  bases.push(...ctx.config.driveIds.map((d) => `/drives/${d}/root`));

  const all: DriveItem[] = [];
  for (const base of bases) {
    if (all.length >= cap) break;
    const remaining = cap - all.length;
    const page = (await followPages(ctx, searchPath(base, term), token, remaining, deps)) as DriveItem[];
    all.push(...page);
  }

  if (all.length < cap) {
    all.push(...(await searchSharedWithMe(ctx, token, term, deps)));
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
