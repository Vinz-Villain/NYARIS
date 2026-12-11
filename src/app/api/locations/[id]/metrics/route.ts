import { NextRequest, NextResponse } from 'next/server';
import { computeExposureMetric } from '@/lib/exposure-engine';
import { getLocationById, getStore } from '@/lib/store';
import { TransportMode } from '@/lib/types';

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const { searchParams } = new URL(request.url);
  const mode = (searchParams.get('mode') as TransportMode) || 'all';
  const type = (searchParams.get('type') as 'near_miss' | 'crash' | 'all') || 'all';

  const location = getLocationById(id);
  if (!location) {
    return NextResponse.json({ error: 'Lokasi tidak ditemukan.' }, { status: 404 });
  }

  const store = getStore();
  const metric = computeExposureMetric({
    location,
    reports: store.reports,
    sessions: store.sessions,
    sources: store.sources,
    mode,
    reportType: type,
  });

  const locationReports = store.reports
    .filter((r) => r.targetId === id)
    .sort((a, b) => new Date(b.occurredAt).getTime() - new Date(a.occurredAt).getTime());

  const locationSessions = store.sessions.filter((s) => s.targetId === id);

  return NextResponse.json({
    location,
    metric,
    reports: locationReports,
    sessions: locationSessions,
  });
}
