'use client';

import { Suspense, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { AlertTriangle, CheckCircle2, MapPin, Send } from 'lucide-react';
import { AggregateMetric, ReportType, TransportMode } from '@/lib/types';

function LaporFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialTarget = searchParams.get('targetId') || 'seg-sda-ahmad-yani';

  const [locations, setLocations] = useState<AggregateMetric[]>([]);
  const [reporterName, setReporterName] = useState('');
  const [type, setType] = useState<ReportType>('near_miss');
  const [category, setCategory] = useState('Pemotongan Jalur Mendadak');
  const [targetId, setTargetId] = useState(initialTarget);
  const [mode, setMode] = useState<TransportMode>('motor');
  const [details, setDetails] = useState('');
  const [autoVerify, setAutoVerify] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  useEffect(() => {
    fetch('/api/map?city=all')
      .then((r) => r.json())
      .then((d) => setLocations(d.metrics || []));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);

    try {
      const res = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          reporterName,
          type,
          category,
          targetId,
          mode,
          details,
          autoVerify,
          idempotencyKey: `${targetId}-${Date.now()}`,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({ ok: false, msg: json.error || 'Gagal mengirim laporan.' });
      } else {
        setFeedback({
          ok: true,
          msg: `Laporan berhasil disimpan (${json.report.status}). Rasio paparan lokasi otomatis diperbarui.`,
        });
        setDetails('');
      }
    } catch {
      setFeedback({ ok: false, msg: 'Terjadi kesalahan jaringan.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-8 sm:px-6">
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 shadow-xl">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-white">Lapor Kejadian Hampir Celaka / Bahaya</h1>
            <p className="text-xs text-slate-400">
              Laporan Anda membantu mengidentifikasi pola bahaya sebelum kecelakaan terjadi.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Nama Pelapor (Opsional)
              </label>
              <input
                type="text"
                value={reporterName}
                onChange={(e) => setReporterName(e.target.value)}
                placeholder="Misal: Firman / Warga Anonim"
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white outline-none focus:border-amber-500"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Tipe Kejadian
              </label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as ReportType)}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white outline-none focus:border-amber-500"
              >
                <option value="near_miss">Hampir Celaka (Near Miss)</option>
                <option value="crash">Kecelakaan (Crash)</option>
                <option value="hazard">Kondisi Jalan Berbahaya (Hazard)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-slate-300">
              <MapPin className="h-3.5 w-3.5 text-amber-400" />
              <span>Lokasi Segmen Jalan / Simpang</span>
            </label>
            <select
              value={targetId}
              onChange={(e) => setTargetId(e.target.value)}
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white outline-none focus:border-amber-500"
            >
              {locations.map((loc) => (
                <option key={loc.targetId} value={loc.targetId}>
                  [{loc.city}] {loc.locationName}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Kategori Perilaku / Kondisi
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white outline-none focus:border-amber-500"
              >
                <option value="Pemotongan Jalur Mendadak">Pemotongan Jalur Mendadak</option>
                <option value="Pengereman Mendadak">Pengereman Mendadak</option>
                <option value="Konflik Merging / Pindah Lajur">Konflik Merging / Pindah Lajur</option>
                <option value="Menerobos Lampu Kuning/Merah">Menerobos Lampu Kuning/Merah</option>
                <option value="Pejalan Kaki / Penyebrang Jalan">Pejalan Kaki / Penyebrang Jalan</option>
                <option value="Lubang Jalan & Genangan">Lubang Jalan &amp; Genangan</option>
                <option value="Penerangan Jalan Kurang">Penerangan Jalan Kurang</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-300">
                Moda Pengguna Jalan
              </label>
              <select
                value={mode}
                onChange={(e) => setMode(e.target.value as TransportMode)}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white outline-none focus:border-amber-500"
              >
                <option value="motor">Sepeda Motor</option>
                <option value="car">Mobil</option>
                <option value="pedestrian">Pejalan Kaki</option>
                <option value="bicycle">Sepeda</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-slate-300">
              Deskripsi Singkat Kejadian
            </label>
            <textarea
              rows={3}
              required
              minLength={8}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Jelaskan apa yang terjadi, arah kendaraan, dan kondisi sekitar (minimal 8 karakter)..."
              className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white outline-none focus:border-amber-500"
            />
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={autoVerify}
              onChange={(e) => setAutoVerify(e.target.checked)}
              className="h-4 w-4 rounded border-slate-600 bg-slate-950 accent-amber-500"
            />
            <span>
              Mode Demo: Langsung verifikasi laporan agar langsung terhitung di Peta Risiko (nonaktifkan jika ingin uji antrean moderasi).
            </span>
          </label>

          {feedback && (
            <div
              className={`flex items-start gap-2 rounded-xl border p-3 text-xs ${
                feedback.ok
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                  : 'border-red-500/40 bg-red-500/10 text-red-300'
              }`}
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <div className="flex-1">
                <p>{feedback.msg}</p>
                {feedback.ok && (
                  <button
                    type="button"
                    onClick={() => router.push('/')}
                    className="mt-2 font-semibold underline hover:text-white"
                  >
                    Lihat hasil di Peta Risiko &rarr;
                  </button>
                )}
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-amber-400 disabled:opacity-50 transition"
          >
            <Send className="h-4 w-4" />
            <span>{submitting ? 'Mengirim...' : 'Kirim Laporan'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}

export default function LaporPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm text-slate-400">Memuat form...</div>}>
      <LaporFormContent />
    </Suspense>
  );
}
