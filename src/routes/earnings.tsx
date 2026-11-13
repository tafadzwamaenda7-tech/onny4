import { createFileRoute } from '@tanstack/react-router';
import { EarningsPage } from '@/components/driver-content';
import { pageHead } from '@/components/driver-shell';
export const Route = createFileRoute('/earnings')({ head: () => pageHead('My Earnings', 'View your Tiendesei sample trip earnings and history.'), component: EarningsPage });