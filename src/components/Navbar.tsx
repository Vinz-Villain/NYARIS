'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Activity, AlertTriangle, BarChart3, House, LogOut, ShieldCheck } from 'lucide-react';

const PUBLIC_NAV_ITEMS = [
  { href: '/map', label: 'Peta', desktopLabel: 'Peta & Rute', icon: House },
  { href: '/lapor', label: 'Laporan', desktopLabel: 'Lapor Titik Rawan', icon: AlertTriangle },
];

const ADMIN_NAV_ITEMS = [
  { href: '/exposure', label: 'Data', desktopLabel: 'Data Volume (CSV)', icon: Activity },
  { href: '/admin', label: 'Admin', desktopLabel: 'Moderasi & Analitik', icon: BarChart3 },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    let active = true;
    fetch('/api/auth/session')
      .then((res) => res.json())
      .then((data) => {
        if (active) setIsAdmin(Boolean(data?.isAdmin));
      })
      .catch(() => {
        if (active) setIsAdmin(false);
      });
    return () => {
      active = false;
    };
  }, [pathname]);

  if (pathname === '/') return null;

  const navItems = isAdmin ? [...PUBLIC_NAV_ITEMS, ...ADMIN_NAV_ITEMS] : PUBLIC_NAV_ITEMS;

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setIsAdmin(false);
    if (pathname.startsWith('/admin') || pathname.startsWith('/exposure')) {
      router.push('/map');
    }
    router.refresh();
  };

  return (
    <>
      <header className="sticky top-0 z-50 hidden border-b border-slate-200/70 bg-white/95 backdrop-blur-xl sm:block">
        <div className="mx-auto flex max-w-[1600px] items-center justify-between px-6 py-3">
          <Link href="/" className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#1294ed] text-white shadow-[0_8px_20px_rgba(18,148,237,.25)]">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-extrabold tracking-tight text-slate-950">NYARIS</span>
                <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-[#1294ed]">SDG 3.6</span>
              </div>
              <p className="text-[11px] text-slate-500">Navigasi aman &amp; peta titik rawan lalu lintas</p>
            </div>
          </Link>
          <nav className="flex items-center gap-1">
            {navItems.map(({ href, desktopLabel, icon: Icon }) => {
              const active = pathname === href;
              return (
                <Link
                  key={href}
                  href={href}
                  className={`flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                    active
                      ? 'bg-[#1294ed] text-white shadow-md shadow-blue-200'
                      : 'text-slate-500 hover:bg-blue-50 hover:text-[#1294ed]'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {desktopLabel}
                </Link>
              );
            })}
            {isAdmin && (
              <button
                type="button"
                onClick={handleLogout}
                className="ml-1 flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-slate-500 transition hover:bg-rose-50 hover:text-rose-600"
                title="Keluar dari mode Admin"
              >
                <LogOut className="h-4 w-4" />
                Keluar
              </button>
            )}
          </nav>
        </div>
      </header>
      <div className="fixed inset-x-0 bottom-0 z-50 border-t border-slate-200/80 bg-white/95 px-4 pb-[max(10px,env(safe-area-inset-bottom))] pt-2 shadow-[0_-8px_24px_rgba(15,23,42,.08)] backdrop-blur-xl sm:hidden">
        <nav className="mx-auto flex max-w-md items-center justify-around">
          {navItems.map(({ href, label, icon: Icon }) => {
            const active = pathname === href;
            return (
              <Link
                key={href}
                href={href}
                className={`flex min-w-16 flex-col items-center gap-1 rounded-xl px-2 py-1 text-[10px] font-semibold ${
                  active ? 'text-[#1294ed]' : 'text-slate-400'
                }`}
              >
                <Icon className={`h-5 w-5 ${active ? 'fill-blue-50' : ''}`} />
                {label}
              </Link>
            );
          })}
        </nav>
      </div>
    </>
  );
}
