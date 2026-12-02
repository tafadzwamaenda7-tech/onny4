import { createFileRoute } from "@tanstack/react-router";
import { SalesClientsPage } from "@/components/role-workspaces";
import { pageHead } from "@/components/driver-shell";

export const Route = createFileRoute("/sales/clients")({
  head: () =>
    pageHead(
      "Client accounts",
      "Sales workspace: client sign-ins, hire history, quote replies, and chat.",
    ),
  component: SalesClientsPage,
});
