import { describe, it, expect, vi } from "vitest";
import { buildContext } from "../src/context";

describe("buildContext", () => {
  it("assembles config, baseUrl, env, and fetch", () => {
    const env = { CLIENT_ID: "a", CLIENT_SECRET: "b", REFRESH_TOKEN: "c" };
    const ctx = buildContext(new Request("https://addon.test/manifest.json"), env);
    expect(ctx.config.clientId).toBe("a");
    expect(ctx.baseUrl).toBe("https://addon.test");
    expect(ctx.env).toBe(env);
    expect(typeof ctx.fetch).toBe("function");
  });
  it("uses an injected fetch when provided", () => {
    const fake = vi.fn();
    const ctx = buildContext(new Request("https://addon.test/"), { CLIENT_ID: "a", CLIENT_SECRET: "b", REFRESH_TOKEN: "c" }, fake as any);
    expect(ctx.fetch).toBe(fake);
  });
});
