import { createFileRoute } from "@tanstack/react-router";
import { ChatThreadPage } from "@/components/chat-page";
import { pageHead } from "@/components/driver-shell";

export const Route = createFileRoute("/chat/$contactId")({
  head: () => pageHead("Conversation", "In-app conversation for your fleet workspace."),
  component: ChatThreadRoute,
});

function ChatThreadRoute() {
  const { contactId } = Route.useParams();
  return <ChatThreadPage contactId={contactId} />;
}
