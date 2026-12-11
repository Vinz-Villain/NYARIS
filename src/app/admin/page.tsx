'use client';

import { useCallback, useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Check, ShieldCheck, X } from 'lucide-react';
import { AggregateMetric, ModerationAction, TrafficReport } from '@/lib/types';

export default function AdminPage() {
  const [metrics, setMetrics] = useState<AggregateMetric[]>([]);
  const [reports, setReports] = useState<TrafficReport[]>([]);
  const [actions, setActions] = useState<ModerationAction[]>([]);
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'verified' | 'rejected'>('all');

  const loadData = useCallback(async () => {
    const [mapRes, repRes] = await Promise.all([
      fetch('/api/map?city=all').then((r) => r.json()),
      fetch(`/api/reports?status=${statusFilter}`).then((r) => r.json()),
    ]);
    setMetrics(mapRes.metrics || []);
    setReports(repRes.reports || []);
    setActions(repRes.moderationActions || []);
  }, [statusFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleModerate = async (id: string, status: 'verified' | 'rejected') => {
    await fetch(`/api/admin/reports/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        status,
        reason:
          status === 'verified'
            ? 'Diverifikasi moderator untuk masuk perhitungan Exposure Engine'
            : 'Ditolak oleh moderator karena informasi kurang lengkap',
      }),
    });
    loadData();
  };

  const chartData = metrics
    .filter((m) => m.status === 'AVAILABLE')
    .map((m) => ({
      name: m.locationName.replace('Jl. ', '').slice(0, 18),
      'Insiden Unik (N)': m.nCount,
      'Rasio / 10k Lintasan': m.rate ?? 0,
    }));

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6 px-4 py-6 sm:px-6">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400">
          <ShieldCheck className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-white">Moderasi Laporan &amp; Analitik Paparan</h1>
          <p className="text-xs text-slate-400">
            Perbandingan jumlah insiden mentah vs rasio ternormalisasi, serta antrean verifikasi laporan dengan audit log.
          </p>
        </div>
      </div>

      {/* Chart: Raw Incidents vs Normalized Rate */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
        <h2 className="mb-1 text-sm font-bold text-white">
          Perbandingan Insiden Unik (N) vs Rasio Ternormalisasi (per 10.000 lintasan)
        </h2>
        <p className="mb-4 text-xs text-slate-400">
          Lokasi dengan jumlah laporan sama bisa memiliki rasio bahaya yang berbeda jauh setelah dibagi volume lalu lintas.
        </p>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="name" stroke="#94a3b8" fontSize={11} />
              <YAxis stroke="#94a3b8" fontSize={11} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#0f172a',
                  borderColor: '#334155',
                  borderRadius: '0.75rem',
                  fontSize: '12px',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              <Bar dataKey="Insiden Unik (N)" fill="#38bdf8" radius={[6, 6, 0, 0]} />
              <Bar dataKey="Rasio / 10k Lintasan" fill="#f59e0b" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Moderation Queue */}
        <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 lg:col-span-8">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-white">Antrean Laporan ({reports.length})</h2>
            <div className="flex gap-1 rounded-xl border border-slate-700 bg-slate-950 p-1 text-xs">
              {(['all', 'pending', 'verified', 'rejected'] as const).map((s) => (
                <button
                  key={s}
                  onClick={() => setStatusFilter(s)}
                  className={`rounded-lg px-2.5 py-1 capitalize transition ${
                    statusFilter === s
                      ? 'bg-amber-500 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:bg-slate-800'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
            {reports.map((rep) => (
              <div
                key={rep.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/80 p-3.5 sm:flex-row sm:items-center"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-white">{rep.locationName}</span>
                    <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] text-slate-300">
                      {rep.type} • {rep.mode}
                    </span>
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                        rep.status === 'verified'
                          ? 'bg-emerald-500/15 text-emerald-300'
                          : rep.status === 'rejected'
                            ? 'bg-red-500/15 text-red-300'
                            : 'bg-amber-500/15 text-amber-300'
                      }`}
                    >
                      {rep.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-300">{rep.details}</p>
                  <p className="text-[11px] text-slate-500">
                    Pelapor: {rep.reporterName} • {new Date(rep.occurredAt).toLocaleString('id-ID')}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    onClick={() => handleModerate(rep.id, 'verified')}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 px-2.5 py-1.5 text-xs font-medium text-emerald-300 hover:bg-emerald-500/25"
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>Verify</span>
                  </button>
                  <button
                    onClick={() => handleModerate(rep.id, 'rejected')}
                    className="inline-flex items-center gap-1 rounded-lg bg-red-500/15 border border-red-500/30 px-2.5 py-1.5 text-xs font-medium text-red-300 hover:bg-red-500/25"
                  >
                    <X className="h-3.5 w-3.5" />
                    <span>Reject</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Audit Log */}
        <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 lg:col-span-4">
          <h2 className="mb-4 text-sm font-bold text-white">Audit Log Moderasi</h2>
          <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
            {actions.map((act) => (
              <div
                key={act.id}
                className="rounded-xl border border-slate-800 bg-slate-950/70 p-3 text-xs"
              >
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span className="font-semibold text-slate-200">{act.actorName}</span>
                  <span>{new Date(act.createdAt).toLocaleTimeString('id-ID')}</span>
                </div>
                <p className="mt-1 text-slate-300">
                  <span className="font-mono text-amber-400">{act.entityId}</span>: {act.oldState}{' '}
                  &rarr; <strong>{act.newState}</strong>
                </p>
                <p className="mt-1 text-[11px] text-slate-500">{act.reason}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
