import { ScrollReveal } from './ScrollReveal';

const WORKFLOW_STEPS = [
  {
    number: '01',
    title: 'Cari Tujuan',
    description:
      'Masukkan titik awal dan tujuan, pilih koordinat langsung di peta, lalu tentukan moda perjalanan.',
  },
  {
    number: '02',
    title: 'Lihat Rute yang Tersedia',
    description:
      'Tinjau pilihan rute yang dibuat untuk perjalanan Anda, termasuk jalan alternatif saat rute utama melewati titik bahaya.',
  },
  {
    number: '03',
    title: 'Pahami Kondisi Jalan',
    description:
      'Lihat penanda kecelakaan, nyaris celaka, dan bahaya jalan yang sudah diverifikasi, beserta konteks paparan lalu lintas yang tersedia.',
  },
  {
    number: '04',
    title: 'Pilih Rute Anda',
    description:
      'Bandingkan skor risiko dan jumlah bahaya setiap rute agar Anda dapat memilih jalan yang sesuai dengan prioritas keselamatan.',
  },
];

export function HowItWorksSection() {
  return (
    <section id="how-it-works" className="bg-[#F6F7F3] py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <ScrollReveal>
          <div className="max-w-2xl">
            <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#4B5750]">
              Cara Kerja
            </p>
            <h2 className="mt-3 text-[clamp(1.75rem,3.4vw,2.65rem)] font-bold leading-[1.12] tracking-[-0.025em] text-[#0B3B66]">
              Dari Pencarian hingga Pilihan Rute yang Lebih Aman dalam Empat Langkah.
            </h2>
          </div>
        </ScrollReveal>

        <div className="relative mt-12">
          {/* Desktop horizontal route track */}
          <div
            aria-hidden="true"
            className="absolute left-4 right-4 top-5 hidden h-px bg-[#CFD6C9] lg:block"
          />

          <ol className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-4 lg:gap-7">
            {WORKFLOW_STEPS.map((step, idx) => (
              <li key={step.number} className="relative">
                <ScrollReveal delayMs={idx * 80}>
                  <div className="flex items-start gap-4 lg:block">
                    {/* Vertical connector on mobile */}
                    <div className="relative flex flex-col items-center lg:block">
                      <span className="relative z-10 inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#1294ed] bg-[#F6F7F3] font-mono text-xs font-bold tabular-nums text-[#1294ed]">
                        {step.number}
                      </span>
                    </div>

                    <div className="flex-1 pt-0.5 lg:pt-6">
                      <h3 className="text-lg font-semibold leading-snug text-[#0B3B66]">
                        {step.title}
                      </h3>
                      <p className="mt-2 text-sm leading-relaxed text-[#4B5750]">
                        {step.description}
                      </p>
                    </div>
                  </div>
                </ScrollReveal>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
