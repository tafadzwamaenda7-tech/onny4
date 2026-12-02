import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/driver")({
  component: DriverWorkspace,
});

function DriverWorkspace() {
  return <Outlet />;
}
