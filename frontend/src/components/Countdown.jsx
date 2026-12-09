'use client';
import { useEffect, useState } from 'react';

export default function Countdown({ to }) {
  const [now, setNow] = useState(null);
  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  if (!now) return null;
  let s = Math.max(0, Math.floor((Date.parse(to) - now) / 1000));
  const d = Math.floor(s / 86400); s -= d * 86400;
  const h = Math.floor(s / 3600); s -= h * 3600;
  const m = Math.floor(s / 60); s -= m * 60;
  return (
    <span className="tabular-nums">
      {d}j {String(h).padStart(2, '0')}h {String(m).padStart(2, '0')}m <span key={s} className="tick">{String(s).padStart(2, '0')}</span>s
    </span>
  );
}
