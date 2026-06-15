import { describe, it, expect } from "vitest";
import { buildManifest } from "../src/manifest";
import { DEFAULT_CONFIG, type Config } from "../src/config/config";

const cfg: Config = { ...DEFAULT_CONFIG, clientId: "a", clientSecret: "b", refreshToken: "c" };

describe("buildManifest", () => {
  it("declares the stream resource and tt/kitsu/tmdb id prefixes by default", () => {
    const m = buildManifest(cfg);
    expect(m.types).toEqual(["movie", "series"]);
    expect(m.idPrefixes).toEqual(["tt", "kitsu", "tmdb"]);
    expect(m.catalogs).toEqual([]);
    const stream = m.resources.find((r: any) => typeof r === "object" && r.name === "stream");
    expect(stream).toBeTruthy();
  });
  it("uses the configured addon name", () => {
    expect(buildManifest({ ...cfg, addonName: "MyDrive" }).name).toBe("MyDrive");
  });
  it("adds list catalog + meta resource when enableListCatalog is set", () => {
    const m = buildManifest({ ...cfg, enableListCatalog: true });
    expect(m.catalogs.find((c: any) => c.id === "onedrive_list")).toBeTruthy();
    expect(m.resources).toContain("catalog");
    expect(m.resources.find((r: any) => typeof r === "object" && r.name === "meta")).toBeTruthy();
  });
  it("lets the stream resource accept onedrive: ids when catalogs are enabled", () => {
    const m = buildManifest({ ...cfg, enableListCatalog: true });
    expect(m.idPrefixes).toContain("onedrive:");
    const stream = m.resources.find((r: any) => typeof r === "object" && r.name === "stream") as any;
    expect(stream.idPrefixes).toContain("onedrive:");
  });
  it("does not add onedrive: to stream id prefixes when no catalog is enabled", () => {
    const stream = buildManifest(cfg).resources.find((r: any) => typeof r === "object" && r.name === "stream") as any;
    expect(stream.idPrefixes).not.toContain("onedrive:");
  });
  it("adds a required search extra when enableSearchCatalog is set", () => {
    const m = buildManifest({ ...cfg, enableSearchCatalog: true });
    const cat = m.catalogs.find((c: any) => c.id === "onedrive_search");
    expect(cat!.extra).toEqual([{ name: "search", isRequired: true }]);
  });
});
