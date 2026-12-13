import { NextRequest, NextResponse } from 'next/server';
import { computeExposureMetric, haversineMeters } from '@/lib/exposure-engine';
import { getAllLocations, getStore } from '@/lib/store';
import { TrafficReport, TransportMode } from '@/lib/types';

export interface EvaluatedRoute {
  id: string;
  label: string;
  isRecommended: boolean;
  badge: string;
  mode: TransportMode;
  distanceKm: number;
  durationMin: number;
  geometry: [number, number][];
  hazardHits: {
    id: string;
    type: string;
    category: string;
    locationName: string;
    details: string;
    coordinates: [number, number];
  }[];
  hazardCount: number;
  riskScore: number;
  segmentsEvaluated: number;
  segmentsWithData: number;
  coveragePercent: number;
  maxRate: number | null;
  disclaimer: string;
}

const HAZARD_PROXIMITY_METERS = 160;

function isPointNearRoute(
  point: [number, number],
  routeCoords: [number, number][],
  thresholdM: number
): boolean {
  const step = routeCoords.length > 150 ? Math.ceil(routeCoords.length / 150) : 1;
  for (let i = 0; i < routeCoords.length; i += step) {
    if (haversineMeters(point, routeCoords[i]) <= thresholdM) {
      return true;
    }
  }
  return haversineMeters(point, routeCoords[routeCoords.length - 1]) <= thresholdM;
}

