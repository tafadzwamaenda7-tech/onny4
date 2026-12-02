import { createFileRoute } from "@tanstack/react-router";
import { DriversPage } from "@/components/driver-content";
import { pageHead } from "@/components/driver-shell";

export const Route = createFileRoute("/drivers/")({
  head: () =>
    pageHead(
      "Fleet Drivers",
      "Create and manage driver sub-accounts linked to your Onny4 taxis fleet account.",
    ),
  component: DriversPage,
});
