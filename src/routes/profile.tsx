import { createFileRoute } from '@tanstack/react-router';
import { ProfilePage } from '@/components/driver-content';
import { pageHead } from '@/components/driver-shell';
export const Route = createFileRoute('/profile')({ head: () => pageHead('My Profile', 'Your Tiendesei driver partner account and vehicle details.'), component: ProfilePage });