export default function Footer() {
  return (
    <footer className="mt-24 bg-cream">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-5 py-12 md:flex-row md:items-center md:justify-between">
        <img src="/logo.jpg" alt="FMSP" className="logo-blend h-14 w-auto self-start" />
        <p className="text-xs uppercase leading-relaxed tracking-[0.2em] text-ink/70">
          Parrainage Miss/Master FMSP 2026-2027<br />
          Faculté de Médecine et des Sciences Pharmaceutiques · Université de Douala
        </p>
      </div>
    </footer>
  );
}
