import { createFileRoute } from "@tanstack/react-router";
import { SettingsPage } from "@/components/settings-page";
import { pageHead } from "@/components/driver-shell";

export const Route = createFileRoute("/settings")({
  head: () =>
    pageHead(
      "Settings",
      "Company registration, VAT, dispatch contacts, timezone, and which fleet events raise alerts.",
    ),
  component: SettingsPage,
});
