import { beforeEach, describe, expect, it } from "vitest";

import {
  clearDemoSnapshot,
  DEMO_STORAGE_KEY,
  DEMO_STORAGE_VERSION,
  readDemoSnapshot,
  writeDemoSnapshot,
} from "@/lib/demo-persistence";

describe("demo persistence", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("round-trips a versioned snapshot", () => {
    writeDemoSnapshot({ version: DEMO_STORAGE_VERSION, profile: { name: "Onny4" } });
    expect(readDemoSnapshot()).toEqual({
      version: DEMO_STORAGE_VERSION,
      profile: { name: "Onny4" },
    });
  });

  it("ignores a snapshot from another version", () => {
    window.localStorage.setItem(
      DEMO_STORAGE_KEY,
      JSON.stringify({ version: DEMO_STORAGE_VERSION + 1, profile: { name: "Old" } }),
    );
    expect(readDemoSnapshot()).toBeNull();
  });

  it("ignores malformed stored data", () => {
    window.localStorage.setItem(DEMO_STORAGE_KEY, "{not json");
    expect(readDemoSnapshot()).toBeNull();
  });

  it("clears the saved workspace", () => {
    writeDemoSnapshot({ version: DEMO_STORAGE_VERSION, audit: [] });
    clearDemoSnapshot();
    expect(readDemoSnapshot()).toBeNull();
  });
});
