'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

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
    <header className={`sticky top-0 z-30 border-b border-ink/10 bg-white/95 backdrop-blur transition-shadow duration-300 ${scrolled ? 'shadow-[0_8px_24px_-14px_rgba(0,0,0,.3)]' : ''}`}>
      <div className={`mx-auto flex max-w-6xl items-center justify-between px-5 transition-all duration-300 ${scrolled ? 'py-2' : 'py-3'}`}>
        <Link href="/" aria-label="Accueil">
          <img src="/logo.jpg" alt="FMSP — Faculté de Médecine et des Sciences Pharmaceutiques" className={`w-auto transition-all duration-300 hover:scale-105 ${scrolled ? 'h-9' : 'h-11'}`} />
        </Link>
        <nav className="hidden items-center gap-6 md:flex text-xs font-medium uppercase tracking-[0.2em]">
          <Link href="/#candidats" data-active={path === '/'} className="nav-link hover:text-fmsp">Candidats</Link>
          <Link href="/classement" data-active={path === '/classement'} className="nav-link hover:text-fmsp">Classement</Link>
        </nav>
      </div>
    </header>
  );
}
