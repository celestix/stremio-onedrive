import { describe, it, expect } from "vitest";
import { createErrorStream } from "../../src/http/errors";

describe("createErrorStream", () => {
  it("returns a single info stream with the message in the name", () => {
    const s = createErrorStream("No results found");
    expect(s.name).toContain("OneDrive");
    expect(s.title ?? s.description).toContain("No results found");
    expect(s.externalUrl ?? s.url).toBeTruthy();
  });
});
