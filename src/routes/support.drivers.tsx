import { createFileRoute } from "@tanstack/react-router";
import { SupportDriversPage } from "@/components/role-workspaces";
import { pageHead } from "@/components/driver-shell";

export const Route = createFileRoute("/support/drivers")({
  head: () =>
    pageHead(
      "Driver roster",
      "Support workspace: availability, current trip, cash, faults, and pre-trip checks per driver.",
    ),
  component: SupportDriversPage,
});
