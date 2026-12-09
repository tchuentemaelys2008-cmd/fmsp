'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import ThemeToggle from '@/components/ThemeToggle';

export default function Header() {
  const [scrolled, setScrolled] = useState(false);
  const path = usePathname();

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);

  return (
    <header className={`sticky top-0 z-30 border-b border-ink/10 bg-surface/95 backdrop-blur transition-shadow duration-300 ${scrolled ? 'shadow-[0_8px_24px_-14px_rgba(0,0,0,.35)]' : ''}`}>
      <div className={`mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 transition-all duration-300 ${scrolled ? 'py-1.5' : 'py-2.5'}`}>
        <Link href="/" aria-label="Accueil — Parrainage Académique" className="group flex items-center gap-3">
          <img src="/logo-pa.jpg" alt="Parrainage Académique FMSP — Université de Douala 2026-2027" className={`aspect-square w-auto rounded-lg transition-all duration-300 group-hover:scale-105 ${scrolled ? 'h-10' : 'h-12'}`} />
          <span className="hidden leading-tight sm:block">
            <span className="block font-serif text-lg">Parrainage Académique</span>
            <span className="block text-[10px] uppercase tracking-[0.28em] text-gold">FMSP · 2026-2027</span>
          </span>
        </Link>
        <div className="flex items-center gap-6">
          <nav className="hidden items-center gap-6 text-xs font-medium uppercase tracking-[0.2em] md:flex">
            <Link href="/#candidats" data-active={path === '/'} className="nav-link hover:text-fmsp">Candidats</Link>
            <Link href="/classement" data-active={path === '/classement'} className="nav-link hover:text-fmsp">Classement</Link>
          </nav>
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
