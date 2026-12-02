import { createFileRoute } from "@tanstack/react-router";
import { TeamPage } from "@/components/team-page";
import { pageHead } from "@/components/driver-shell";

export const Route = createFileRoute("/team")({
  head: () =>
    pageHead(
      "Team",
      "Owner, manager, accounting, sales, and mechanic accounts with scoped access and an audit trail.",
    ),
  component: TeamPage,
});
