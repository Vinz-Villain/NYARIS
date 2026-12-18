import { NextRequest, NextResponse } from 'next/server';
import { computeExposureMetric, haversineMeters } from '@/lib/exposure-engine';
import { getAllLocations, getStore } from '@/lib/store';
import { listReports } from '@/lib/reports-repo';
import { TrafficReport, TransportMode } from '@/lib/types';

export interface RouteInstruction {
  id: string;
  type: 'depart' | 'turn' | 'continue' | 'roundabout' | 'arrive';
  modifier?: 'left' | 'right' | 'straight' | 'uturn';
  roadName: string;
  distanceMeters: number;
  durationSeconds: number;
  coordinates: [number, number];
  instructionText: string;
}

export interface EvaluatedRoute {
  id: string;
  label: string;
  isRecommended: boolean;
  badge: string;
  mode: TransportMode;
  distanceKm: number;
  durationMin: number;
  geometry: [number, number][];
  instructions: RouteInstruction[];
  routingProvider: 'osrm' | 'osm-routing' | 'fallback';
  isNavigable: boolean;
  hazardHits: {
    id: string;
    type: string;
    category: string;
    cause?: string;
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

function normalizeInstruction(
  step: {
    distance: number;
    duration: number;
    name?: string;
    maneuver?: { type?: string; modifier?: string; location?: [number, number] };
  },
  index: number,
  total: number
): RouteInstruction {
  const maneuverType = step.maneuver?.type || 'continue';
  const modifier = step.maneuver?.modifier as RouteInstruction['modifier'];
  const type: RouteInstruction['type'] =
    maneuverType === 'depart' && index === 0
      ? 'depart'
      : maneuverType === 'arrive' || index === total - 1
        ? 'arrive'
        : maneuverType === 'roundabout'
          ? 'roundabout'
          : maneuverType === 'turn'
            ? 'turn'
            : 'continue';
  const roadName = step.name?.trim() || 'jalan berikutnya';
  const direction = modifier === 'left' ? 'kiri' : modifier === 'right' ? 'kanan' : modifier === 'uturn' ? 'putar balik' : 'lurus';
  const instructionText =
    type === 'arrive'
      ? 'Anda akan tiba di tujuan'
      : type === 'depart'
        ? `Mulai melalui ${roadName}`
        : type === 'roundabout'
          ? `Masuk bundaran melalui ${roadName}`
          : type === 'turn'
            ? `Belok ${direction} ke ${roadName}`
            : `Lanjut lurus melalui ${roadName}`;

  return {
    id: `instruction-${index + 1}`,
    type,
    modifier,
    roadName,
    distanceMeters: Math.max(0, Math.round(step.distance)),
    durationSeconds: Math.max(0, Math.round(step.duration)),
    coordinates: step.maneuver?.location || [0, 0],
    instructionText,
  };
}

function isNightHour(hour: number): boolean {
  return hour >= 18 || hour < 6;
}

function getTimeMultiplier(report: TrafficReport, departureHour: number): number {
  const departNight = isNightHour(departureHour);
  const causeText = (report.cause || '').toLowerCase();
  const isLightingIssue =
    causeText.includes('lampu') ||
    causeText.includes('penerangan') ||
    causeText.includes('gelap');

  if (isLightingIssue) {
    return departNight ? 1.8 : 0.2;
  }

  if (report.occurredAt) {
    const reportHour = new Date(report.occurredAt).getHours();
    if (!Number.isNaN(reportHour)) {
      const reportNight = isNightHour(reportHour);
      return departNight === reportNight ? 1.3 : 0.7;
    }
  }

  return 1.0;
}

function evaluateRouteGeometry(
  id: string,
  baseLabel: string,
  distanceKm: number,
  durationMin: number,
  geometry: [number, number][],
  instructions: RouteInstruction[],
  routingProvider: EvaluatedRoute['routingProvider'],
  mode: TransportMode,
  reports: TrafficReport[],
  verifiedReports: TrafficReport[],
  departureHour: number
): Omit<EvaluatedRoute, 'isRecommended' | 'badge' | 'label'> & { baseLabel: string } {
  const store = getStore();
  const allLocations = getAllLocations();

  const hazardHits = verifiedReports
    .filter((r) => isPointNearRoute(r.coordinates, geometry, HAZARD_PROXIMITY_METERS))
    .map((r) => ({
      id: r.id,
      type: r.type,
      category: r.category,
      cause: r.cause,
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
        reports,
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

  const weightedHazardScore = hazardHits.reduce((sum, hit) => {
    const rep = verifiedReports.find((r) => r.id === hit.id);
    const mult = rep ? getTimeMultiplier(rep, departureHour) : 1;
    return sum + 10 * mult;
  }, 0);

  const riskScore = Number((weightedHazardScore + (maxRate ?? 0) * 2).toFixed(2));

  return {
    id,
    baseLabel,
    mode,
    distanceKm,
    durationMin,
    geometry,
    instructions,
    routingProvider,
    isNavigable: routingProvider !== 'fallback' && instructions.length > 0,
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
    const { origin, destination, mode, departureHour } = body as {
      origin?: [number, number];
      destination?: [number, number];
      mode?: TransportMode;
      departureHour?: number;
    };
    const activeHour =
      typeof departureHour === 'number' && departureHour >= 0 && departureHour <= 23
        ? Math.floor(departureHour)
        : new Date().getHours();

    if (!origin || !destination) {
      return NextResponse.json(
        { error: 'Koordinat asal (A) dan tujuan (B) wajib diisi.' },
        { status: 400 }
      );
    }

    const selectedMode: TransportMode = mode || 'motor';
    const estimateDurationMin = (distanceMeters: number, osrmDurationSec: number) => {
      if (selectedMode === 'pedestrian') {
        return Math.max(1, Math.round((distanceMeters / 1000 / 4.8) * 60));
      }
      if (selectedMode === 'bicycle') {
        return Math.max(1, Math.round((distanceMeters / 1000 / 15) * 60));
      }
      // OSRM returns free-flow durations without urban traffic/intersections; scale for realistic ETAs.
      return Math.max(1, Math.round((osrmDurationSec / 60) * 1.85));
    };
    const estimateStepDurationSec = (distanceMeters: number, osrmDurationSec: number) => {
      if (selectedMode === 'pedestrian') {
        return Math.max(1, Math.round(distanceMeters / (4.8 / 3.6)));
      }
      if (selectedMode === 'bicycle') {
        return Math.max(1, Math.round(distanceMeters / (15 / 3.6)));
      }
      return Math.max(1, Math.round(osrmDurationSec * 1.85));
    };
    const store = getStore();
    const { reports } = await listReports();
    const verifiedReports = reports.filter((r) => r.status === 'verified');

    const profile =
      selectedMode === 'pedestrian' ? 'foot' : selectedMode === 'bicycle' ? 'bike' : 'driving';

    const rawCandidates: {
      id: string;
      baseLabel: string;
      distanceKm: number;
      durationMin: number;
      geometry: [number, number][];
      instructions: RouteInstruction[];
      routingProvider: EvaluatedRoute['routingProvider'];
    }[] = [];

    const routeCoordinatePair = `${origin[0]},${origin[1]};${destination[0]},${destination[1]}`;
    const routeProviders = [
      {
        id: 'osrm',
        label: 'Rute Utama',
        url: `https://router.project-osrm.org/route/v1/${profile}/${routeCoordinatePair}?overview=full&steps=true&geometries=geojson&alternatives=true`,
      },
      ...(profile === 'driving'
        ? [{
            id: 'osm-routing',
            label: 'Rute OpenStreetMap',
            url: `https://routing.openstreetmap.de/routed-car/route/v1/driving/${routeCoordinatePair}?overview=full&steps=true&geometries=geojson&alternatives=true`,
          }]
        : []),
    ];

    for (const provider of routeProviders) {
      try {
        const routeRes = await fetch(provider.url, { signal: AbortSignal.timeout(9000) });
        if (!routeRes.ok) continue;
        const routeData = (await routeRes.json()) as {
          code: string;
          routes?: {
            distance: number;
            duration: number;
            geometry?: { coordinates?: [number, number][] };
            legs?: { steps?: { distance: number; duration: number; name?: string; maneuver?: { type?: string; modifier?: string; location?: [number, number] } }[] }[];
          }[];
        };

        if (routeData.code !== 'Ok' || !routeData.routes?.length) continue;
        const validRoutes = routeData.routes.filter((route) => (route.geometry?.coordinates?.length || 0) >= 3 && (route.legs?.flatMap((leg) => leg.steps || []).length || 0) > 0);
        if (!validRoutes.length) continue;

        validRoutes.forEach((route, index) => {
          rawCandidates.push({
            id: `${provider.id}-${index + 1}`,
            baseLabel: index === 0 ? provider.label : `Rute Alternatif ${index}`,
            distanceKm: Number((route.distance / 1000).toFixed(1)),
            durationMin: estimateDurationMin(route.distance, route.duration),
            geometry: route.geometry?.coordinates as [number, number][],
            instructions: route.legs?.flatMap((leg) => leg.steps || []).map((step, stepIndex, steps) => {
              const inst = normalizeInstruction(step, stepIndex, steps.length);
              return { ...inst, durationSeconds: estimateStepDurationSec(inst.distanceMeters, inst.durationSeconds) };
            }) || [],
            routingProvider: provider.id as EvaluatedRoute['routingProvider'],
          });
        });
        break;
      } catch {
        // Try the next routing provider.
      }
    }

    if (rawCandidates.length === 1) {
      const firstHits = verifiedReports.filter((r) =>
        isPointNearRoute(r.coordinates, rawCandidates[0].geometry, HAZARD_PROXIMITY_METERS)
      );
      if (firstHits.length > 0) {
        const midLng = (origin[0] + destination[0]) / 2;
        const midLat = (origin[1] + destination[1]) / 2;
        const offsetLng = midLng - 0.012;
        const detourPair = `${origin[0]},${origin[1]};${offsetLng},${midLat};${destination[0]},${destination[1]}`;
        const detourProviders = routeProviders.map((provider) => ({
          ...provider,
          url: provider.url.replace(routeCoordinatePair, detourPair),
        }));
        for (const provider of detourProviders) {
          try {
            const detourRes = await fetch(provider.url, { signal: AbortSignal.timeout(7000) });
            if (!detourRes.ok) continue;
            const detourData = await detourRes.json();
            const detour = detourData.routes?.[0];
            if (detourData.code === 'Ok' && (detour?.geometry?.coordinates?.length || 0) >= 3) {
              rawCandidates.push({
                id: `${provider.id}-detour`,
                baseLabel: 'Rute Penghindar Titik Rawan',
                distanceKm: Number((detour.distance / 1000).toFixed(1)),
                durationMin: estimateDurationMin(detour.distance, detour.duration),
                geometry: detour.geometry.coordinates,
                instructions: detour.legs?.flatMap((leg: { steps?: never[] }) => leg.steps || []).map((step: never, stepIndex: number, steps: never[]) => {
                  const inst = normalizeInstruction(step as never, stepIndex, steps.length);
                  return { ...inst, durationSeconds: estimateStepDurationSec(inst.distanceMeters, inst.durationSeconds) };
                }) || [],
                routingProvider: provider.id as EvaluatedRoute['routingProvider'],
              });
              break;
            }
          } catch {
            // Keep the main routed geometry when a detour is unavailable.
          }
        }
      }
    }

    if (rawCandidates.length === 0) {
      const distKm = Number((haversineMeters(origin, destination) / 1000).toFixed(1));
      const bendLng = origin[0] + (destination[0] - origin[0]) * 0.52;
      const bendLat = origin[1] + (destination[1] - origin[1]) * 0.52;
      rawCandidates.push({
        id: 'fallback-segmented',
        baseLabel: 'Rute sementara (router tidak tersedia)',
        distanceKm: distKm,
        durationMin: Math.max(2, Math.round(distKm * 2.5)),
        geometry: [origin, [bendLng, origin[1]], [bendLng, bendLat], [destination[0], bendLat], destination],
        instructions: [],
        routingProvider: 'fallback',
      });
    }

    const primaryEval = evaluateRouteGeometry(
      rawCandidates[0].id,
      rawCandidates[0].baseLabel,
      rawCandidates[0].distanceKm,
      rawCandidates[0].durationMin,
      rawCandidates[0].geometry,
      rawCandidates[0].instructions,
      rawCandidates[0].routingProvider,
      selectedMode,
      reports,
      verifiedReports,
      activeHour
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
        c.instructions,
        c.routingProvider,
        selectedMode,
        reports,
        verifiedReports,
        activeHour
      )
    );

    const primaryId = rawCandidates[0].id;

    evaluated.sort(
      (a, b) =>
        Number(b.isNavigable) - Number(a.isNavigable) ||
        a.riskScore - b.riskScore ||
        a.durationMin - b.durationMin
    );

    const routes: EvaluatedRoute[] = evaluated.map((r, idx) => {
      const isRecommended = idx === 0;
      const isPrimary = r.id === primaryId;
      const label = isRecommended
        ? isPrimary
          ? 'Rekomendasi NYARIS (Jalur Utama Teraman)'
          : 'Rekomendasi NYARIS (Alternatif Minim Titik Rawan)'
        : isPrimary
          ? `Jalur Utama (${r.hazardCount} Titik Rawan)`
          : `Jalur Alternatif (${r.hazardCount} Titik Rawan)`;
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
