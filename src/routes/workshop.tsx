import { createFileRoute } from "@tanstack/react-router";
import { WorkshopPage } from "@/components/role-workspaces";
import { pageHead } from "@/components/driver-shell";

export const Route = createFileRoute("/workshop")({
  head: () =>
    pageHead(
      "Service bay",
      "Workshop workspace: fault queue, service due, garage visits, parts, and maintenance spend.",
    ),
  component: WorkshopPage,
});
