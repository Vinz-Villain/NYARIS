import { ScrollReveal } from './ScrollReveal';

const ROAD_PROBLEMS = [
  {
    code: '01',
    title: 'Kondisi jalan berubah lebih cepat daripada peta statis',
    detail:
      'Jalan berlubang, marka yang pudar, dan ruas tanpa penerangan dapat membuat rute harian yang biasa dilalui menjadi tidak terduga, terutama setelah hujan atau saat malam hari.',
  },
  {
    code: '02',
    title: 'Persimpangan rawan dan kumpulan kejadian nyaris celaka',
    detail:
      'Banyak titik berbahaya tidak pernah muncul dalam statistik kecelakaan resmi karena kejadian nyaris celaka sering tidak tercatat sampai terjadi tabrakan serius.',
  },
  {
    code: '03',
    title: 'Kemacetan memperbesar risiko lalu lintas campuran',
    detail:
      'Ruas yang padat membuat sepeda motor, mobil, sepeda, dan pejalan kaki bertemu di area perpindahan lajur yang sempit, dengan pengereman mendadak dan titik buta.',
  },
  {
    code: '04',
    title: 'Area konstruksi dan penutupan jalan yang tidak terduga',
    detail:
      'Pekerjaan jalan dan pengalihan sementara mempersempit lajur serta mengubah arus lalu lintas tanpa peringatan keselamatan yang jelas.',
  },
  {
    code: '05',
    title: 'Informasi keselamatan jalan masih tersebar',
    detail:
      'Laporan tersebar di percakapan grup, forum lokal, dan spreadsheet lembaga, bukan hadir di tempat orang menentukan rute perjalanan.',
  },
];

export function ProblemSection() {
  return (
    <section id="problem" className="bg-[#F6F7F3] py-16 sm:py-24">
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-14 lg:px-8">
        <div className="lg:col-span-5">
          <div className="lg:sticky lg:top-24">
            <ScrollReveal>
              <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#4B5750]">
                Masalahnya
              </p>
              <h2 className="mt-3 text-[clamp(1.75rem,3.4vw,2.65rem)] font-bold leading-[1.12] tracking-[-0.025em] text-[#0B3B66]">
                Sampai Tujuan Bukan Satu-satunya Hal yang Penting.
              </h2>
              <p className="mt-4 text-base leading-relaxed text-[#4B5750]">
                Sebagian besar alat pencari rute hanya mengutamakan waktu perjalanan. Jarang ada yang memberi tahu
                di mana konflik perpindahan lajur, bahaya permukaan jalan, atau kejadian nyaris celaka berulang
                terkonsentrasi di sepanjang perjalanan.
              </p>
            </ScrollReveal>

            {/* Editorial road corridor diagram */}
            <ScrollReveal delayMs={120} className="mt-8 hidden lg:block">
              <div className="rounded-lg border border-[#E7EAE4] bg-[#EFF2EC] p-4">
                <svg
                  viewBox="0 0 360 150"
                  role="img"
                  aria-label="Schematic diagram showing fragmented road hazards across an urban corridor"
                  className="h-auto w-full"
                >
                  <rect width="360" height="150" rx="4" fill="#EFF2EC" />
                  <line x1="16" y1="75" x2="344" y2="75" stroke="#BFC7B9" strokeWidth="22" />
                  <line
                    x1="16"
                    y1="75"
                    x2="344"
                    y2="75"
                    stroke="#F6F7F3"
                    strokeWidth="2"
                    strokeDasharray="10 8"
                  />
                  <line x1="180" y1="16" x2="180" y2="134" stroke="#BFC7B9" strokeWidth="14" />
                  <circle cx="92" cy="75" r="7" fill="#C26D1F" />
                  <circle cx="180" cy="75" r="8" fill="#C26D1F" />
                  <circle cx="272" cy="75" r="7" fill="#C26D1F" />
                  <text
                    x="18"
                    y="134"
                    fill="#4B5750"
                    fontSize="10"
                    fontFamily="var(--font-geist-mono), monospace"
                  >
                    PAPARAN BELUM TERPETAKAN &amp; LAPORAN TERSEBAR
                  </text>
                </svg>
              </div>
            </ScrollReveal>
          </div>
        </div>

        <div className="lg:col-span-7">
          <div className="divide-y divide-[#E7EAE4] border-y border-[#E7EAE4]">
            {ROAD_PROBLEMS.map((item, idx) => (
              <ScrollReveal key={item.code} delayMs={idx * 60}>
                <article className="grid grid-cols-1 gap-2 py-6 sm:grid-cols-12 sm:gap-6">
                  <div className="sm:col-span-2">
                    <span className="font-mono text-xs font-semibold tabular-nums text-[#1294ed]">
                      {item.code}
                    </span>
                  </div>
                  <div className="sm:col-span-10">
                    <h3 className="text-lg font-semibold leading-snug text-[#202723]">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#4B5750] sm:text-base">
                      {item.detail}
                    </p>
                  </div>
                </article>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
