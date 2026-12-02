import { createFileRoute } from "@tanstack/react-router";
import { MoneyPage } from "@/components/money-page";
import { pageHead } from "@/components/driver-shell";

export const Route = createFileRoute("/money")({
  head: () =>
    pageHead(
      "Money",
      "Fares and hires settle to the company account. Record driver cash, expenses, and proof of every payment.",
    ),
  component: MoneyPage,
});
