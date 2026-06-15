import type { RequestContext } from "../context";
import type { DriveRef } from "./types";
import { getAccessToken } from "./auth";
import { graphFetch, type ClientDeps } from "./client";

const DOWNLOAD_SELECT = "?$select=@microsoft.graph.downloadUrl";

function itemPath(ref: DriveRef): string {
  return ref.driveId
    ? `/drives/${ref.driveId}/items/${ref.itemId}${DOWNLOAD_SELECT}`
    : `/me/drive/items/${ref.itemId}${DOWNLOAD_SELECT}`;
}

export async function getDownloadUrl(
  ctx: RequestContext,
  ref: DriveRef,
  deps: ClientDeps = {},
): Promise<string> {
  const token = await getAccessToken(ctx);
  const res = await graphFetch(ctx, itemPath(ref), { token }, deps);
  if (!res.ok) throw new Error(`Failed to resolve item ${ref.itemId}: ${res.status}`);
  const data = (await res.json()) as { "@microsoft.graph.downloadUrl"?: string };
  const url = data["@microsoft.graph.downloadUrl"];
  if (!url) throw new Error(`No download url for item ${ref.itemId}`);
  return url;
}
