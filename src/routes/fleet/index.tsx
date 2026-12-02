import { createFileRoute } from "@tanstack/react-router";
import { FleetPage } from "@/components/fleet-pages";
import { pageHead } from "@/components/driver-shell";

export const Route = createFileRoute("/fleet/")({
  head: () =>
    pageHead(
      "Fleet",
      "Every vehicle file: compliance, service, faults, tyres, trackers, fines, hires, and expenses.",
    ),
  component: FleetPage,
});
