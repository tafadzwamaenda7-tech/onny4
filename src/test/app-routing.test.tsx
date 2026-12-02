import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it("matches a page for / instead of falling back to not found", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/");

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });

  const appRoutes = [
    "/",
    "/accounting",
    "/approvals",
    "/compliance",
    "/dispatch",
    "/money",
    "/profile",
    "/reports",
    "/settings",
    "/shifts",
    "/team",
    "/workshop",
    "/chat",
    "/chat/contact-1",
    "/driver",
    "/driver/earnings",
    "/driver/jobs",
    "/driver/profile",
    "/driver/roads",
    "/driver/shifts",
    "/driver/vehicle",
    "/drivers",
    "/drivers/driver-1",
    "/fleet",
    "/fleet/vehicle-1",
    "/sales",
    "/sales/clients",
    "/support",
    "/support/drivers",
    "/support/tickets",
    "/track/vehicle-1",
  ];

  it.each(appRoutes)("matches a leaf route for %s", (path) => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes(path);

    expect(matches.at(-1)?.routeId).toBeDefined();
    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });
});
