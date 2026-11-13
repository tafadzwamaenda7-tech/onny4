import { createFileRoute } from '@tanstack/react-router';
import { ChatPage } from '@/components/driver-content';
import { pageHead } from '@/components/driver-shell';
export const Route = createFileRoute('/chat')({ head: () => pageHead('Partner Support', 'Your Tiendesei partner support conversation.'), component: ChatPage });