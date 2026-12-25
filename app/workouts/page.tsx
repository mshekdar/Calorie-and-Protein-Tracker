import type { Metadata } from 'next';
import { WorkoutsView } from '@/components/screens/WorkoutsView';

export const metadata: Metadata = {
  title: 'Workouts',
};

export default function Page() {
  return <WorkoutsView />;
}
