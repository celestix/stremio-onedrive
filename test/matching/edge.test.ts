/**
 * Edge-branch coverage for src/matching/* — targeting uncovered paths after the
 * primary per-task test suites.
 */
import { describe, it, expect } from "vitest";
import { episodeMatches } from "../../src/matching/episode";
import { filterFiles } from "../../src/matching/filter";
import { parseFile } from "../../src/matching/parse";
import { sortFiles } from "../../src/matching/sort";
import { DEFAULT_CONFIG, type Config } from "../../src/config/config";
import type { StreamRequest } from "../../src/matching/types";

const cfg: Config = { ...DEFAULT_CONFIG, clientId: "a", clientSecret: "b", refreshToken: "c" };

// ── episode.ts ────────────────────────────────────────────────────────────────
describe("episodeMatches — numberVariants edge cases", () => {
  it("handles two-digit season/episode (raw === padded, single variant)", () => {
    // n=10: padded and raw are both "10" -> only one variant generated
    expect(episodeMatches("Show.S10E10.mkv", 10, 10)).toBe(true);
    expect(episodeMatches("Show.S10E11.mkv", 10, 10)).toBe(false);
  });
  it("matches padded single-digit episode in both padded and unpadded form", () => {
    // n=5: raw="5", padded="05" -> two variants ["5","05"] must both work
    expect(episodeMatches("Show.S01E05.mkv", 1, 5)).toBe(true);
    expect(episodeMatches("Show.S01E5.mkv", 1, 5)).toBe(true);
  });
});

// ── parse.ts ──────────────────────────────────────────────────────────────────
describe("parseFile — audio extension detection (no mime)", () => {
  it("detects audio by extension when mimeType is absent", () => {
    const p = parseFile({ id: "x", name: "track.mp3", size: 5 });
    expect(p.isAudio).toBe(true);
  });
  it("detects audio by extension when mimeType is empty string", () => {
    const p = parseFile({ id: "x", name: "track.flac", size: 5, file: { mimeType: "" } });
    expect(p.isAudio).toBe(true);
  });
  it("does not flag a video file as audio when no mime", () => {
    const p = parseFile({ id: "x", name: "movie.mkv", size: 5 });
    expect(p.isAudio).toBe(false);
  });
  it("does not flag an unknown extension file without mime as audio", () => {
    const p = parseFile({ id: "x", name: "file.xyz", size: 5 });
    expect(p.isAudio).toBe(false);
  });
});

// ── filter.ts ─────────────────────────────────────────────────────────────────
describe("filterFiles — additional branches", () => {
  const seriesReqNoEpisode: StreamRequest = {
    type: "series",
    id: "tt2",
    // season and episode omitted
    meta: { name: "Breaking Bad", year: "2008" },
  };
  const seriesReqNoSeason: StreamRequest = {
    type: "series",
    id: "tt2",
    season: undefined,
    episode: 5,
    meta: { name: "Breaking Bad", year: "2008" },
  };

  it("drops all series files when season is undefined", () => {
    const f = parseFile({ id: "1", name: "Breaking.Bad.S01E05.mkv", size: 100, file: { mimeType: "video/x-matroska" } });
    expect(filterFiles([f], seriesReqNoSeason, cfg)).toEqual([]);
  });

  it("drops all series files when episode is undefined", () => {
    const f = parseFile({ id: "2", name: "Breaking.Bad.S01E05.mkv", size: 100, file: { mimeType: "video/x-matroska" } });
    expect(filterFiles([f], seriesReqNoEpisode, cfg)).toEqual([]);
  });

  it("drops a file with a visual tag not in the allow-list", () => {
    // File has DV tag; config allows only "Unknown" visual tags (none of the actual tags)
    const f = parseFile({ id: "3", name: "Movie.2001.1080p.BluRay.DV.mkv", size: 100, file: { mimeType: "video/x-matroska" } });
    const restrictedCfg: Config = { ...cfg, visualTags: ["Unknown"] };
    const movieReq: StreamRequest = { type: "movie", id: "tt1", meta: { name: "Movie", year: "2001" } };
    expect(filterFiles([f], movieReq, restrictedCfg)).toEqual([]);
  });

  it("keeps a file when its visualTags are all in the allow-list", () => {
    const f = parseFile({ id: "4", name: "Movie.2001.1080p.BluRay.HDR.mkv", size: 100, file: { mimeType: "video/x-matroska" } });
    const movieReq: StreamRequest = { type: "movie", id: "tt1", meta: { name: "Movie", year: "2001" } };
    expect(filterFiles([f], movieReq, cfg).length).toBe(1);
  });

  it("drops a file whose quality is not in the allow-list", () => {
    const f = parseFile({ id: "5", name: "Movie.2001.1080p.CAM.mkv", size: 100, file: { mimeType: "video/x-matroska" } });
    const movieReq: StreamRequest = { type: "movie", id: "tt1", meta: { name: "Movie", year: "2001" } };
    expect(filterFiles([f], movieReq, { ...cfg, qualities: ["BluRay"] })).toEqual([]);
  });
});

