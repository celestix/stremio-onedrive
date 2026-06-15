import { describe, it, expect } from "vitest";
import { isDriveItem } from "../src/onedrive/types";

describe("isDriveItem", () => {
  it("accepts a minimal drive item", () => {
    expect(isDriveItem({ id: "1", name: "a.mkv", size: 10 })).toBe(true);
  });
  it("rejects non-objects and missing id", () => {
    expect(isDriveItem(null)).toBe(false);
    expect(isDriveItem({ name: "a" })).toBe(false);
  });
});
