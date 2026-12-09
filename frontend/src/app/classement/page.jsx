'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api, img } from '@/lib/api';

const nf = (n) => new Intl.NumberFormat('fr-FR').format(n).replace(/[\u202f\u00a0]/g, ' ');

export default function Classement() {
  const [cfg, setCfg] = useState(null);
  const [cands, setCands] = useState(null);
  const [tab, setTab] = useState('MISS');
  const [err, setErr] = useState('');

  useEffect(() => {
    Promise.all([api('/api/config'), api('/api/candidates')])
      .then(([c, l]) => { setCfg(c); setCands(l); })
      .catch(() => setErr('Impossible de charger le classement.'));
  }, []);

  const list = (cands || []).filter((c) => c.category === tab);
  const max = Math.max(1, ...list.map((c) => c.votes || 0));

  return (
    <div className="mx-auto max-w-3xl px-5 pb-10 pt-14">
      <h1 className="text-5xl md:text-6xl">Classement</h1>
      <div className="my-8 flex gap-3">
        {['MISS', 'MASTER'].map((k) => (
          <button key={k} onClick={() => setTab(k)} className={`btn flex-1 ${tab === k ? 'btn-solid' : 'btn-line'}`}>{k === 'MISS' ? 'Miss' : 'Master'}</button>
        ))}
      </div>

      {err && <p className="bg-red-50 p-4 text-sm text-red-800">{err}</p>}
      {cfg && !cfg.showVotes && (
        <p className="bg-cream p-6 text-center text-sm uppercase tracking-[0.15em]">Le classement est masqué par l'organisation jusqu'à la clôture.</p>
      )}
      {cfg && cfg.showVotes && (
        <ol className="divide-y divide-ink/10">
          {list.map((c, i) => (
            <li key={c.id} className="flex items-center gap-4 py-4">
              <span className="w-10 text-center font-serif text-3xl text-fmsp">{i + 1}</span>
              <div className="h-16 w-12 shrink-0 overflow-hidden bg-cream">
                {c.photo && <img src={img(c.photo)} alt={c.name} className="h-full w-full object-cover" />}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm uppercase tracking-[0.16em]">{c.name}</p>
                <div className="mt-2 h-1.5 bg-cream"><div className="h-full bg-gold" style={{ width: `${((c.votes || 0) / max) * 100}%` }} /></div>
              </div>
              <span className="w-24 text-right text-lg tabular-nums">{nf(c.votes || 0)}</span>
            </li>
          ))}
          {cands && list.length === 0 && <li className="py-12 text-center text-sm uppercase tracking-[0.2em] text-ink/50">Aucun candidat pour l'instant.</li>}
        </ol>
      )}
      <div className="mt-10 text-center"><Link href="/#candidats" className="btn btn-solid">Voter</Link></div>
    </div>
  );
}
