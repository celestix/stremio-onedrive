import { describe, it, expect } from "vitest";
import { matchFirst, matchAll, RESOLUTION_PATTERNS, QUALITY_PATTERNS, VISUAL_TAG_PATTERNS, ENCODE_PATTERNS } from "../../src/matching/patterns";

describe("pattern matching", () => {
  it("detects resolution variants", () => {
    expect(matchFirst("Movie.2021.2160p.mkv", RESOLUTION_PATTERNS)).toBe("2160p");
    expect(matchFirst("Movie.4K.HDR.mkv", RESOLUTION_PATTERNS)).toBe("2160p");
    expect(matchFirst("Movie.1080p.mkv", RESOLUTION_PATTERNS)).toBe("1080p");
    expect(matchFirst("Movie.720p.mkv", RESOLUTION_PATTERNS)).toBe("720p");
    expect(matchFirst("Movie.mkv", RESOLUTION_PATTERNS)).toBeUndefined();
  });
  it("detects quality, preferring REMUX over BluRay", () => {
    expect(matchFirst("Movie.1080p.BluRay.REMUX.mkv", QUALITY_PATTERNS)).toBe("BluRay REMUX");
    expect(matchFirst("Movie.BRRip.mkv", QUALITY_PATTERNS)).toBe("BluRay");
    expect(matchFirst("Movie.WEB-DL.mkv", QUALITY_PATTERNS)).toBe("WEB-DL");
  });
  it("collects all visual tags", () => {
    expect(matchAll("Movie.2160p.HDR10.DV.IMAX.mkv", VISUAL_TAG_PATTERNS).sort()).toEqual(["DV", "HDR10", "IMAX"]);
  });
  it("detects encode", () => {
    expect(matchFirst("Movie.x265.mkv", ENCODE_PATTERNS)).toBe("x265");
    expect(matchFirst("Movie.H.264.mkv", ENCODE_PATTERNS)).toBe("x264");
  });
  it("does not match tokens embedded in words", () => {
    expect(matchFirst("Web720pxStuff", RESOLUTION_PATTERNS)).toBeUndefined();
  });
});
