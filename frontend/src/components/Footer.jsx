import Reveal from '@/components/Reveal';

export default function Footer() {
  return (
    <footer className="mt-24 bg-cream">
      <Reveal className="mx-auto flex max-w-6xl flex-col gap-6 px-5 py-12 md:flex-row md:items-center md:justify-between">
        <img src="/logo.jpg" alt="FMSP — Faculté de Médecine et des Sciences Pharmaceutiques" className="logo-blend h-14 w-auto self-start transition duration-500 hover:scale-110 hover:-rotate-3" />
        <p className="text-xs uppercase leading-relaxed tracking-[0.2em] text-ink/70">
          Parrainage Miss/Master FMSP 2026-2027<br />
          Faculté de Médecine et des Sciences Pharmaceutiques · Université de Douala
        </p>
      </Reveal>
      <div className="border-t border-ink/10">
        <p className="mx-auto max-w-6xl px-5 py-5 text-center text-xs tracking-[0.12em] text-ink/60 md:text-left">
          Développé par{' '}
          <a href="https://xhrisfolio.vercel.app" target="_blank" rel="noopener noreferrer" className="font-medium text-ink underline decoration-gold decoration-2 underline-offset-4 transition-colors hover:text-fmsp">
            Xhris Dior
          </a>
        </p>
      </div>
    </footer>
  );
}
