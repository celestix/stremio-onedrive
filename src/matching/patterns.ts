export interface PatternEntry {
  value: string;
  regex: RegExp;
}

/** Wrap a core pattern with alphanumeric boundaries, case-insensitive. */
function b(core: string): RegExp {
  return new RegExp(`(?<![A-Za-z0-9])(?:${core})(?![A-Za-z0-9])`, "i");
}

// Order matters: most specific first. matchFirst returns the first hit.
export const RESOLUTION_PATTERNS: PatternEntry[] = [
  { value: "2160p", regex: b("2160p|4k|uhd") },
  { value: "1080p", regex: b("1080p|fhd") },
  { value: "720p", regex: b("720p|hd") },
  { value: "576p", regex: b("576p") },
  { value: "480p", regex: b("480p|sd") },
  { value: "360p", regex: b("360p") },
];

export const QUALITY_PATTERNS: PatternEntry[] = [
  { value: "BluRay REMUX", regex: b("(?:blu-?ray|bd)[ ._-]?remux|remux") },
  { value: "BluRay", regex: b("blu-?ray|bd-?rip|br-?rip|bdmv|bd25|bd50") },
  { value: "WEB-DL", regex: b("web-?dl|webdl") },
  { value: "WEBRip", regex: b("web-?rip") },
  { value: "HDRip", regex: b("hd-?rip") },
  { value: "HDTV", regex: b("hd-?tv|pdtv") },
  { value: "DVDRip", regex: b("dvd-?rip|dvdscr") },
  // Note: bare "ts" is intentionally excluded — it collides with the .ts (MPEG-TS) file
  // extension, which is common for personal DVR/IPTV recordings. "telesync" still matches.
  { value: "CAM", regex: b("hd-?cam|cam-?rip|\\bcam\\b|telesync") },
];

export const VISUAL_TAG_PATTERNS: PatternEntry[] = [
  { value: "HDR10+", regex: b("hdr10\\+|hdr10plus") },
  { value: "HDR10", regex: b("hdr10(?!\\+)") },
  { value: "HDR", regex: b("hdr") },
  { value: "DV", regex: b("dolby[ ._-]?vision|dovi|\\bdv\\b") },
  { value: "IMAX", regex: b("imax") },
  { value: "10bit", regex: b("10-?bit") },
];

export const AUDIO_TAG_PATTERNS: PatternEntry[] = [
  { value: "Atmos", regex: b("atmos") },
  { value: "TrueHD", regex: b("true-?hd") },
  { value: "DTS-HD", regex: b("dts-?hd|dts-?x") },
  { value: "DTS", regex: b("dts") },
  { value: "DD+", regex: b("dd\\+|ddp|e-?ac-?3|eac3") },
  { value: "DD", regex: b("\\bdd\\b|ac-?3") },
  { value: "AAC", regex: b("aac") },
  { value: "FLAC", regex: b("flac") },
  { value: "Opus", regex: b("opus") },
];

export const ENCODE_PATTERNS: PatternEntry[] = [
  { value: "x265", regex: b("x265|h\\.?265|hevc") },
  { value: "x264", regex: b("x264|h\\.?264|avc") },
  { value: "AV1", regex: b("av1") },
  { value: "XviD", regex: b("xvid|divx") },
];

export const LANGUAGE_PATTERNS: PatternEntry[] = [
  { value: "Multi", regex: b("multi") },
  { value: "Dual", regex: b("dual[ ._-]?audio|dual") },
  { value: "English", regex: b("english|\\beng\\b") },
  { value: "Hindi", regex: b("hindi|\\bhin\\b") },
  { value: "Spanish", regex: b("spanish|\\besp\\b|castellano") },
  { value: "French", regex: b("french|\\bvff\\b|\\bvostfr\\b") },
  { value: "German", regex: b("german|\\bger\\b|deutsch") },
  { value: "Italian", regex: b("italian|\\bita\\b") },
  { value: "Japanese", regex: b("japanese|\\bjpn\\b") },
  { value: "Korean", regex: b("korean|\\bkor\\b") },
  { value: "Russian", regex: b("russian|\\brus\\b") },
];

export function matchFirst(name: string, patterns: PatternEntry[]): string | undefined {
  for (const p of patterns) {
    if (p.regex.test(name)) return p.value;
  }
  return undefined;
}

export function matchAll(name: string, patterns: PatternEntry[]): string[] {
  const out: string[] = [];
  for (const p of patterns) {
    if (p.regex.test(name) && !out.includes(p.value)) out.push(p.value);
  }
  return out;
}
