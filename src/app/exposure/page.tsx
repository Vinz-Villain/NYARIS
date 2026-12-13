'use client';

import { useEffect, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  FileSpreadsheet,
  Plus,
  RotateCcw,
  Upload,
} from 'lucide-react';
import { AggregateMetric, TransportMode } from '@/lib/types';

const SAMPLE_CSV = `target_id,mode,count,direction,is_estimate
seg-sda-diponegoro,all,24500,two_way,false
seg-smg-pandanaran,all,55000,two_way,true`;

export default function ExposurePage() {
  const [locations, setLocations] = useState<AggregateMetric[]>([]);
  const [targetId, setTargetId] = useState('seg-sda-diponegoro');
  const [mode, setMode] = useState<TransportMode>('all');
  const [direction, setDirection] = useState('two_way');
  const [manualCount, setManualCount] = useState(0);
  const [multiplier, setMultiplier] = useState(100);
  const [isEstimate, setIsEstimate] = useState(true);
  const [sourceRef, setSourceRef] = useState('Sesi Hitung Lapangan Tim NYARIS');
  const [sessionMsg, setSessionMsg] = useState<string | null>(null);

  const [csvText, setCsvText] = useState(SAMPLE_CSV);
  const [csvSourceRef, setCsvSourceRef] = useState('Dataset Dishub / Observasi CSV');
  const [csvResult, setCsvResult] = useState<{
    importedCount: number;
    errorCount: number;
    results: { row: number; status: string; message: string }[];
  } | null>(null);

  useEffect(() => {
    fetch('/api/map?city=all')
      .then((r) => r.json())
      .then((d) => setLocations(d.metrics || []));
  }, []);

  const submitManualSession = async () => {
    setSessionMsg(null);
    const totalPassages = manualCount * multiplier;
    const res = await fetch('/api/exposure/sessions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        targetId,
        mode,
        direction,
        count: totalPassages,
        isEstimate,
        sourceKind: 'manual_counter',
        sourceReference: sourceRef,
      }),
    });
    const json = await res.json();
    if (res.ok) {
      setSessionMsg(
        `Berhasil menyimpan ${json.session.count.toLocaleString('id-ID')} lintasan! Skor risiko rute otomatis diperbarui.`
      );
      setManualCount(0);
    } else {
      setSessionMsg(json.error || 'Gagal menyimpan sesi.');
    }
  };

  const submitCsv = async () => {
    setCsvResult(null);
    const res = await fetch('/api/exposure/import', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        csvText,
        sourceReference: csvSourceRef,
      }),
    });
    const json = await res.json();
    if (res.ok) {
      setCsvResult(json);
    } else {
      setCsvResult({
        importedCount: 0,
        errorCount: 1,
        results: [{ row: 0, status: 'error', message: json.error || 'Gagal impor CSV' }],
      });
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      if (typeof ev.target?.result === 'string') {
        setCsvText(ev.target.result);
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6 sm:px-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900">
          Data Volume Lalu Lintas (Manual Counter &amp; Import CSV)
        </h1>
        <p className="text-xs text-slate-500 sm:text-sm">
          Tanpa Computer Vision: volume kendaraan (V) dicatat manual atau diimpor dari dataset CSV untuk menormalisasi tingkat bahaya ruas jalan.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Manual Traffic Counter */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-200">
              <Activity className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Traffic Counter Manual</h2>
              <p className="text-xs text-slate-500">
                Catat kendaraan lewat lalu ekstrapolasi ke volume periode.
              </p>
            </div>
          </div>

          <div className="mt-5 space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Lokasi Target</label>
              <select
                value={targetId}
                onChange={(e) => setTargetId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-500"
              >
                {locations.map((loc) => (
                  <option key={loc.targetId} value={loc.targetId}>
                    [{loc.city}] {loc.locationName} ({loc.status})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Moda</label>
                <select
                  value={mode}
                  onChange={(e) => setMode(e.target.value as TransportMode)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none"
                >
                  <option value="all">Semua Moda</option>
                  <option value="motor">Sepeda Motor</option>
                  <option value="car">Mobil</option>
                  <option value="pedestrian">Pejalan Kaki</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Arah</label>
                <select
                  value={direction}
                  onChange={(e) => setDirection(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none"
                >
                  <option value="two_way">Dua Arah</option>
                  <option value="northbound">Arah Utara</option>
                  <option value="southbound">Arah Selatan</option>
                </select>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-center">
              <p className="text-xs text-slate-500">Hitungan Sampel Saat Ini</p>
              <p className="my-2 text-4xl font-extrabold text-slate-900">{manualCount}</p>
              <div className="flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setManualCount((c) => c + 1)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-700 active:scale-95 transition"
                >
                  <Plus className="h-4 w-4" />
                  <span>+1 Kendaraan</span>
                </button>
                <button
                  type="button"
                  onClick={() => setManualCount((c) => c + 10)}
                  className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                >
                  +10
                </button>
                <button
                  type="button"
                  onClick={() => setManualCount(0)}
                  className="rounded-xl border border-slate-200 bg-white p-2.5 text-slate-500 hover:text-slate-900"
                  title="Reset"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Faktor Ekstrapolasi
                </label>
                <input
                  type="number"
                  min={1}
                  value={multiplier}
                  onChange={(e) => setMultiplier(Math.max(1, Number(e.target.value)))}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Total Volume Tercatat
                </label>
                <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm font-bold text-emerald-700">
                  {(manualCount * multiplier).toLocaleString('id-ID')} passages
                </div>
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Label Sumber Data
              </label>
              <input
                type="text"
                value={sourceRef}
                onChange={(e) => setSourceRef(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none"
              />
            </div>

            <label className="flex items-center gap-2 text-xs text-slate-600">
              <input
                type="checkbox"
                checked={isEstimate}
                onChange={(e) => setIsEstimate(e.target.checked)}
                className="h-4 w-4 accent-emerald-600"
              />
              <span>Tandai sebagai estimasi (ekstrapolasi sampel)</span>
            </label>

            {sessionMsg && (
              <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{sessionMsg}</span>
              </div>
            )}

            <button
              type="button"
              onClick={submitManualSession}
              disabled={manualCount <= 0}
              className="w-full rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-40 transition"
            >
              Simpan Sesi Hitung
            </button>
          </div>
        </section>

        {/* CSV Batch Import */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 text-sky-600 border border-sky-200">
                <FileSpreadsheet className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">Import Dataset CSV</h2>
                <p className="text-xs text-slate-500">
                  Unggah file `.csv` atau edit langsung dataset di bawah.
                </p>
              </div>
            </div>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100">
              <Upload className="h-3.5 w-3.5" />
              <span>Pilih File</span>
              <input type="file" accept=".csv,text/csv" onChange={handleFileUpload} className="hidden" />
            </label>
          </div>

          <div className="mt-5 space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Sumber / Referensi Dataset
              </label>
              <input
                type="text"
                value={csvSourceRef}
                onChange={(e) => setCsvSourceRef(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 outline-none"
              />
            </div>

            <div>
              <div className="mb-1 flex items-center justify-between">
                <label className="text-xs font-semibold text-slate-700">
                  Konten CSV (`target_id,mode,count,direction,is_estimate`)
                </label>
                <button
                  type="button"
                  onClick={() => setCsvText(SAMPLE_CSV)}
                  className="text-[11px] font-semibold text-sky-600 hover:underline"
                >
                  Muat Contoh CSV
                </button>
              </div>
              <textarea
                rows={7}
                value={csvText}
                onChange={(e) => setCsvText(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 font-mono text-xs text-slate-800 outline-none focus:border-sky-500 focus:bg-white"
              />
            </div>

            <button
              type="button"
              onClick={submitCsv}
              className="w-full rounded-xl bg-sky-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-sky-700 transition"
            >
              Validasi &amp; Impor Dataset CSV
            </button>

            {csvResult && (
              <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs">
                <p className="font-bold text-slate-900">
                  Hasil Impor: {csvResult.importedCount} berhasil, {csvResult.errorCount} gagal
                </p>
                <div className="max-h-36 space-y-1 overflow-y-auto">
                  {csvResult.results.map((r, i) => (
                    <div
                      key={i}
                      className={r.status === 'imported' ? 'text-emerald-700' : 'text-rose-700'}
                    >
                      Baris {r.row}: {r.message}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
