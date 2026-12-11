-- NYARIS: Crowdsourced Road Safety Intelligence
-- PostgreSQL + PostGIS Schema (Supabase compatible)

create extension if not exists postgis;
create extension if not exists pgcrypto;

-- 1. Profiles
create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'reporter' check (role in ('reporter', 'operator', 'moderator', 'admin')),
  display_name text not null,
  created_at timestamptz not null default now()
);

-- 2. Road Segments & Intersections
create table if not exists road_segments (
  id text primary key,
  name text not null,
  city text not null,
  osm_ref text,
  geometry geometry(LineString, 4326) not null,
  length_m numeric not null,
  direction text not null default 'two_way',
  mode_access text[] not null default array['all', 'motor', 'car', 'bicycle', 'pedestrian'],
  created_at timestamptz not null default now()
);

create index if not exists idx_road_segments_geom on road_segments using gist (geometry);

create table if not exists intersections (
  id text primary key,
  label text not null,
  city text not null,
  geometry geometry(Point, 4326) not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_intersections_geom on intersections using gist (geometry);

-- 3. Incidents (clustered / deduplicated events)
create table if not exists incidents (
  id uuid primary key default gen_random_uuid(),
  type text not null check (type in ('near_miss', 'crash')),
  target_kind text not null check (target_kind in ('segment', 'intersection')),
  segment_id text references road_segments(id),
  intersection_id text references intersections(id),
  occurred_at timestamptz not null,
  mode text not null check (mode in ('all', 'motor', 'car', 'bicycle', 'pedestrian')),
  review_status text not null default 'pending' check (review_status in ('pending', 'verified', 'rejected')),
  created_at timestamptz not null default now(),
  constraint chk_incident_target check (
    (target_kind = 'segment' and segment_id is not null and intersection_id is null) or
    (target_kind = 'intersection' and intersection_id is not null and segment_id is null)
  )
);

-- 4. Reports (raw crowdsourced reports)
create table if not exists reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid references profiles(id) on delete set null,
  reporter_name text,
  type text not null check (type in ('near_miss', 'crash', 'hazard')),
  category text,
  target_kind text not null check (target_kind in ('segment', 'intersection')),
  segment_id text references road_segments(id),
  intersection_id text references intersections(id),
  location geometry(Point, 4326) not null,
  occurred_at timestamptz not null,
  mode text not null check (mode in ('all', 'motor', 'car', 'bicycle', 'pedestrian')),
  details text not null,
  status text not null default 'pending' check (status in ('pending', 'verified', 'rejected')),
  incident_id uuid references incidents(id) on delete set null,
  idempotency_key text unique,
  created_at timestamptz not null default now(),
  constraint chk_report_target check (
    (target_kind = 'segment' and segment_id is not null and intersection_id is null) or
    (target_kind = 'intersection' and intersection_id is not null and segment_id is null)
  )
);

create index if not exists idx_reports_geom on reports using gist (location);
create index if not exists idx_reports_status_time on reports (status, occurred_at desc);

-- 5. Hazards
create table if not exists hazards (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references reports(id) on delete cascade,
  target_kind text not null check (target_kind in ('segment', 'intersection')),
  segment_id text references road_segments(id),
  intersection_id text references intersections(id),
  category text not null,
  observed_at timestamptz not null,
  valid_until timestamptz,
  status text not null default 'active' check (status in ('active', 'resolved', 'expired')),
  constraint chk_hazard_target check (
    (target_kind = 'segment' and segment_id is not null and intersection_id is null) or
    (target_kind = 'intersection' and intersection_id is not null and segment_id is null)
  )
);

-- 6. Exposure Sources & Sessions (Manual Counter & CSV Import)
create table if not exists exposure_sources (
  id text primary key,
  kind text not null check (kind in ('manual_counter', 'csv_import', 'dishub_data', 'simulation')),
  reference text not null,
  license_status text not null,
  method text not null,
  reliability_notes text,
  created_at timestamptz not null default now()
);

create table if not exists exposure_sessions (
  id uuid primary key default gen_random_uuid(),
  source_id text not null references exposure_sources(id),
  target_kind text not null check (target_kind in ('segment', 'intersection')),
  segment_id text references road_segments(id),
  intersection_id text references intersections(id),
  direction text not null default 'two_way',
  mode text not null check (mode in ('all', 'motor', 'car', 'bicycle', 'pedestrian')),
  started_at timestamptz not null,
  ended_at timestamptz not null,
  count integer not null check (count >= 0),
  unit text not null default 'passages',
  is_estimate boolean not null default false,
  status text not null default 'approved' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now(),
  constraint chk_exposure_target check (
    (target_kind = 'segment' and segment_id is not null and intersection_id is null) or
    (target_kind = 'intersection' and intersection_id is not null and segment_id is null)
  )
);

-- 7. Aggregate Metrics
create table if not exists aggregate_metrics (
  id uuid primary key default gen_random_uuid(),
  target_kind text not null check (target_kind in ('segment', 'intersection')),
  segment_id text references road_segments(id),
  intersection_id text references intersections(id),
  period text not null,
  type text not null check (type in ('near_miss', 'crash')),
  mode text not null,
  n_count integer not null,
  v_exposure integer,
  unit text not null default 'per_10000_passages',
  rate numeric,
  coverage text not null check (coverage in ('HIGH', 'MEDIUM', 'LOW', 'INSUFFICIENT')),
  status text not null check (status in ('AVAILABLE', 'UNKNOWN')),
  reason text,
  method_version text not null default '1.0',
  computed_at timestamptz not null default now()
);

create table if not exists metric_exposure_links (
  metric_id uuid references aggregate_metrics(id) on delete cascade,
  session_id uuid references exposure_sessions(id) on delete cascade,
  primary key (metric_id, session_id)
);

-- 8. Moderation Audit Log
create table if not exists moderation_actions (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references profiles(id) on delete set null,
  actor_name text not null,
  entity_type text not null check (entity_type in ('report', 'exposure_session')),
  entity_id text not null,
  old_state text not null,
  new_state text not null,
  reason text not null,
  created_at timestamptz not null default now()
);
