import { describe, it, expect } from "vitest";
import { DEFAULT_CONFIG, mergeConfig } from "../../src/config/config";

describe("mergeConfig", () => {
  it("returns defaults when env only has credentials", () => {
    const c = mergeConfig({ CLIENT_ID: "a", CLIENT_SECRET: "b", REFRESH_TOKEN: "c" });
    expect(c.addonName).toBe(DEFAULT_CONFIG.addonName);
    expect(c.tenant).toBe("common");
    expect(c.proxiedPlayback).toBe(false);
    expect(c.maxFilesToFetch).toBe(1000);
    expect(c.clientId).toBe("a");
  });
  it("overrides tenant, tmdb, and proxiedPlayback from env", () => {
    const c = mergeConfig({
      CLIENT_ID: "a", CLIENT_SECRET: "b", REFRESH_TOKEN: "c",
      TENANT: "consumers", TMDB_API_KEY: "k", PROXIED_PLAYBACK: "true",
    });
    expect(c.tenant).toBe("consumers");
    expect(c.tmdbApiKey).toBe("k");
    expect(c.proxiedPlayback).toBe(true);
  });
  it("parses comma-separated driveIds and folderIds", () => {
    const c = mergeConfig({
      CLIENT_ID: "a", CLIENT_SECRET: "b", REFRESH_TOKEN: "c",
      DRIVE_IDS: "d1, d2", FOLDER_IDS: "f1",
    });
    expect(c.driveIds).toEqual(["d1", "d2"]);
    expect(c.folderIds).toEqual(["f1"]);
  });
  it("treats '1' as a truthy boolean env value", () => {
    const c = mergeConfig({ CLIENT_ID: "a", CLIENT_SECRET: "b", REFRESH_TOKEN: "c", SHOW_AUDIO_FILES: "1" });
    expect(c.showAudioFiles).toBe(true);
  });
  it("overrides maxFilesToFetch from a valid MAX_FILES", () => {
    const c = mergeConfig({ CLIENT_ID: "a", CLIENT_SECRET: "b", REFRESH_TOKEN: "c", MAX_FILES: "500" });
    expect(c.maxFilesToFetch).toBe(500);
  });
  it("falls back to the default for zero or non-numeric MAX_FILES", () => {
    const base = { CLIENT_ID: "a", CLIENT_SECRET: "b", REFRESH_TOKEN: "c" };
    expect(mergeConfig({ ...base, MAX_FILES: "0" }).maxFilesToFetch).toBe(1000);
    expect(mergeConfig({ ...base, MAX_FILES: "abc" }).maxFilesToFetch).toBe(1000);
  });
});
