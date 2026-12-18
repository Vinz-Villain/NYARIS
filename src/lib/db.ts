import { neon } from '@neondatabase/serverless';

export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL);
}

export function getSql() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error('DATABASE_URL is not configured.');
  }
  return neon(url);
}

let schemaInitialized = false;

export async function ensureReportsSchema() {
  if (schemaInitialized || !isDatabaseConfigured()) return;
  const sql = getSql();
  await sql`
    CREATE TABLE IF NOT EXISTS nyaris_reports (
      id TEXT PRIMARY KEY,
      reporter_name TEXT NOT NULL,
      type TEXT NOT NULL,
      category TEXT NOT NULL,
      cause TEXT,
      target_id TEXT NOT NULL,
      target_kind TEXT NOT NULL,
      location_name TEXT NOT NULL,
      lng DOUBLE PRECISION NOT NULL,
      lat DOUBLE PRECISION NOT NULL,
      occurred_at TEXT NOT NULL,
      mode TEXT NOT NULL,
      details TEXT NOT NULL,
      status TEXT NOT NULL,
      idempotency_key TEXT UNIQUE,
      created_at TEXT NOT NULL
    );
  `;
  await sql`
    ALTER TABLE nyaris_reports ALTER COLUMN cause DROP NOT NULL;
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS nyaris_moderation_actions (
      id TEXT PRIMARY KEY,
      actor_name TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id TEXT NOT NULL,
      old_state TEXT NOT NULL,
      new_state TEXT NOT NULL,
      reason TEXT NOT NULL,
      created_at TEXT NOT NULL
    );
  `;
  schemaInitialized = true;
}
