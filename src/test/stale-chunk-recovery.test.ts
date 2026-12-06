import { describe, expect, it } from "vitest";

import { isStaleModuleFailure, shouldReloadForStaleChunk } from "@/lib/stale-chunk-recovery";

describe("stale chunk recovery", () => {
  it("reloads the first time a chunk is missing", () => {
    expect(shouldReloadForStaleChunk(1_000, null)).toBe(true);
  });

  it("does not loop when the reload did not fix the chunk", () => {
    expect(shouldReloadForStaleChunk(2_000, 1_000)).toBe(false);
    expect(shouldReloadForStaleChunk(16_000, 1_000)).toBe(false);
  });

  it("recovers again once the reload window has passed", () => {
    expect(shouldReloadForStaleChunk(16_001, 1_000)).toBe(true);
    expect(shouldReloadForStaleChunk(30_000, 1_000)).toBe(true);
  });
});

describe("stale module detection", () => {
  it("recognises a tab mixing old cached modules with a new build", () => {
    expect(
      isStaleModuleFailure(
        "The requested module '/src/lib/media.ts' does not provide an export named 'PHOTO'",
      ),
    ).toBe(true);
    expect(
      isStaleModuleFailure("Failed to fetch dynamically imported module: /assets/reports.js"),
    ).toBe(true);
    expect(isStaleModuleFailure("The FetchEvent resulted in a network error response")).toBe(false);
  });

  it("ignores unrelated runtime errors", () => {
    expect(isStaleModuleFailure(undefined)).toBe(false);
    expect(isStaleModuleFailure("Cannot read properties of null (reading 'useState')")).toBe(false);
  });
});
