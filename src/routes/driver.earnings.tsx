import { createFileRoute } from "@tanstack/react-router";
import { DriverEarningsPage } from "@/components/driver-app";
import { pageHead } from "@/components/driver-shell";

export const Route = createFileRoute("/driver/earnings")({
  head: () =>
    pageHead(
      "My earnings",
      "Fares on file, cash hand-in, and trip history. Payouts settle to the company account.",
    ),
  component: DriverEarningsPage,
});
