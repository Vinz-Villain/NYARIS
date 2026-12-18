import { ScrollReveal } from './ScrollReveal';

export function PurposeSection() {
  return (
    <section
      id="purpose"
      className="ny-dark-surface bg-[#0B3B66] py-16 text-[#F6F7F3] sm:py-24"
    >
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:items-center lg:gap-14 lg:px-8">
        <div className="lg:col-span-6">
          <ScrollReveal>
            <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#E7EAE4]/80">
              Tujuan NYARIS
            </p>
            <h2 className="mt-3 text-[clamp(1.85rem,3.8vw,2.9rem)] font-bold leading-[1.1] tracking-[-0.025em] text-[#F6F7F3]">
              Jalan Lebih Aman, Masyarakat Lebih Sehat.
            </h2>
          </ScrollReveal>
        </div>

        <div className="lg:col-span-6">
          <ScrollReveal delayMs={90}>
            <p className="text-base leading-relaxed text-[#E7EAE4] sm:text-lg">
              NYARIS berangkat dari gagasan bahwa perjalanan yang aman adalah bagian dari kesehatan masyarakat. Setiap perjalanan
              membuat pengendara motor, pengemudi mobil, pesepeda, dan pejalan kaki berhadapan dengan kondisi infrastruktur serta lalu lintas
              yang jarang terlihat di peta biasa.
            </p>
            <p className="mt-4 text-sm leading-relaxed text-[#E7EAE4]/85 sm:text-base">
              NYARIS membantu mengurangi risiko perjalanan dengan membuat informasi tentang kondisi jalan, laporan nyaris celaka,
              dan paparan lalu lintas lebih mudah dipahami sebelum dan selama perjalanan.
            </p>

            <div className="mt-6 border-t border-[#F6F7F3]/15 pt-5">
              <p className="font-mono text-xs uppercase tracking-[0.1em] text-[#E7EAE4]/75">
                Komitmen Keselamatan Jalan
              </p>
              <p className="mt-1.5 text-sm text-[#E7EAE4]/90">
                Dibangun sebagai alat informasi keselamatan yang transparan untuk membantu pilihan rute sehari-hari dan
                meningkatkan kewaspadaan terhadap bahaya di sekitar.
              </p>
            </div>
          </ScrollReveal>
        </div>
      </div>
    </section>
  );
}
