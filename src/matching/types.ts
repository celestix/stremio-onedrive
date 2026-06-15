import type { DriveItem } from "../onedrive/types";

export interface StreamRequest {
  type: "movie" | "series";
  id: string;
  season?: number;
  episode?: number;
  meta: { name: string; year?: string };
}

export interface ParsedFile {
  item: DriveItem;
  name: string;
  size: number;
  resolution: string; // e.g. "1080p", "Unknown"
  quality: string; // e.g. "BluRay", "WEB-DL", "Unknown"
  visualTags: string[]; // ["HDR", "DV", ...]
  audioTags: string[];
  encode: string; // "x265" | "x264" | ...
  languages: string[];
  isAudio: boolean;
}
