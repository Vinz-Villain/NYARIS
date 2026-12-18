'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Activity, AlertTriangle, BarChart3, House, ShieldCheck } from 'lucide-react';

const NAV_ITEMS = [
  { href: '/map', label: 'Peta', desktopLabel: 'Peta & Rute', icon: House },
  { href: '/lapor', label: 'Laporan', desktopLabel: 'Lapor Titik Rawan', icon: AlertTriangle },
  { href: '/exposure', label: 'Data', desktopLabel: 'Data Volume (CSV)', icon: Activity },
  { href: '/admin', label: 'Admin', desktopLabel: 'Moderasi & Analitik', icon: BarChart3 },
];

export function Navbar() {
  const pathname = usePathname();
  if (pathname === '/') return null;
  return (
    <>
      <header className="sticky top-0 z-50 hidden border-b border-slate-200/70 bg-white/95 backdrop-blur-xl sm:block">
        <div className="mx-auto flex max-w-[1600px] items-center justify-between px-6 py-3">
          <Link href="/" className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#1294ed] text-white shadow-[0_8px_20px_rgba(18,148,237,.25)]">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2"><span className="text-base font-extrabold tracking-tight text-slate-950">NYARIS</span><span className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-[#1294ed]">SDG 3.6</span></div>
              <p className="text-[11px] text-slate-500">Navigasi aman &amp; peta titik rawan lalu lintas</p>
            </div>
          </Link>
          <nav className="flex items-center gap-1">
            {NAV_ITEMS.map(({ href, desktopLabel, icon: Icon }) => {
              const active = pathname === href;
              return <Link key={href} href={href} className={`flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${active ? 'bg-[#1294ed] text-white shadow-md shadow-blue-200' : 'text-slate-500 hover:bg-blue-50 hover:text-[#1294ed]'}`}><Icon className="h-4 w-4" />{desktopLabel}</Link>;
            })}
          </nav>
        </div>
      </header>
      <div className="fixed inset-x-0 bottom-0 z-50 border-t border-slate-200/80 bg-white/95 px-4 pb-[max(10px,env(safe-area-inset-bottom))] pt-2 shadow-[0_-8px_24px_rgba(15,23,42,.08)] backdrop-blur-xl sm:hidden">
        <nav className="mx-auto flex max-w-md items-center justify-around">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active = pathname === href;
            return <Link key={href} href={href} className={`flex min-w-16 flex-col items-center gap-1 rounded-xl px-2 py-1 text-[10px] font-semibold ${active ? 'text-[#1294ed]' : 'text-slate-400'}`}><Icon className={`h-5 w-5 ${active ? 'fill-blue-50' : ''}`} />{label}</Link>;
          })}
        </nav>
      </div>
    </>
  );
}

