'use client';
import { useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { img } from '@/lib/api';
import CountUp from '@/components/CountUp';
import LikeButton from '@/components/LikeButton';

export const Heart = ({ className = 'h-6 w-6' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={className} aria-hidden="true">
    <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" strokeLinejoin="round" />
  </svg>
);

export default function CandidateCard({ c, showVotes }) {
  const media = useRef(null);
  const router = useRouter();
  const href = `/candidat/${c.id}`;

  // Léger effet 3D qui suit la souris (ignoré au tactile)
  const move = (e) => {
    if (e.pointerType === 'touch' || !media.current) return;
    const r = media.current.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    media.current.style.transform = `perspective(900px) rotateY(${x * 7}deg) rotateX(${-y * 7}deg) translateY(-4px)`;
  };
  const leave = () => { if (media.current) media.current.style.transform = ''; };

  return (
    <article className="group cursor-pointer" onClick={() => router.push(href)}>
      <div ref={media} onPointerMove={move} onPointerLeave={leave} className="cand-media relative aspect-[3/4] overflow-hidden bg-cream">
        {c.photo ? (
          <img src={img(c.photo)} alt={c.name} loading="lazy" className="h-full w-full object-cover transition duration-700 ease-out group-hover:scale-110" />
        ) : (
          <div className="grid h-full place-items-center font-serif text-7xl text-fmsp/25 transition duration-500 group-hover:scale-125 group-hover:text-fmsp/40">{c.name.charAt(0)}</div>
        )}
        {c.number != null && (
          <span className="absolute left-3 top-3 bg-surface px-2.5 py-1 text-xs tracking-[0.2em] transition duration-300 group-hover:bg-gold">N°{c.number}</span>
        )}
        <LikeButton id={c.id} likes={c.likes} liked={c.liked} className="absolute right-3 top-3" />
        <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 translate-y-full bg-gradient-to-t from-black/75 to-transparent px-4 pb-4 pt-12 text-center text-xs uppercase tracking-[0.3em] text-white transition duration-500 ease-out group-hover:translate-y-0">
          Voir le profil
        </div>
      </div>
      <h3 className="mt-4 font-sans text-sm uppercase tracking-[0.18em] transition-colors duration-300 group-hover:text-fmsp">
        <Link href={href} onClick={(e) => e.stopPropagation()}>{c.name}</Link>
      </h3>
      {c.filiere && <p className="mt-1 text-xs uppercase tracking-[0.15em] text-ink/55">{c.filiere}</p>}
      {showVotes && c.percent != null && (
        <div className="mt-2">
          <p className="text-lg tracking-wider text-fmsp"><CountUp value={c.percent} decimals={1} /> %</p>
          <div className="mt-1.5 h-1 bg-ink/10"><div className="bar-fill h-full bg-gold" style={{ '--w': `${Math.min(100, c.percent)}%` }} /></div>
        </div>
      )}
    </article>
  );
}
