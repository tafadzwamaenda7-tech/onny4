import { createFileRoute } from "@tanstack/react-router";
import { SupportTicketsPage } from "@/components/support-tickets";
import { pageHead } from "@/components/driver-shell";

export const Route = createFileRoute("/support/tickets")({
  head: () =>
    pageHead(
      "Support tickets",
      "Support workspace: tickets tracked separately from chat, with owners, SLA and activity.",
    ),
  component: SupportTicketsPage,
});
