import Link from 'next/link';
import { ScrollReveal } from './ScrollReveal';

export function ClosingSection() {
  return (
    <section className="bg-[#F6F7F3] py-16 sm:py-24">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <ScrollReveal>
          <div className="border-t border-[#1294ed]/25 pt-10 sm:pt-12">
            <h2 className="max-w-2xl text-[clamp(1.85rem,4vw,3rem)] font-bold leading-[1.08] tracking-[-0.025em] text-[#0B3B66]">
              Tujuan Anda Penting. Keselamatan Anda Juga.
            </h2>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-[#4B5750] sm:text-lg">
              Buka peta NYARIS untuk melihat bahaya jalan yang dilaporkan, meninjau risiko koridor yang dinormalisasi,
              dan membandingkan rute dari A ke B tanpa perlu membuat akun.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link
                href="/map"
                className="inline-flex min-h-[48px] items-center justify-center rounded-md bg-[#1294ed] px-6 py-3 text-sm font-semibold text-[#F6F7F3] transition-colors hover:bg-[#0B3B66]"
              >
                Buka Peta NYARIS
              </Link>
              <Link
                href="/lapor"
                className="inline-flex min-h-[48px] items-center justify-center rounded-md border border-[#E7EAE4] bg-[#E7EAE4]/60 px-6 py-3 text-sm font-semibold text-[#202723] transition-colors hover:bg-[#E7EAE4]"
              >
                Laporkan Bahaya Jalan
              </Link>
            </div>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}
