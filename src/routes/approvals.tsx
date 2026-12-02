import { createFileRoute } from "@tanstack/react-router";
import { ApprovalsPage } from "@/components/approvals-page";
import { pageHead } from "@/components/driver-shell";

export const Route = createFileRoute("/approvals")({
  head: () =>
    pageHead(
      "Approvals",
      "One queue for police tickets, leave requests, and driver cash hand-ins with confirm and dispute decisions.",
    ),
  component: ApprovalsPage,
});
