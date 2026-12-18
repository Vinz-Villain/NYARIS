import { NextRequest, NextResponse } from 'next/server';
import { ADMIN_COOKIE_NAME, verifyAdminSessionToken } from '@/lib/auth';
import { moderateReport } from '@/lib/reports-repo';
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

    const report = await moderateReport(id, status, reason, actorName);
    if (!report) {
      return NextResponse.json({ error: 'Laporan tidak ditemukan.' }, { status: 404 });
    }

    return NextResponse.json({ report });
  } catch {
    return NextResponse.json({ error: 'Payload tidak valid.' }, { status: 400 });
  }
}
