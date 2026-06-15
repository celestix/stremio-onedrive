import { describe, it, expect } from "vitest";
import { parseFilename, parseFile } from "../../src/matching/parse";

describe("parseFilename", () => {
  it("extracts full metadata from a rich filename", () => {
    const r = parseFilename("The.Matrix.1999.2160p.BluRay.REMUX.HDR10.DV.TrueHD.Atmos.x265-GROUP.mkv");
    expect(r.resolution).toBe("2160p");
    expect(r.quality).toBe("BluRay REMUX");
    expect(r.visualTags).toEqual(expect.arrayContaining(["HDR10", "DV"]));
    expect(r.audioTags).toEqual(expect.arrayContaining(["TrueHD", "Atmos"]));
    expect(r.encode).toBe("x265");
  });
  it("returns Unknown for absent fields", () => {
    const r = parseFilename("randomfile.mkv");
    expect(r.resolution).toBe("Unknown");
    expect(r.quality).toBe("Unknown");
    expect(r.encode).toBe("Unknown");
    expect(r.visualTags).toEqual([]);
  });
  it("handles pathologically long names without throwing", () => {
    expect(() => parseFilename("a".repeat(5000) + ".1080p.mkv")).not.toThrow();
    expect(parseFilename("a".repeat(5000) + ".1080p.mkv").resolution).toBe("1080p");
  });
});

describe("parseFile", () => {
  it("flags audio files by mime type", () => {
    const p = parseFile({ id: "1", name: "song.flac", size: 10, file: { mimeType: "audio/flac" } });
    expect(p.isAudio).toBe(true);
  });
  it("treats video mime as non-audio and carries item + size", () => {
    const p = parseFile({ id: "2", name: "m.1080p.mkv", size: 99, file: { mimeType: "video/x-matroska" } });
    expect(p.isAudio).toBe(false);
    expect(p.size).toBe(99);
    expect(p.item.id).toBe("2");
  });
});
