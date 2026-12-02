import { createFileRoute } from "@tanstack/react-router";
import { RosterPage } from "@/components/roster-page";
import { pageHead } from "@/components/driver-shell";

export const Route = createFileRoute("/shifts")({
  head: () =>
    pageHead(
      "Roster & safety",
      "Shifts, leave requests, road incidents, and SOS alerts for the fleet in one board.",
    ),
  component: RosterPage,
});
