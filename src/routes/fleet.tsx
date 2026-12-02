import { createFileRoute, Outlet } from "@tanstack/react-router";
import { DriverShell } from "@/components/driver-shell";

export const Route = createFileRoute("/fleet")({
  component: FleetLayout,
});

function FleetLayout() {
  return (
    <DriverShell>
      <Outlet />
    </DriverShell>
  );
}
