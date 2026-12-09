'use client';
import { useEffect, useRef, useState } from 'react';

const nf = (n) => new Intl.NumberFormat('fr-FR').format(n).replace(/[\u202f\u00a0]/g, ' ');

/** Compteur qui s'anime de 0 (ou de l'ancienne valeur) jusqu'à `value`. */
export default function CountUp({ value = 0, duration = 1300, decimals = 0, format }) {
  const scale = 10 ** decimals;
  const fmt = format || (decimals ? (n) => new Intl.NumberFormat('fr-FR', { minimumFractionDigits: decimals, maximumFractionDigits: decimals }).format(n / scale) : nf);
  const ref = useRef(null);
  const prev = useRef(0);
  const [n, setN] = useState(0);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') { setVisible(true); return undefined; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setVisible(true); io.disconnect(); } }, { threshold: 0.2 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!visible) return undefined;
    const to = Math.round((Number(value) || 0) * scale);
    const from = prev.current;
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || from === to) { prev.current = to; setN(to); return undefined; }
    let raf; let start;
    const step = (t) => {
      if (start == null) start = t;
      const p = Math.min(1, (t - start) / duration);
      const v = Math.round(from + (to - from) * (1 - Math.pow(1 - p, 3)));
      prev.current = v;
      setN(v);
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [visible, value, duration, scale]);

  return <span ref={ref} className="tabular-nums">{fmt(n)}</span>;
}
