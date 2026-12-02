import { createFileRoute } from "@tanstack/react-router";
import { CompliancePage } from "@/components/compliance-page";
import { pageHead } from "@/components/driver-shell";

export const Route = createFileRoute("/compliance")({
  head: () =>
    pageHead(
      "Compliance & Service",
      "Fitness, vehicle licences, route permits, insurance, trackers, and service dates watched in one place.",
    ),
  component: CompliancePage,
});
