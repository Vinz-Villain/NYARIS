import { ScrollReveal } from './ScrollReveal';

export function SolutionSection() {
  return (
    <section id="mission" className="border-y border-[#D8DDD3] bg-[#E7EAE4] py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start lg:gap-12">
          <div className="lg:col-span-5">
            <ScrollReveal>
              <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#1294ed]">
                Memperkenalkan NYARIS
              </p>
              <h2 className="mt-3 text-[clamp(1.85rem,3.6vw,2.85rem)] font-bold leading-[1.1] tracking-[-0.025em] text-[#0B3B66]">
                Kenali NYARIS.
              </h2>
            </ScrollReveal>
          </div>

          <div className="lg:col-span-7">
            <ScrollReveal delayMs={80}>
              <p className="text-lg leading-relaxed text-[#202723] sm:text-xl">
                NYARIS adalah platform navigasi keselamatan jalan yang membantu masyarakat membuat
                keputusan perjalanan yang lebih tepat dengan menggabungkan laporan jalan, data paparan lalu lintas, dan
                analisis risiko rute.
              </p>
              <p className="mt-4 text-base leading-relaxed text-[#4B5750]">
                Alih-alih menganggap semua ruas jalan sama atau menilai bahaya hanya dari jumlah laporan
                mentah, NYARIS membandingkan insiden terverifikasi dengan volume lalu lintas dan menandai
                kedekatan bahaya di sepanjang rute pilihan. Navigasi menjadi keputusan keselamatan, bukan hanya
                perhitungan kecepatan.
              </p>
            </ScrollReveal>

            <ScrollReveal delayMs={160}>
              <div className="mt-8 grid grid-cols-1 gap-px overflow-hidden rounded-lg border border-[#CFD6C9] bg-[#CFD6C9] sm:grid-cols-3">
                <div className="bg-[#F6F7F3] p-5">
                  <p className="font-mono text-xs uppercase tracking-[0.1em] text-[#4B5750]">
                    Masukan 01
                  </p>
                  <p className="mt-2 text-base font-semibold text-[#0B3B66]">Laporan Jalan</p>
                  <p className="mt-1 text-sm leading-relaxed text-[#4B5750]">
                    Kecelakaan, kejadian nyaris celaka, dan bahaya fisik yang dirapikan berdasarkan waktu dan jarak.
                  </p>
                </div>

                <div className="bg-[#F6F7F3] p-5">
                  <p className="font-mono text-xs uppercase tracking-[0.1em] text-[#4B5750]">
                    Masukan 02
                  </p>
                  <p className="mt-2 text-base font-semibold text-[#0B3B66]">Paparan Lalu Lintas</p>
                  <p className="mt-1 text-sm leading-relaxed text-[#4B5750]">
                    Jumlah kendaraan yang dihitung manual atau dari data CSV untuk memahami beban lalu lintas di ruas jalan.
                  </p>
                </div>

                <div className="bg-[#1294ed] p-5 text-[#F6F7F3]">
                  <p className="font-mono text-xs uppercase tracking-[0.1em] text-[#E7EAE4]/80">
                    Hasil
                  </p>
                  <p className="mt-2 text-base font-semibold">Analisis Risiko Rute</p>
                  <p className="mt-1 text-sm leading-relaxed text-[#E7EAE4]/90">
                    Rasio risiko yang dinormalisasi dan status ketersediaan data yang apa adanya di setiap koridor.
                  </p>
                </div>
              </div>
            </ScrollReveal>
          </div>
        </div>
      </div>
    </section>
  );
}
