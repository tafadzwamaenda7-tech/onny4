import { createFileRoute } from "@tanstack/react-router";
import { ChatInboxPage } from "@/components/chat-page";
import { pageHead } from "@/components/driver-shell";

export const Route = createFileRoute("/chat/")({
  head: () =>
    pageHead(
      "Inbox",
      "Chat with drivers, sales, support, the workshop, clients, and suppliers from one labelled inbox.",
    ),
  component: ChatInboxPage,
});
