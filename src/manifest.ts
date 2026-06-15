import type { Config } from "./config/config";

type Resource = string | { name: string; types: string[]; idPrefixes?: string[] };
interface Catalog { type: string; id: string; name: string; extra?: { name: string; isRequired: boolean }[] }

export interface Manifest {
  id: string;
  version: string;
  name: string;
  description: string;
  resources: Resource[];
  types: string[];
  catalogs: Catalog[];
  idPrefixes: string[];
  behaviorHints: { configurable: boolean };
}

export function buildManifest(config: Config): Manifest {
  const catalogs: Catalog[] = [];
  if (config.enableListCatalog) {
    catalogs.push({ type: "movie", id: "onedrive_list", name: config.addonName });
  }
  if (config.enableSearchCatalog) {
    catalogs.push({
      type: "movie", id: "onedrive_search", name: `${config.addonName} Search`,
      extra: [{ name: "search", isRequired: true }],
    });
  }

  // When catalogs are enabled, the stream resource must also accept the custom
  // `onedrive:` ids so catalog items route back here for playback.
  const idPrefixes = catalogs.length > 0 ? ["tt", "kitsu", "tmdb", "onedrive:"] : ["tt", "kitsu", "tmdb"];
  const resources: Resource[] = [{ name: "stream", types: ["movie", "series"], idPrefixes }];

  if (catalogs.length > 0) {
    resources.push("catalog");
    resources.push({ name: "meta", types: ["movie"], idPrefixes: ["onedrive:"] });
  }

  return {
    id: "community.stremio.onedrive",
    version: "1.0.0",
    name: config.addonName,
    description: "Stream your files from OneDrive within Stremio.",
    resources,
    types: ["movie", "series"],
    catalogs,
    idPrefixes,
    behaviorHints: { configurable: false },
  };
}
