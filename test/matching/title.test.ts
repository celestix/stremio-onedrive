import { describe, it, expect } from "vitest";
import { titleMatches } from "../../src/matching/title";

describe("titleMatches", () => {
  it("matches a movie with the year present, tolerating separators", () => {
    expect(titleMatches("The.Matrix.1999.1080p.mkv", { name: "The Matrix", year: "1999" }, "movie")).toBe(true);
    expect(titleMatches("the_matrix_1999.mkv", { name: "The Matrix", year: "1999" }, "movie")).toBe(true);
  });
  it("rejects a movie when the year is missing", () => {
    expect(titleMatches("The.Matrix.1080p.mkv", { name: "The Matrix", year: "1999" }, "movie")).toBe(false);
  });
  it("matches a series by title regardless of year", () => {
    expect(titleMatches("Breaking.Bad.S01E05.mkv", { name: "Breaking Bad", year: "2008" }, "series")).toBe(true);
  });
  it("rejects a different title", () => {
    expect(titleMatches("Better.Call.Saul.S01E05.mkv", { name: "Breaking Bad" }, "series")).toBe(false);
  });
  it("handles titles with punctuation/apostrophes", () => {
    expect(titleMatches("Marvels.Avengers.2012.1080p.mkv", { name: "Marvel's Avengers", year: "2012" }, "movie")).toBe(true);
  });
});