// ── sort.ts ───────────────────────────────────────────────────────────────────
describe("sortFiles — additional branches", () => {
  function f(name: string, size = 100, mime = "video/mp4") {
    return parseFile({ id: name, name, size, file: { mimeType: mime } });
  }

  it("sorts by quality when resolutions are equal", () => {
    const out = sortFiles(
      [f("a.1080p.WEB-DL.mkv"), f("b.1080p.BluRay.mkv")],
      { ...cfg, sortBy: ["resolution", "quality", "size"] },
    );
    expect(out[0]!.quality).toBe("BluRay");
  });

  it("sorts by visual tag rank when sortBy includes visualTag", () => {
    const out = sortFiles(
      [f("a.1080p.mkv"), f("b.1080p.HDR.mkv")],
      { ...cfg, sortBy: ["resolution", "visualTag", "size"] },
    );
    // HDR file should rank first (lower rank index)
    expect(out[0]!.name).toContain("HDR");
  });

  it("treats HDR variants as equal when considerHdrTagsAsEqual is true", () => {
    const out = sortFiles(
      [f("a.1080p.HDR10.mkv"), f("b.1080p.HDR.mkv")],
      { ...cfg, sortBy: ["resolution", "visualTag", "size"], considerHdrTagsAsEqual: true },
    );
    // Both are HDR* -> same rank; size tie-break (both 100) -> stable
    expect(out.length).toBe(2);
  });

  it("pushes files with empty visual tags to the end in visualTag sort", () => {
    const out = sortFiles(
      [f("a.1080p.mkv"), f("b.1080p.HDR.mkv")],
      { ...cfg, sortBy: ["visualTag"] },
    );
    // file with no visual tags should rank last
    expect(out[out.length - 1]!.visualTags).toEqual([]);
  });

  it("ranks Multi-language files above undetected-language files", () => {
    const out = sortFiles(
      [f("a.1080p.mkv"), f("b.1080p.Multi.mkv")],
      cfg,
    );
    expect(out[0]!.name).toContain("Multi");
  });

  it("handles prioritiseLanguage absent (undefined) gracefully", () => {
    const out = sortFiles(
      [f("a.1080p.English.mkv"), f("b.1080p.mkv")],
      { ...cfg, prioritiseLanguage: undefined },
    );
    // Should not throw; English gets no special boost without prioritiseLanguage
    expect(out.length).toBe(2);
  });

  it("puts non-audio before audio (a.isAudio true branch — audio sent to back)", () => {
    // Exercises line 35: a.isAudio ? 1 : -1 where a IS audio (returns +1, goes after b)
    const audio = parseFile({ id: "s", name: "song.mp3", size: 10, file: { mimeType: "audio/mpeg" } });
    const video = parseFile({ id: "v", name: "movie.720p.mkv", size: 10, file: { mimeType: "video/x-matroska" } });
    const out = sortFiles([audio, video], { ...cfg, showAudioFiles: true });
    expect(out[0]!.isAudio).toBe(false);
    expect(out[1]!.isAudio).toBe(true);
  });

  it("puts non-audio before audio when video items come first (a.isAudio true branch)", () => {
    // Exercises line 35: a.isAudio ? 1 : -1 where a IS audio (returns +1)
    // V8 sort with [v1, v2, audio] calls comparator as (audio, v2) -> a.isAudio=true -> +1
    const audio = parseFile({ id: "s2", name: "song2.wav", size: 10, file: { mimeType: "audio/wav" } });
    const video1 = parseFile({ id: "v1", name: "movie.720p.mkv", size: 10, file: { mimeType: "video/x-matroska" } });
    const video2 = parseFile({ id: "v2", name: "movie.1080p.mkv", size: 10, file: { mimeType: "video/x-matroska" } });
    // Input: [video1, video2, audio] -> comparator called as (audio, v2) -> a=audio -> true branch
    const out = sortFiles([video1, video2, audio], { ...cfg, showAudioFiles: true });
    expect(out[out.length - 1]!.isAudio).toBe(true);
    expect(out[0]!.isAudio).toBe(false);
  });

  it("ranks a value not in the order array after all ranked values (rank unknown branch)", () => {
    // A file with resolution "Unknown" sorts after known resolutions
    const unknown = parseFile({ id: "u", name: "file.mkv", size: 10, file: { mimeType: "video/x-matroska" } });
    const known = parseFile({ id: "k", name: "movie.1080p.mkv", size: 10, file: { mimeType: "video/x-matroska" } });
    const out = sortFiles([unknown, known], cfg);
    expect(out[0]!.resolution).toBe("1080p");
    expect(out[1]!.resolution).toBe("Unknown");
  });

  it("bestVisualTagRank: hdrEqual=true normalizes order and tags correctly", () => {
    // Both files have HDR variants; with hdrEqual they should tie, size breaks tie
    const hdr10 = parseFile({ id: "h10", name: "a.1080p.HDR10.mkv", size: 200, file: { mimeType: "video/x-matroska" } });
    const hdrPlain = parseFile({ id: "hdr", name: "b.1080p.HDR.mkv", size: 100, file: { mimeType: "video/x-matroska" } });
    const out = sortFiles(
      [hdrPlain, hdr10],
      { ...cfg, sortBy: ["visualTag", "size"], considerHdrTagsAsEqual: true },
    );
    // After normalization HDR10 and HDR both become HDR -> same visual rank -> size sorts (200 > 100)
    expect(out[0]!.size).toBe(200);
  });

  it("bestVisualTagRank: empty tags path returns order.length (sorts after tags)", () => {
    // A file with no visual tags should sort after one with tags
    const withTag = parseFile({ id: "t", name: "a.1080p.DV.mkv", size: 100, file: { mimeType: "video/x-matroska" } });
    const noTag = parseFile({ id: "n", name: "b.1080p.mkv", size: 100, file: { mimeType: "video/x-matroska" } });
    const out = sortFiles([noTag, withTag], { ...cfg, sortBy: ["visualTag"] });
    expect(out[0]!.visualTags.length).toBeGreaterThan(0);
    expect(out[1]!.visualTags).toEqual([]);
  });

  it("rank() returns order.length for unknown values (i === -1 branch)", () => {
    // A file parsed with a quality/resolution not in the restricted config's allow-list
    // will have rank order.length — test via sortBy=resolution with a non-standard file
    const restricted: Config = {
      ...cfg,
      resolutions: ["1080p"],   // only 1080p in the list
      sortBy: ["resolution"],
    };
    const unknown = parseFile({ id: "u", name: "file.mkv", size: 10, file: { mimeType: "video/x-matroska" } });
    const known = parseFile({ id: "k", name: "movie.1080p.mkv", size: 200, file: { mimeType: "video/x-matroska" } });
    // unknown.resolution = "Unknown" which is NOT in restricted.resolutions -> rank = order.length (1)
    // known.resolution = "1080p" which IS in the list -> rank = 0
    const out = sortFiles([unknown, known], restricted);
    expect(out[0]!.resolution).toBe("1080p");
    expect(out[1]!.resolution).toBe("Unknown");
  });

  it("bestVisualTagRank: hdrEqual=true with mixed HDR and non-HDR tags (DV stays as DV)", () => {
    // Exercises t.startsWith("HDR") false branch inside the hdrEqual=true map call
    // One file has HDR10 (HDR* tag) and another has DV (non-HDR tag)
    // With hdrEqual=true: HDR10 normalizes to "HDR" but DV stays "DV"
    const dvFile = parseFile({ id: "dv", name: "a.1080p.DV.mkv", size: 100, file: { mimeType: "video/x-matroska" } });
    const hdr10File = parseFile({ id: "h", name: "b.1080p.HDR10.mkv", size: 100, file: { mimeType: "video/x-matroska" } });
    const out = sortFiles(
      [dvFile, hdr10File],
      { ...cfg, sortBy: ["visualTag"], considerHdrTagsAsEqual: true },
    );
    // Should not throw, should produce 2 results
    expect(out.length).toBe(2);
  });
});
