'use client';
import { useEffect, useRef, useState } from 'react';
import { setLike } from '@/lib/api';

const nf = (n) => new Intl.NumberFormat('fr-FR').format(n).replace(/[\u202f\u00a0]/g, ' ');

/**
 * Like (1 par IP et par candidat, décidé par le serveur).
 * - mise à jour immédiate de l'écran, puis alignement sur la valeur réelle renvoyée par l'API ;
 * - un seul appel à la fois : cliquer très vite ne peut pas créer de like en plus.
 */
export default function LikeButton({ id, likes = 0, liked = false, big = false, className = '' }) {
  const [st, setSt] = useState({ likes, liked });
  const [pop, setPop] = useState(0);
  const busy = useRef(false);

  useEffect(() => { if (!busy.current) setSt({ likes, liked }); }, [likes, liked]);

  async function toggle(e) {
    e.preventDefault();
    e.stopPropagation();
    if (busy.current) return;
    busy.current = true;
    const prev = st;
    const want = !st.liked;
    setSt({ liked: want, likes: Math.max(0, st.likes + (want ? 1 : -1)) });
    setPop((n) => n + 1);
    try {
      const r = await setLike(id, want);
      setSt({ liked: !!r.liked, likes: r.likes });
    } catch {
      setSt(prev);
    }
    busy.current = false;
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={st.liked}
      aria-label={st.liked ? 'Retirer mon like' : "J'aime"}
      className={`like-btn heart-btn inline-flex items-center gap-2 rounded-full bg-surface shadow-sm transition active:scale-95 ${big ? 'h-12 px-5 text-base' : 'h-10 px-3 text-sm'} ${st.liked ? 'is-liked text-[#D6245B]' : 'text-ink hover:text-[#D6245B]'} ${className}`}
    >
      <svg key={pop} viewBox="0 0 24 24" strokeWidth="1.8" stroke="currentColor" fill={st.liked ? 'currentColor' : 'none'} className={`${big ? 'h-6 w-6' : 'h-5 w-5'} ${pop ? 'like-pop' : ''}`} aria-hidden="true">
        <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" strokeLinejoin="round" />
      </svg>
      <span className="tabular-nums leading-none">{nf(st.likes)}</span>
    </button>
  );
}
