import { describe, it, expect } from "vitest";
import { createStream, formatBytes } from "../../src/stream/build";
import { parseFile } from "../../src/matching/parse";
import { buildContext } from "../../src/context";

const env = { CLIENT_ID: "a", CLIENT_SECRET: "b", REFRESH_TOKEN: "c" };
const ctx = buildContext(new Request("https://addon.test/x"), env);

describe("formatBytes", () => {
  it("formats GB and MB", () => {
    expect(formatBytes(2_147_483_648)).toBe("2.00 GB");
    expect(formatBytes(5_242_880)).toBe("5.00 MB");
  });
});

describe("createStream", () => {
  it("builds a playback url and behavior hints for an mkv (notWebReady)", () => {
    const item = { id: "i1", name: "The.Matrix.1999.1080p.BluRay.mkv", size: 100, parentReference: { driveId: "d1" } };
    const s = createStream(ctx, item, parseFile(item));
    expect(s.url).toBe("https://addon.test/playback/d1/i1/" + encodeURIComponent(item.name));
    expect(s.behaviorHints?.filename).toBe(item.name);
    expect(s.behaviorHints?.videoSize).toBe(100);
    expect(s.behaviorHints?.bingeGroup).toContain("1080p");
    expect(s.behaviorHints?.notWebReady).toBe(true);
  });
  it("omits notWebReady for mp4 and uses 'me' drive segment when driveId is empty", () => {
    const item = { id: "i2", name: "Movie.2020.720p.WEB-DL.mp4", size: 50 };
    const s = createStream(ctx, item, parseFile(item));
    expect(s.url).toContain("/playback/me/i2/");
    expect(s.behaviorHints?.notWebReady).toBeUndefined();
  });
});
