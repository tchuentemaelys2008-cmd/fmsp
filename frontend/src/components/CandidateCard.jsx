import { img } from '@/lib/api';

export const Heart = ({ className = 'h-6 w-6' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={className} aria-hidden="true">
    <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" strokeLinejoin="round" />
  </svg>
);

export default function CandidateCard({ c, onOpen, showVotes }) {
  return (
    <article className="group cursor-pointer" onClick={() => onOpen(c)}>
      <div className="relative aspect-[3/4] overflow-hidden bg-cream">
        {c.photo ? (
          <img src={img(c.photo)} alt={c.name} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
        ) : (
          <div className="grid h-full place-items-center font-serif text-7xl text-fmsp/25">{c.name.charAt(0)}</div>
        )}
        {c.number != null && (
          <span className="absolute left-3 top-3 bg-white px-2.5 py-1 text-xs tracking-[0.2em]">N°{c.number}</span>
        )}
        <button
          aria-label={`Voter pour ${c.name}`}
          onClick={(e) => { e.stopPropagation(); onOpen(c); }}
          className="absolute right-3 top-3 grid h-12 w-12 place-items-center rounded-full bg-white shadow-sm transition hover:bg-fmsp hover:text-white"
        >
          <Heart />
        </button>
      </div>
      <h3 className="mt-4 font-sans text-sm uppercase tracking-[0.18em]">{c.name}</h3>
      {c.filiere && <p className="mt-1 text-xs uppercase tracking-[0.15em] text-ink/55">{c.filiere}</p>}
      {showVotes && c.votes != null && (
        <p className="mt-2 text-lg tracking-wider">{new Intl.NumberFormat('fr-FR').format(c.votes).replace(/[\u202f\u00a0]/g, ' ')} votes</p>
      )}
    </article>
  );
}
