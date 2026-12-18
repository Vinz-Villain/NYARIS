import Link from 'next/link';
import { ScrollReveal } from './ScrollReveal';

export function ClosingSection() {
  return (
    <section className="bg-[#F6F7F3] py-16 sm:py-24">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <ScrollReveal>
          <div className="border-t border-[#163D32]/25 pt-10 sm:pt-12">
            <h2 className="max-w-2xl text-[clamp(1.85rem,4vw,3rem)] font-bold leading-[1.08] tracking-[-0.025em] text-[#102B25]">
              Your Destination Matters. So Does Your Safety.
            </h2>
            <p className="mt-4 max-w-xl text-base leading-relaxed text-[#4B5750] sm:text-lg">
              Open the NYARIS map to inspect reported road hazards, review normalized corridor risk,
              and compare routes from A to B without needing an account.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Link
                href="/map"
                className="inline-flex min-h-[48px] items-center justify-center rounded-md bg-[#163D32] px-6 py-3 text-sm font-semibold text-[#F6F7F3] transition-colors hover:bg-[#102B25]"
              >
                Explore NYARIS Map
              </Link>
              <Link
                href="/lapor"
                className="inline-flex min-h-[48px] items-center justify-center rounded-md border border-[#E7EAE4] bg-[#E7EAE4]/60 px-6 py-3 text-sm font-semibold text-[#202723] transition-colors hover:bg-[#E7EAE4]"
              >
                Report a Road Hazard
              </Link>
            </div>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}
