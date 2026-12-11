import { describe, expect, it } from 'vitest';
import {
  computeExposureMetric,
  deduplicateIncidentReports,
  haversineMeters,
} from '../exposure-engine';
import { ExposureSession, ExposureSource, RoadSegment, TrafficReport } from '../types';

const mockSegment: RoadSegment = {
  id: 'seg-test',
  name: 'Jl. Test Raya',
  city: 'Sidoarjo',
  targetKind: 'segment',
  coordinates: [
    [112.717, -7.445],
    [112.718, -7.445],
  ],
  lengthM: 200,
  direction: 'two_way',
  modeAccess: ['all', 'motor'],
};

const mockSources: ExposureSource[] = [
  {
    id: 'src-1',
    kind: 'manual_counter',
    reference: 'Manual Counter Test',
    licenseStatus: 'Internal',
    method: 'Manual',
    reliabilityNotes: 'Test',
  },
];

describe('Traffic Exposure Engine', () => {
  it('calculates normalized rate per 10,000 passages accurately', () => {
    const reports: TrafficReport[] = [
      {
        id: 'r1',
        reporterName: 'A',
        type: 'near_miss',
        category: 'Test',
        targetKind: 'segment',
        targetId: 'seg-test',
        locationName: 'Jl. Test Raya',
        coordinates: [112.7171, -7.445],
        occurredAt: '2026-12-10T08:00:00Z',
        mode: 'motor',
        details: 'Event 1',
        status: 'verified',
        createdAt: '2026-12-10T08:05:00Z',
      },
      {
        id: 'r2',
        reporterName: 'B',
        type: 'near_miss',
        category: 'Test',
        targetKind: 'segment',
        targetId: 'seg-test',
        locationName: 'Jl. Test Raya',
        coordinates: [112.7179, -7.445], // ~88m away -> distinct incident
        occurredAt: '2026-12-10T09:00:00Z',
        mode: 'motor',
        details: 'Event 2',
        status: 'verified',
        createdAt: '2026-12-10T09:05:00Z',
      },
    ];

    const sessions: ExposureSession[] = [
      {
        id: 's1',
        sourceId: 'src-1',
        sourceKind: 'manual_counter',
        targetKind: 'segment',
        targetId: 'seg-test',
        direction: 'two_way',
        mode: 'all',
        startedAt: '2026-12-10T00:00:00Z',
        endedAt: '2026-12-10T23:59:59Z',
        count: 10000,
        unit: 'passages',
        isEstimate: false,
        status: 'approved',
      },
    ];

    const metric = computeExposureMetric({
      location: mockSegment,
      reports,
      sessions,
      sources: mockSources,
    });

    expect(metric.status).toBe('AVAILABLE');
    expect(metric.nCount).toBe(2);
    expect(metric.vExposure).toBe(10000);
    expect(metric.rate).toBe(2);
    expect(metric.coverage).toBe('MEDIUM');
  });

  it('returns UNKNOWN and null rate when exposure is missing or zero', () => {
    const reports: TrafficReport[] = [
      {
        id: 'r1',
        reporterName: 'A',
        type: 'near_miss',
        category: 'Test',
        targetKind: 'segment',
        targetId: 'seg-test',
        locationName: 'Jl. Test Raya',
        coordinates: [112.7171, -7.445],
        occurredAt: '2026-12-10T08:00:00Z',
        mode: 'motor',
        details: 'Event 1',
        status: 'verified',
        createdAt: '2026-12-10T08:05:00Z',
      },
    ];

    const missing = computeExposureMetric({
      location: mockSegment,
      reports,
      sessions: [],
      sources: mockSources,
    });
    expect(missing.status).toBe('UNKNOWN');
    expect(missing.rate).toBeNull();
    expect(missing.reason).toBe('missing_exposure');

    const zeroSession: ExposureSession[] = [
      {
        id: 's0',
        sourceId: 'src-1',
        sourceKind: 'manual_counter',
        targetKind: 'segment',
        targetId: 'seg-test',
        direction: 'two_way',
        mode: 'all',
        startedAt: '2026-12-10T00:00:00Z',
        endedAt: '2026-12-10T23:59:59Z',
        count: 0,
        unit: 'passages',
        isEstimate: false,
        status: 'approved',
      },
    ];

    const zero = computeExposureMetric({
      location: mockSegment,
      reports,
      sessions: zeroSession,
      sources: mockSources,
    });
    expect(zero.status).toBe('UNKNOWN');
    expect(zero.rate).toBeNull();
    expect(zero.reason).toBe('zero_exposure');
  });

  it('deduplicates reports within 15 minutes and 50 meters into a single incident', () => {
    const reports: TrafficReport[] = [
      {
        id: 'r1',
        reporterName: 'User 1',
        type: 'near_miss',
        category: 'Test',
        targetKind: 'segment',
        targetId: 'seg-test',
        locationName: 'Jl. Test Raya',
        coordinates: [112.7171, -7.445],
        occurredAt: '2026-12-10T08:00:00Z',
        mode: 'motor',
        details: 'First report',
        status: 'verified',
        createdAt: '2026-12-10T08:01:00Z',
      },
      {
        id: 'r2',
        reporterName: 'User 2',
        type: 'near_miss',
        category: 'Test',
        targetKind: 'segment',
        targetId: 'seg-test',
        locationName: 'Jl. Test Raya',
        coordinates: [112.7172, -7.44505], // ~12m away
        occurredAt: '2026-12-10T08:10:00Z', // 10 min later
        mode: 'motor',
        details: 'Duplicate witness',
        status: 'verified',
        createdAt: '2026-12-10T08:11:00Z',
      },
    ];

    expect(haversineMeters(reports[0].coordinates, reports[1].coordinates)).toBeLessThan(50);
    const clusters = deduplicateIncidentReports(reports);
    expect(clusters).toHaveLength(1);
    expect(clusters[0]).toHaveLength(2);
  });
});
