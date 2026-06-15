import { describe, it, expect } from "vitest";
import { validateConfig } from "../../src/config/validate";
import { mergeConfig } from "../../src/config/config";

const base = { CLIENT_ID: "a", CLIENT_SECRET: "b", REFRESH_TOKEN: "c" };

describe("validateConfig", () => {
  it("passes for valid config", () => {
    expect(() => validateConfig(mergeConfig(base))).not.toThrow();
  });
  it("throws when a credential is missing", () => {
    expect(() => validateConfig(mergeConfig({ CLIENT_ID: "a" }))).toThrow(/REFRESH_TOKEN/);
  });
  it("throws when resolutions contains an unknown value", () => {
    const c = mergeConfig(base);
    expect(() => validateConfig({ ...c, resolutions: ["9001p"] as any })).toThrow(/resolution/i);
  });
  it("throws when maxFilesToFetch is out of range", () => {
    const c = mergeConfig(base);
    expect(() => validateConfig({ ...c, maxFilesToFetch: 0 })).toThrow(/maxFilesToFetch/);
  });
});
