import { NextRequest, NextResponse } from 'next/server';
import { computeExposureMetric } from '@/lib/exposure-engine';
import { getAllLocations, getStore } from '@/lib/store';
import { RouteCandidate, TransportMode } from '@/lib/types';

interface CorridorPreset {
  id: string;
  city: 'Sidoarjo' | 'Semarang';
  originLabel: string;
  destLabel: string;
  candidates: {
    id: string;
    label: string;
    distanceKm: number;
    durationMin: number;
    segmentIds: string[];
    geometry: [number, number][];
  }[];
}

const CORRIDORS: CorridorPreset[] = [
  {
    id: 'sda-waru-alun',
    city: 'Sidoarjo',
    originLabel: 'Bundaran Waru (Sidoarjo Utara)',
    destLabel: 'Alun-Alun Sidoarjo',
    candidates: [
      {
        id: 'route-sda-utama',
        label: 'Rute Arteri Utama (via Waru – Gedangan – Ahmad Yani)',
        distanceKm: 10.4,
        durationMin: 24,
        segmentIds: ['seg-sda-waru', 'seg-sda-gedangan', 'seg-sda-ahmad-yani'],
        geometry: [
          [112.7292, -7.3529],
          [112.7285, -7.3562],
          [112.7259, -7.3885],
          [112.7252, -7.3924],
          [112.7181, -7.4422],
          [112.7176, -7.4455],
        ],
      },
      {
        id: 'route-sda-alternatif',
        label: 'Rute Sisi Barat (via Diponegoro)',
        distanceKm: 11.2,
        durationMin: 27,
        segmentIds: ['seg-sda-waru', 'seg-sda-diponegoro'],
        geometry: [
          [112.7292, -7.3529],
          [112.7278, -7.3595],
          [112.7135, -7.4465],
          [112.7165, -7.4462],
        ],
      },
    ],
  },
  {
    id: 'smg-tembalang-simpanglima',
    city: 'Semarang',
    originLabel: 'Kampus Polines / Tembalang',
    destLabel: 'Simpang Lima Semarang',
    candidates: [
      {
        id: 'route-smg-utama',
        label: 'Rute Koridor Utama (via Jl. Prof. H. Soedarto – Pandanaran)',
        distanceKm: 9.8,
        durationMin: 22,
        segmentIds: ['seg-smg-soedarto', 'int-smg-polines', 'seg-smg-pandanaran'],
        geometry: [
          [110.4388, -7.0512],
          [110.4332, -7.0521],
          [110.4285, -7.0528],
          [110.4152, -6.9882],
          [110.4204, -6.9895],
          [110.4235, -6.9904],
        ],
      },
    ],
  },
];

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { corridorId, mode } = body as {
      corridorId?: string;
      mode?: TransportMode;
    };

    const selectedCorridor =
      CORRIDORS.find((c) => c.id === corridorId) || CORRIDORS[0];
    const selectedMode: TransportMode = mode || 'motor';

    const store = getStore();
    const allLocations = getAllLocations();

    const routes: RouteCandidate[] = selectedCorridor.candidates.map((cand) => {
      const metrics = cand.segmentIds
        .map((id) => allLocations.find((l) => l.id === id))
        .filter((l): l is NonNullable<typeof l> => Boolean(l))
        .map((location) =>
          computeExposureMetric({
            location,
            reports: store.reports,
            sessions: store.sessions,
            sources: store.sources,
            mode: selectedMode,
          })
        );

      const available = metrics.filter((m) => m.status === 'AVAILABLE' && m.rate !== null);
      const rates = available.map((m) => m.rate as number);
      const maxRate = rates.length > 0 ? Math.max(...rates) : null;
      const avgRate =
        rates.length > 0
          ? Number((rates.reduce((a, b) => a + b, 0) / rates.length).toFixed(2))
          : null;

      const activeHazards = metrics.reduce((acc, m) => acc + m.hazardCount, 0);
      const coveragePercent =
        metrics.length > 0 ? Math.round((available.length / metrics.length) * 100) : 0;

      const highlights: string[] = [];
      for (const m of metrics) {
        if (m.status === 'UNKNOWN') {
          highlights.push(`${m.locationName}: Data paparan belum cukup (UNKNOWN)`);
        } else if ((m.rate ?? 0) >= 1) {
          highlights.push(
            `${m.locationName}: Rasio ${m.rate} per 10.000 lintasan (${m.nCount} insiden / ${m.vExposure?.toLocaleString('id-ID')} vol)`
          );
        } else {
          highlights.push(
            `${m.locationName}: Rasio ${m.rate} per 10.000 lintasan (cakupan ${m.coverage})`
          );
        }
      }

      return {
        id: cand.id,
        label: cand.label,
        mode: selectedMode,
        distanceKm: cand.distanceKm,
        durationMin: cand.durationMin,
        geometry: cand.geometry,
        segmentsEvaluated: metrics.length,
        segmentsWithData: available.length,
        coveragePercent,
        maxRate,
        avgRate,
        activeHazards,
        highlights,
        disclaimer:
          'NYARIS tidak mengklaim rute aman. Angka menunjukkan rasio laporan terverifikasi terhadap paparan lalu lintas pada segmen yang memiliki cakupan data.',
      };
    });

    return NextResponse.json({
      corridor: {
        id: selectedCorridor.id,
        city: selectedCorridor.city,
        originLabel: selectedCorridor.originLabel,
        destLabel: selectedCorridor.destLabel,
      },
      corridors: CORRIDORS.map((c) => ({
        id: c.id,
        city: c.city,
        originLabel: c.originLabel,
        destLabel: c.destLabel,
      })),
      routes,
    });
  } catch {
    return NextResponse.json({ error: 'Gagal menghitung route preview.' }, { status: 400 });
  }
}
