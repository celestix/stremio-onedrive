import { describe, it, expect, vi } from "vitest";
import { getTmdbMeta } from "../../src/metadata/tmdb";
import { buildContext } from "../../src/context";

function ctxWith(m: any, key = "K") {
  return buildContext(new Request("https://a.test/"), { CLIENT_ID: "a", CLIENT_SECRET: "b", REFRESH_TOKEN: "c", TMDB_API_KEY: key }, m);
}

describe("getTmdbMeta", () => {
  it("resolves an imdb id via /find for a movie", async () => {
    const m = vi.fn().mockResolvedValue(new Response(JSON.stringify({ movie_results: [{ title: "Dune", release_date: "2021-10-22" }], tv_results: [] }), { status: 200 }));
    expect(await getTmdbMeta(ctxWith(m), "movie", "tt1160419")).toEqual({ name: "Dune", year: "2021" });
    expect(String(m.mock.calls[0]![0])).toContain("/find/tt1160419");
    expect(String(m.mock.calls[0]![0])).toContain("external_source=imdb_id");
  });
  it("resolves a tv result with first_air_date", async () => {
    const m = vi.fn().mockResolvedValue(new Response(JSON.stringify({ movie_results: [], tv_results: [{ name: "Loki", first_air_date: "2021-06-09" }] }), { status: 200 }));
    expect(await getTmdbMeta(ctxWith(m), "series", "tt9140554")).toEqual({ name: "Loki", year: "2021" });
  });
  it("handles a native tmdb:<id> movie id via /movie/{id}", async () => {
    const m = vi.fn().mockResolvedValue(new Response(JSON.stringify({ title: "Tenet", release_date: "2020-08-26" }), { status: 200 }));
    expect(await getTmdbMeta(ctxWith(m), "movie", "tmdb:577922")).toEqual({ name: "Tenet", year: "2020" });
    expect(String(m.mock.calls[0]![0])).toContain("/movie/577922");
  });
  it("returns null when no api key is configured", async () => {
    const m = vi.fn();
    expect(await getTmdbMeta(ctxWith(m, ""), "movie", "tt1")).toBeNull();
    expect(m).not.toHaveBeenCalled();
  });
  it("returns null on non-200 for a native tmdb: id", async () => {
    const m = vi.fn().mockResolvedValue(new Response("", { status: 404 }));
    expect(await getTmdbMeta(ctxWith(m), "movie", "tmdb:99")).toBeNull();
    expect(String(m.mock.calls[0]![0])).toContain("/movie/99");
  });
  it("returns null when /find returns empty results for the requested type", async () => {
    const m = vi.fn().mockResolvedValue(new Response(JSON.stringify({ movie_results: [], tv_results: [] }), { status: 200 }));
    expect(await getTmdbMeta(ctxWith(m), "movie", "tt9999")).toBeNull();
  });
  it("returns null on non-200 for a /find imdb lookup", async () => {
    const m = vi.fn().mockResolvedValue(new Response("", { status: 503 }));
    expect(await getTmdbMeta(ctxWith(m), "movie", "tt0000")).toBeNull();
    expect(String(m.mock.calls[0]![0])).toContain("/find/tt0000");
  });
  it("resolves a native tmdb: series id via /tv/{id}", async () => {
    const m = vi.fn().mockResolvedValue(new Response(JSON.stringify({ name: "Loki", first_air_date: "2021-06-09" }), { status: 200 }));
    expect(await getTmdbMeta(ctxWith(m), "series", "tmdb:88329")).toEqual({ name: "Loki", year: "2021" });
    expect(String(m.mock.calls[0]![0])).toContain("/tv/88329");
  });
  it("returns null for a native tmdb: id when response body has no name or title", async () => {
    const m = vi.fn().mockResolvedValue(new Response(JSON.stringify({}), { status: 200 }));
    expect(await getTmdbMeta(ctxWith(m), "movie", "tmdb:0")).toBeNull();
  });
});
