'use client';
import { useEffect, useState } from 'react';
import { api, img, fcfa } from '@/lib/api';

const PRESETS = [1, 5, 10, 20, 50, 100];

export default function VoteSheet({ c, cfg, onClose }) {
  const [votes, setVotes] = useState(5);
  const [provider, setProvider] = useState('');
  const [f, setF] = useState({ name: '', email: '', phone: '' });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [copied, setCopied] = useState(false);
  const [closing, setClosing] = useState(false);

  const amount = votes * cfg.votePrice;
  const usable = cfg.providers.filter((p) => amount >= p.min);

  useEffect(() => {
    document.body.style.overflow = 'hidden';
    try { const v = JSON.parse(localStorage.getItem('fmsp_voter') || '{}'); setF((o) => ({ ...o, ...v })); } catch {}
    return () => { document.body.style.overflow = ''; };
  }, []);
  useEffect(() => {
    if (!usable.find((p) => p.id === provider)) setProvider(usable[0] ? usable[0].id : '');
  }, [amount]); // eslint-disable-line react-hooks/exhaustive-deps

  // Fermeture animee (la fiche glisse vers le bas avant d'etre retiree) + touche Echap
  const close = () => {
    if (closing) return;
    setClosing(true);
    setTimeout(onClose, 230);
  };
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }); // eslint-disable-line react-hooks/exhaustive-deps

  const setVotesSafe = (v) => setVotes(Math.max(1, Math.min(10000, parseInt(v, 10) || 1)));

  async function submit(e) {
    e.preventDefault();
    setErr('');
    setBusy(true);
    try {
      try { localStorage.setItem('fmsp_voter', JSON.stringify(f)); } catch {}
      const r = await api('/api/payments', { method: 'POST', body: { candidateId: c.id, votes, provider, ...f } });
      window.location.href = r.url;
    } catch (e2) {
      setErr(e2.message);
      setBusy(false);
    }
  }

  async function share() {
    const url = `${location.origin}/candidat/${c.id}`;
    const data = { title: `Vote pour ${c.name}`, text: `Soutiens ${c.name} au Parrainage Miss/Master FMSP 2026-2027`, url };
    try {
      if (navigator.share) await navigator.share(data);
      else { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000); }
    } catch {}
  }

  return (
    <div className="fixed inset-0 z-50">
      <div className={`backdrop-anim absolute inset-0 bg-black/55 backdrop-blur-[2px] ${closing ? 'is-closing' : ''}`} onClick={close} />
      <div className={`sheet-panel ${closing ? 'is-closing' : ''} absolute inset-x-0 bottom-0 max-h-[92vh] overflow-y-auto rounded-t-3xl bg-white md:inset-x-auto md:bottom-auto md:left-1/2 md:top-1/2 md:w-[560px] md:-translate-x-1/2 md:-translate-y-1/2 md:rounded-none`}>
        <button onClick={close} aria-label="Fermer" className="absolute right-4 top-4 z-10 grid h-10 w-10 place-items-center rounded-full bg-white text-xl shadow transition duration-300 hover:rotate-90 hover:bg-ink hover:text-white">×</button>

        <div className="anim-fade-up flex gap-5 p-5 pr-16" style={{ animationDelay: '.12s' }}>
          <div className="anim-pop h-32 w-24 shrink-0 overflow-hidden bg-cream" style={{ animationDelay: '.18s' }}>
            {c.photo ? <img src={img(c.photo)} alt={c.name} className="h-full w-full object-cover" /> : <div className="grid h-full place-items-center font-serif text-4xl text-fmsp/30">{c.name.charAt(0)}</div>}
          </div>
          <div className="min-w-0">
            <p className="text-xs uppercase tracking-[0.2em] text-gold">{c.category === 'MISS' ? 'Miss' : 'Master'} FMSP{c.number != null ? ` · N°${c.number}` : ''}</p>
            <h2 className="mt-1 text-2xl leading-tight">{c.name}</h2>
            {c.filiere && <p className="mt-1 text-xs uppercase tracking-[0.15em] text-ink/55">{c.filiere}</p>}
            <button onClick={share} className="mt-3 border-b border-ink text-xs uppercase tracking-[0.2em]">{copied ? 'Lien copié ✓' : 'Partager'}</button>
          </div>
        </div>
        {c.bio && <p className="anim-fade-up px-5 pb-2 text-sm leading-relaxed text-ink/75" style={{ animationDelay: '.25s' }}>{c.bio}</p>}

        {!cfg.votingOpen ? (
          <p className="m-5 bg-cream p-5 text-center text-sm uppercase tracking-[0.15em]">Les votes sont fermés.</p>
        ) : (
          <form onSubmit={submit} className="space-y-6 p-5">
            <div className="anim-fade-up" style={{ animationDelay: '.3s' }}>
              <span className="label">Nombre de votes</span>
              <div className="grid grid-cols-3 gap-2">
                {PRESETS.map((n) => (
                  <button type="button" key={n} onClick={() => setVotes(n)} className={`border px-2 py-3 text-sm transition duration-200 hover:-translate-y-0.5 hover:border-ink active:scale-95 ${votes === n ? 'scale-[1.04] border-ink bg-ink text-white shadow-lg' : 'border-ink/30'}`}>{n}</button>
                ))}
              </div>
              <input type="number" min="1" max="10000" value={votes} onChange={(e) => setVotesSafe(e.target.value)} className="input mt-3" aria-label="Nombre de votes personnalisé" />
            </div>

            <div className="anim-fade-up" style={{ animationDelay: '.38s' }}>
              <span className="label">Moyen de paiement</span>
              {cfg.providers.length === 0 && <p className="text-sm text-red-700">Aucun moyen de paiement disponible pour le moment.</p>}
              <div className="space-y-2">
                {cfg.providers.map((p) => {
                  const ok = amount >= p.min;
                  return (
                    <label key={p.id} className={`flex cursor-pointer items-center justify-between border p-4 text-sm transition duration-200 ${provider === p.id ? 'border-ink bg-cream' : 'border-ink/25 hover:border-ink/60'} ${ok ? '' : 'cursor-not-allowed opacity-40'}`}>
                      <span className="flex items-center gap-3">
                        <input type="radio" name="provider" disabled={!ok} checked={provider === p.id} onChange={() => setProvider(p.id)} className="accent-[#1E4D2B]" />
                        {p.label}
                      </span>
                      {!ok && <span className="text-xs">min. {fcfa(p.min)}</span>}
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="anim-fade-up grid gap-3" style={{ animationDelay: '.46s' }}>
              <input className="input" placeholder="Votre nom (optionnel)" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} maxLength={80} />
              <input className="input" type="email" placeholder="Email (optionnel)" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
              <input className="input" type="tel" placeholder="Téléphone, ex. +237 6XX XX XX XX (optionnel)" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} />
            </div>

            {err && <p key={err} className="anim-shake bg-red-50 p-3 text-sm text-red-800">{err}</p>}
            <button className="btn btn-solid w-full" disabled={busy || !provider}>
              {busy ? 'Redirection…' : <span key={amount} className="anim-pop inline-block">Voter · {fcfa(amount)}</span>}
            </button>
            <p className="text-center text-xs text-ink/55">1 vote = {fcfa(cfg.votePrice)} · Les votes sont crédités après confirmation du paiement.</p>
          </form>
        )}
      </div>
    </div>
  );
}
