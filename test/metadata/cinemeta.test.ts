import { describe, it, expect, vi } from "vitest";
import { getCinemetaMeta } from "../../src/metadata/cinemeta";
import { buildContext } from "../../src/context";

const env = { CLIENT_ID: "a", CLIENT_SECRET: "b", REFRESH_TOKEN: "c" };
function ctxWith(m: any) { return buildContext(new Request("https://a.test/"), env, m); }

describe("getCinemetaMeta", () => {
  it("fetches movie meta and returns name + year", async () => {
    const m = vi.fn().mockResolvedValue(new Response(JSON.stringify({ meta: { name: "The Matrix", year: "1999" } }), { status: 200 }));
    const ctx = ctxWith(m);
    expect(await getCinemetaMeta(ctx, "movie", "tt0133093")).toEqual({ name: "The Matrix", year: "1999" });
    expect(String(m.mock.calls[0]![0])).toBe("https://v3-cinemeta.strem.io/meta/movie/tt0133093.json");
  });
  it("derives year from releaseInfo when year is absent", async () => {
    const m = vi.fn().mockResolvedValue(new Response(JSON.stringify({ meta: { name: "Show", releaseInfo: "2008-2013" } }), { status: 200 }));
    expect(await getCinemetaMeta(ctxWith(m), "series", "tt0903747")).toEqual({ name: "Show", year: "2008" });
  });
  it("returns null on non-200 or missing meta", async () => {
    expect(await getCinemetaMeta(ctxWith(vi.fn().mockResolvedValue(new Response("", { status: 404 }))), "movie", "tt0")).toBeNull();
    expect(await getCinemetaMeta(ctxWith(vi.fn().mockResolvedValue(new Response("{}", { status: 200 }))), "movie", "tt0")).toBeNull();
  });
});
