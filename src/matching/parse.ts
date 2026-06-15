import type { DriveItem } from "../onedrive/types";
import type { ParsedFile } from "./types";
import {
  RESOLUTION_PATTERNS, QUALITY_PATTERNS, VISUAL_TAG_PATTERNS,
  AUDIO_TAG_PATTERNS, ENCODE_PATTERNS, LANGUAGE_PATTERNS,
  matchFirst, matchAll,
} from "./patterns";

const AUDIO_EXT = /\.(mp3|flac|aac|m4a|ogg|opus|wav|wma)$/i;

export interface ParsedName {
  resolution: string;
  quality: string;
  visualTags: string[];
  audioTags: string[];
  encode: string;
  languages: string[];
}

export function parseFilename(name: string): ParsedName {
  return {
    resolution: matchFirst(name, RESOLUTION_PATTERNS) ?? "Unknown",
    quality: matchFirst(name, QUALITY_PATTERNS) ?? "Unknown",
    visualTags: matchAll(name, VISUAL_TAG_PATTERNS),
    audioTags: matchAll(name, AUDIO_TAG_PATTERNS),
    encode: matchFirst(name, ENCODE_PATTERNS) ?? "Unknown",
    languages: matchAll(name, LANGUAGE_PATTERNS),
  };
}

export function parseFile(item: DriveItem): ParsedFile {
  const parsed = parseFilename(item.name);
  const mime = item.file?.mimeType ?? "";
  const isAudio = mime.startsWith("audio/") || (!mime.startsWith("video/") && AUDIO_EXT.test(item.name));
  return { item, name: item.name, size: item.size, isAudio, ...parsed };
}
