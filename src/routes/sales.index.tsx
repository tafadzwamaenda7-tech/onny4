import { createFileRoute } from "@tanstack/react-router";
import { SalesPage } from "@/components/role-workspaces";
import { pageHead } from "@/components/driver-shell";

export const Route = createFileRoute("/sales/")({
  head: () =>
    pageHead(
      "Hire pipeline",
      "Sales workspace: booked hires, pipeline value, and placing a driver on every sold job.",
    ),
  component: SalesPage,
});
