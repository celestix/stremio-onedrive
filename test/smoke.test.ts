import { describe, it, expect } from "vitest";

describe("smoke", () => {
  it("runs the worker fetch and returns 200 on /manifest.json redirect base", async () => {
    const mod = await import("../src/index");
    const res = await mod.default.fetch(
      new Request("https://addon.test/manifest.json"),
      { CLIENT_ID: "x", CLIENT_SECRET: "y", REFRESH_TOKEN: "z" } as any,
      {} as any,
    );
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("application/json");
  });
});
