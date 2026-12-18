import Link from 'next/link';
import { ScrollReveal } from './ScrollReveal';

const AVAILABLE_FEATURES = [
  {
    name: 'Peta Jalan Digital',
    summary:
      'Peta jalan interaktif dengan penanda kecelakaan, nyaris celaka, dan bahaya jalan yang sudah diverifikasi, lengkap dengan jalur dari titik awal ke tujuan.',
    href: '/map',
    actionLabel: 'Buka peta',
  },
  {
    name: 'Pelaporan Bahaya Jalan',
    summary:
      'Formulir laporan warga untuk melaporkan kecelakaan, kejadian nyaris celaka, marka pudar, jalan berlubang, atau penerangan yang kurang di ruas jalan.',
    href: '/lapor',
    actionLabel: 'Buka formulir laporan',
  },
  {
    name: 'Rekomendasi Rute Berbasis Risiko',
    summary:
      'Menilai pilihan jalan berdasarkan kedekatannya dengan bahaya, lalu mengurutkan alternatif berdasarkan jumlah bahaya dan rasio risiko yang dinormalisasi.',
    href: '/map',
    actionLabel: 'Bandingkan rute',
  },
  {
    name: 'Analisis Paparan Lalu Lintas',
    summary:
      'Menggunakan jumlah kendaraan dari pencatatan manual atau impor data CSV agar rasio insiden mencerminkan beban lalu lintas sebenarnya.',
    href: '/exposure',
    actionLabel: 'Lihat alat data',
  },
  {
    name: 'Pemantauan Kondisi Jalan',
    summary:
      'Antrean moderasi dan tampilan analitik yang membandingkan insiden unik dengan rasio yang dinormalisasi per 10.000 perjalanan.',
    href: '/admin',
    actionLabel: 'Lihat moderasi',
  },
];

const PLANNED_FEATURES = [
  {
    name: 'Deteksi kemacetan lalu lintas',
    note: 'Fitur yang direncanakan untuk memperhitungkan keterlambatan berulang akibat titik kemacetan dalam konteks keselamatan rute.',
  },
  {
    name: 'Simulasi lampu lalu lintas',
    note: 'Fitur pemodelan yang direncanakan untuk menganalisis fase persimpangan, belum terhubung ke pengendali lampu lalu lintas.',
  },
  {
    name: 'Informasi pekerjaan jalan',
    note: 'Peringatan koridor yang direncanakan untuk pekerjaan lajur dan area pemeliharaan terjadwal.',
  },
  {
    name: 'Informasi penutupan jalan sementara',
    note: 'Pemberitahuan pengalihan yang direncanakan saat jalan ditutup untuk pekerjaan umum atau acara lokal.',
  },
];

export function FeaturesSection() {
  return (
    <section id="features" className="border-t border-[#E7EAE4] bg-[#F6F7F3] py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-14">
          <div className="lg:col-span-5">
            <ScrollReveal>
              <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#4B5750]">
                Fitur Utama
              </p>
              <h2 className="mt-3 text-[clamp(1.75rem,3.4vw,2.65rem)] font-bold leading-[1.12] tracking-[-0.025em] text-[#0B3B66]">
                Dibangun dari Data Kondisi Jalan yang Terukur.
              </h2>
              <p className="mt-4 text-base leading-relaxed text-[#4B5750]">
                NYARIS membedakan kemampuan yang sudah tersedia saat ini dari
                fitur yang masih dikembangkan, sehingga Anda tahu apa yang bisa digunakan
                sekarang.
              </p>

              <div className="mt-6">
                <Link
                  href="/map"
                  className="inline-flex min-h-[44px] items-center rounded-md border border-[#1294ed] px-4 py-2 text-sm font-semibold text-[#1294ed] transition-colors hover:bg-[#1294ed] hover:text-[#F6F7F3]"
                >
                  Coba peta interaktif
                </Link>
              </div>
            </ScrollReveal>
          </div>

          <div className="lg:col-span-7">
            <div>
              <p className="mb-3 font-mono text-xs font-semibold uppercase tracking-[0.12em] text-[#1294ed]">
                Tersedia Saat Ini
              </p>
              <div className="divide-y divide-[#E7EAE4] border-y border-[#E7EAE4]">
                {AVAILABLE_FEATURES.map((feature, idx) => (
                  <ScrollReveal key={feature.name} delayMs={idx * 50}>
                    <div className="flex flex-col justify-between gap-3 py-5 sm:flex-row sm:items-start sm:gap-6">
                      <div className="max-w-lg">
                        <h3 className="text-base font-semibold text-[#202723] sm:text-lg">
                          {feature.name}
                        </h3>
                        <p className="mt-1.5 text-sm leading-relaxed text-[#4B5750]">
                          {feature.summary}
                        </p>
                      </div>
                      <Link
                        href={feature.href}
                        className="inline-flex min-h-[44px] shrink-0 items-center text-sm font-semibold text-[#1294ed] underline underline-offset-4 hover:text-[#0B3B66]"
                      >
                        {feature.actionLabel}
                      </Link>
                    </div>
                  </ScrollReveal>
                ))}
              </div>
            </div>

            <ScrollReveal delayMs={120}>
              <div className="mt-10 rounded-lg border border-[#D8DDD3] bg-[#E7EAE4]/60 p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#CFD6C9] pb-3">
                  <h3 className="text-sm font-semibold uppercase tracking-[0.1em] text-[#202723]">
                    Rencana &amp; Sedang Dikembangkan
                  </h3>
                  <span className="rounded bg-[#F6F7F3] px-2.5 py-1 font-mono text-[11px] font-medium text-[#C26D1F]">
                    Rencana Pengembangan
                  </span>
                </div>
                <p className="mt-3 text-xs leading-relaxed text-[#4B5750] sm:text-sm">
                  Modul-modul ini direncanakan untuk pengembangan berikutnya dan belum terhubung ke
                  kamera CCTV langsung atau perangkat lalu lintas fisik.
                </p>

                <ul className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {PLANNED_FEATURES.map((item) => (
                    <li key={item.name} className="border-l-2 border-[#C26D1F]/70 pl-3">
                      <p className="text-sm font-semibold text-[#202723]">{item.name}</p>
                      <p className="mt-1 text-xs leading-relaxed text-[#4B5750]">{item.note}</p>
                    </li>
                  ))}
                </ul>
              </div>
            </ScrollReveal>
          </div>
        </div>
      </div>
    </section>
  );
}
