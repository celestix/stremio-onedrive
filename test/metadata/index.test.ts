import { describe, it, expect, vi, beforeEach } from "vitest";
import { getMetadata } from "../../src/metadata/index";
import { buildContext } from "../../src/context";
import * as cinemeta from "../../src/metadata/cinemeta";
import * as tmdb from "../../src/metadata/tmdb";
import * as kitsu from "../../src/metadata/kitsu";
import * as imdb from "../../src/metadata/imdb";

const env = { CLIENT_ID: "a", CLIENT_SECRET: "b", REFRESH_TOKEN: "c" };
function ctx(extra: Record<string, string> = {}) {
  return buildContext(new Request("https://a.test/"), { ...env, ...extra }, vi.fn() as any);
}
beforeEach(() => vi.restoreAllMocks());

describe("getMetadata", () => {
  it("strips :season:episode before resolving via cinemeta", async () => {
    const spy = vi.spyOn(cinemeta, "getCinemetaMeta").mockResolvedValue({ name: "BB", year: "2008" });
    const meta = await getMetadata(ctx(), "series", "tt0903747:1:5");
    expect(meta).toEqual({ name: "BB", year: "2008" });
    expect(spy).toHaveBeenCalledWith(expect.anything(), "series", "tt0903747");
  });
  it("routes kitsu ids to the kitsu provider with the kitsu base id", async () => {
    const spy = vi.spyOn(kitsu, "getKitsuMeta").mockResolvedValue({ name: "Anime", year: "2002" });
    await getMetadata(ctx(), "series", "kitsu:11:5");
    expect(spy).toHaveBeenCalledWith(expect.anything(), "series", "kitsu:11");
  });
  it("prefers tmdb when an api key is set, falling back to cinemeta", async () => {
    vi.spyOn(tmdb, "getTmdbMeta").mockResolvedValue(null);
    const cine = vi.spyOn(cinemeta, "getCinemetaMeta").mockResolvedValue({ name: "X", year: "2000" });
    const meta = await getMetadata(ctx({ TMDB_API_KEY: "K" }), "movie", "tt1");
    expect(cine).toHaveBeenCalled();
    expect(meta).toEqual({ name: "X", year: "2000" });
  });
  it("falls back to imdb suggestion when cinemeta misses", async () => {
    vi.spyOn(cinemeta, "getCinemetaMeta").mockResolvedValue(null);
    vi.spyOn(imdb, "getImdbSuggestionMeta").mockResolvedValue({ name: "Y", year: "1999" });
    expect(await getMetadata(ctx(), "movie", "tt1")).toEqual({ name: "Y", year: "1999" });
  });
  it("returns null when everything misses", async () => {
    vi.spyOn(cinemeta, "getCinemetaMeta").mockResolvedValue(null);
    vi.spyOn(imdb, "getImdbSuggestionMeta").mockResolvedValue(null);
    expect(await getMetadata(ctx(), "movie", "tt1")).toBeNull();
  });
  it("routes tmdb ids to the tmdb provider with the tmdb base id", async () => {
    const spy = vi.spyOn(tmdb, "getTmdbMeta").mockResolvedValue({ name: "Tenet", year: "2020" });
    await getMetadata(ctx({ TMDB_API_KEY: "K" }), "movie", "tmdb:577922");
    expect(spy).toHaveBeenCalledWith(expect.anything(), "movie", "tmdb:577922");
  });
  it("returns null for a non-tt, non-kitsu id when no provider matches", async () => {
    vi.spyOn(cinemeta, "getCinemetaMeta").mockResolvedValue(null);
    expect(await getMetadata(ctx(), "movie", "tmdb:1")).toBeNull();
  });
});
