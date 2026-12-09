'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api, fcfa } from '@/lib/api';
import CandidateCard from '@/components/CandidateCard';
import CountdownBoxes from '@/components/CountdownBoxes';
import Reveal from '@/components/Reveal';

export default function Home() {
  const [cfg, setCfg] = useState(null);
  const [cands, setCands] = useState(null);
  const [tab, setTab] = useState('MISS');
  const router = useRouter();
  const [err, setErr] = useState('');
  const heroRef = useRef(null);

  // Halo dore qui suit la souris dans le hero
  const onHeroMove = (e) => {
    const el = heroRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${e.clientX - r.left}px`);
    el.style.setProperty('--my', `${e.clientY - r.top}px`);
  };

  useEffect(() => {
    Promise.all([api('/api/config'), api('/api/candidates')])
      .then(([c, l]) => {
        setCfg(c);
        setCands(l);
        // Anciens liens de partage (?c=12) -> nouvelle page dediee du candidat
        const id = Number(new URLSearchParams(window.location.search).get('c'));
        if (id && l.some((x) => x.id === id)) { router.replace(`/candidat/${id}`); return; }
        if (!l.some((x) => x.category === 'MISS') && l.some((x) => x.category === 'MASTER')) setTab('MASTER');
      })
      .catch(() => setErr('Impossible de charger les candidats. Vérifiez votre connexion et réessayez.'));
  }, []);

  const list = useMemo(() => (cands || []).filter((c) => c.category === tab), [cands, tab]);
  const count = (cat) => (cands || []).filter((c) => c.category === cat).length;

  return (
    <>
      <section ref={heroRef} onMouseMove={onHeroMove} className="hero-bg hero-live relative overflow-hidden text-white">
        <div aria-hidden="true" className="orb orb-a -right-16 top-10 h-72 w-72 bg-gold/30" />
        <div aria-hidden="true" className="orb orb-b -left-24 bottom-0 h-80 w-80 bg-red-600/30" />
        <div className="relative z-10 mx-auto max-w-6xl px-5 py-20 md:py-28">
          <p className="anim-fade-up text-xs uppercase tracking-[0.35em] text-gold">Parrainage</p>
          <h1 className="mt-5 text-6xl leading-[1.02] md:text-8xl">
            <span className="mask-line"><span className="mask-inner" style={{ animationDelay: '.15s' }}>Miss</span></span>
            <span className="mask-line"><span className="mask-inner" style={{ animationDelay: '.3s' }}><span className="slash italic text-gold">/</span></span></span>
            <span className="mask-line"><span className="mask-inner" style={{ animationDelay: '.45s' }}>Master</span></span>
          </h1>
          <p className="gold-shimmer mt-5 text-lg uppercase tracking-[0.3em]" style={{ animationDelay: '.7s, 1.5s' }}>FMSP 2026 — 2027</p>
          <p className="anim-fade-up mt-6 max-w-xl text-sm leading-relaxed text-white/75" style={{ animationDelay: '.85s' }}>
            Faculté de Médecine et des Sciences Pharmaceutiques de l'Université de Douala. Choisissez et soutenez vos favoris en votant en quelques secondes.
          </p>
          <div className="anim-fade-up mt-10 flex flex-wrap gap-4" style={{ animationDelay: '1s' }}>
            <a href="#candidats" className="btn border-white bg-white text-[#111] hover:border-gold hover:bg-gold">Voter maintenant</a>
            <Link href="/classement" className="btn border-white text-white hover:bg-white hover:text-[#111]">Classement</Link>
          </div>
          <div aria-hidden="true" className="marquee anim-fade-in -mx-5 mt-14 border-y border-white/15 py-3 text-xs uppercase tracking-[0.35em] text-white/60" style={{ animationDelay: '1.3s' }}>
            <div className="marquee-track">
              {[0, 1].map((k) => (
                <div key={k} className="flex shrink-0 items-center gap-8 pr-8">
                  {['Votez pour votre Miss', 'Votez pour votre Master', 'FMSP 2026-2027', 'Université de Douala'].map((t) => (
                    <span key={t} className="flex items-center gap-8 whitespace-nowrap">{t}<span className="text-gold">✦</span></span>
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {cfg && (
        <div className="anim-fade-up relative z-20 mx-auto -mt-7 max-w-6xl px-5" style={{ animationDelay: '.2s' }}>
          <div className="flex flex-col gap-4 rounded-3xl bg-cream px-6 py-5 text-sm leading-relaxed shadow-sm md:flex-row md:items-center md:justify-between">
            {cfg.votingOpen ? (
              <>
                <p>
                  <span className="live-dot" aria-hidden="true" /><strong className="font-medium">Votes ouverts</strong> · packs dès {fcfa(cfg.votePrice)}
                  {cfg.deadline && <span className="mt-1 block text-xs uppercase tracking-[0.18em] text-ink/55">Fin des votes dans</span>}
                </p>
                {cfg.deadline && <CountdownBoxes to={cfg.deadline} onEnd={() => setCfg((o) => ({ ...o, votingOpen: false }))} />}
              </>
            ) : (
              <strong className="font-medium">Les votes sont fermés pour le moment.</strong>
            )}
          </div>
        </div>
      )}

      <section id="candidats" className="mx-auto max-w-6xl scroll-mt-24 px-5 pt-16">
        <Reveal className="mb-8 flex gap-3">
          {['MISS', 'MASTER'].map((k) => (
            <button key={k} onClick={() => setTab(k)} className={`btn flex-1 md:flex-none md:px-10 ${tab === k ? 'btn-solid' : 'btn-line'}`}>
              {k === 'MISS' ? 'Miss' : 'Master'}{cands ? ` (${count(k)})` : ''}
            </button>
          ))}
        </Reveal>

        <div className="mb-10 flex items-end justify-between gap-4">
          <h2 key={tab} className="anim-fade-up text-5xl leading-[1.05] md:text-6xl">
            {tab === 'MISS' ? <>Nos<br />Miss</> : <>Nos<br />Master</>}
          </h2>
          <Link href="/classement" className="see-all shrink-0">Tout voir <span aria-hidden>→</span></Link>
        </div>

        {err && <p className="bg-red-50 p-4 text-sm text-red-800">{err}</p>}
        {!err && !cands && (
          <div role="status" className="grid grid-cols-2 gap-x-5 gap-y-12 md:grid-cols-3 lg:grid-cols-4">
            <span className="sr-only">Chargement…</span>
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i}>
                <div className="skeleton aspect-[3/4]" />
                <div className="skeleton mt-4 h-3 w-3/4" />
                <div className="skeleton mt-2 h-3 w-1/2" />
              </div>
            ))}
          </div>
        )}
        {cands && list.length === 0 && (
          <p className="bg-cream py-16 text-center text-sm uppercase tracking-[0.2em] text-ink/60">Les candidats seront bientôt dévoilés.</p>
        )}
        <div className="grid grid-cols-2 gap-x-5 gap-y-12 md:grid-cols-3 lg:grid-cols-4">
          {list.map((c, i) => (
            <Reveal key={c.id} delay={(i % 4) * 90}>
              <CandidateCard c={c} showVotes={cfg && cfg.showVotes} />
            </Reveal>
          ))}
        </div>
        {cfg && cfg.rules && <Reveal as="p" className="mx-auto mt-20 max-w-2xl text-center text-xs leading-relaxed text-ink/55">{cfg.rules}</Reveal>}
      </section>

    </>
  );
}
