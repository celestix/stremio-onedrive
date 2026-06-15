import { describe, it, expect } from "vitest";
import { buildSearchTerm, sanitiseTitle } from "../../src/matching/query";

describe("sanitiseTitle", () => {
  it("strips punctuation and collapses whitespace", () => {
    expect(sanitiseTitle("Marvel's Avengers: Endgame!")).toBe("Marvels Avengers Endgame");
  });
  it("keeps unicode letters and digits", () => {
    expect(sanitiseTitle("Amélie 2001")).toBe("Amélie 2001");
  });
});

describe("buildSearchTerm", () => {
  it("returns the sanitised title for a movie", () => {
    const t = buildSearchTerm({ type: "movie", id: "tt1", meta: { name: "The Matrix", year: "1999" } });
    expect(t).toBe("The Matrix");
  });
  it("returns the sanitised title for a series", () => {
    const t = buildSearchTerm({ type: "series", id: "tt2", season: 1, episode: 5, meta: { name: "Breaking Bad" } });
    expect(t).toBe("Breaking Bad");
  });
});
