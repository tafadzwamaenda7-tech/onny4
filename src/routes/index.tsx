import { createFileRoute } from "@tanstack/react-router";
import { OverviewPage } from "@/components/ops-overview";
import { pageHead } from "@/components/driver-shell";

export const Route = createFileRoute("/")({
  head: () =>
    pageHead(
      "Fleet Overview",
      "Your Onny4 taxis fleet command centre: compliance, cash, dispatch, and fleet health in one place.",
    ),
  component: OverviewPage,
});
