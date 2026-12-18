import { ScrollReveal } from './ScrollReveal';

export function PurposeSection() {
  return (
    <section
      id="purpose"
      className="ny-dark-surface bg-[#102B25] py-16 text-[#F6F7F3] sm:py-24"
    >
      <div className="mx-auto grid max-w-6xl grid-cols-1 gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:items-center lg:gap-14 lg:px-8">
        <div className="lg:col-span-6">
          <ScrollReveal>
            <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#E7EAE4]/80">
              Our Purpose &amp; SDG 3.6
            </p>
            <h2 className="mt-3 text-[clamp(1.85rem,3.8vw,2.9rem)] font-bold leading-[1.1] tracking-[-0.025em] text-[#F6F7F3]">
              Safer Roads, Healthier Communities.
            </h2>
          </ScrollReveal>
        </div>

        <div className="lg:col-span-6">
          <ScrollReveal delayMs={90}>
            <p className="text-base leading-relaxed text-[#E7EAE4] sm:text-lg">
              NYARIS starts from the idea that safe travel is part of public health. Every commute
              exposes riders, drivers, cyclists, and pedestrians to infrastructure and traffic
              conditions that are rarely visible on standard maps.
            </p>
            <p className="mt-4 text-sm leading-relaxed text-[#E7EAE4]/85 sm:text-base">
              Aligned with Sustainable Development Goal 3.6, NYARIS aims to support efforts toward
              reducing the impact of road traffic injuries by making road risks, near-miss reports,
              and traffic exposure context easier to inspect before and during a trip.
            </p>

            <div className="mt-6 border-t border-[#F6F7F3]/15 pt-5">
              <p className="font-mono text-xs uppercase tracking-[0.1em] text-[#E7EAE4]/75">
                SDG 3.6 Commitment
              </p>
              <p className="mt-1.5 text-sm text-[#E7EAE4]/90">
                Built as a transparent safety intelligence tool to inform everyday route choices and
                local hazard awareness.
              </p>
            </div>
          </ScrollReveal>
        </div>
      </div>
    </section>
  );
}
