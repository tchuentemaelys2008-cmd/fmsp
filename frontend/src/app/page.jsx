'use client';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { api, fcfa } from '@/lib/api';
import CandidateCard from '@/components/CandidateCard';
import VoteSheet from '@/components/VoteSheet';
import Countdown from '@/components/Countdown';

export default function Home() {
  const [cfg, setCfg] = useState(null);
  const [cands, setCands] = useState(null);
  const [tab, setTab] = useState('MISS');
  const [sel, setSel] = useState(null);
  const [err, setErr] = useState('');

  useEffect(() => {
    Promise.all([api('/api/config'), api('/api/candidates')])
      .then(([c, l]) => {
        setCfg(c);
        setCands(l);
        const id = Number(new URLSearchParams(window.location.search).get('c'));
        const found = l.find((x) => x.id === id);
        if (found) { setTab(found.category); setSel(found); }
        else if (!l.some((x) => x.category === 'MISS') && l.some((x) => x.category === 'MASTER')) setTab('MASTER');
      })
      .catch(() => setErr('Impossible de charger les candidats. Vérifiez votre connexion et réessayez.'));
  }, []);

  const list = useMemo(() => (cands || []).filter((c) => c.category === tab), [cands, tab]);
  const count = (cat) => (cands || []).filter((c) => c.category === cat).length;

  return (
    <>
      <section className="hero-bg text-white">
        <div className="mx-auto max-w-6xl px-5 py-20 md:py-28">
          <p className="text-xs uppercase tracking-[0.35em] text-gold">Parrainage</p>
          <h1 className="mt-5 text-6xl leading-[1.02] md:text-8xl">
            Miss<span className="italic text-gold">/</span>Master
          </h1>
          <p className="mt-5 text-lg uppercase tracking-[0.3em]">FMSP 2026 — 2027</p>
          <p className="mt-6 max-w-xl text-sm leading-relaxed text-white/75">
            Faculté de Médecine et des Sciences Pharmaceutiques de l'Université de Douala. Choisissez et soutenez vos favoris en votant en quelques secondes.
          </p>
          <div className="mt-10 flex flex-wrap gap-4">
            <a href="#candidats" className="btn border-white bg-white text-ink hover:border-gold hover:bg-gold">Voter maintenant</a>
            <Link href="/classement" className="btn border-white text-white hover:bg-white hover:text-ink">Classement</Link>
          </div>
        </div>
      </section>

      {cfg && (
        <div className="mx-auto -mt-7 max-w-6xl px-5">
          <div className="rounded-3xl bg-cream px-6 py-5 text-sm leading-relaxed shadow-sm">
            {cfg.votingOpen ? (
              <>
                <strong className="font-medium">Votes ouverts</strong> · 1 vote = {fcfa(cfg.votePrice)}
                {cfg.deadline && <> · Fin dans <strong className="font-medium"><Countdown to={cfg.deadline} /></strong></>}
              </>
            ) : (
              <strong className="font-medium">Les votes sont fermés pour le moment.</strong>
            )}
          </div>
        </div>
      )}

      <section id="candidats" className="mx-auto max-w-6xl scroll-mt-20 px-5 pt-16">
        <div className="mb-8 flex gap-3">
          {['MISS', 'MASTER'].map((k) => (
            <button key={k} onClick={() => setTab(k)} className={`btn flex-1 md:flex-none md:px-10 ${tab === k ? 'btn-solid' : 'btn-line'}`}>
              {k === 'MISS' ? 'Miss' : 'Master'}{cands ? ` (${count(k)})` : ''}
            </button>
          ))}
        </div>

        <div className="mb-10 flex items-end justify-between gap-4">
          <h2 className="text-5xl leading-[1.05] md:text-6xl">
            {tab === 'MISS' ? <>Nos<br />Miss</> : <>Nos<br />Master</>}
          </h2>
          <Link href="/classement" className="see-all shrink-0">Tout voir <span aria-hidden>→</span></Link>
        </div>

        {err && <p className="bg-red-50 p-4 text-sm text-red-800">{err}</p>}
        {!err && !cands && <p className="py-16 text-center text-sm uppercase tracking-[0.2em] text-ink/50">Chargement…</p>}
        {cands && list.length === 0 && (
          <p className="bg-cream py-16 text-center text-sm uppercase tracking-[0.2em] text-ink/60">Les candidats seront bientôt dévoilés.</p>
        )}
        <div className="grid grid-cols-2 gap-x-5 gap-y-12 md:grid-cols-3 lg:grid-cols-4">
          {list.map((c) => (
            <CandidateCard key={c.id} c={c} showVotes={cfg && cfg.showVotes} onOpen={setSel} />
          ))}
        </div>
        {cfg && cfg.rules && <p className="mx-auto mt-20 max-w-2xl text-center text-xs leading-relaxed text-ink/55">{cfg.rules}</p>}
      </section>

      {sel && cfg && <VoteSheet c={sel} cfg={cfg} onClose={() => setSel(null)} />}
    </>
  );
}
