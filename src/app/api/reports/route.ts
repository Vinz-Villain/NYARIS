import { NextRequest, NextResponse } from 'next/server';
import { getLocationById, getStore } from '@/lib/store';
import { ReportType, TrafficReport, TransportMode } from '@/lib/types';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const status = searchParams.get('status');
  const store = getStore();

  let reports = [...store.reports].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  if (status && status !== 'all') {
    reports = reports.filter((r) => r.status === status);
  }

  return NextResponse.json({
    reports,
    moderationActions: store.moderationActions,
  });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      reporterName,
      type,
      category,
      targetId,
      occurredAt,
      mode,
      details,
      idempotencyKey,
      autoVerify,
    } = body as {
      reporterName?: string;
      type?: ReportType;
      category?: string;
      targetId?: string;
      occurredAt?: string;
      mode?: TransportMode;
      details?: string;
      idempotencyKey?: string;
      autoVerify?: boolean;
    };

    if (!type || !['near_miss', 'crash', 'hazard'].includes(type)) {
      return NextResponse.json({ error: 'Tipe laporan tidak valid.' }, { status: 400 });
    }
    if (!targetId) {
      return NextResponse.json({ error: 'Lokasi jalan/simpang wajib dipilih.' }, { status: 400 });
    }
    if (!details || details.trim().length < 8) {
      return NextResponse.json(
        { error: 'Deskripsi kejadian minimal 8 karakter.' },
        { status: 400 }
      );
    }

    const store = getStore();

    if (idempotencyKey) {
      const existing = store.reports.find((r) => r.idempotencyKey === idempotencyKey);
      if (existing) {
        return NextResponse.json({ report: existing, deduplicatedRequest: true }, { status: 200 });
      }
    }

    const location = getLocationById(targetId);
    if (!location) {
      return NextResponse.json({ error: 'Lokasi tidak ditemukan.' }, { status: 404 });
    }

    let coords: [number, number] =
      location.targetKind === 'intersection'
        ? location.coordinates
        : location.coordinates[Math.floor(location.coordinates.length / 2)];

    // Snap coordinates to the nearest actual road lane via OSRM
    try {
      const snapRes = await fetch(
        `https://router.project-osrm.org/nearest/v1/driving/${coords[0]},${coords[1]}`,
        { signal: AbortSignal.timeout(3000) }
      );
      if (snapRes.ok) {
        const snapData = await snapRes.json();
        if (snapData.code === 'Ok' && snapData.waypoints?.[0]?.location) {
          coords = snapData.waypoints[0].location as [number, number];
        }
      }
    } catch {
      // keep fallback coordinates if OSRM is unreachable
    }

    const newReport: TrafficReport = {
      id: `rep-${Date.now().toString(36)}`,
      reporterName: reporterName?.trim() || 'Warga Anonim',
      type,
      category: category?.trim() || (type === 'hazard' ? 'Kondisi Jalan' : 'Konflik Lalu Lintas'),
      targetKind: location.targetKind,
      targetId: location.id,
      locationName: location.name,
      coordinates: coords,
      occurredAt: occurredAt || new Date().toISOString(),
      mode: mode || 'motor',
      details: details.trim(),
      status: autoVerify ? 'verified' : 'pending',
      idempotencyKey,
      createdAt: new Date().toISOString(),
    };

    store.reports.unshift(newReport);

    return NextResponse.json({ report: newReport }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Format payload tidak valid.' }, { status: 400 });
  }
}
