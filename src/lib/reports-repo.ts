import { ensureReportsSchema, getSql, isDatabaseConfigured } from './db';
import { PILOT_MODERATION_ACTIONS, PILOT_REPORTS } from './seed-data';
import { getStore } from './store';
import { ModerationAction, ReviewStatus, TrafficReport } from './types';

function mapRowToReport(row: Record<string, unknown>): TrafficReport {
  return {
    id: String(row.id),
    reporterName: String(row.reporter_name),
    type: row.type as TrafficReport['type'],
    category: String(row.category),
    cause: row.cause ? String(row.cause) : undefined,
    targetId: String(row.target_id),
    targetKind: row.target_kind as TrafficReport['targetKind'],
    locationName: String(row.location_name),
    coordinates: [Number(row.lng), Number(row.lat)],
    occurredAt: String(row.occurred_at),
    mode: row.mode as TrafficReport['mode'],
    details: String(row.details),
    status: row.status as TrafficReport['status'],
    idempotencyKey: row.idempotency_key ? String(row.idempotency_key) : undefined,
    createdAt: String(row.created_at),
  };
}

function mapRowToModeration(row: Record<string, unknown>): ModerationAction {
  return {
    id: String(row.id),
    actorName: String(row.actor_name),
    entityType: row.entity_type as ModerationAction['entityType'],
    entityId: String(row.entity_id),
    oldState: row.old_state as ModerationAction['oldState'],
    newState: row.new_state as ModerationAction['newState'],
    reason: String(row.reason),
    createdAt: String(row.created_at),
  };
}

async function seedIfEmpty() {
  const sql = getSql();
  const countRows = await sql`SELECT COUNT(*)::int AS count FROM nyaris_reports`;
  const count = Number(countRows[0]?.count ?? 0);
  if (count > 0) return;

  for (const r of PILOT_REPORTS) {
    await sql`
      INSERT INTO nyaris_reports (
        id, reporter_name, type, category, cause, target_id, target_kind,
        location_name, lng, lat, occurred_at, mode, details, status, idempotency_key, created_at
      ) VALUES (
        ${r.id}, ${r.reporterName}, ${r.type}, ${r.category}, ${r.cause ?? null}, ${r.targetId}, ${r.targetKind},
        ${r.locationName}, ${r.coordinates[0]}, ${r.coordinates[1]}, ${r.occurredAt}, ${r.mode}, ${r.details},
        ${r.status}, ${r.idempotencyKey ?? null}, ${r.createdAt}
      ) ON CONFLICT (id) DO NOTHING
    `;
  }
  for (const m of PILOT_MODERATION_ACTIONS) {
    await sql`
      INSERT INTO nyaris_moderation_actions (
        id, actor_name, entity_type, entity_id, old_state, new_state, reason, created_at
      ) VALUES (
        ${m.id}, ${m.actorName}, ${m.entityType}, ${m.entityId}, ${m.oldState}, ${m.newState}, ${m.reason}, ${m.createdAt}
      ) ON CONFLICT (id) DO NOTHING
    `;
  }
}

export async function listReports(status?: string | null): Promise<{
  reports: TrafficReport[];
  moderationActions: ModerationAction[];
}> {
  if (!isDatabaseConfigured()) {
    const store = getStore();
    let reports = [...store.reports].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    if (status && status !== 'all') {
      reports = reports.filter((r) => r.status === status);
    }
    return { reports, moderationActions: store.moderationActions };
  }

  await ensureReportsSchema();
  await seedIfEmpty();
  const sql = getSql();

  const reportRows =
    status && status !== 'all'
      ? await sql`SELECT * FROM nyaris_reports WHERE status = ${status} ORDER BY created_at DESC`
      : await sql`SELECT * FROM nyaris_reports ORDER BY created_at DESC`;

  const modRows = await sql`SELECT * FROM nyaris_moderation_actions ORDER BY created_at DESC LIMIT 100`;

  return {
    reports: reportRows.map((row) => mapRowToReport(row as Record<string, unknown>)),
    moderationActions: modRows.map((row) => mapRowToModeration(row as Record<string, unknown>)),
  };
}

export async function findReportByIdempotencyKey(key: string): Promise<TrafficReport | null> {
  if (!isDatabaseConfigured()) {
    return getStore().reports.find((r) => r.idempotencyKey === key) ?? null;
  }
  await ensureReportsSchema();
  const sql = getSql();
  const rows = await sql`SELECT * FROM nyaris_reports WHERE idempotency_key = ${key} LIMIT 1`;
  return rows[0] ? mapRowToReport(rows[0] as Record<string, unknown>) : null;
}

export async function createReport(report: TrafficReport): Promise<TrafficReport> {
  if (!isDatabaseConfigured()) {
    getStore().reports.unshift(report);
    return report;
  }
  await ensureReportsSchema();
  const sql = getSql();
  await sql`
    INSERT INTO nyaris_reports (
      id, reporter_name, type, category, cause, target_id, target_kind,
      location_name, lng, lat, occurred_at, mode, details, status, idempotency_key, created_at
    ) VALUES (
      ${report.id}, ${report.reporterName}, ${report.type}, ${report.category}, ${report.cause ?? null},
      ${report.targetId}, ${report.targetKind}, ${report.locationName}, ${report.coordinates[0]},
      ${report.coordinates[1]}, ${report.occurredAt}, ${report.mode}, ${report.details},
      ${report.status}, ${report.idempotencyKey ?? null}, ${report.createdAt}
    )
  `;
  return report;
}

export async function moderateReport(
  id: string,
  status: ReviewStatus,
  reason?: string,
  actorName?: string
): Promise<TrafficReport | null> {
  if (!isDatabaseConfigured()) {
    const store = getStore();
    const report = store.reports.find((r) => r.id === id);
    if (!report) return null;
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
    return report;
  }

  await ensureReportsSchema();
  const sql = getSql();
  const existingRows = await sql`SELECT * FROM nyaris_reports WHERE id = ${id} LIMIT 1`;
  if (!existingRows[0]) return null;

  const existing = mapRowToReport(existingRows[0] as Record<string, unknown>);
  const oldState = existing.status;

  await sql`UPDATE nyaris_reports SET status = ${status} WHERE id = ${id}`;
  await sql`
    INSERT INTO nyaris_moderation_actions (
      id, actor_name, entity_type, entity_id, old_state, new_state, reason, created_at
    ) VALUES (
      ${`mod-${Date.now().toString(36)}`},
      ${actorName?.trim() || 'Moderator NYARIS'},
      ${'report'},
      ${id},
      ${oldState},
      ${status},
      ${reason?.trim() || `Status diubah dari ${oldState} menjadi ${status}`},
      ${new Date().toISOString()}
    )
  `;

  return { ...existing, status };
}
