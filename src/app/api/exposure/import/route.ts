import { NextRequest, NextResponse } from 'next/server';
import { ADMIN_COOKIE_NAME, verifyAdminSessionToken } from '@/lib/auth';
import { getLocationById, getStore } from '@/lib/store';
import { ExposureSession, TransportMode } from '@/lib/types';

interface ImportRowResult {
  row: number;
  status: 'imported' | 'error';
  message: string;
  sessionId?: string;
}

const VALID_MODES: TransportMode[] = ['all', 'motor', 'car', 'bicycle', 'pedestrian'];

export async function POST(request: NextRequest) {
  try {
    const isAdmin = await verifyAdminSessionToken(request.cookies.get(ADMIN_COOKIE_NAME)?.value);
    if (!isAdmin) {
      return NextResponse.json({ error: 'Akses ditolak. Khusus Admin.' }, { status: 401 });
    }
    const body = await request.json();
    const { csvText, sourceReference } = body as {
      csvText?: string;
      sourceReference?: string;
    };

    if (!csvText || !csvText.trim()) {
      return NextResponse.json({ error: 'Isi CSV tidak boleh kosong.' }, { status: 400 });
    }

    const lines = csvText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);

    if (lines.length < 2) {
      return NextResponse.json(
        { error: 'CSV harus memiliki header dan minimal 1 baris data.' },
        { status: 400 }
      );
    }

    const headers = lines[0].split(',').map((h) => h.trim().toLowerCase());
    const idxTarget = headers.indexOf('target_id');
    const idxMode = headers.indexOf('mode');
    const idxCount = headers.indexOf('count');
    const idxDirection = headers.indexOf('direction');
    const idxEstimate = headers.indexOf('is_estimate');

    if (idxTarget === -1 || idxCount === -1) {
      return NextResponse.json(
        { error: 'Header CSV wajib memiliki kolom target_id dan count.' },
        { status: 400 }
      );
    }

    const store = getStore();
    const sourceId = `src-csv-${Date.now().toString(36)}`;
    store.sources.push({
      id: sourceId,
      kind: 'csv_import',
      reference: sourceReference?.trim() || 'Import Dataset CSV Lalu Lintas',
      licenseStatus: 'Dataset Terunggah',
      method: 'Batch CSV Import',
      reliabilityNotes: 'Validasi per baris pada endpoint /api/exposure/import',
    });

    const results: ImportRowResult[] = [];
    let importedCount = 0;

    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(',').map((c) => c.trim());
      const targetId = cols[idxTarget];
      const rawCount = Number(cols[idxCount]);
      const modeRaw = (idxMode !== -1 ? cols[idxMode] : 'all') as TransportMode;
      const direction = idxDirection !== -1 && cols[idxDirection] ? cols[idxDirection] : 'two_way';
      const isEstimate =
        idxEstimate !== -1 ? cols[idxEstimate]?.toLowerCase() === 'true' : false;

      const location = getLocationById(targetId);
      if (!location) {
        results.push({
          row: i + 1,
          status: 'error',
          message: `target_id '${targetId}' tidak ditemukan di peta pilot.`,
        });
        continue;
      }

      if (!Number.isFinite(rawCount) || rawCount < 0) {
        results.push({
          row: i + 1,
          status: 'error',
          message: `Nilai count '${cols[idxCount]}' tidak valid.`,
        });
        continue;
      }

      const mode = VALID_MODES.includes(modeRaw) ? modeRaw : 'all';

      const session: ExposureSession = {
        id: `exp-csv-${Date.now().toString(36)}-${i}`,
        sourceId,
        sourceKind: 'csv_import',
        targetKind: location.targetKind,
        targetId: location.id,
        direction,
        mode,
        startedAt: new Date(Date.now() - 7 * 86400000).toISOString(),
        endedAt: new Date().toISOString(),
        count: Math.round(rawCount),
        unit: 'passages',
        isEstimate,
        status: 'approved',
      };

      store.sessions.unshift(session);
      importedCount++;
      results.push({
        row: i + 1,
        status: 'imported',
        message: `Berhasil impor ${session.count.toLocaleString('id-ID')} passages ke ${location.name}`,
        sessionId: session.id,
      });
    }

    return NextResponse.json({
      sourceId,
      totalRows: lines.length - 1,
      importedCount,
      errorCount: results.filter((r) => r.status === 'error').length,
      results,
    });
  } catch {
    return NextResponse.json({ error: 'Gagal memproses CSV.' }, { status: 400 });
  }
}
