import type { Page, Route } from 'playwright';
import type { MockContext } from 'video-demo/define';

const reports = [
  { id: 'demo-1', reporterName: 'Demo Reporter', type: 'near_miss', category: 'Pengereman Mendadak', targetKind: 'segment', targetId: 'seg-sda-ahmad-yani', locationName: 'Jl. Ahmad Yani (Alun-Alun Sidoarjo)', coordinates: [112.7176, -7.4455], occurredAt: '2026-12-08T07:35:00Z', mode: 'motor', details: 'Kendaraan berhenti mendadak di bahu jalan.', status: 'verified', createdAt: '2026-12-08T07:40:00Z' },
  { id: 'demo-2', reporterName: 'Demo Reporter', type: 'hazard', category: 'Lubang Jalan', targetKind: 'segment', targetId: 'seg-sda-gedangan', locationName: 'Jl. Raya Gedangan (Depan Pasar)', coordinates: [112.7255, -7.3905], occurredAt: '2026-12-09T19:40:00Z', mode: 'motor', details: 'Lubang di sisi kiri jalan setelah hujan.', status: 'verified', createdAt: '2026-12-09T19:50:00Z' },
];
const features = [
  { type: 'Feature', geometry: { type: 'LineString', coordinates: [[112.7172,-7.4488],[112.7176,-7.4455],[112.7181,-7.4422]] }, properties: { id: 'seg-sda-ahmad-yani', name: 'Jl. Ahmad Yani (Alun-Alun Sidoarjo)', city: 'Sidoarjo', targetKind: 'segment' } },
  { type: 'Feature', geometry: { type: 'LineString', coordinates: [[112.7278,-7.3595],[112.7285,-7.3562],[112.7292,-7.3529]] }, properties: { id: 'seg-sda-waru', name: 'Jl. Raya Waru (Akses Bundaran Waru)', city: 'Sidoarjo', targetKind: 'segment' } },
  { type: 'Feature', geometry: { type: 'LineString', coordinates: [[112.7235,-7.394],[112.7255,-7.3905],[112.727,-7.388]] }, properties: { id: 'seg-sda-gedangan', name: 'Jl. Raya Gedangan (Depan Pasar)', city: 'Sidoarjo', targetKind: 'segment' } },
];
const places = [
  { id: 'preset-waru', label: 'Bundaran Waru, Sidoarjo', subtitle: 'Gerbang Utara Sidoarjo – Surabaya', coordinates: [112.7292, -7.3529] },
  { id: 'preset-gedangan', label: 'Pasar Gedangan, Sidoarjo', subtitle: 'Jl. Raya Gedangan, Kab. Sidoarjo', coordinates: [112.7255, -7.3905] },
  { id: 'preset-alun-sda', label: 'Alun-Alun Sidoarjo', subtitle: 'Jl. Ahmad Yani, Pusat Kota Sidoarjo', coordinates: [112.7176, -7.4455] },
];
function json(route: Route, body: unknown, status = 200) { return route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) }); }
export async function mock(page: Page, _ctx: MockContext) {
  await page.route('**/api/**', (route) => json(route, {}));
  await page.route('**/api/map**', (route) => json(route, { type: 'FeatureCollection', features, reports, metrics: [], summary: { totalLocations: 3, availableLocations: 3, unknownLocations: 0, totalVerifiedIncidents: reports.length, totalReports: reports.length } }));
  await page.route('**/api/geocode**', (route) => {
    const q = (new URL(route.request().url()).searchParams.get('q') || '').toLowerCase();
    return json(route, { results: places.filter((p) => !q || `${p.label} ${p.subtitle}`.toLowerCase().includes(q)).slice(0, 12) });
  });
  await page.route('**/api/routes/preview**', (route) => json(route, { routes: [{ id: 'demo-safe-route', label: 'Rekomendasi NYARIS (Alternatif Minim Titik Rawan)', isRecommended: true, badge: 'Risiko Terendah', mode: 'motor', distanceKm: 7.4, durationMin: 18, geometry: [[112.7292,-7.3529],[112.7255,-7.3905],[112.7176,-7.4455]], instructions: [], routingProvider: 'fallback', isNavigable: false, hazardHits: [], hazardCount: 0, riskScore: 0, segmentsEvaluated: 3, segmentsWithData: 3, coveragePercent: 100, maxRate: 0.92, disclaimer: 'Rekomendasi memprioritaskan rute dengan lebih sedikit titik rawan.' }] }));
  await page.route('https://tiles.openfreemap.org/**', (route) => route.fulfill({ status: 204, body: '' }));
  await page.route('https://*.tile.openstreetmap.org/**', (route) => route.fulfill({ status: 204, body: '' }));
  await page.route('https://*.basemaps.cartocdn.com/**', (route) => route.fulfill({ status: 204, body: '' }));
  await page.route('https://router.project-osrm.org/**', (route) => route.fulfill({ status: 204, body: '' }));
  await page.route('https://photon.komoot.io/**', (route) => route.fulfill({ status: 204, body: '' }));
  await page.route('https://nominatim.openstreetmap.org/**', (route) => route.fulfill({ status: 204, body: '' }));
}
