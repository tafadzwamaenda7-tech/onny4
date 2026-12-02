import { createFileRoute } from "@tanstack/react-router";
import { ReportsPage } from "@/components/reports-page";
import { pageHead } from "@/components/driver-shell";

export const Route = createFileRoute("/reports")({
  head: () =>
    pageHead(
      "Reports",
      "Fleet profitability, hire revenue, expenses, cash, roster hours, and compliance, with CSV and print-to-PDF exports.",
    ),
  component: ReportsPage,
});
