export type TransportMode = 'all' | 'motor' | 'car' | 'bicycle' | 'pedestrian';
export type ReportType = 'near_miss' | 'crash' | 'hazard';
export type TargetKind = 'segment' | 'intersection';
export type ReviewStatus = 'pending' | 'verified' | 'rejected';
export type MetricStatus = 'AVAILABLE' | 'UNKNOWN';
export type CoverageLevel = 'HIGH' | 'MEDIUM' | 'LOW' | 'INSUFFICIENT';
export type ExposureSourceKind = 'manual_counter' | 'csv_import' | 'dishub_data' | 'simulation';

export interface Coordinates {
  lng: number;
  lat: number;
}

export interface RoadSegment {
  id: string;
  name: string;
  city: 'Sidoarjo' | 'Semarang';
  targetKind: 'segment';
  coordinates: [number, number][]; // [lng, lat][]
  lengthM: number;
  direction: 'two_way' | 'one_way';
  modeAccess: TransportMode[];
}

export interface Intersection {
  id: string;
  name: string;
  city: 'Sidoarjo' | 'Semarang';
  targetKind: 'intersection';
  coordinates: [number, number]; // [lng, lat]
}

export type MapLocation = RoadSegment | Intersection;

export interface TrafficReport {
  id: string;
  reporterName: string;
  type: ReportType;
  category: string;
  cause?: string;
  targetKind: TargetKind;
  targetId: string;
  locationName: string;
  coordinates: [number, number]; // [lng, lat]
  occurredAt: string; // ISO
  mode: TransportMode;
  details: string;
  status: ReviewStatus;
  incidentId?: string;
  idempotencyKey?: string;
  createdAt: string;
}

export interface ExposureSource {
  id: string;
  kind: ExposureSourceKind;
  reference: string;
  licenseStatus: string;
  method: string;
  reliabilityNotes: string;
}

export interface ExposureSession {
  id: string;
  sourceId: string;
  sourceKind: ExposureSourceKind;
  targetKind: TargetKind;
  targetId: string;
  direction: string;
  mode: TransportMode;
  startedAt: string;
  endedAt: string;
  count: number;
  unit: 'passages';
  isEstimate: boolean;
  status: 'pending' | 'approved' | 'rejected';
}

export interface AggregateMetric {
  targetId: string;
  targetKind: TargetKind;
  locationName: string;
  city: 'Sidoarjo' | 'Semarang';
  period: string;
  type: 'near_miss' | 'crash' | 'all';
  mode: TransportMode;
  nCount: number; // verified incidents
  rawReportCount: number;
  hazardCount: number;
  vExposure: number | null; // total passages
  unit: 'per_10000_passages';
  rate: number | null;
  coverage: CoverageLevel;
  status: MetricStatus;
  reason?: string;
  sourceIds: string[];
  sourceLabels: string[];
  hasSimulationData: boolean;
  methodVersion: string;
  computedAt: string;
}

export interface ModerationAction {
  id: string;
  actorName: string;
  entityType: 'report' | 'exposure_session';
  entityId: string;
  oldState: string;
  newState: string;
  reason: string;
  createdAt: string;
}

export interface RouteCandidate {
  id: string;
  label: string;
  mode: TransportMode;
  distanceKm: number;
  durationMin: number;
  geometry: [number, number][]; // [lng, lat][]
  segmentsEvaluated: number;
  segmentsWithData: number;
  coveragePercent: number;
  maxRate: number | null;
  avgRate: number | null;
  activeHazards: number;
  highlights: string[];
  disclaimer: string;
}
