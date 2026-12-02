import { createFileRoute } from "@tanstack/react-router";
import { VehicleDetailPage } from "@/components/fleet-pages";
import { pageHead } from "@/components/driver-shell";

export const Route = createFileRoute("/fleet/$vehicleId")({
  head: () =>
    pageHead(
      "Vehicle File",
      "Compliance, service history, faults, garage costs, tyres, tracker, council records, and hires for one vehicle.",
    ),
  component: VehicleRoute,
});

function VehicleRoute() {
  const { vehicleId } = Route.useParams();
  return <VehicleDetailPage vehicleId={vehicleId} />;
}
