import type { Config } from "../config/config";
import type { ParsedFile, StreamRequest } from "./types";
import { titleMatches } from "./title";
import { episodeMatches } from "./episode";

const EXCLUDE = /\b(trailer|sample)\b/i;

export function filterFiles(files: ParsedFile[], request: StreamRequest, config: Config): ParsedFile[] {
  return files.filter((f) => {
    if (EXCLUDE.test(f.name)) return false;
    if (f.isAudio && !config.showAudioFiles) return false;

    if (config.strictTitleCheck && !titleMatches(f.name, request.meta, request.type)) return false;

    if (request.type === "series") {
      if (request.season === undefined || request.episode === undefined) return false;
      if (!episodeMatches(f.name, request.season, request.episode)) return false;
    }

    if (!config.resolutions.includes(f.resolution as never)) return false;
    if (!config.qualities.includes(f.quality as never)) return false;
    if (f.visualTags.some((t) => !config.visualTags.includes(t as never))) return false;

    return true;
  });
}
