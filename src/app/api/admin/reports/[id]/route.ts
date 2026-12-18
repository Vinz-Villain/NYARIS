import { NextRequest, NextResponse } from 'next/server';
import { ADMIN_COOKIE_NAME, verifyAdminSessionToken } from '@/lib/auth';
import { getStore } from '@/lib/store';
import { ReviewStatus } from '@/lib/types';

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const isAdmin = await verifyAdminSessionToken(request.cookies.get(ADMIN_COOKIE_NAME)?.value);
    if (!isAdmin) {
      return NextResponse.json({ error: 'Akses ditolak. Khusus Admin.' }, { status: 401 });
    }
    const { id } = await context.params;
    const body = await request.json();
    const { status, reason, actorName } = body as {
      status?: ReviewStatus;
      reason?: string;
      actorName?: string;
    };

    if (!status || !['pending', 'verified', 'rejected'].includes(status)) {
      return NextResponse.json({ error: 'Status moderasi tidak valid.' }, { status: 400 });
    }

    const store = getStore();
    const report = store.reports.find((r) => r.id === id);
    if (!report) {
      return NextResponse.json({ error: 'Laporan tidak ditemukan.' }, { status: 404 });
    }

    const oldState = report.status;
    report.status = status;

    store.moderationActions.unshift({
      id: `mod-${Date.now().toString(36)}`,
      actorName: actorName?.trim() || 'Moderator NYARIS',
      entityType: 'report',
      entityId: report.id,
      oldState,
      newState: status,
      reason: reason?.trim() || `Status diubah dari ${oldState} menjadi ${status}`,
      createdAt: new Date().toISOString(),
    });

    return NextResponse.json({ report });
  } catch {
    return NextResponse.json({ error: 'Payload tidak valid.' }, { status: 400 });
  }
}
