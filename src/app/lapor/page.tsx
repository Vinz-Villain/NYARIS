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
          msg: `Titik rawan berhasil dilaporkan (${json.report.status}) dan langsung muncul di peta navigasi.`,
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
    <div className="mx-auto w-full max-w-2xl px-4 pb-24 pt-5 sm:px-6 sm:py-8">
      <div className="rounded-[28px] border border-blue-100 bg-white p-5 shadow-[0_12px_35px_rgba(22,120,190,.08)] sm:p-6">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-[#1294ed] border border-blue-100">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-slate-950">Lapor Titik Rawan / Kejadian</h1>
            <p className="text-xs text-slate-500">
              Tandai lokasi kecelakaan, hampir celaka (near miss), atau jalan berbahaya agar pengguna lain bisa menghindarinya.
            </p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Nama Pelapor (Opsional)
              </label>
              <input
                type="text"
                value={reporterName}
                onChange={(e) => setReporterName(e.target.value)}
                placeholder="Misal: Firman / Warga Anonim"
                className="w-full rounded-2xl border border-transparent bg-[#f4f8fb] px-4 py-3 text-sm text-slate-900 outline-none ring-1 ring-slate-100 transition focus:border-[#1294ed] focus:bg-white focus:ring-blue-100"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Tipe Kejadian
              </label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as ReportType)}
                className="w-full rounded-2xl border border-transparent bg-[#f4f8fb] px-4 py-3 text-sm text-slate-900 outline-none ring-1 ring-slate-100 transition focus:border-[#1294ed] focus:bg-white focus:ring-blue-100"
              >
                <option value="near_miss">Hampir Celaka (Near Miss)</option>
                <option value="crash">Kecelakaan (Crash)</option>
                <option value="hazard">Kondisi Jalan Berbahaya (Hazard)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
              <MapPin className="h-3.5 w-3.5 text-rose-600" />
              <span>Lokasi Ruas Jalan / Simpang</span>
            </label>
            <select
              value={targetId}
              onChange={(e) => setTargetId(e.target.value)}
              className="w-full rounded-2xl border border-transparent bg-[#f4f8fb] px-4 py-3 text-sm text-slate-900 outline-none ring-1 ring-slate-100 transition focus:border-[#1294ed] focus:bg-white focus:ring-blue-100"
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
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Kategori Bahaya
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-2xl border border-transparent bg-[#f4f8fb] px-4 py-3 text-sm text-slate-900 outline-none ring-1 ring-slate-100 transition focus:border-[#1294ed] focus:bg-white focus:ring-blue-100"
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
              <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                Moda Pengguna Jalan
              </label>
              <select
                value={mode}
                onChange={(e) => setMode(e.target.value as TransportMode)}
                className="w-full rounded-2xl border border-transparent bg-[#f4f8fb] px-4 py-3 text-sm text-slate-900 outline-none ring-1 ring-slate-100 transition focus:border-[#1294ed] focus:bg-white focus:ring-blue-100"
              >
                <option value="motor">Sepeda Motor</option>
                <option value="car">Mobil</option>
                <option value="pedestrian">Pejalan Kaki</option>
                <option value="bicycle">Sepeda</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
              Deskripsi Singkat Kejadian
            </label>
            <textarea
              rows={3}
              required
              minLength={8}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Jelaskan apa yang terjadi dan kondisi sekitar (minimal 8 karakter)..."
              className="w-full rounded-2xl border border-transparent bg-[#f4f8fb] px-4 py-3 text-sm text-slate-900 outline-none ring-1 ring-slate-100 transition focus:border-[#1294ed] focus:bg-white focus:ring-blue-100"
            />
          </div>

          <label className="flex items-center gap-2 text-xs text-slate-600 cursor-pointer">
            <input
              type="checkbox"
              checked={autoVerify}
              onChange={(e) => setAutoVerify(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 accent-[#1294ed]"
            />
            <span>
              Mode Demo: Langsung verifikasi agar titik rawan segera muncul di peta &amp; perhitungan rute.
            </span>
          </label>

          {feedback && (
            <div
              className={`flex items-start gap-2 rounded-2xl border p-3 text-xs ${
                feedback.ok
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-rose-200 bg-rose-50 text-rose-800'
              }`}
            >
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <div className="flex-1">
                <p>{feedback.msg}</p>
                {feedback.ok && (
                  <button
                    type="button"
                    onClick={() => router.push('/map')}
                    className="mt-2 font-bold underline hover:text-emerald-950"
                  >
                    Lihat di Peta &amp; Rute &rarr;
                  </button>
                )}
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#1294ed] px-4 py-3 text-sm font-bold text-white shadow-lg shadow-blue-200 hover:bg-[#087fd3] disabled:opacity-50 transition"
          >
            <Send className="h-4 w-4" />
            <span>{submitting ? 'Mengirim...' : 'Kirim Laporan Titik Rawan'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}

export default function LaporPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm text-slate-500">Memuat form...</div>}>
      <LaporFormContent />
    </Suspense>
  );
}
