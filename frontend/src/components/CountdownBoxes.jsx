'use client';
import { useEffect, useRef, useState } from 'react';

const pad = (n) => String(n).padStart(2, '0');

/** Compte à rebours en 4 blocs (jours / heures / min / sec) jusqu'à la fin des votes définie dans l'admin. */
export default function CountdownBoxes({ to, onEnd, className = '' }) {
  const [now, setNow] = useState(null);
  const ended = useRef(false);

  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  const target = Date.parse(to);
  const left = now == null || Number.isNaN(target) ? null : Math.max(0, Math.floor((target - now) / 1000));

  useEffect(() => {
    if (left === 0 && !ended.current) { ended.current = true; if (onEnd) onEnd(); }
  }, [left, onEnd]);

  if (left == null) return null;
  const d = Math.floor(left / 86400);
  const h = Math.floor((left % 86400) / 3600);
  const m = Math.floor((left % 3600) / 60);
  const s = left % 60;
  const urgent = left < 3600; // dernière heure : les chiffres passent au rouge
  const units = [['Jours', d], ['Heures', pad(h)], ['Min', pad(m)], ['Sec', pad(s)]];

  return (
    <div role="timer" aria-label="Temps restant avant la fin des votes" className={`flex gap-2 ${className}`}>
      {units.map(([label, v]) => (
        <div key={label} className="min-w-[3.6rem] bg-surface px-2 py-2 text-center shadow-sm md:min-w-[4.2rem]">
          <span key={v} className={`tick block font-serif text-2xl tabular-nums md:text-3xl ${urgent ? 'text-red-700' : 'text-fmsp'}`}>{v}</span>
          <span className="block text-[10px] uppercase tracking-[0.2em] text-ink/55">{label}</span>
        </div>
      ))}
    </div>
  );
}
