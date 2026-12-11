'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Database,
  Filter,
  Info,
  MapPin,
  ShieldAlert,
} from 'lucide-react';
import { NyarisMap } from '@/components/NyarisMap';
import { AggregateMetric, TrafficReport, TransportMode } from '@/lib/types';

interface MapApiResponse {
  features: {
    type: 'Feature';
    id: string;
    properties: AggregateMetric;
    geometry:
      | { type: 'LineString'; coordinates: [number, number][] }
      | { type: 'Point'; coordinates: [number, number] };
  }[];
  metrics: AggregateMetric[];
  reports: TrafficReport[];
  summary: {
    totalLocations: number;
    availableLocations: number;
    unknownLocations: number;
    totalVerifiedIncidents: number;
    totalReports: number;
  };
}

export default function HomePage() {
  const [city, setCity] = useState<'all' | 'Sidoarjo' | 'Semarang'>('Sidoarjo');
  const [mode, setMode] = useState<TransportMode>('all');
  const [reportType, setReportType] = useState<'all' | 'near_miss' | 'crash'>('all');
  const [data, setData] = useState<MapApiResponse | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>('seg-sda-gedangan');
  const [loading, setLoading] = useState(true);

  const fetchMapData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ city, mode, type: reportType });
      const res = await fetch(`/api/map?${params.toString()}`);
      const json: MapApiResponse = await res.json();
      setData(json);
      if (json.metrics.length > 0 && !json.metrics.some((m) => m.targetId === selectedId)) {
        setSelectedId(json.metrics[0].targetId);
      }
    } finally {
      setLoading(false);
    }
  }, [city, mode, reportType, selectedId]);

  useEffect(() => {
    fetchMapData();
  }, [fetchMapData]);

  const selectedMetric =
    data?.metrics.find((m) => m.targetId === selectedId) ?? data?.metrics[0] ?? null;

  const selectedReports =
    data?.reports.filter((r) => r.targetId === selectedMetric?.targetId) ?? [];

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-1 flex-col gap-5 px-4 py-5 sm:px-6">
      {/* Top Hero & Filter Bar */}
      <section className="flex flex-col gap-4 rounded-2xl border border-slate-800 bg-slate-900/70 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-lg font-bold text-white sm:text-xl">
            Peta Risiko & Normalisasi Paparan Lalu Lintas
          </h1>
          <p className="text-xs text-slate-400 sm:text-sm">
            Mengukur rasio insiden hampir celaka terhadap volume kendaraan — bukan sekadar jumlah laporan mentah.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-950 p-1 text-xs">
            {(['Sidoarjo', 'Semarang', 'all'] as const).map((c) => (
              <button
                key={c}
                onClick={() => setCity(c)}
                className={`rounded-lg px-2.5 py-1.5 font-medium transition ${
                  city === c
                    ? 'bg-amber-500 text-slate-950'
                    : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                {c === 'all' ? 'Semua Kota' : c}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs">
            <Filter className="h-3.5 w-3.5 text-slate-400" />
            <select
              value={mode}
              onChange={(e) => setMode(e.target.value as TransportMode)}
              className="bg-transparent text-slate-200 outline-none"
              aria-label="Filter Moda"
            >
              <option value="all" className="bg-slate-900">Semua Moda</option>
              <option value="motor" className="bg-slate-900">Sepeda Motor</option>
              <option value="car" className="bg-slate-900">Mobil</option>
              <option value="pedestrian" className="bg-slate-900">Pejalan Kaki</option>
              <option value="bicycle" className="bg-slate-900">Sepeda</option>
            </select>
          </div>

          <select
            value={reportType}
            onChange={(e) => setReportType(e.target.value as 'all' | 'near_miss' | 'crash')}
            className="rounded-xl border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-200 outline-none"
            aria-label="Filter Tipe Kejadian"
          >
            <option value="all" className="bg-slate-900">Near Miss &amp; Kecelakaan</option>
            <option value="near_miss" className="bg-slate-900">Hanya Near Miss</option>
            <option value="crash" className="bg-slate-900">Hanya Kecelakaan</option>
          </select>

          <Link
            href="/lapor"
            className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-400 transition"
          >
            <AlertTriangle className="h-3.5 w-3.5" />
            <span>Lapor Kejadian</span>
          </Link>
        </div>
      </section>

      {/* KPI Summary Cards */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3.5">
          <p className="text-[11px] font-medium text-slate-400">Lokasi Terpantau</p>
          <p className="mt-1 text-2xl font-bold text-white">
            {data?.summary.totalLocations ?? '-'}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-400">Segmen &amp; Simpang</p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3.5">
          <p className="text-[11px] font-medium text-slate-400">Metrik Terukur (AVAILABLE)</p>
          <p className="mt-1 text-2xl font-bold text-emerald-400">
            {data?.summary.availableLocations ?? '-'}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-400">Memiliki data paparan</p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3.5">
          <p className="text-[11px] font-medium text-slate-400">Data Kurang (UNKNOWN)</p>
          <p className="mt-1 text-2xl font-bold text-slate-300">
            {data?.summary.unknownLocations ?? '-'}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-400">Tidak diklaim aman</p>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900/60 p-3.5">
          <p className="text-[11px] font-medium text-slate-400">Insiden Unik Terverifikasi</p>
          <p className="mt-1 text-2xl font-bold text-amber-400">
            {data?.summary.totalVerifiedIncidents ?? '-'}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-400">Setelah deduplikasi 15m/50m</p>
        </div>
      </section>

      {/* Main Split: Map + Transparency Detail Drawer */}
      <section className="grid flex-1 grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="min-h-[480px] lg:col-span-7 xl:col-span-8">
          <NyarisMap
            features={data?.features ?? []}
            reports={data?.reports ?? []}
            cityFocus={city}
            selectedLocationId={selectedId}
            onSelectLocation={setSelectedId}
          />
        </div>

        {/* Detail Drawer */}
        <div className="flex flex-col gap-4 rounded-2xl border border-slate-800 bg-slate-900/70 p-4 lg:col-span-5 xl:col-span-4">
          {loading && !selectedMetric ? (
            <div className="flex flex-1 items-center justify-center text-sm text-slate-400">
              Memuat data peta...
            </div>
          ) : selectedMetric ? (
            <>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-md bg-slate-800 px-2 py-0.5 text-[10px] font-semibold uppercase text-slate-300">
                      {selectedMetric.city} •{' '}
                      {selectedMetric.targetKind === 'segment' ? 'Segmen Jalan' : 'Simpang'}
                    </span>
                    {selectedMetric.hasSimulationData && (
                      <span className="rounded-md bg-indigo-500/20 border border-indigo-500/40 px-2 py-0.5 text-[10px] font-semibold text-indigo-300">
                        Estimasi / Simulasi
                      </span>
                    )}
                  </div>
                  <h2 className="mt-1.5 text-base font-bold text-white">
                    {selectedMetric.locationName}
                  </h2>
                </div>
              </div>

              {/* Rate Card */}
              <div className="rounded-xl border border-slate-800 bg-slate-950 p-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-slate-400">Rasio Ternormalisasi</span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      selectedMetric.status === 'AVAILABLE'
                        ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                        : 'bg-slate-700/50 text-slate-300 border border-slate-600'
                    }`}
                  >
                    {selectedMetric.status} • {selectedMetric.coverage}
                  </span>
                </div>

                {selectedMetric.status === 'AVAILABLE' && selectedMetric.rate !== null ? (
                  <div className="mt-2 flex items-baseline gap-2">
                    <span className="text-3xl font-extrabold text-amber-400">
                      {selectedMetric.rate}
                    </span>
                    <span className="text-xs text-slate-400">per 10.000 lintasan</span>
                  </div>
                ) : (
                  <div className="mt-2 flex items-start gap-2 rounded-lg bg-slate-900 p-2.5 text-xs text-slate-300">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                    <span>
                      Rasio bernilai <strong>null (UNKNOWN)</strong> karena volume lalu lintas belum tercatat. Ketiadaan data tidak berarti jalan ini aman.
                    </span>
                  </div>
                )}

                <div className="mt-3 grid grid-cols-3 gap-2 border-t border-slate-800 pt-3 text-center">
                  <div>
                    <p className="text-[10px] text-slate-400">Insiden Unik (N)</p>
                    <p className="text-sm font-bold text-white">{selectedMetric.nCount}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-400">Volume (V)</p>
                    <p className="text-sm font-bold text-white">
                      {selectedMetric.vExposure !== null
                        ? selectedMetric.vExposure.toLocaleString('id-ID')
                        : 'Null'}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-400">Bahaya Aktif</p>
                    <p className="text-sm font-bold text-yellow-400">
                      {selectedMetric.hazardCount}
                    </p>
                  </div>
                </div>
              </div>

              {/* Transparency / Source Metadata */}
              <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-3 text-xs">
                <div className="flex items-center gap-1.5 font-semibold text-slate-200">
                  <Database className="h-3.5 w-3.5 text-amber-400" />
                  <span>Transparansi Sumber &amp; Periode</span>
                </div>
                <p className="mt-1 text-slate-400">Periode: {selectedMetric.period}</p>
                <p className="mt-0.5 text-slate-400">
                  Sumber:{' '}
                  {selectedMetric.sourceLabels.length > 0
                    ? selectedMetric.sourceLabels.join('; ')
                    : 'Belum ada sesi hitung'}
                </p>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  Metode Engine v{selectedMetric.methodVersion} • Deduplikasi 15 menit / 50m
                </p>
              </div>

              {/* Recent Reports at this location */}
              <div className="flex flex-1 flex-col gap-2 overflow-hidden">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Laporan di Lokasi Ini ({selectedReports.length})
                  </h3>
                  <Link
                    href={`/lapor?targetId=${selectedMetric.targetId}`}
                    className="text-xs font-medium text-amber-400 hover:underline"
                  >
                    + Tambah Laporan
                  </Link>
                </div>

                <div className="max-h-52 space-y-2 overflow-y-auto pr-1">
                  {selectedReports.length === 0 ? (
                    <p className="text-xs text-slate-500">Belum ada laporan pada filter ini.</p>
                  ) : (
                    selectedReports.map((rep) => (
                      <div
                        key={rep.id}
                        className="rounded-lg border border-slate-800 bg-slate-950/80 p-2.5 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold text-slate-200">{rep.category}</span>
                          <span
                            className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${
                              rep.status === 'verified'
                                ? 'bg-emerald-500/15 text-emerald-300'
                                : 'bg-amber-500/15 text-amber-300'
                            }`}
                          >
                            {rep.status}
                          </span>
                        </div>
                        <p className="mt-1 text-slate-400">{rep.details}</p>
                        <div className="mt-1.5 flex items-center justify-between text-[10px] text-slate-500">
                          <span>Moda: {rep.mode}</span>
                          <span>{new Date(rep.occurredAt).toLocaleDateString('id-ID')}</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </>
          ) : null}
        </div>
      </section>

      {/* Why Normalization Matters (Educational Strip) */}
      <section className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-800 bg-slate-900/50 p-4 md:grid-cols-3">
        <div className="flex items-start gap-3">
          <Info className="mt-0.5 h-5 w-5 shrink-0 text-sky-400" />
          <div className="text-xs">
            <p className="font-semibold text-white">Mengapa Tidak Pakai Jumlah Mentah?</p>
            <p className="mt-1 text-slate-400">
              Bundaran Waru punya volume sangat padat (140.000 lintasan), sedangkan Jl. Raya Gedangan lebih kecil (28.000). Normalisasi menunjukkan risiko relatif per pengendara.
            </p>
          </div>
        </div>
        <div className="flex items-start gap-3">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
          <div className="text-xs">
            <p className="font-semibold text-white">Tanpa Klaim &ldquo;Rute Aman&rdquo;</p>
            <p className="mt-1 text-slate-400">
              Lokasi tanpa data ditandai <strong>UNKNOWN</strong> abu-abu, bukan hijau aman, untuk mencegah pengguna salah mengambil keputusan.
            </p>
          </div>
        </div>
        <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/70 p-3">
          <div className="flex items-start gap-2.5 text-xs">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
            <div>
              <p className="font-semibold text-white">Ingin Uji Lokasi Lain?</p>
              <p className="text-slate-400">Pilih kota di atas atau buka Route Preview.</p>
            </div>
          </div>
          <Link
            href="/rute"
            className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-700"
          >
            <span>Rute</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </section>

      {/* Quick Location List for Easy Access */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/50 p-4">
        <h3 className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
          <MapPin className="h-3.5 w-3.5 text-amber-400" />
          <span>Daftar Lokasi Pilot ({data?.metrics.length ?? 0})</span>
        </h3>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {data?.metrics.map((m) => (
            <button
              key={m.targetId}
              onClick={() => setSelectedId(m.targetId)}
              className={`flex items-center justify-between rounded-xl border p-3 text-left transition ${
                selectedId === m.targetId
                  ? 'border-amber-500 bg-amber-500/10'
                  : 'border-slate-800 bg-slate-950/70 hover:border-slate-700'
              }`}
            >
              <div className="min-w-0 pr-2">
                <p className="truncate text-xs font-semibold text-white">{m.locationName}</p>
                <p className="text-[11px] text-slate-400">
                  {m.city} • N={m.nCount} • V=
                  {m.vExposure !== null ? m.vExposure.toLocaleString('id-ID') : 'Null'}
                </p>
              </div>
              <span
                className={`shrink-0 rounded-lg px-2 py-1 text-xs font-bold ${
                  m.status === 'UNKNOWN'
                    ? 'bg-slate-800 text-slate-300'
                    : (m.rate ?? 0) >= 0.8
                      ? 'bg-red-500/20 text-red-300'
                      : (m.rate ?? 0) >= 0.3
                        ? 'bg-amber-500/20 text-amber-300'
                        : 'bg-emerald-500/20 text-emerald-300'
                }`}
              >
                {m.status === 'AVAILABLE' && m.rate !== null ? `${m.rate}` : 'UNKNOWN'}
              </span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
