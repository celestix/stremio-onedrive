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
  it("formats KB for small files", () => {
    expect(formatBytes(1024)).toBe("1.00 KB");
    expect(formatBytes(512)).toBe("0.50 KB");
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

  it("description omits tag line when there are no visual or audio tags", () => {
    // A plain MP4 with no HDR/audio tags should not show empty 🏷️ line
    const item = { id: "i3", name: "Plain.2020.1080p.mp4", size: 100, parentReference: { driveId: "d2" } };
    const s = createStream(ctx, item, parseFile(item));
    expect(s.description).not.toContain("🏷️");
  });

  it("description includes tag line when visual or audio tags are present", () => {
    const item = { id: "i4", name: "Movie.2023.2160p.BluRay.HDR10.Atmos.mkv", size: 200, parentReference: { driveId: "d1" } };
    const s = createStream(ctx, item, parseFile(item));
    expect(s.description).toContain("🏷️");
    expect(s.description).toContain("HDR10");
  });
});
