import { createFileRoute } from "@tanstack/react-router";
import { DriverJobsPage } from "@/components/driver-app";
import { pageHead } from "@/components/driver-shell";

export const Route = createFileRoute("/driver/jobs")({
  head: () =>
    pageHead("My jobs", "Assigned street shifts and booked hires for this driver account."),
  component: DriverJobsPage,
});
