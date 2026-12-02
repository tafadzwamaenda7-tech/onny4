import { createFileRoute } from "@tanstack/react-router";
import { DriverVehiclePage } from "@/components/driver-app";
import { pageHead } from "@/components/driver-shell";

export const Route = createFileRoute("/driver/vehicle")({
  head: () =>
    pageHead(
      "My vehicle",
      "Service, documents, faults, tyres, and tickets on the vehicle this driver operates.",
    ),
  component: DriverVehiclePage,
});
