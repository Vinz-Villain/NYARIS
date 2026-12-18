import type { Metadata } from 'next';
import LandingPage from '@/landing/page';

export const metadata: Metadata = {
  title: 'NYARIS: Keselamatan Jalan & Rute Cerdas',
  description:
    'NYARIS membantu Anda memahami kondisi jalan, menemukan potensi bahaya, dan memilih perjalanan yang lebih aman berdasarkan data.',
};

export default function RootLandingRoute() {
  return <LandingPage />;
}
