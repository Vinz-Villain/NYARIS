import { NextRequest, NextResponse } from 'next/server';
import { ADMIN_COOKIE_NAME, verifyAdminSessionToken } from '@/lib/auth';
import { getLocationById, getStore } from '@/lib/store';
import { ExposureSession, TransportMode } from '@/lib/types';

export async function GET() {
  const store = getStore();
  return NextResponse.json({
    sessions: store.sessions,
    sources: store.sources,
  });
}

export async function POST(request: NextRequest) {
  try {
    const isAdmin = await verifyAdminSessionToken(request.cookies.get(ADMIN_COOKIE_NAME)?.value);
    if (!isAdmin) {
      return NextResponse.json({ error: 'Akses ditolak. Khusus Admin.' }, { status: 401 });
    }
    const body = await request.json();
    const {
      targetId,
      direction,
      mode,
      startedAt,
      endedAt,
      count,
      isEstimate,
      sourceKind,
      sourceReference,
    } = body as {
      targetId?: string;
      direction?: string;
      mode?: TransportMode;
      startedAt?: string;
      endedAt?: string;
      count?: number;
      isEstimate?: boolean;
      sourceKind?: 'manual_counter' | 'dishub_data' | 'simulation';
      sourceReference?: string;
    };

    if (!targetId) {
      return NextResponse.json({ error: 'Lokasi wajib dipilih.' }, { status: 400 });
    }
    const location = getLocationById(targetId);
    if (!location) {
      return NextResponse.json({ error: 'Lokasi tidak ditemukan.' }, { status: 404 });
    }
    if (typeof count !== 'number' || !Number.isFinite(count) || count < 0) {
      return NextResponse.json(
        { error: 'Jumlah kendaraan (count) harus berupa angka >= 0.' },
        { status: 400 }
      );
    }

    const store = getStore();
    const kind = sourceKind || 'manual_counter';
    let sourceId = 'src-manual-pilot';

    if (sourceReference && sourceReference.trim().length > 0) {
      sourceId = `src-${Date.now().toString(36)}`;
      store.sources.push({
        id: sourceId,
        kind,
        reference: sourceReference.trim(),
        licenseStatus: 'Input Pengguna / Operator',
        method: kind === 'manual_counter' ? 'Traffic Counter Manual' : 'Input Operator',
        reliabilityNotes: isEstimate ? 'Ditandai sebagai estimasi' : 'Pencatatan langsung',
      });
    }

    const newSession: ExposureSession = {
      id: `exp-${Date.now().toString(36)}`,
      sourceId,
      sourceKind: kind,
      targetKind: location.targetKind,
      targetId: location.id,
      direction: direction || 'two_way',
      mode: mode || 'all',
      startedAt: startedAt || new Date().toISOString(),
      endedAt: endedAt || new Date().toISOString(),
      count: Math.round(count),
      unit: 'passages',
      isEstimate: Boolean(isEstimate),
      status: 'approved',
    };

    store.sessions.unshift(newSession);

    return NextResponse.json({ session: newSession }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Payload tidak valid.' }, { status: 400 });
  }
}
