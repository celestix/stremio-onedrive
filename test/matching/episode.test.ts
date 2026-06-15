import { describe, it, expect } from "vitest";
import { episodeMatches } from "../../src/matching/episode";

describe("episodeMatches", () => {
  it.each([
    "Show.S01E05.1080p.mkv",
    "Show.s1e5.mkv",
    "Show.1x05.mkv",
    "Show.S01.E05.mkv",
    "Show Season 1 Episode 5.mkv",
    "Show.s01.ep05.mkv",
    "Show.S1.E5.WEB.mkv",
  ])("matches %s for S1E5", (name) => {
    expect(episodeMatches(name, 1, 5)).toBe(true);
  });
  it("does not match the wrong episode", () => {
    expect(episodeMatches("Show.S01E06.mkv", 1, 5)).toBe(false);
    expect(episodeMatches("Show.S02E05.mkv", 1, 5)).toBe(false);
  });
  it("does not match an episode number embedded in another number", () => {
    expect(episodeMatches("Show.S01E50.mkv", 1, 5)).toBe(false);
  });
});
