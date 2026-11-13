import { createFileRoute } from '@tanstack/react-router';
import { MapPage } from '@/components/driver-content';
import { pageHead } from '@/components/driver-shell';
export const Route = createFileRoute('/map')({ head: () => pageHead('Driver Map', 'Explore sample driver routes across Harare.'), component: MapPage });