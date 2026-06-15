import type { RequestContext } from "../context";
import type { DriveItem, DriveRef } from "./types";
import { getAccessToken } from "./auth";
import { graphFetch, type ClientDeps } from "./client";

const SELECT = "id,name,size,file,video,parentReference,remoteItem,createdDateTime,@microsoft.graph.downloadUrl";

function path(ref: DriveRef): string {
  return ref.driveId
    ? `/drives/${ref.driveId}/items/${ref.itemId}?$select=${SELECT}`
    : `/me/drive/items/${ref.itemId}?$select=${SELECT}`;
}

export async function getItem(ctx: RequestContext, ref: DriveRef, deps: ClientDeps = {}): Promise<DriveItem> {
  const token = await getAccessToken(ctx);
  const res = await graphFetch(ctx, path(ref), { token }, deps);
  if (!res.ok) throw new Error(`Failed to fetch item ${ref.itemId}: ${res.status}`);
  return (await res.json()) as DriveItem;
}
