'use client';
import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';

/** Fine barre de progression de lecture en haut de l'écran. */
export default function ScrollProgress() {
  const ref = useRef(null);
  const path = usePathname();

  useEffect(() => {
    let raf;
    const update = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const h = document.documentElement;
        const max = h.scrollHeight - h.clientHeight;
        if (ref.current) ref.current.style.transform = `scaleX(${max > 0 ? h.scrollTop / max : 0})`;
      });
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('scroll', update); window.removeEventListener('resize', update); };
  }, [path]);

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-[3px]">
      <div ref={ref} className="h-full origin-left bg-gradient-to-r from-fmsp via-gold to-fmsp" style={{ transform: 'scaleX(0)' }} />
    </div>
  );
}
