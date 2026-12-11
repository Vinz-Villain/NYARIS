import {
  AggregateMetric,
  CoverageLevel,
  ExposureSession,
  ExposureSource,
  MapLocation,
  TrafficReport,
  TransportMode,
} from './types';

export const METHOD_VERSION = '1.0';
export const DEDUPE_TIME_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
export const DEDUPE_DISTANCE_M = 50; // 50 meters

/**
 * Haversine distance between two [lng, lat] coordinates in meters.
 */
export function haversineMeters(a: [number, number], b: [number, number]): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b[1] - a[1]);
  const dLng = toRad(b[0] - a[0]);
  const lat1 = toRad(a[1]);
  const lat2 = toRad(b[1]);

  const h =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) * Math.sin(dLng / 2);

  return 2 * R * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
}

/**
 * Deduplicate verified incident reports (near_miss / crash) by target, type,
 * time window (15 min) and spatial proximity (50 m).
 */
export function deduplicateIncidentReports(reports: TrafficReport[]): TrafficReport[][] {
  const incidentReports = reports
    .filter((r) => r.status === 'verified' && (r.type === 'near_miss' || r.type === 'crash'))
    .sort((a, b) => new Date(a.occurredAt).getTime() - new Date(b.occurredAt).getTime());

  const clusters: TrafficReport[][] = [];

  for (const report of incidentReports) {
    let matchedCluster: TrafficReport[] | null = null;

    for (const cluster of clusters) {
      const anchor = cluster[0];
      if (anchor.targetId !== report.targetId || anchor.type !== report.type) continue;

      if (anchor.incidentId && report.incidentId && anchor.incidentId === report.incidentId) {
        matchedCluster = cluster;
        break;
      }

      const timeDiff = Math.abs(
        new Date(report.occurredAt).getTime() - new Date(anchor.occurredAt).getTime()
      );
      const dist = haversineMeters(anchor.coordinates, report.coordinates);

      if (timeDiff <= DEDUPE_TIME_WINDOW_MS && dist <= DEDUPE_DISTANCE_M) {
        matchedCluster = cluster;
        break;
      }
    }

    if (matchedCluster) {
      matchedCluster.push(report);
    } else {
      clusters.push([report]);
    }
  }

  return clusters;
}

export function determineCoverage(vExposure: number | null): CoverageLevel {
  if (vExposure === null || vExposure <= 0) return 'INSUFFICIENT';
  if (vExposure >= 30000) return 'HIGH';
  if (vExposure >= 10000) return 'MEDIUM';
  return 'LOW';
}

export interface ComputeMetricOptions {
  location: MapLocation;
  reports: TrafficReport[];
  sessions: ExposureSession[];
  sources: ExposureSource[];
  mode?: TransportMode;
  reportType?: 'near_miss' | 'crash' | 'all';
  periodLabel?: string;
}

/**
 * Core Traffic Exposure Engine:
 * Normalizes deduplicated verified incidents (N) by approved traffic volume (V)
 * per 10,000 passages. Never fabricates a rate when V is missing or zero.
 */
export function computeExposureMetric(opts: ComputeMetricOptions): AggregateMetric {
  const {
    location,
    reports,
    sessions,
    sources,
    mode = 'all',
    reportType = 'all',
    periodLabel = '2026-12-01 s/d 2026-12-11',
  } = opts;

  const locationReports = reports.filter((r) => {
    if (r.targetId !== location.id) return false;
    if (mode !== 'all' && r.mode !== mode) return false;
    return true;
  });

  const verifiedIncidents = locationReports.filter((r) => {
    if (r.status !== 'verified') return false;
    if (r.type === 'hazard') return false;
    if (reportType !== 'all' && r.type !== reportType) return false;
    return true;
  });

  const clusters = deduplicateIncidentReports(verifiedIncidents);
  const nCount = clusters.length;

  const hazardCount = locationReports.filter(
    (r) => r.type === 'hazard' && r.status === 'verified'
  ).length;

  const matchingSessions = sessions.filter((s) => {
    if (s.targetId !== location.id) return false;
    if (s.status !== 'approved') return false;
    if (mode !== 'all' && s.mode !== 'all' && s.mode !== mode) return false;
    return true;
  });

  const totalExposure =
    matchingSessions.length > 0
      ? matchingSessions.reduce((acc, s) => acc + s.count, 0)
      : null;

  const sourceIds = Array.from(new Set(matchingSessions.map((s) => s.sourceId)));
  const sourceLabels = sourceIds.map((id) => {
    const found = sources.find((src) => src.id === id);
    return found ? found.reference : id;
  });
  const hasSimulationData = matchingSessions.some(
    (s) => s.sourceKind === 'simulation' || s.isEstimate
  );

  if (totalExposure === null) {
    return {
      targetId: location.id,
      targetKind: location.targetKind,
      locationName: location.name,
      city: location.city,
      period: periodLabel,
      type: reportType,
      mode,
      nCount,
      rawReportCount: verifiedIncidents.length,
      hazardCount,
      vExposure: null,
      unit: 'per_10000_passages',
      rate: null,
      coverage: 'INSUFFICIENT',
      status: 'UNKNOWN',
      reason: 'missing_exposure',
      sourceIds,
      sourceLabels,
      hasSimulationData: false,
      methodVersion: METHOD_VERSION,
      computedAt: new Date().toISOString(),
    };
  }

  if (totalExposure <= 0) {
    return {
      targetId: location.id,
      targetKind: location.targetKind,
      locationName: location.name,
      city: location.city,
      period: periodLabel,
      type: reportType,
      mode,
      nCount,
      rawReportCount: verifiedIncidents.length,
      hazardCount,
      vExposure: 0,
      unit: 'per_10000_passages',
      rate: null,
      coverage: 'INSUFFICIENT',
      status: 'UNKNOWN',
      reason: 'zero_exposure',
      sourceIds,
      sourceLabels,
      hasSimulationData,
      methodVersion: METHOD_VERSION,
      computedAt: new Date().toISOString(),
    };
  }

  const rate = Number(((nCount / totalExposure) * 10000).toFixed(2));

  return {
    targetId: location.id,
    targetKind: location.targetKind,
    locationName: location.name,
    city: location.city,
    period: periodLabel,
    type: reportType,
    mode,
    nCount,
    rawReportCount: verifiedIncidents.length,
    hazardCount,
    vExposure: totalExposure,
    unit: 'per_10000_passages',
    rate,
    coverage: determineCoverage(totalExposure),
    status: 'AVAILABLE',
    sourceIds,
    sourceLabels,
    hasSimulationData,
    methodVersion: METHOD_VERSION,
    computedAt: new Date().toISOString(),
  };
}
