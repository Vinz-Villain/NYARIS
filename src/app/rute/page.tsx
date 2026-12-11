'use client';

import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Navigation, ShieldAlert } from 'lucide-react';
import { RouteCandidate, TransportMode } from '@/lib/types';

interface CorridorOption {
  id: string;
  city: string;
  originLabel: string;
  destLabel: string;
}

export default function RoutePreviewPage() {
  const [corridorId, setCorridorId] = useState('sda-waru-alun');
  const [mode, setMode] = useState<TransportMode>('motor');
  const [corridors, setCorridors] = useState<CorridorOption[]>([]);
  const [routes, setRoutes] = useState<RouteCandidate[]>([]);
  const [loading, setLoading] = useState(true);

  const loadPreview = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/routes/preview', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ corridorId, mode }),
      });
      const json = await res.json();
      setCorridors(json.corridors || []);
      setRoutes(json.routes || []);
    } finally {
      setLoading(false);
    }
  }, [corridorId, mode]);

  useEffect(() => {
    loadPreview();
  }, [loadPreview]);

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 px-4 py-6 sm:px-6">
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400">
            <Navigation className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-white">Route Preview &amp; Profil Paparan</h1>
            <p className="text-xs text-slate-400">
              Bandingkan kandidat rute berdasarkan cakupan data dan rasio paparan lalu lintas.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <select
            value={corridorId}
            onChange={(e) => setCorridorId(e.target.value)}
            className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white outline-none"
          >
            {corridors.length === 0 ? (
              <>
                <option value="sda-waru-alun">[Sidoarjo] Bundaran Waru &rarr; Alun-Alun Sidoarjo</option>
                <option value="smg-tembalang-simpanglima">[Semarang] Kampus Polines &rarr; Simpang Lima</option>
              </>
            ) : (
              corridors.map((c) => (
                <option key={c.id} value={c.id}>
                  [{c.city}] {c.originLabel} &rarr; {c.destLabel}
                </option>
              ))
            )}
          </select>

          <select
            value={mode}
            onChange={(e) => setMode(e.target.value as TransportMode)}
            className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-white outline-none"
          >
            <option value="motor">Moda: Sepeda Motor</option>
            <option value="car">Moda: Mobil</option>
            <option value="all">Semua Moda</option>
          </select>
        </div>
      </div>

      {/* Mandatory Disclaimer Banner */}
      <div className="flex items-start gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-200">
        <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
        <div>
          <p className="font-bold text-amber-300">Prinsip Transparansi NYARIS</p>
          <p className="mt-0.5">
            NYARIS tidak menggantikan aplikasi navigasi utama dan <strong>tidak pernah mengklaim rute aman</strong>. Segmen tanpa data paparan ditampilkan apa adanya agar pengendara tetap waspada.
          </p>
        </div>
      </div>

      {loading ? (
        <div className="py-12 text-center text-sm text-slate-400">Menghitung profil rute...</div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {routes.map((route) => (
            <div
              key={route.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/70 p-5"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h2 className="text-base font-bold text-white">{route.label}</h2>
                  <span className="shrink-0 rounded-lg bg-slate-800 px-2.5 py-1 text-xs font-semibold text-slate-200">
                    {route.distanceKm} km • ~{route.durationMin} mnt
                  </span>
                </div>

                <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl border border-slate-800 bg-slate-950 p-3 text-center">
                  <div>
                    <p className="text-[10px] text-slate-400">Cakupan Data</p>
                    <p className="text-base font-bold text-sky-400">{route.coveragePercent}%</p>
                    <p className="text-[10px] text-slate-500">
                      {route.segmentsWithData}/{route.segmentsEvaluated} segmen
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-400">Rasio Maks</p>
                    <p className="text-base font-bold text-amber-400">
                      {route.maxRate !== null ? route.maxRate : 'N/A'}
                    </p>
                    <p className="text-[10px] text-slate-500">per 10k lintasan</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-400">Bahaya Aktif</p>
                    <p className="text-base font-bold text-yellow-400">{route.activeHazards}</p>
                    <p className="text-[10px] text-slate-500">titik kondisi</p>
                  </div>
                </div>

                <div className="mt-4 space-y-2">
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Temuan Per Segmen
                  </p>
                  {route.highlights.map((h, i) => (
                    <div
                      key={i}
                      className="flex items-start gap-2 rounded-lg border border-slate-800/80 bg-slate-950/70 p-2.5 text-xs text-slate-300"
                    >
                      {h.includes('UNKNOWN') ? (
                        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400" />
                      ) : (
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
                      )}
                      <span>{h}</span>
                    </div>
                  ))}
                </div>
              </div>

              <p className="mt-4 border-t border-slate-800 pt-3 text-[11px] text-slate-500">
                {route.disclaimer}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
