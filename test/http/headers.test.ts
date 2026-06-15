import { describe, it, expect } from "vitest";
import { CORS_HEADERS, cacheHeaders } from "../../src/http/headers";

describe("headers", () => {
  it("CORS allows all origins and common methods", () => {
    expect(CORS_HEADERS["Access-Control-Allow-Origin"]).toBe("*");
    expect(CORS_HEADERS["Access-Control-Allow-Methods"]).toContain("GET");
  });
  it("cacheHeaders returns public max-age", () => {
    expect(cacheHeaders(60)["Cache-Control"]).toBe("max-age=60, public");
  });
  it("cacheHeaders(0) returns no-cache", () => {
    expect(cacheHeaders(0)["Cache-Control"]).toContain("no-cache");
  });
});
