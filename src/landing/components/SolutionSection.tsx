import { ScrollReveal } from './ScrollReveal';

export function SolutionSection() {
  return (
    <section id="mission" className="border-y border-[#D8DDD3] bg-[#E7EAE4] py-16 sm:py-24">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start lg:gap-12">
          <div className="lg:col-span-5">
            <ScrollReveal>
              <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#1294ed]">
                Introducing NYARIS
              </p>
              <h2 className="mt-3 text-[clamp(1.85rem,3.6vw,2.85rem)] font-bold leading-[1.1] tracking-[-0.025em] text-[#0B3B66]">
                Meet NYARIS.
              </h2>
            </ScrollReveal>
          </div>

          <div className="lg:col-span-7">
            <ScrollReveal delayMs={80}>
              <p className="text-lg leading-relaxed text-[#202723] sm:text-xl">
                NYARIS is a road safety navigation platform designed to help people make more
                informed travel decisions by combining road reports, traffic exposure data, and
                route risk analysis.
              </p>
              <p className="mt-4 text-base leading-relaxed text-[#4B5750]">
                Instead of treating every road segment equally or judging danger by raw report
                counts alone, NYARIS normalizes verified incidents against traffic volume and flags
                hazard proximity along candidate routes. Navigation becomes a safety decision, not
                only a speed calculation.
              </p>
            </ScrollReveal>

            <ScrollReveal delayMs={160}>
              <div className="mt-8 grid grid-cols-1 gap-px overflow-hidden rounded-lg border border-[#CFD6C9] bg-[#CFD6C9] sm:grid-cols-3">
                <div className="bg-[#F6F7F3] p-5">
                  <p className="font-mono text-xs uppercase tracking-[0.1em] text-[#4B5750]">
                    Input 01
                  </p>
                  <p className="mt-2 text-base font-semibold text-[#0B3B66]">Road Reports</p>
                  <p className="mt-1 text-sm leading-relaxed text-[#4B5750]">
                    Crashes, near-miss events, and physical hazards deduplicated by time and radius.
                  </p>
                </div>

                <div className="bg-[#F6F7F3] p-5">
                  <p className="font-mono text-xs uppercase tracking-[0.1em] text-[#4B5750]">
                    Input 02
                  </p>
                  <p className="mt-2 text-base font-semibold text-[#0B3B66]">Traffic Exposure</p>
                  <p className="mt-1 text-sm leading-relaxed text-[#4B5750]">
                    Passage counts from manual counters or CSV datasets to contextualize road load.
                  </p>
                </div>

                <div className="bg-[#1294ed] p-5 text-[#F6F7F3]">
                  <p className="font-mono text-xs uppercase tracking-[0.1em] text-[#E7EAE4]/80">
                    Output
                  </p>
                  <p className="mt-2 text-base font-semibold">Route Risk Analysis</p>
                  <p className="mt-1 text-sm leading-relaxed text-[#E7EAE4]/90">
                    Normalized risk rates and honest coverage status per corridor.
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
