import { createFileRoute } from "@tanstack/react-router";
import { SupportPage } from "@/components/role-workspaces";
import { pageHead } from "@/components/driver-shell";

export const Route = createFileRoute("/support/")({
  head: () =>
    pageHead(
      "Support desk",
      "Support workspace: unread driver and client threads, live trips, and quick replies.",
    ),
  component: SupportPage,
});
