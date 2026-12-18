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
    void loadData();
    const refreshTimer = window.setInterval(() => {
      void loadData();
    }, 15000);
    return () => window.clearInterval(refreshTimer);
  }, [loadData]);

  const handleModerate = async (id: string, status: 'verified' | 'rejected') => {
    await fetch(`/api/admin/reports/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        status,
        reason:
          status === 'verified'
            ? 'Diverifikasi moderator untuk tampil di peta & perhitungan rute'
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
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-200">
          <ShieldCheck className="h-5 w-5" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-slate-900">Moderasi Laporan &amp; Analitik</h1>
          <p className="text-xs text-slate-500">
            Perbandingan insiden mentah vs rasio ternormalisasi serta verifikasi titik rawan.
          </p>
        </div>
      </div>

      {/* Chart */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="mb-1 text-sm font-bold text-slate-900">
          Perbandingan Insiden Unik (N) vs Rasio Ternormalisasi (per 10.000 lintasan)
        </h2>
        <p className="mb-4 text-xs text-slate-500">
          Normalisasi membantu sistem menentukan ruas jalan mana yang benar-benar lebih berisiko saat merekomendasikan rute.
        </p>
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="name" stroke="#64748b" fontSize={11} />
              <YAxis stroke="#64748b" fontSize={11} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#ffffff',
                  borderColor: '#e2e8f0',
                  borderRadius: '0.75rem',
                  fontSize: '12px',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '12px' }} />
              <Bar dataKey="Insiden Unik (N)" fill="#0284c7" radius={[6, 6, 0, 0]} />
              <Bar dataKey="Rasio / 10k Lintasan" fill="#059669" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Moderation Queue */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-8">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-slate-900">Antrean Laporan ({reports.length})</h2>
            <div className="flex gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1 text-xs">
              {(['all', 'pending', 'verified', 'rejected'] as const).map((s) => (
                <button
                  key={s}
                  onClick={() => setStatusFilter(s)}
                  className={`rounded-lg px-2.5 py-1 capitalize transition ${
                    statusFilter === s
                      ? 'bg-slate-900 text-white font-semibold'
                      : 'text-slate-600 hover:bg-slate-200'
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
                className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 sm:flex-row sm:items-center"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-slate-900">{rep.locationName}</span>
                    <span className="rounded bg-white border border-slate-200 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                      {rep.type} • {rep.mode}
                    </span>
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                        rep.status === 'verified'
                          ? 'bg-emerald-100 text-emerald-700'
                          : rep.status === 'rejected'
                            ? 'bg-rose-100 text-rose-700'
                            : 'bg-amber-100 text-amber-700'
                      }`}
                    >
                      {rep.status}
                    </span>
                  </div>
                  <p className="text-xs text-slate-700">{rep.details}</p>
                  <p className="text-[11px] text-slate-500">
                    Pelapor: {rep.reporterName} • {new Date(rep.occurredAt).toLocaleString('id-ID')}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    onClick={() => handleModerate(rep.id, 'verified')}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>Verify</span>
                  </button>
                  <button
                    onClick={() => handleModerate(rep.id, 'rejected')}
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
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
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-4">
          <h2 className="mb-4 text-sm font-bold text-slate-900">Audit Log Moderasi</h2>
          <div className="space-y-2.5 max-h-[420px] overflow-y-auto pr-1">
            {actions.map((act) => (
              <div
                key={act.id}
                className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs"
              >
                <div className="flex items-center justify-between text-[11px] text-slate-500">
                  <span className="font-semibold text-slate-800">{act.actorName}</span>
                  <span>{new Date(act.createdAt).toLocaleTimeString('id-ID')}</span>
                </div>
                <p className="mt-1 text-slate-700">
                  <span className="font-mono font-semibold text-emerald-700">{act.entityId}</span>:{' '}
                  {act.oldState} &rarr; <strong>{act.newState}</strong>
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
