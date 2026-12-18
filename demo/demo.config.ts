import { defineDemo } from 'video-demo/define';
import { networkIdle } from 'video-demo/ready';

export default defineDemo({
  name: 'nyaris',
  build: { command: 'npm run build', output: '.next', forbid: ['supabase.co', 'router.project-osrm.org', 'photon.komoot.io', 'nominatim.openstreetmap.org'] },
  stage: { width: 1920, height: 1080 },
  clock: { anchor: '2026-12-16T09:00:00.000Z', timezone: 'Asia/Jakarta', locale: 'id-ID' },
  themes: ['light'],
  entries: { app: { path: '/map', ready: networkIdle(), signedIn: false } },
  mock: (page, ctx) => import('./mock.ts').then((made) => made.mock(page, ctx)),
  tour: ['route-recommendation'],
});
