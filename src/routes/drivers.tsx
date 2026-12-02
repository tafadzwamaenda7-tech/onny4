import { createFileRoute, Outlet } from "@tanstack/react-router";
import { DriverShell } from "@/components/driver-shell";

export const Route = createFileRoute("/drivers")({
  component: DriversLayout,
});

function DriversLayout() {
  return (
    <DriverShell>
      <Outlet />
    </DriverShell>
  );
}
