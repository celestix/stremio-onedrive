import { describe, it, expect } from "vitest";
import { sortFiles } from "../../src/matching/sort";
import { parseFile } from "../../src/matching/parse";
import { DEFAULT_CONFIG, type Config } from "../../src/config/config";

const cfg: Config = { ...DEFAULT_CONFIG, clientId: "a", clientSecret: "b", refreshToken: "c" };
function f(name: string, size = 100, mime = "video/mp4") {
  return parseFile({ id: name, name, size, file: { mimeType: mime } });
}

describe("sortFiles", () => {
  it("orders by resolution (2160p before 1080p before 720p)", () => {
    const out = sortFiles([f("a.720p.mkv"), f("b.2160p.mkv"), f("c.1080p.mkv")], cfg);
    expect(out.map((x) => x.resolution)).toEqual(["2160p", "1080p", "720p"]);
  });
  it("breaks resolution ties by size descending", () => {
    const out = sortFiles([f("a.1080p.mkv", 50), f("b.1080p.mkv", 200)], cfg);
    expect(out.map((x) => x.size)).toEqual([200, 50]);
  });
  it("floats the prioritised language to the top", () => {
    const out = sortFiles([f("a.1080p.English.mkv"), f("b.1080p.Hindi.mkv")], { ...cfg, prioritiseLanguage: "Hindi" });
    expect(out[0]!.name).toContain("Hindi");
  });
  it("pushes audio-only files to the end", () => {
    const out = sortFiles([f("song.flac", 10, "audio/flac"), f("v.720p.mkv", 10)], { ...cfg, showAudioFiles: true });
    expect(out[out.length - 1]!.isAudio).toBe(true);
  });
  it("does not mutate the input array", () => {
    const input = [f("a.720p.mkv"), f("b.2160p.mkv")];
    const copy = [...input];
    sortFiles(input, cfg);
    expect(input).toEqual(copy);
  });
});
