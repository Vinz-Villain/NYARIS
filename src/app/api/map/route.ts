import { NextRequest, NextResponse } from 'next/server';
import { computeExposureMetric } from '@/lib/exposure-engine';
import { getAllLocations, getStore } from '@/lib/store';
import { listReports } from '@/lib/reports-repo';
import { TransportMode } from '@/lib/types';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const city = searchParams.get('city');
  const mode = (searchParams.get('mode') as TransportMode) || 'all';
  const type = (searchParams.get('type') as 'near_miss' | 'crash' | 'all') || 'all';

  const store = getStore();
  const { reports } = await listReports();
  const locations = getAllLocations().filter((loc) =>
    city && city !== 'all' ? loc.city.toLowerCase() === city.toLowerCase() : true
  );

  const metrics = locations.map((location) =>
    computeExposureMetric({
      location,
      reports,
      sessions: store.sessions,
      sources: store.sources,
      mode,
      reportType: type,
    })
  );

  const features = locations.map((loc, idx) => {
    const metric = metrics[idx];
    return {
      type: 'Feature' as const,
      id: loc.id,
      properties: {
        ...metric,
      },
      geometry:
        loc.targetKind === 'segment'
          ? { type: 'LineString' as const, coordinates: loc.coordinates }
          : { type: 'Point' as const, coordinates: loc.coordinates },
    };
  });

  const filteredReports = reports.filter((r) => {
    const loc = locations.find((l) => l.id === r.targetId);
    if (!loc) return false;
    if (mode !== 'all' && r.mode !== mode) return false;
    if (type !== 'all' && r.type !== 'hazard' && r.type !== type) return false;
    return true;
  });

  return NextResponse.json(
    {
      type: 'FeatureCollection',
      features,
      metrics,
      reports: filteredReports,
      summary: {
        totalLocations: locations.length,
        availableLocations: metrics.filter((m) => m.status === 'AVAILABLE').length,
        unknownLocations: metrics.filter((m) => m.status === 'UNKNOWN').length,
        totalVerifiedIncidents: metrics.reduce((acc, m) => acc + m.nCount, 0),
        totalReports: filteredReports.length,
      },
    },
    {
      headers: {
        'Cache-Control': 'public, s-maxage=30, stale-while-revalidate=60',
      },
    }
  );
}
