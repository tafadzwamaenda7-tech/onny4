import { createFileRoute } from "@tanstack/react-router";
import { DriverHomePage } from "@/components/driver-app";
import { pageHead } from "@/components/driver-shell";

export const Route = createFileRoute("/driver/")({
  head: () =>
    pageHead(
      "My day",
      "Driver app: availability, current trip, pre-trip gate, cash hand-in, and vehicle alerts.",
    ),
  component: DriverHomePage,
});
