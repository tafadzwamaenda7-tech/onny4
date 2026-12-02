import { createFileRoute } from "@tanstack/react-router";
import { RoadAssistantPage } from "@/components/road-assistant-page";
import { DriverShell, pageHead } from "@/components/driver-shell";

export const Route = createFileRoute("/driver/roads")({
  head: () =>
    pageHead(
      "Roads & parking",
      "Driver-reported roadblocks and traffic, report-aware alternative routes, and nearby OpenStreetMap parking.",
    ),
  component: DriverRoadsRoute,
});

function DriverRoadsRoute() {
  return (
    <DriverShell>
      <RoadAssistantPage />
    </DriverShell>
  );
}