function evaluateRouteGeometry(
  id: string,
  baseLabel: string,
  distanceKm: number,
  durationMin: number,
  geometry: [number, number][],
  mode: TransportMode,
  verifiedReports: TrafficReport[]
): Omit<EvaluatedRoute, 'isRecommended' | 'badge' | 'label'> & { baseLabel: string } {
  const store = getStore();
  const allLocations = getAllLocations();

  const hazardHits = verifiedReports
    .filter((r) => isPointNearRoute(r.coordinates, geometry, HAZARD_PROXIMITY_METERS))
    .map((r) => ({
      id: r.id,
      type: r.type,
      category: r.category,
      locationName: r.locationName,
      details: r.details,
      coordinates: r.coordinates,
    }));

  const touchedLocationIds = new Set(
    hazardHits.map((h) => {
      const rep = verifiedReports.find((r) => r.id === h.id);
      return rep?.targetId;
    })
  );

  for (const loc of allLocations) {
    const pt =
      loc.targetKind === 'intersection'
        ? loc.coordinates
        : loc.coordinates[Math.floor(loc.coordinates.length / 2)];
    if (isPointNearRoute(pt, geometry, 250)) {
      touchedLocationIds.add(loc.id);
    }
  }

  const metrics = Array.from(touchedLocationIds)
    .map((locId) => allLocations.find((l) => l.id === locId))
    .filter((l): l is NonNullable<typeof l> => Boolean(l))
    .map((location) =>
      computeExposureMetric({
        location,
        reports: store.reports,
        sessions: store.sessions,
        sources: store.sources,
        mode,
      })
    );

  const available = metrics.filter((m) => m.status === 'AVAILABLE' && m.rate !== null);
  const rates = available.map((m) => m.rate as number);
  const maxRate = rates.length > 0 ? Math.max(...rates) : null;
  const coveragePercent =
    metrics.length > 0 ? Math.round((available.length / metrics.length) * 100) : 0;

  const riskScore = Number((hazardHits.length * 10 + (maxRate ?? 0) * 2).toFixed(2));

  return {
    id,
    baseLabel,
    mode,
    distanceKm,
    durationMin,
    geometry,
    hazardHits,
    hazardCount: hazardHits.length,
    riskScore,
    segmentsEvaluated: metrics.length,
    segmentsWithData: available.length,
    coveragePercent,
    maxRate,
    disclaimer:
      'Rekomendasi memprioritaskan rute dengan lebih sedikit titik rawan & rasio paparan lebih rendah. Tetap patuhi rambu dan waspada di setiap persimpangan.',
  };
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { origin, destination, mode } = body as {
      origin?: [number, number];
      destination?: [number, number];
      mode?: TransportMode;
    };

    if (!origin || !destination) {
      return NextResponse.json(
        { error: 'Koordinat asal (A) dan tujuan (B) wajib diisi.' },
        { status: 400 }
      );
    }

    const selectedMode: TransportMode = mode || 'motor';
    const store = getStore();
    const verifiedReports = store.reports.filter((r) => r.status === 'verified');

    const profile =
      selectedMode === 'pedestrian' ? 'foot' : selectedMode === 'bicycle' ? 'bike' : 'driving';
    const osrmUrl = `https://router.project-osrm.org/route/v1/${profile}/${origin[0]},${origin[1]};${destination[0]},${destination[1]}?overview=full&geometries=geojson&alternatives=true`;

    const rawCandidates: {
      id: string;
      baseLabel: string;
      distanceKm: number;
      durationMin: number;
      geometry: [number, number][];
    }[] = [];

    try {
      const osrmRes = await fetch(osrmUrl, { signal: AbortSignal.timeout(6000) });
      if (osrmRes.ok) {
        const osrmData = (await osrmRes.json()) as {
          code: string;
          routes: {
            distance: number;
            duration: number;
            geometry: { coordinates: [number, number][] };
          }[];
        };

        if (osrmData.code === 'Ok' && osrmData.routes?.length > 0) {
          osrmData.routes.forEach((r, idx) => {
            rawCandidates.push({
              id: `osrm-${idx + 1}`,
              baseLabel: idx === 0 ? 'Rute Utama (OSRM)' : `Rute Alternatif ${idx}`,
              distanceKm: Number((r.distance / 1000).toFixed(1)),
              durationMin: Math.max(1, Math.round(r.duration / 60)),
              geometry: r.geometry.coordinates,
            });
          });
        }
      }
    } catch {
      // Fall back below
    }

    if (rawCandidates.length === 1) {
      const firstHits = verifiedReports.filter((r) =>
        isPointNearRoute(r.coordinates, rawCandidates[0].geometry, HAZARD_PROXIMITY_METERS)
      );
      if (firstHits.length > 0) {
        const midLng = (origin[0] + destination[0]) / 2;
        const midLat = (origin[1] + destination[1]) / 2;
        const offsetLng = midLng - 0.012;
        const detourUrl = `https://router.project-osrm.org/route/v1/${profile}/${origin[0]},${origin[1]};${offsetLng},${midLat};${destination[0]},${destination[1]}?overview=full&geometries=geojson`;
        try {
          const detRes = await fetch(detourUrl, { signal: AbortSignal.timeout(5000) });
          if (detRes.ok) {
            const detData = await detRes.json();
            if (detData.code === 'Ok' && detData.routes?.[0]) {
              const dr = detData.routes[0];
              rawCandidates.push({
                id: 'osrm-detour',
                baseLabel: 'Rute Penghindar Titik Rawan',
                distanceKm: Number((dr.distance / 1000).toFixed(1)),
                durationMin: Math.max(1, Math.round(dr.duration / 60)),
                geometry: dr.geometry.coordinates,
              });
            }
          }
        } catch {
          // ignore
        }
      }
    }

    if (rawCandidates.length === 0) {
      const distKm = Number((haversineMeters(origin, destination) / 1000).toFixed(1));
      rawCandidates.push({
        id: 'fallback-direct',
        baseLabel: 'Rute Estimasi Langsung',
        distanceKm: distKm,
        durationMin: Math.max(2, Math.round(distKm * 2.5)),
        geometry: [origin, destination],
      });
    }

    const primaryEval = evaluateRouteGeometry(
      rawCandidates[0].id,
      rawCandidates[0].baseLabel,
      rawCandidates[0].distanceKm,
      rawCandidates[0].durationMin,
      rawCandidates[0].geometry,
      selectedMode,
      verifiedReports
    );

    // Revisi #4: Jika jalur utama sudah terpantau aman (0 titik rawan),
    // tidak perlu memberikan rekomendasi rute alternatif.
    if (primaryEval.hazardCount === 0) {
      const mainSafeRoute: EvaluatedRoute = {
        ...primaryEval,
        label: 'Jalur Utama (Terpantau Aman)',
        isRecommended: true,
        badge: 'Jalur Utama Aman • 0 Titik Rawan',
      };
      return NextResponse.json({ routes: [mainSafeRoute] });
    }

    const evaluated = rawCandidates.map((c) =>
      evaluateRouteGeometry(
        c.id,
        c.baseLabel,
        c.distanceKm,
        c.durationMin,
        c.geometry,
        selectedMode,
        verifiedReports
      )
    );

    evaluated.sort((a, b) => a.riskScore - b.riskScore || a.durationMin - b.durationMin);

    const routes: EvaluatedRoute[] = evaluated.map((r, idx) => {
      const isRecommended = idx === 0;
      const label = isRecommended
        ? 'Rekomendasi NYARIS (Alternatif Minim Titik Rawan)'
        : `Jalur Utama (${r.hazardCount} Titik Rawan)`;
      const badge = isRecommended
        ? r.hazardCount === 0
          ? 'Bebas Titik Rawan'
          : 'Risiko Terendah'
        : `${r.hazardCount} Titik Rawan`;

      return {
        ...r,
        label,
        isRecommended,
        badge,
      };
    });

    return NextResponse.json({ routes });
  } catch {
    return NextResponse.json({ error: 'Gagal menghitung rute.' }, { status: 400 });
  }
}
