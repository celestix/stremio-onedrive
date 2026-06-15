export const RESOLUTIONS = ["2160p", "1080p", "720p", "576p", "480p", "360p", "Unknown"] as const;
export const QUALITIES = ["BluRay REMUX", "BluRay", "WEB-DL", "WEBRip", "HDRip", "HDTV", "DVDRip", "CAM", "Unknown"] as const;
export const VISUAL_TAGS = ["HDR10+", "HDR10", "HDR", "DV", "IMAX", "10bit", "Unknown"] as const;
export const SORT_FIELDS = ["resolution", "quality", "size", "visualTag"] as const;

export type Resolution = (typeof RESOLUTIONS)[number];
export type Quality = (typeof QUALITIES)[number];
export type VisualTag = (typeof VISUAL_TAGS)[number];
export type SortField = (typeof SORT_FIELDS)[number];

export interface Config {
  // credentials
  clientId: string;
  clientSecret: string;
  refreshToken: string;
  tenant: string;
  tmdbApiKey?: string;
  // behavior
  addonName: string;
  resolutions: Resolution[];
  qualities: Quality[];
  visualTags: VisualTag[];
  sortBy: SortField[];
  prioritiseLanguage?: string;
  considerHdrTagsAsEqual: boolean;
  showAudioFiles: boolean;
  proxiedPlayback: boolean;
  strictTitleCheck: boolean;
  maxFilesToFetch: number;
  enableListCatalog: boolean;
  enableSearchCatalog: boolean;
  driveIds: string[];
  folderIds: string[];
}

export const DEFAULT_CONFIG: Omit<Config, "clientId" | "clientSecret" | "refreshToken"> = {
  tenant: "common",
  tmdbApiKey: undefined,
  addonName: "OneDrive",
  resolutions: [...RESOLUTIONS],
  qualities: [...QUALITIES],
  visualTags: [...VISUAL_TAGS],
  sortBy: ["resolution", "quality", "size"],
  prioritiseLanguage: undefined,
  considerHdrTagsAsEqual: false,
  showAudioFiles: false,
  proxiedPlayback: false,
  strictTitleCheck: true,
  maxFilesToFetch: 1000,
  enableListCatalog: false,
  enableSearchCatalog: false,
  driveIds: [],
  folderIds: [],
};

export type Env = Record<string, string | undefined> & { TOKENS?: KVNamespace };

function csv(v: string | undefined): string[] {
  if (!v) return [];
  return v.split(",").map((s) => s.trim()).filter(Boolean);
}

function bool(v: string | undefined, fallback: boolean): boolean {
  if (v === undefined) return fallback;
  // Only "true" and "1" are truthy; any other value (incl. "false"/"0") yields false.
  return v === "true" || v === "1";
}

// Parse a positive integer env value, falling back when absent, zero, negative, or non-numeric.
function posInt(v: string | undefined, fallback: number): number {
  if (v === undefined) return fallback;
  const n = parseInt(v, 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

export function mergeConfig(env: Env): Config {
  return {
    ...DEFAULT_CONFIG,
    clientId: env.CLIENT_ID ?? "",
    clientSecret: env.CLIENT_SECRET ?? "",
    refreshToken: env.REFRESH_TOKEN ?? "",
    tenant: env.TENANT || DEFAULT_CONFIG.tenant,
    tmdbApiKey: env.TMDB_API_KEY || undefined,
    addonName: env.ADDON_NAME || DEFAULT_CONFIG.addonName,
    proxiedPlayback: bool(env.PROXIED_PLAYBACK, DEFAULT_CONFIG.proxiedPlayback),
    showAudioFiles: bool(env.SHOW_AUDIO_FILES, DEFAULT_CONFIG.showAudioFiles),
    strictTitleCheck: bool(env.STRICT_TITLE_CHECK, DEFAULT_CONFIG.strictTitleCheck),
    considerHdrTagsAsEqual: bool(env.CONSIDER_HDR_EQUAL, DEFAULT_CONFIG.considerHdrTagsAsEqual),
    enableListCatalog: bool(env.ENABLE_LIST_CATALOG, DEFAULT_CONFIG.enableListCatalog),
    enableSearchCatalog: bool(env.ENABLE_SEARCH_CATALOG, DEFAULT_CONFIG.enableSearchCatalog),
    prioritiseLanguage: env.PRIORITISE_LANGUAGE || undefined,
    maxFilesToFetch: posInt(env.MAX_FILES, DEFAULT_CONFIG.maxFilesToFetch),
    driveIds: csv(env.DRIVE_IDS),
    folderIds: csv(env.FOLDER_IDS),
  };
}
