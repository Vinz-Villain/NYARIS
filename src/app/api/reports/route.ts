import { NextRequest, NextResponse } from 'next/server';
import { getAllLocations, getLocationById, getStore } from '@/lib/store';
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
      cause,
      targetId,
      coordinates,
      occurredAt,
      mode,
      details,
      idempotencyKey,
      autoVerify,
    } = body as {
      reporterName?: string;
      type?: ReportType;
      category?: string;
      cause?: string;
      targetId?: string;
      coordinates?: [number, number];
      occurredAt?: string;
      mode?: TransportMode;
      details?: string;
      idempotencyKey?: string;
      autoVerify?: boolean;
    };

    if (!type || !['near_miss', 'crash', 'hazard'].includes(type)) {
      return NextResponse.json({ error: 'Tipe laporan tidak valid.' }, { status: 400 });
    }
    const hasCoords =
      Array.isArray(coordinates) &&
      coordinates.length === 2 &&
      typeof coordinates[0] === 'number' &&
      typeof coordinates[1] === 'number';
    if (!targetId && !hasCoords) {
      return NextResponse.json({ error: 'Titik lokasi pada peta wajib dipilih.' }, { status: 400 });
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

    let location = targetId ? getLocationById(targetId) : undefined;
    if (!location && hasCoords) {
      const allLocs = getAllLocations();
      let bestDist = Infinity;
      for (const loc of allLocs) {
        const refCoord =
          loc.targetKind === 'intersection'
            ? loc.coordinates
            : loc.coordinates[Math.floor(loc.coordinates.length / 2)];
        const dLng = refCoord[0] - coordinates![0];
        const dLat = refCoord[1] - coordinates![1];
        const dist = dLng * dLng + dLat * dLat;
        if (dist < bestDist) {
          bestDist = dist;
          location = loc;
        }
      }
    }
    if (!location) {
      return NextResponse.json({ error: 'Lokasi tidak ditemukan.' }, { status: 404 });
    }

    let coords: [number, number] = hasCoords
      ? [coordinates![0], coordinates![1]]
      : location.targetKind === 'intersection'
        ? location.coordinates
        : location.coordinates[Math.floor(location.coordinates.length / 2)];

    let resolvedLocationName = hasCoords
      ? `Titik (${coords[1].toFixed(5)}, ${coords[0].toFixed(5)})`
      : location.name;

    // Snap coordinates to the nearest actual road lane via OSRM
    try {
      const snapRes = await fetch(
        `https://router.project-osrm.org/nearest/v1/driving/${coords[0]},${coords[1]}`,
        { signal: AbortSignal.timeout(3000) }
      );
      if (snapRes.ok) {
        const snapData = await snapRes.json();
        if (snapData.code === 'Ok' && snapData.waypoints?.[0]) {
          const wp = snapData.waypoints[0];
          if (wp.location) {
            coords = wp.location as [number, number];
          }
          if (typeof wp.name === 'string' && wp.name.trim().length > 0) {
            resolvedLocationName = wp.name.trim();
          }
        }
      }
    } catch {
      // keep fallback coordinates and name if OSRM is unreachable
    }

    // If OSRM did not return a street name, reverse-geocode via Nominatim
    if (hasCoords && resolvedLocationName.startsWith('Titik (')) {
      try {
        const nomRes = await fetch(
          `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${coords[1]}&lon=${coords[0]}&zoom=18&addressdetails=1`,
          {
            headers: { 'User-Agent': 'NYARIS-TrafficSafety/1.0' },
            signal: AbortSignal.timeout(3000),
          }
        );
        if (nomRes.ok) {
          const nomData = await nomRes.json();
          const addr = nomData?.address;
          const roadName =
            addr?.road ||
            addr?.pedestrian ||
            addr?.residential ||
            addr?.suburb ||
            addr?.village ||
            addr?.town ||
            addr?.city_district;
          if (typeof roadName === 'string' && roadName.trim().length > 0) {
            resolvedLocationName = roadName.trim();
          } else if (typeof nomData?.display_name === 'string' && nomData.display_name.trim().length > 0) {
            resolvedLocationName = nomData.display_name.split(',')[0].trim();
          }
        }
      } catch {
        // keep coordinate fallback if Nominatim is unreachable
      }
    }

    const newReport: TrafficReport = {
      id: `rep-${Date.now().toString(36)}`,
      reporterName: reporterName?.trim() || 'Warga Anonim',
      type,
      category: category?.trim() || (type === 'hazard' ? 'Kondisi Jalan' : 'Konflik Lalu Lintas'),
      cause: cause?.trim() || undefined,
      targetKind: location.targetKind,
      targetId: location.id,
      locationName: resolvedLocationName,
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
