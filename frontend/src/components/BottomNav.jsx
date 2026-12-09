'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const Icon = ({ d }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="h-5 w-5" aria-hidden="true"><path d={d} /></svg>
);

/** Barre de navigation fixe en bas sur mobile (Candidats / Classement). */
export default function BottomNav() {
  const path = usePathname() || '/';
  // Sur la fiche d'un candidat, la barre « Voter » prend la place
  if (path.startsWith('/candidat/')) return null;
  const items = [
    { href: '/#candidats', label: 'Candidats', active: path === '/', d: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z' },
    { href: '/classement', label: 'Classement', active: path === '/classement', d: 'M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3' },
  ];
  return (
    <>
      <div className="h-[4.5rem] md:hidden" aria-hidden="true" />
      <nav aria-label="Navigation principale" className="fixed inset-x-0 bottom-0 z-40 border-t border-ink/10 bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
        <ul className="mx-auto grid max-w-md grid-cols-2">
          {items.map((it) => (
            <li key={it.label}>
              <Link href={it.href} aria-current={it.active ? 'page' : undefined} className={`flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium uppercase tracking-[0.18em] transition-colors duration-300 ${it.active ? 'text-fmsp' : 'text-ink/55'}`}>
                <span className={`grid h-8 w-14 place-items-center rounded-full transition-colors duration-300 ${it.active ? 'bg-fmsp/10' : ''}`}><Icon d={it.d} /></span>
                {it.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}
