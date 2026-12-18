'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';

const SECTION_LINKS = [
  { id: 'problem', label: 'The Problem' },
  { id: 'mission', label: 'Mission' },
  { id: 'how-it-works', label: 'How It Works' },
  { id: 'features', label: 'Features' },
  { id: 'purpose', label: 'SDG 3.6' },
];

export function LandingNavbar() {
  const [scrolled, setScrolled] = useState(false);
  const [activeId, setActiveId] = useState<string>('');
  const [menuOpen, setMenuOpen] = useState(false);
  const menuButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const targets = SECTION_LINKS.map((item) => document.getElementById(item.id)).filter(
      (el): el is HTMLElement => Boolean(el)
    );
    if (targets.length === 0 || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveId(entry.target.id);
          }
        }
      },
      { rootMargin: '-35% 0px -50% 0px', threshold: 0.01 }
    );

    targets.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [menuOpen]);

  return (
    <header
      className={`sticky top-0 z-50 transition-colors duration-300 ${
        scrolled
          ? 'border-b border-[#E7EAE4] bg-[#F6F7F3]/95 backdrop-blur-sm'
          : 'border-b border-transparent bg-[#F6F7F3]'
      }`}
    >
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <a
          href="#top"
          className="inline-flex min-h-[44px] items-center gap-2.5 text-[#202723]"
          aria-label="NYARIS home"
        >
          <svg
            width="28"
            height="28"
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
          <span className="text-base font-bold tracking-tight text-[#0B3B66]">NYARIS</span>
        </a>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Landing page sections">
          {SECTION_LINKS.map((item) => {
            const isActive = activeId === item.id;
            return (
              <a
                key={item.id}
                href={`#${item.id}`}
                aria-current={isActive ? 'location' : undefined}
                className={`relative inline-flex min-h-[44px] items-center px-3 text-sm font-medium transition-colors ${
                  isActive
                    ? 'text-[#1294ed]'
                    : 'text-[#4B5750] hover:text-[#202723]'
                }`}
              >
                <span>{item.label}</span>
                <span
                  aria-hidden="true"
                  className={`absolute inset-x-3 bottom-2 h-[2px] bg-[#1294ed] transition-transform duration-200 origin-left ${
                    isActive ? 'scale-x-100' : 'scale-x-0'
                  }`}
                />
              </a>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href="/map"
            className="hidden min-h-[44px] items-center rounded-md bg-[#1294ed] px-4 py-2 text-sm font-semibold text-[#F6F7F3] transition-colors hover:bg-[#0B3B66] sm:inline-flex"
          >
            Explore NYARIS Map
          </Link>

          <button
            ref={menuButtonRef}
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-controls="landing-mobile-menu"
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-md border border-[#E7EAE4] bg-[#F6F7F3] px-3 text-sm font-medium text-[#202723] transition-colors hover:bg-[#E7EAE4] md:hidden"
          >
            {menuOpen ? 'Close' : 'Menu'}
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav
          id="landing-mobile-menu"
          aria-label="Mobile navigation"
          className="border-t border-[#E7EAE4] bg-[#F6F7F3] px-4 pb-5 pt-3 md:hidden"
        >
          <div className="flex flex-col gap-1">
            {SECTION_LINKS.map((item) => {
              const isActive = activeId === item.id;
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  onClick={() => setMenuOpen(false)}
                  className={`flex min-h-[44px] items-center justify-between rounded-md px-3 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[#E7EAE4] text-[#1294ed]'
                      : 'text-[#202723] hover:bg-[#E7EAE4]/60'
                  }`}
                >
                  <span>{item.label}</span>
                  {isActive && (
                    <span className="text-xs font-semibold text-[#1294ed]">Active</span>
                  )}
                </a>
              );
            })}
            <Link
              href="/map"
              onClick={() => setMenuOpen(false)}
              className="mt-2 flex min-h-[48px] items-center justify-center rounded-md bg-[#1294ed] px-4 text-sm font-semibold text-[#F6F7F3] transition-colors hover:bg-[#0B3B66]"
            >
              Explore NYARIS Map
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}
