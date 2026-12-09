'use client';
import { useEffect, useState } from 'react';

const COLORS = ['#C8A93A', '#1E4D2B', '#F3DF8A', '#D9E4DE', '#111111', '#ffffff'];

/** Pluie de confettis (se retire toute seule après quelques secondes). */
export default function Confetti({ count = 70 }) {
  const [pieces, setPieces] = useState([]);
  useEffect(() => {
    setPieces(Array.from({ length: count }, (_, i) => ({
      id: i,
      left: Math.random() * 100,
      dx: (Math.random() - 0.5) * 260,
      rot: (Math.random() > 0.5 ? 1 : -1) * (360 + Math.random() * 720),
      dur: 2.4 + Math.random() * 2,
      delay: Math.random() * 0.8,
      color: COLORS[i % COLORS.length],
      round: Math.random() > 0.65,
    })));
    const t = setTimeout(() => setPieces([]), 6000);
    return () => clearTimeout(t);
  }, [count]);

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[55] overflow-hidden">
      {pieces.map((p) => (
        <span
          key={p.id}
          className="confetti-piece"
          style={{ left: `${p.left}%`, background: p.color, borderRadius: p.round ? '9999px' : '2px', '--dx': `${p.dx}px`, '--rot': `${p.rot}deg`, '--dur': `${p.dur}s`, '--delay': `${p.delay}s` }}
        />
      ))}
    </div>
  );
}
