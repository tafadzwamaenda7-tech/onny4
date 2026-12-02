import { createFileRoute } from "@tanstack/react-router";
import { AccountingPage } from "@/components/role-workspaces";
import { pageHead } from "@/components/driver-shell";

export const Route = createFileRoute("/accounting")({
  head: () =>
    pageHead(
      "Banking desk",
      "Accounting workspace: bank driver cash, track settlements, and review company spend.",
    ),
  component: AccountingPage,
});
