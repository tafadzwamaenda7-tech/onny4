import { createFileRoute } from "@tanstack/react-router";
import { TrackPage } from "@/components/track-page";
import { pageHead } from "@/components/driver-shell";

export const Route = createFileRoute("/track/$vehicleId")({
  head: () => pageHead("Live tracking", "Live map, ETA, and journey progress for a fleet vehicle."),
  component: TrackRoute,
});

function TrackRoute() {
  const { vehicleId } = Route.useParams();
  return <TrackPage vehicleId={vehicleId} />;
}
