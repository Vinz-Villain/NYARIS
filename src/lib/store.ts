import {
  PILOT_EXPOSURE_SESSIONS,
  PILOT_INTERSECTIONS,
  PILOT_MODERATION_ACTIONS,
  PILOT_REPORTS,
  PILOT_SEGMENTS,
  PILOT_SOURCES,
} from './seed-data';
import {
  ExposureSession,
  ExposureSource,
  Intersection,
  MapLocation,
  ModerationAction,
  RoadSegment,
  TrafficReport,
} from './types';

interface NyarisStore {
  segments: RoadSegment[];
  intersections: Intersection[];
  reports: TrafficReport[];
  sources: ExposureSource[];
  sessions: ExposureSession[];
  moderationActions: ModerationAction[];
}

const globalForStore = globalThis as unknown as { __nyarisStore?: NyarisStore };

function createInitialStore(): NyarisStore {
  return {
    segments: structuredClone(PILOT_SEGMENTS),
    intersections: structuredClone(PILOT_INTERSECTIONS),
    reports: structuredClone(PILOT_REPORTS),
    sources: structuredClone(PILOT_SOURCES),
    sessions: structuredClone(PILOT_EXPOSURE_SESSIONS),
    moderationActions: structuredClone(PILOT_MODERATION_ACTIONS),
  };
}

export function getStore(): NyarisStore {
  if (!globalForStore.__nyarisStore) {
    globalForStore.__nyarisStore = createInitialStore();
  }
  return globalForStore.__nyarisStore;
}

export function getAllLocations(): MapLocation[] {
  const store = getStore();
  return [...store.segments, ...store.intersections];
}

export function getLocationById(id: string): MapLocation | undefined {
  return getAllLocations().find((loc) => loc.id === id);
}
