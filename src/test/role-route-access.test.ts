import { describe, expect, it } from "vitest";

import { canOpenRoute, dockFor, navigationFor } from "@/components/driver-shell";
import { teamEntry, trackingHome } from "@/lib/workflow-links";
import type { AccountRole } from "@/lib/fleet-sample";

function routesFor(role: AccountRole) {
  return navigationFor(role).flatMap((group) => group.items.map((item) => item.to));
}

function dockRoutesFor(role: AccountRole) {
  return dockFor(role).map((tab) => tab.to);
}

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

  it("keeps the shared team action inside each operations role", () => {
    for (const role of ["owner", "admin", "manager"] as const) {
      expect(canOpenRoute(role, teamEntry(role))).toBe(true);
    }
  });

  it("gives every role its own navigation set", () => {
    const roles: AccountRole[] = [
      "owner",
      "admin",
      "manager",
      "accounting",
      "sales",
      "support",
      "mechanic",
      "driver",
    ];
    const signatures = roles.map((role) =>
      navigationFor(role)
        .map((group) => `${group.label}:${group.items.map((item) => item.to).join(",")}`)
        .join("|"),
    );
    expect(new Set(signatures).size).toBe(roles.length);
    for (const role of roles) {
      expect(dockRoutesFor(role).length).toBeGreaterThan(0);
      expect(dockRoutesFor(role).length).toBeLessThanOrEqual(4);
      for (const route of dockRoutesFor(role)) {
        expect(canOpenRoute(role, route)).toBe(true);
      }
    }
  });

  it("keeps each role's tools matched to the job", () => {
    // Owner oversees everything and can switch into the driver app.
    expect(routesFor("owner")).toEqual(expect.arrayContaining(["/team", "/settings", "/driver"]));

    // Admin runs company administration, not live dispatch as a daily tool.
    expect(routesFor("admin")).toEqual(expect.arrayContaining(["/team", "/settings", "/reports"]));
    expect(navigationFor("admin")[0]?.label).toBe("Administration");

    // Manager runs operations; team access and settings stay with owner/admin.
    expect(routesFor("manager")).toEqual(
      expect.arrayContaining(["/dispatch", "/drivers", "/shifts"]),
    );
    expect(routesFor("manager")).not.toContain("/team");
    expect(routesFor("manager")).not.toContain("/settings");
    expect(routesFor("manager")).not.toContain("/driver");

    // Accounting only gets money work plus its own inbox.
    expect(routesFor("accounting")).toEqual(
      expect.arrayContaining(["/accounting", "/approvals", "/money", "/reports"]),
    );
    expect(routesFor("accounting")).not.toContain("/dispatch");
    expect(routesFor("accounting")).not.toContain("/team");

    // Sales only gets the hire pipeline, clients and reports.
    expect(routesFor("sales")).toEqual(
      expect.arrayContaining(["/sales", "/sales/clients", "/reports"]),
    );
    expect(routesFor("sales")).not.toContain("/money");
    expect(routesFor("sales")).not.toContain("/workshop");

    // Support gets the desk, tickets, driver roster and safety roster.
    expect(routesFor("support")).toEqual(
      expect.arrayContaining(["/support", "/support/tickets", "/support/drivers", "/shifts"]),
    );
    expect(routesFor("support")).not.toContain("/money");

    // Mechanic gets the workshop, fleet and compliance.
    expect(routesFor("mechanic")).toEqual(
      expect.arrayContaining(["/workshop", "/fleet", "/compliance"]),
    );
    expect(routesFor("mechanic")).not.toContain("/driver");
    expect(routesFor("mechanic")).not.toContain("/money");

    // Driver gets the driver app only, never fleet-console screens.
    expect(routesFor("driver")).toEqual(
      expect.arrayContaining(["/driver", "/driver/jobs", "/driver/earnings"]),
    );
    expect(routesFor("driver")).not.toContain("/dispatch");
    expect(routesFor("driver")).not.toContain("/money");
  });
});
