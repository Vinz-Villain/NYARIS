'use client';

import { Suspense, useState } from 'react';
import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { AlertTriangle, CheckCircle2, MapPin, Send } from 'lucide-react';
import { ReportType, TransportMode } from '@/lib/types';

const ReportMapPicker = dynamic(
  () => import('@/components/ReportMapPicker').then((mod) => mod.ReportMapPicker),
  {
    ssr: false,
    loading: () => (
      <div className="h-64 w-full animate-pulse rounded-2xl border border-slate-200 bg-slate-100 sm:h-72 flex items-center justify-center text-xs text-slate-500">
        Memuat peta...
      </div>
    ),
  }
);

function getLocalDateString() {
  const now = new Date();
  const offsetMs = now.getTimezoneOffset() * 60_000;
  return new Date(now.getTime() - offsetMs).toISOString().slice(0, 10);
}

function getLocalTimeString() {
  const now = new Date();
  const offsetMs = now.getTimezoneOffset() * 60_000;
  return new Date(now.getTime() - offsetMs).toISOString().slice(11, 16);
}

function LaporFormContent() {
  const router = useRouter();

  const [reporterName, setReporterName] = useState('');
  const [type, setType] = useState<ReportType>('near_miss');
  const [category, setCategory] = useState('Pemotongan Jalur Mendadak');
  const [cause, setCause] = useState('Lampu jalan mati / minim penerangan');
  const [customCause, setCustomCause] = useState('');
  const [pickedCoords, setPickedCoords] = useState<[number, number] | null>(null);
  const [occurredDate, setOccurredDate] = useState(getLocalDateString);
  const [occurredTime, setOccurredTime] = useState(getLocalTimeString);
  const [mode, setMode] = useState<TransportMode>('motor');
  const [details, setDetails] = useState('');
  const [autoVerify, setAutoVerify] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pickedCoords) {
      setFeedback({ ok: false, msg: 'Silakan klik pada peta untuk menandai titik lokasi kejadian.' });
      return;
    }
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
          cause: cause === 'Lainnya' ? customCause.trim() : cause,
          coordinates: pickedCoords,
          occurredAt:
            occurredDate && occurredTime
              ? new Date(`${occurredDate}T${occurredTime}`).toISOString()
              : new Date().toISOString(),
          mode,
          details,
          autoVerify,
          idempotencyKey: `${pickedCoords[0]}-${pickedCoords[1]}-${Date.now()}`,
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
              <span>Tandai Titik Lokasi di Peta</span>
            </label>
            <ReportMapPicker value={pickedCoords} onChange={setPickedCoords} />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="occurred-date" className="mb-1.5 block text-xs font-semibold text-slate-700">
                Tanggal Kejadian
              </label>
              <input
                id="occurred-date"
                type="date"
                value={occurredDate}
                onChange={(e) => setOccurredDate(e.target.value)}
                required
                className="w-full rounded-2xl border border-transparent bg-[#f4f8fb] px-4 py-3 text-sm text-slate-900 outline-none ring-1 ring-slate-100 transition focus:border-[#1294ed] focus:bg-white focus:ring-blue-100"
              />
            </div>
            <div>
              <label htmlFor="occurred-time" className="mb-1.5 block text-xs font-semibold text-slate-700">
                Jam Kejadian
              </label>
              <input
                id="occurred-time"
                type="time"
                value={occurredTime}
                onChange={(e) => setOccurredTime(e.target.value)}
                required
                className="w-full rounded-2xl border border-transparent bg-[#f4f8fb] px-4 py-3 text-sm text-slate-900 outline-none ring-1 ring-slate-100 transition focus:border-[#1294ed] focus:bg-white focus:ring-blue-100"
              />
            </div>
          </div>

          <div>
            <label htmlFor="report-cause" className="mb-1.5 block text-xs font-semibold text-slate-700">
              Sebab Kejadian
            </label>
            <select
              id="report-cause"
              value={cause}
              onChange={(e) => setCause(e.target.value)}
              className="w-full rounded-2xl border border-transparent bg-[#f4f8fb] px-4 py-3 text-sm text-slate-900 outline-none ring-1 ring-slate-100 transition focus:border-[#1294ed] focus:bg-white focus:ring-blue-100"
            >
              <option value="Lampu jalan mati / minim penerangan">Lampu jalan mati / minim penerangan</option>
              <option value="Tanjakan / Turunan Curam">Tanjakan / Turunan Curam</option>
              <option value="Belokan Tajam / Blind Spot">Belokan Tajam / Blind Spot</option>
              <option value="Jalan Berlubang / Rusak">Jalan Berlubang / Rusak</option>
              <option value="Jalan Licin / Genangan Air">Jalan Licin / Genangan Air</option>
              <option value="Rambu / Marka Tidak Jelas">Rambu / Marka Tidak Jelas</option>
              <option value="Lainnya">Lainnya (ketik manual)</option>
            </select>
            {cause === 'Lainnya' && (
              <input
                type="text"
                value={customCause}
                onChange={(e) => setCustomCause(e.target.value)}
                placeholder="Tuliskan sebab kejadian..."
                required
                className="mt-2 w-full rounded-2xl border border-transparent bg-[#f4f8fb] px-4 py-3 text-sm text-slate-900 outline-none ring-1 ring-slate-100 transition focus:border-[#1294ed] focus:bg-white focus:ring-blue-100"
              />
            )}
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
