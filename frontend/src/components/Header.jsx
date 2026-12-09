import Link from 'next/link';

export default function Header() {
  return (
    <header className="sticky top-0 z-30 border-b border-ink/10 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3">
        <Link href="/" aria-label="Accueil">
          <img src="/logo.jpg" alt="FMSP — Faculté de Médecine et des Sciences Pharmaceutiques" className="h-11 w-auto" />
        </Link>
        <nav className="flex items-center gap-6 text-xs font-medium uppercase tracking-[0.2em]">
          <Link href="/#candidats" className="hover:text-fmsp">Candidats</Link>
          <Link href="/classement" className="hover:text-fmsp">Classement</Link>
        </nav>
      </div>
    </header>
  );
}
