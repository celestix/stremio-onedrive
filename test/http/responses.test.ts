import { describe, it, expect } from "vitest";
import { json, redirect, notFound, badRequest } from "../../src/http/responses";

describe("responses", () => {
  it("json() sets content-type, CORS, and serializes body", async () => {
    const res = json({ a: 1 });
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("application/json");
    expect(res.headers.get("access-control-allow-origin")).toBe("*");
    expect(await res.json()).toEqual({ a: 1 });
  });
  it("json() honors custom status and cacheMaxAge", () => {
    const res = json({}, { status: 201, cacheMaxAge: 3600 });
    expect(res.status).toBe(201);
    expect(res.headers.get("cache-control")).toContain("max-age=3600");
  });
  it("redirect() returns 302 with Location and CORS", () => {
    const res = redirect("https://cdn.example/x");
    expect(res.status).toBe(302);
    expect(res.headers.get("location")).toBe("https://cdn.example/x");
    expect(res.headers.get("access-control-allow-origin")).toBe("*");
  });
  it("notFound() and badRequest() set proper status", () => {
    expect(notFound().status).toBe(404);
    expect(badRequest("bad").status).toBe(400);
  });
});
