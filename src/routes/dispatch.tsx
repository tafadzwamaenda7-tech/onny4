import { createFileRoute } from "@tanstack/react-router";
import { DispatchPage } from "@/components/dispatch-page";
import { pageHead } from "@/components/driver-shell";

export const Route = createFileRoute("/dispatch")({
  head: () =>
    pageHead(
      "Dispatch",
      "Assign work, run sobriety and pre-trip checks, and see every fleet vehicle on one live board.",
    ),
  component: DispatchPage,
});
