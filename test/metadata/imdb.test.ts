import { describe, it, expect, vi } from "vitest";
import { getImdbSuggestionMeta } from "../../src/metadata/imdb";
import { buildContext } from "../../src/context";
const env = { CLIENT_ID: "a", CLIENT_SECRET: "b", REFRESH_TOKEN: "c" };
function ctxWith(m: any) { return buildContext(new Request("https://a.test/"), env, m); }

describe("getImdbSuggestionMeta", () => {
  it("returns the first suggestion's title and year", async () => {
    const m = vi.fn().mockResolvedValue(new Response(JSON.stringify({ d: [{ id: "tt0133093", l: "The Matrix", y: 1999 }] }), { status: 200 }));
    expect(await getImdbSuggestionMeta(ctxWith(m), "tt0133093")).toEqual({ name: "The Matrix", year: "1999" });
    expect(String(m.mock.calls[0]![0])).toBe("https://v3.sg.media-imdb.com/suggestion/a/tt0133093.json");
  });
  it("skips non-title entries and returns null when none match", async () => {
    const m = vi.fn().mockResolvedValue(new Response(JSON.stringify({ d: [{ id: "nm1", l: "Actor" }] }), { status: 200 }));
    expect(await getImdbSuggestionMeta(ctxWith(m), "tt0133093")).toBeNull();
  });
  it("returns null on a non-200 response", async () => {
    const m = vi.fn().mockResolvedValue(new Response("", { status: 500 }));
    expect(await getImdbSuggestionMeta(ctxWith(m), "tt0133093")).toBeNull();
  });
  it("returns null when a 200 response has no d array", async () => {
    const m = vi.fn().mockResolvedValue(new Response(JSON.stringify({}), { status: 200 }));
    expect(await getImdbSuggestionMeta(ctxWith(m), "tt0133093")).toBeNull();
  });
  it("yields name with year undefined when tt entry has no y field", async () => {
    const m = vi.fn().mockResolvedValue(new Response(JSON.stringify({ d: [{ id: "tt1", l: "Title" }] }), { status: 200 }));
    expect(await getImdbSuggestionMeta(ctxWith(m), "tt1")).toEqual({ name: "Title", year: undefined });
  });
});
