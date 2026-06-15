export interface DriveRef {
  driveId: string;
  itemId: string;
}

export interface DriveItem {
  id: string;
  name: string;
  size: number;
  file?: { mimeType?: string };
  video?: { duration?: number; width?: number; height?: number };
  parentReference?: { driveId?: string };
  createdDateTime?: string;
  "@microsoft.graph.downloadUrl"?: string;
  remoteItem?: {
    id: string;
    parentReference?: { driveId?: string };
  };
}

export interface TokenResponse {
  access_token: string;
  refresh_token?: string;
  expires_in: number;
  token_type: string;
}

export interface TokenState {
  accessToken: string;
  expiresAt: number; // epoch ms
}

export function isDriveItem(v: unknown): v is DriveItem {
  return (
    typeof v === "object" &&
    v !== null &&
    typeof (v as Record<string, unknown>).id === "string"
  );
}
