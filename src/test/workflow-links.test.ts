import { describe, expect, it } from "vitest";

import {
  dispatchEntry,
  noDriverRecoveryRoute,
  reviewAllTarget,
  sosActionFor,
  teamEntry,
  trackingHome,
} from "@/lib/workflow-links";

describe("workflow links", () => {
  it("always gives the shared roster a reachable next step", () => {
    expect(dispatchEntry("owner")).toEqual({ to: "/dispatch", label: "Open dispatch" });
    expect(dispatchEntry("manager")?.to).toBe("/dispatch");
    expect(dispatchEntry("support")).toEqual({ to: "/support/tickets", label: "Open tickets" });
    expect(dispatchEntry("driver")).toBeNull();
  });

  it("recovers a driver into the driver workspace", () => {
    expect(noDriverRecoveryRoute("driver")).toBe("/driver/profile");
    expect(noDriverRecoveryRoute("owner")).toBe("/profile");
  });

  it("sends team actions to a page the role can actually open", () => {
    expect(teamEntry("owner")).toBe("/team");
    expect(teamEntry("admin")).toBe("/team");
    expect(teamEntry("manager")).toBe("/drivers");
    expect(teamEntry("accounting")).toBe("/drivers");
  });

  it("matches the SOS action to the role capability", () => {
    expect(sosActionFor("driver")).toBe("raise");
    expect(sosActionFor("manager")).toBe("respond");
    expect(sosActionFor("accounting")).toBe("none");
  });

  it("follows the urgent alert, then the busiest queue", () => {
    expect(
      reviewAllTarget([
        { tone: "warn", to: "/compliance" },
        { tone: "danger", to: "/money" },
      ]),
    ).toBe("/money");
    expect(
      reviewAllTarget([
        { tone: "warn", to: "/fleet" },
        { tone: "warn", to: "/fleet" },
        { tone: "warn", to: "/compliance" },
      ]),
    ).toBe("/fleet");
    expect(reviewAllTarget([])).toBe("/compliance");
  });

  it("returns each role to an allowed page from live tracking", () => {
    expect(trackingHome("owner")).toBe("/dispatch");
    expect(trackingHome("mechanic")).toBe("/fleet");
    expect(trackingHome("support")).toBe("/support");
    expect(trackingHome("sales")).toBe("/sales");
    expect(trackingHome("accounting")).toBe("/accounting");
    expect(trackingHome("driver")).toBe("/driver");
  });
});
