import { createFileRoute } from '@tanstack/react-router';
import { DriverDashboard } from '@/components/driver-content';
import { pageHead } from '@/components/driver-shell';

export const Route = createFileRoute('/')({
  head: () => pageHead('Driver Console', 'Your Tiendesei driver dashboard with trips, earnings, and vehicle activity.'),
  component: DriverDashboard,
});
