import type { RequestContext } from "../context";
import { getItem } from "../onedrive/item";
import { formatBytes } from "../stream/build";
import type { ClientDeps } from "../onedrive/client";

export interface Meta {
  id: string;
  type: string;
  name: string;
  description?: string;
  poster?: string;
  background?: string;
}

export async function handleMeta(
  ctx: RequestContext,
  _type: string,
  id: string,
  deps: ClientDeps = {},
): Promise<{ meta: Meta }> {
  const [, driveId, itemId] = id.split(":");
  if (!itemId) throw new Error(`Malformed meta id: ${id}`);
  const it = await getItem(ctx, { driveId: driveId === "me" ? "" : driveId ?? "", itemId }, deps);
  const created = it.createdDateTime ? new Date(it.createdDateTime).toISOString().slice(0, 10) : "";
  return {
    meta: {
      id,
      type: "movie",
      name: it.name,
      description: `${formatBytes(it.size)}${created ? ` • ${created}` : ""}`,
    },
  };
}
