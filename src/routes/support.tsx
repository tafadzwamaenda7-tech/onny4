import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/support")({
  component: SupportWorkspace,
});

function SupportWorkspace() {
  return <Outlet />;
}
