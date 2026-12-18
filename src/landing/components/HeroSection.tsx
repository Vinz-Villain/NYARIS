'use client';

import Link from 'next/link';
import { useEffect, useRef } from 'react';

export function HeroSection() {
  const mapLayerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    let rafId = 0;
    const updateParallax = () => {
      rafId = 0;
      const el = mapLayerRef.current;
      if (!el) return;
      const offset = Math.min(window.scrollY * 0.08, 36);
      el.style.transform = `translate3d(0, ${offset}px, 0)`;
    };

    const onScroll = () => {
      if (rafId === 0) {
        rafId = window.requestAnimationFrame(updateParallax);
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <section
      id="top"
      className="border-b border-[#E7EAE4] bg-[#F6F7F3] pb-14 pt-10 sm:pb-20 sm:pt-14 lg:pb-24 lg:pt-20"
    >
      <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8">
        <div className="lg:col-span-6">
          <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#4B5750]">
            Keselamatan Jalan &amp; Rute Cerdas
          </p>

          <h1 className="mt-4 text-[clamp(2.25rem,5vw,3.85rem)] font-bold leading-[1.06] tracking-[-0.03em] text-[#0B3B66]">
            Setiap Perjalanan Berhak Mendapatkan Rute yang Lebih Aman.
          </h1>

          <p className="mt-5 max-w-xl text-base leading-relaxed text-[#4B5750] sm:text-lg">
            NYARIS membantu Anda memahami kondisi jalan, menemukan potensi bahaya, dan membuat
            keputusan perjalanan yang lebih aman melalui rekomendasi rute berbasis data.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Link
              href="/map"
              className="inline-flex min-h-[48px] items-center justify-center rounded-md bg-[#1294ed] px-6 py-3 text-sm font-semibold text-[#F6F7F3] transition-colors hover:bg-[#0B3B66]"
            >
              Buka Peta NYARIS
            </Link>
            <a
              href="#mission"
              className="inline-flex min-h-[48px] items-center justify-center rounded-md border border-[#202723]/25 bg-transparent px-6 py-3 text-sm font-semibold text-[#202723] transition-colors hover:border-[#1294ed] hover:bg-[#E7EAE4]/60"
            >
              Kenali Misi Kami
            </a>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div
            ref={mapLayerRef}
            className="relative overflow-hidden rounded-lg border border-[#E7EAE4] bg-[#EFF2EC] p-3 sm:p-4"
          >
            <svg
              viewBox="0 0 640 460"
              role="img"
              aria-label="Ilustrasi peta konsep yang membandingkan koridor berisiko dengan rute rekomendasi yang lebih rendah risikonya dari Titik A ke Titik B"
              className="h-auto w-full"
            >
              <title>Peta Konsep Risiko Rute NYARIS</title>

              {/* Topographic contour lines */}
              <g fill="none" stroke="#DCE1D7" strokeWidth="1.2">
                <path d="M-20 92 C 110 42, 220 130, 350 86 C 460 48, 540 94, 660 58" />
                <path d="M-20 144 C 125 98, 240 182, 375 138 C 480 104, 560 142, 660 112" />
                <path d="M-20 264 C 95 224, 210 296, 338 258 C 455 222, 550 274, 660 236" />
                <path d="M-20 342 C 130 304, 235 384, 382 332 C 495 292, 575 344, 660 318" />
                <path d="M78 -10 C 122 110, 68 230, 118 470" />
                <path d="M510 -10 C 470 130, 548 265, 492 470" />
              </g>

              {/* Secondary street network & intersection geometry */}
              <g fill="none" stroke="#D1D7CC" strokeLinecap="round" strokeLinejoin="round">
                <path d="M40 310 L210 250 L360 198 L595 112" strokeWidth="14" />
                <path d="M168 38 L210 250 L248 424" strokeWidth="11" />
                <path d="M360 198 L442 396" strokeWidth="11" />
                <path d="M98 118 L345 96 L538 228" strokeWidth="9" />
              </g>

              {/* Intersection circle */}
              <circle cx="210" cy="250" r="14" fill="#EFF2EC" stroke="#BFC7B9" strokeWidth="3" />
              <circle cx="360" cy="198" r="12" fill="#EFF2EC" stroke="#BFC7B9" strokeWidth="3" />

              {/* Higher-risk corridor passing hazard points */}
              <path
                d="M114 344 L210 250 L360 198 L518 140"
                fill="none"
                stroke="#8D9891"
                strokeWidth="3.5"
                strokeDasharray="7 6"
                strokeLinecap="round"
                className="ny-route-draw-alt"
              />

              {/* Safer recommended corridor avoiding hazard cluster */}
              <path
                d="M114 344 C 118 232, 134 152, 186 112 C 254 62, 344 96, 422 146 C 464 172, 492 158, 518 140"
                fill="none"
                stroke="#1294ed"
                strokeWidth="5"
                strokeLinecap="round"
                className="ny-route-draw"
              />

              {/* Reported hazard markers on exposed corridor */}
              <g>
                <circle cx="258" cy="233" r="15" fill="#C26D1F" fillOpacity="0.16" />
                <circle cx="258" cy="233" r="6" fill="#C26D1F" stroke="#F6F7F3" strokeWidth="2" />
                <circle cx="360" cy="198" r="15" fill="#C26D1F" fillOpacity="0.16" />
                <circle cx="360" cy="198" r="6" fill="#C26D1F" stroke="#F6F7F3" strokeWidth="2" />
              </g>

              {/* Origin A & Destination B pins */}
              <g>
                <circle cx="114" cy="344" r="13" fill="#1294ed" stroke="#F6F7F3" strokeWidth="2.5" />
                <text
                  x="114"
                  y="348"
                  textAnchor="middle"
                  fill="#F6F7F3"
                  fontSize="11"
                  fontWeight="700"
                  fontFamily="var(--font-geist-sans), sans-serif"
                >
                  A
                </text>

                <circle cx="518" cy="140" r="13" fill="#0B3B66" stroke="#F6F7F3" strokeWidth="2.5" />
                <text
                  x="518"
                  y="144"
                  textAnchor="middle"
                  fill="#F6F7F3"
                  fontSize="11"
                  fontWeight="700"
                  fontFamily="var(--font-geist-sans), sans-serif"
                >
                  B
                </text>
              </g>

              {/* Legend tags integrated cleanly in map canvas */}
              <g fontFamily="var(--font-geist-sans), sans-serif" fontSize="11" fontWeight="600">
                <rect x="24" y="24" width="184" height="32" rx="4" fill="#F6F7F3" stroke="#DCE1D7" />
                <line x1="38" y1="40" x2="62" y2="40" stroke="#1294ed" strokeWidth="3.5" strokeLinecap="round" />
                <text x="72" y="44" fill="#0B3B66">
                  Rute lebih rendah risiko
                </text>

                <rect x="24" y="64" width="184" height="32" rx="4" fill="#F6F7F3" stroke="#DCE1D7" />
                <circle cx="48" cy="80" r="5" fill="#C26D1F" />
                <text x="72" y="84" fill="#202723">
                  Zona bahaya yang dilaporkan
                </text>
              </g>
            </svg>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#DCE1D7] pt-3 text-xs text-[#4B5750]">
              <span>Visualisasi konsep risiko rute</span>
              <Link
                href="/map"
                className="font-semibold text-[#1294ed] underline underline-offset-4 hover:text-[#0B3B66]"
              >
                Buka peta pilot
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
