import Link from 'next/link';

export function LandingFooter() {
  return (
    <footer className="ny-dark-surface border-t border-[#1294ed] bg-[#0B3B66] py-12 text-[#E7EAE4]">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          <div className="md:col-span-6">
            <div className="flex items-center gap-2.5">
              <svg
                width="24"
                height="24"
                viewBox="0 0 28 28"
                fill="none"
                aria-hidden="true"
                className="shrink-0"
              >
                <rect width="28" height="28" rx="6" fill="#1294ed" />
                <path
                  d="M7 20C10.5 20 11.5 14 14 14C16.5 14 17.5 8 21 8"
                  stroke="#F6F7F3"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
                <circle cx="7" cy="20" r="2.2" fill="#F6F7F3" />
                <circle cx="21" cy="8" r="2.2" fill="#C26D1F" />
              </svg>
              <span className="text-base font-bold tracking-tight text-[#F6F7F3]">NYARIS</span>
            </div>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-[#E7EAE4]/85">
              NYARIS adalah platform navigasi keselamatan jalan yang menggabungkan laporan bahaya dari warga,
              data paparan lalu lintas, dan analisis risiko rute.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-8 md:col-span-6">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.12em] text-[#E7EAE4]/70">
                Platform
              </p>
              <ul className="mt-3 space-y-1 text-sm">
                <li>
                  <Link
                    href="/map"
                    className="inline-flex min-h-[44px] items-center text-[#E7EAE4] hover:text-white hover:underline"
                  >
                    Peta NYARIS
                  </Link>
                </li>
                <li>
                  <Link
                    href="/lapor"
                    className="inline-flex min-h-[44px] items-center text-[#E7EAE4] hover:text-white hover:underline"
                  >
                    Laporkan Bahaya
                  </Link>
                </li>
                <li>
                  <Link
                    href="/exposure"
                    className="inline-flex min-h-[44px] items-center text-[#E7EAE4] hover:text-white hover:underline"
                  >
                    Data Paparan
                  </Link>
                </li>
                <li>
                  <Link
                    href="/admin"
                    className="inline-flex min-h-[44px] items-center text-[#E7EAE4] hover:text-white hover:underline"
                  >
                    Moderasi
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <p className="font-mono text-xs uppercase tracking-[0.12em] text-[#E7EAE4]/70">
                Ringkasan
              </p>
              <ul className="mt-3 space-y-1 text-sm">
                <li>
                  <a
                    href="#problem"
                    className="inline-flex min-h-[44px] items-center text-[#E7EAE4] hover:text-white hover:underline"
                  >
                    Masalahnya
                  </a>
                </li>
                <li>
                  <a
                    href="#mission"
                    className="inline-flex min-h-[44px] items-center text-[#E7EAE4] hover:text-white hover:underline"
                  >
                    Misi
                  </a>
                </li>
                <li>
                  <a
                    href="#how-it-works"
                    className="inline-flex min-h-[44px] items-center text-[#E7EAE4] hover:text-white hover:underline"
                  >
                    Cara Kerja
                  </a>
                </li>
                <li>
                  <a
                    href="#features"
                    className="inline-flex min-h-[44px] items-center text-[#E7EAE4] hover:text-white hover:underline"
                  >
                    Fitur
                  </a>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col justify-between gap-2 border-t border-[#F6F7F3]/15 pt-6 text-xs text-[#E7EAE4]/75 sm:flex-row sm:items-center">
          <p>&copy; 2026 NYARIS. Platform Navigasi Keselamatan Jalan.</p>
          <p>Akses peta publik tidak memerlukan login.</p>
        </div>
      </div>
    </footer>
  );
}
