import { describe, expect, it } from "vitest";

import { canOpenRoute } from "@/components/driver-shell";
import { trackingHome } from "@/lib/workflow-links";

describe("role route access", () => {
  it("keeps shared driver links inside roles that can open them", () => {
    expect(canOpenRoute("driver", "/driver")).toBe(true);
    expect(canOpenRoute("driver", "/driver/roads")).toBe(true);
    expect(canOpenRoute("owner", "/driver/roads")).toBe(true);
    expect(canOpenRoute("manager", "/driver/roads")).toBe(false);
    expect(canOpenRoute("mechanic", "/driver/roads")).toBe(false);
    expect(canOpenRoute("sales", "/driver")).toBe(false);
    expect(canOpenRoute("accounting", "/driver")).toBe(false);
  });

  it("sends every role from tracking to a route it can open", () => {
    const roles = [
      "owner",
      "admin",
      "manager",
      "accounting",
      "sales",
      "support",
      "mechanic",
      "driver",
    ] as const;
    for (const role of roles) {
      expect(canOpenRoute(role, trackingHome(role))).toBe(true);
    }
  });
});
