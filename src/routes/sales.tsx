import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/sales")({
  component: SalesWorkspace,
});

function SalesWorkspace() {
  return <Outlet />;
}
