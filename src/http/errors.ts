export interface Stream {
  url?: string;
  externalUrl?: string;
  name?: string;
  title?: string;
  description?: string;
  behaviorHints?: Record<string, unknown>;
}

const REPO_URL = "https://github.com/celestix/stremio-onedrive-addon";

export function createErrorStream(message: string): Stream {
  return {
    name: "[⚠️] OneDrive",
    title: message,
    description: message,
    externalUrl: REPO_URL,
  };
}
