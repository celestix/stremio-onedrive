import { describe, it, expect } from "vitest";
import { filterFiles } from "../../src/matching/filter";
import { parseFile } from "../../src/matching/parse";
import { DEFAULT_CONFIG } from "../../src/config/config";
import type { Config } from "../../src/config/config";
import type { StreamRequest } from "../../src/matching/types";

const cfg: Config = { ...DEFAULT_CONFIG, clientId: "a", clientSecret: "b", refreshToken: "c" };
const movieReq: StreamRequest = { type: "movie", id: "tt1", meta: { name: "The Matrix", year: "1999" } };
const seriesReq: StreamRequest = { type: "series", id: "tt2", season: 1, episode: 5, meta: { name: "Breaking Bad", year: "2008" } };

function file(name: string, mime = "video/x-matroska", size = 100) {
  return parseFile({ id: name, name, size, file: { mimeType: mime } });
}

describe("filterFiles", () => {
  it("keeps a matching movie and drops a mismatched title", () => {
    const files = [file("The.Matrix.1999.1080p.BluRay.mkv"), file("Inception.2010.1080p.mkv")];
    const out = filterFiles(files, movieReq, cfg);
    expect(out.map((f) => f.name)).toEqual(["The.Matrix.1999.1080p.BluRay.mkv"]);
  });
  it("drops trailers and samples", () => {
    const out = filterFiles([file("The.Matrix.1999.1080p.trailer.mkv")], movieReq, cfg);
    expect(out).toEqual([]);
  });
  it("keeps only the requested episode for series", () => {
    const files = [file("Breaking.Bad.S01E05.1080p.mkv"), file("Breaking.Bad.S01E06.1080p.mkv")];
    const out = filterFiles(files, seriesReq, cfg);
    expect(out.map((f) => f.name)).toEqual(["Breaking.Bad.S01E05.1080p.mkv"]);
  });
  it("excludes audio files unless showAudioFiles is set", () => {
    const audio = file("Breaking.Bad.S01E05.flac", "audio/flac");
    expect(filterFiles([audio], seriesReq, cfg)).toEqual([]);
    expect(filterFiles([audio], seriesReq, { ...cfg, showAudioFiles: true }).length).toBe(1);
  });
  it("drops resolutions not in the allow-list", () => {
    const out = filterFiles([file("The.Matrix.1999.480p.mkv")], movieReq, { ...cfg, resolutions: ["1080p"] });
    expect(out).toEqual([]);
  });
  it("skips title checking when strictTitleCheck is false", () => {
    const out = filterFiles([file("Random.1999.1080p.mkv")], movieReq, { ...cfg, strictTitleCheck: false });
    expect(out.length).toBe(1);
  });
});
