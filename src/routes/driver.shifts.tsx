import { createFileRoute } from "@tanstack/react-router";
import { DriverShiftsPage } from "@/components/driver-shifts";
import { pageHead } from "@/components/driver-shell";

export const Route = createFileRoute("/driver/shifts")({
  head: () =>
    pageHead(
      "Shifts & safety",
      "The driver roster, clock in and out, leave requests, incident log, and SOS line.",
    ),
  component: DriverShiftsPage,
});
