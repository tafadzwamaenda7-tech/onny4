import { createFileRoute } from "@tanstack/react-router";
import { DriverAccountPage } from "@/components/driver-content";
import { pageHead } from "@/components/driver-shell";

export const Route = createFileRoute("/drivers/$driverId")({
  head: () =>
    pageHead(
      "Driver Account",
      "Driver sub-account details, availability, trips, and earnings linked to your Onny4 taxis fleet.",
    ),
  component: DriverAccountRoute,
});

function DriverAccountRoute() {
  const { driverId } = Route.useParams();
  return <DriverAccountPage driverId={driverId} />;
}
