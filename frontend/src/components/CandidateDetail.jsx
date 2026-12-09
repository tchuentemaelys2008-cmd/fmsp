'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api, img, fcfa } from '@/lib/api';
import VoteSheet from '@/components/VoteSheet';
import LikeButton from '@/components/LikeButton';
import CountUp from '@/components/CountUp';
import CountdownBoxes from '@/components/CountdownBoxes';
import Reveal from '@/components/Reveal';

export default function CandidateDetail({ initial }) {
  const [c, setC] = useState(initial);
  const [cfg, setCfg] = useState(null);
  const [others, setOthers] = useState([]);
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  // Données fraîches (votes, likes, et « j'ai déjà liké » qui dépend de l'IP du visiteur)
  useEffect(() => {
    let alive = true;
    Promise.all([api(`/api/candidates/${initial.id}`), api('/api/config'), api(`/api/candidates?category=${initial.category}`)])
      .then(([fresh, conf, list]) => {
        if (!alive) return;
        setC(fresh);
        setCfg(conf);
        setOthers(list.filter((x) => x.id !== initial.id));
      })
      .catch(() => {});
    return () => { alive = false; };
  }, [initial.id, initial.category]);

  async function share() {
    const url = `${location.origin}/candidat/${c.id}`;
    const data = { title: `Vote pour ${c.name}`, text: `Soutiens ${c.name} au Parrainage Miss/Master FMSP 2026-2027`, url };
    try {
      if (navigator.share) await navigator.share(data);
      else { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000); }
    } catch { /* partage annulé */ }
  }

  const kind = c.category === 'MISS' ? 'Miss' : 'Master';
  const canVote = cfg && cfg.votingOpen;

  return (
    <div className="mx-auto max-w-5xl px-5 pb-36 pt-6 md:pt-10">
      <Link href="/#candidats" className="group inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.2em] transition-colors hover:text-fmsp">
        <span aria-hidden className="inline-block transition-transform duration-300 group-hover:-translate-x-1">←</span> Tous les candidats
      </Link>

      <div className="mt-6 grid gap-8 md:grid-cols-[minmax(0,380px)_1fr] md:gap-14">
        <div className="md:sticky md:top-24 md:self-start">
          <div className="anim-pop relative aspect-[3/4] overflow-hidden bg-cream shadow-[0_30px_60px_-30px_rgba(0,0,0,.5)]">
            {c.photo ? (
              <img src={img(c.photo)} alt={c.name} fetchPriority="high" className="photo-enter h-full w-full object-cover" />
            ) : (
              <div className="grid h-full place-items-center font-serif text-9xl text-fmsp/25">{c.name.charAt(0)}</div>
            )}
            {c.number != null && <span className="absolute left-4 top-4 bg-surface px-3 py-1.5 text-xs tracking-[0.2em]">N°{c.number}</span>}
          </div>
        </div>

        <div className="min-w-0">
          <p className="anim-fade-up text-xs uppercase tracking-[0.3em] text-gold" style={{ animationDelay: '.1s' }}>{kind} FMSP 2026-2027</p>
          <h1 className="anim-fade-up mt-3 text-5xl leading-[1.05] md:text-6xl" style={{ animationDelay: '.18s' }}>{c.name}</h1>
          {c.filiere && <p className="anim-fade-up mt-3 text-sm uppercase tracking-[0.18em] text-ink/60" style={{ animationDelay: '.26s' }}>{c.filiere}</p>}

          <div className="anim-fade-up mt-8 flex flex-wrap items-center gap-3" style={{ animationDelay: '.34s' }}>
            <LikeButton id={c.id} likes={c.likes} liked={c.liked} big className="border border-ink/10" />
            <button onClick={share} className="btn btn-line !min-h-0 !rounded-full !px-6 !py-3 !text-xs">{copied ? 'Lien copié ✓' : 'Partager'}</button>
          </div>

          {c.percent != null && (
            <div className="anim-fade-up mt-8 border-y border-ink/10 py-5" style={{ animationDelay: '.42s' }}>
              <p className="font-serif text-5xl tabular-nums text-fmsp"><CountUp value={c.percent} decimals={1} /> %</p>
              <p className="mt-1 text-xs uppercase tracking-[0.2em] text-ink/55">des votes {kind === 'Miss' ? 'des Miss' : 'des Master'}</p>
              <div className="mt-3 h-1.5 bg-ink/10"><div className="bar-fill h-full bg-gold" style={{ '--w': `${Math.min(100, c.percent)}%` }} /></div>
            </div>
          )}

          {c.bio && <p className="anim-fade-up mt-8 max-w-prose whitespace-pre-line text-base leading-relaxed text-ink/80" style={{ animationDelay: '.5s' }}>{c.bio}</p>}

          {cfg && cfg.votingOpen && cfg.deadline && (
            <Reveal className="mt-10 bg-cream p-5">
              <p className="mb-3 text-xs uppercase tracking-[0.2em] text-ink/60">Fin des votes dans</p>
              <CountdownBoxes to={cfg.deadline} onEnd={() => setCfg((o) => ({ ...o, votingOpen: false }))} />
            </Reveal>
          )}
        </div>
      </div>

      {others.length > 0 && (
        <Reveal className="mt-16">
          <div className="mb-5 flex items-end justify-between gap-4">
            <h2 className="text-3xl">Les autres {kind === 'Miss' ? 'Miss' : 'Master'}</h2>
            <Link href="/#candidats" className="see-all shrink-0">Tout voir <span aria-hidden>→</span></Link>
          </div>
          <div className="hide-scrollbar -mx-5 flex gap-4 overflow-x-auto px-5 pb-2">
            {others.map((o) => (
              <Link key={o.id} href={`/candidat/${o.id}`} className="group w-32 shrink-0 md:w-40">
                <div className="aspect-[3/4] overflow-hidden bg-cream">
                  {o.photo ? (
                    <img src={img(o.photo)} alt={o.name} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-110" />
                  ) : (
                    <div className="grid h-full place-items-center font-serif text-5xl text-fmsp/25">{o.name.charAt(0)}</div>
                  )}
                </div>
                <p className="mt-2 truncate text-xs uppercase tracking-[0.14em] transition-colors group-hover:text-fmsp">{o.name}</p>
              </Link>
            ))}
          </div>
        </Reveal>
      )}

      {/* Barre « Voter » toujours visible en bas */}
      <div className="vote-bar fixed inset-x-0 bottom-0 z-40 border-t border-ink/10 bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center gap-4 px-5 py-3">
          <div className="hidden min-w-0 flex-1 sm:block">
            <p className="truncate text-sm uppercase tracking-[0.16em]">{c.name}</p>
            <p className="text-xs text-ink/55">{cfg ? (canVote ? `Packs dès ${fcfa(cfg.votePrice)}` : 'Votes fermés') : ' '}</p>
          </div>
          <button className="btn btn-solid w-full sm:w-auto sm:min-w-[260px]" disabled={!cfg || !canVote} onClick={() => setOpen(true)}>
            {!cfg ? '…' : canVote ? `Voter pour ${c.name.split(' ')[0]}` : 'Votes fermés'}
          </button>
        </div>
      </div>

      {open && cfg && <VoteSheet c={c} cfg={cfg} onClose={() => setOpen(false)} />}
    </div>
  );
}
