import { describe, it, expect, vi } from "vitest";
import { getKitsuMeta } from "../../src/metadata/kitsu";
import { buildContext } from "../../src/context";
const env = { CLIENT_ID: "a", CLIENT_SECRET: "b", REFRESH_TOKEN: "c" };
function ctxWith(m: any) { return buildContext(new Request("https://a.test/"), env, m); }

describe("getKitsuMeta", () => {
  it("fetches kitsu meta and returns the name", async () => {
    const m = vi.fn().mockResolvedValue(new Response(JSON.stringify({ meta: { name: "Naruto", releaseInfo: "2002" } }), { status: 200 }));
    expect(await getKitsuMeta(ctxWith(m), "series", "kitsu:11")).toEqual({ name: "Naruto", year: "2002" });
    expect(String(m.mock.calls[0]![0])).toBe("https://anime-kitsu.strem.fun/meta/series/kitsu:11.json");
  });
  it("returns null on failure", async () => {
    expect(await getKitsuMeta(ctxWith(vi.fn().mockResolvedValue(new Response("", { status: 500 }))), "series", "kitsu:11")).toBeNull();
  });
});
