import Link from 'next/link';
import { ScrollReveal } from './ScrollReveal';

const AVAILABLE_FEATURES = [
  {
    name: 'Digital Road Map',
    summary:
      'Interactive street map showing verified crash, near-miss, and road hazard pins with origin and destination route overlays.',
    href: '/map',
    actionLabel: 'Open map',
  },
  {
    name: 'Road Hazard Reporting',
    summary:
      'Structured crowdsourced form to report crashes, near-misses, faded markings, potholes, or poor lighting snapped to road lanes.',
    href: '/lapor',
    actionLabel: 'Open report form',
  },
  {
    name: 'Risk-Based Route Recommendation',
    summary:
      'Evaluates candidate paths within hazard proximity and orders alternatives by combined hazard hits and normalized risk rate.',
    href: '/map',
    actionLabel: 'Compare routes',
  },
  {
    name: 'Traffic Exposure Analysis',
    summary:
      'Captures passage counts through manual traffic counters or CSV dataset imports so incident rates reflect real corridor load.',
    href: '/exposure',
    actionLabel: 'Explore data tools',
  },
  {
    name: 'Road Condition Monitoring',
    summary:
      'Moderation queue and analytics view comparing unique deduplicated incidents against normalized rates per 10,000 passages.',
    href: '/admin',
    actionLabel: 'View moderation',
  },
];

const PLANNED_FEATURES = [
  {
    name: 'Traffic congestion detection',
    note: 'Planned capability to factor recurring bottleneck delays into route safety context.',
  },
  {
    name: 'Traffic light simulation',
    note: 'Planned modeling feature for intersection phase analysis, not connected to live signal controllers.',
  },
  {
    name: 'Road construction information',
    note: 'Planned corridor alerts for scheduled lane works and maintenance zones.',
  },
  {
    name: 'Temporary road closure information',
    note: 'Planned detour notices when streets are closed for public works or local events.',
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
                Core Features
              </p>
              <h2 className="mt-3 text-[clamp(1.75rem,3.4vw,2.65rem)] font-bold leading-[1.12] tracking-[-0.025em] text-[#0B3B66]">
                Built Around Measurable Road Context.
              </h2>
              <p className="mt-4 text-base leading-relaxed text-[#4B5750]">
                NYARIS separates capabilities that are available in the workspace today from
                features still under development, so visitors know exactly what they can use right
                now.
              </p>

              <div className="mt-6">
                <Link
                  href="/map"
                  className="inline-flex min-h-[44px] items-center rounded-md border border-[#1294ed] px-4 py-2 text-sm font-semibold text-[#1294ed] transition-colors hover:bg-[#1294ed] hover:text-[#F6F7F3]"
                >
                  Try the live map workspace
                </Link>
              </div>
            </ScrollReveal>
          </div>

          <div className="lg:col-span-7">
            <div>
              <p className="mb-3 font-mono text-xs font-semibold uppercase tracking-[0.12em] text-[#1294ed]">
                Available Today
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
                    Planned &amp; In Development
                  </h3>
                  <span className="rounded bg-[#F6F7F3] px-2.5 py-1 font-mono text-[11px] font-medium text-[#C26D1F]">
                    Roadmap Concepts
                  </span>
                </div>
                <p className="mt-3 text-xs leading-relaxed text-[#4B5750] sm:text-sm">
                  These modules are planned for future iterations and are not yet connected to live
                  CCTV feeds or physical traffic hardware.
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
