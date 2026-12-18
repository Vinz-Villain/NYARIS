import type { Metadata } from 'next';
import LandingPage from '@/landing/page';

export const metadata: Metadata = {
  title: 'NYARIS: Road Safety & Route Intelligence',
  description:
    'NYARIS helps you understand road conditions, discover potential hazards, and make safer travel decisions through data-driven route recommendations.',
};

export default function RootLandingRoute() {
  return <LandingPage />;
}
