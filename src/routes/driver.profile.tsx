import { createFileRoute } from "@tanstack/react-router";
import { DriverProfilePage } from "@/components/driver-app";
import { pageHead } from "@/components/driver-shell";

export const Route = createFileRoute("/driver/profile")({
  head: () =>
    pageHead("Driver profile", "Driver account, warnings, employment history, and cash status."),
  component: DriverProfilePage,
});
