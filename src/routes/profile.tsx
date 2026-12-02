import { createFileRoute } from "@tanstack/react-router";
import { ProfilePage } from "@/components/driver-content";
import { pageHead } from "@/components/driver-shell";
export const Route = createFileRoute("/profile")({
  head: () =>
    pageHead(
      "Fleet Profile",
      "Your Onny4 taxis fleet owner account, drivers, and vehicle details.",
    ),
  component: ProfilePage,
});
