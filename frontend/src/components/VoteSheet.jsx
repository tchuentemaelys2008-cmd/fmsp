'use client';
import { useEffect, useState } from 'react';
import { api, img, fcfa } from '@/lib/api';

const PRESET_AMOUNTS = [100, 500, 1000, 2000, 5000, 10000];
const MAX_AMOUNT = 1_000_000;

// Même règle que le serveur (qui recalcule toujours lui-même) : on décompose le montant en packs.
const votesFor = (amount, packs) => {
  let left = amount;
  let v = 0;
  for (const p of [...packs].sort((a, b) => b.amount - a.amount)) {
    const k = Math.floor(left / p.amount);
    if (k > 0) { v += k * p.votes; left -= k * p.amount; }
  }
  return v;
};

export default function VoteSheet({ c, cfg, onClose }) {
  const [packAmount, setPackAmount] = useState(1000);
  const [custom, setCustom] = useState('');
  const [provider, setProvider] = useState('');
  const [f, setF] = useState({ name: '', email: '', phone: '' });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [copied, setCopied] = useState(false);
  const [closing, setClosing] = useState(false);

  const step = cfg.packStep || 100;
  const packs = cfg.packs || [{ amount: 100, votes: 1 }];
  const amount = custom !== '' ? parseInt(custom, 10) || 0 : packAmount;
  const valid = amount >= step && amount % step === 0 && amount <= MAX_AMOUNT;
  const votes = valid ? votesFor(amount, packs) : 0;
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

  async function submit(e) {
    e.preventDefault();
    setErr('');
    setBusy(true);
    try {
      try { localStorage.setItem('fmsp_voter', JSON.stringify(f)); } catch {}
      const r = await api('/api/payments', { method: 'POST', body: { candidateId: c.id, amount, provider, ...f } });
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
      <div className={`sheet-panel ${closing ? 'is-closing' : ''} absolute inset-x-0 bottom-0 max-h-[92vh] overflow-y-auto rounded-t-3xl bg-surface md:inset-x-auto md:bottom-auto md:left-1/2 md:top-1/2 md:w-[560px] md:-translate-x-1/2 md:-translate-y-1/2 md:rounded-none`}>
        <button onClick={close} aria-label="Fermer" className="absolute right-4 top-4 z-10 grid h-10 w-10 place-items-center rounded-full bg-surface text-xl shadow transition duration-300 hover:rotate-90 hover:bg-ink hover:text-on-ink">×</button>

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
              <span className="label">Choisissez votre pack</span>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {PRESET_AMOUNTS.map((a) => {
                  const v = votesFor(a, packs);
                  const bonus = v - a / step;
                  const on = custom === '' && packAmount === a;
                  return (
                    <button type="button" key={a} onClick={() => { setPackAmount(a); setCustom(''); }}
                      className={`relative border px-2 py-3 text-center transition duration-200 hover:-translate-y-0.5 hover:border-ink active:scale-95 ${on ? 'scale-[1.03] border-ink bg-ink text-on-ink shadow-lg' : 'border-ink/30'}`}>
                      <span className="block font-serif text-2xl leading-none">{v}</span>
                      <span className="mt-1 block text-[10px] uppercase tracking-[0.18em] opacity-70">{v > 1 ? 'votes' : 'vote'}</span>
                      <span className="mt-2 block text-xs font-medium">{fcfa(a)}</span>
                      {bonus > 0 && <span className="absolute -right-1.5 -top-2 rounded-full bg-gold px-2 py-0.5 text-[10px] font-medium text-[#111]">+{bonus} offerts</span>}
                    </button>
                  );
                })}
              </div>
              <label className="label mt-4" htmlFor="custom-amount">Ou un autre montant (FCFA)</label>
              <input id="custom-amount" type="number" inputMode="numeric" min={step} step={step} max={MAX_AMOUNT} value={custom} onChange={(e) => setCustom(e.target.value)} placeholder={`Multiple de ${step}, ex. 3 000`} className="input" />
              {custom !== '' && !valid && <p className="mt-2 text-xs text-red-700">Entrez un montant multiple de {step} FCFA (jusqu'à {fcfa(MAX_AMOUNT)}).</p>}
              {valid && <p className="mt-3 text-center text-sm">Vous offrez <strong className="font-medium text-fmsp">{votes} vote{votes > 1 ? 's' : ''}</strong> à {c.name.split(' ')[0]} pour {fcfa(amount)}</p>}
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
                        <input type="radio" name="provider" disabled={!ok} checked={provider === p.id} onChange={() => setProvider(p.id)} className="accent-[#9E1220]" />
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
            <button className="btn btn-solid w-full" disabled={busy || !provider || !valid}>
              {busy ? 'Redirection…' : <span key={amount} className="anim-pop inline-block">Voter · {valid ? fcfa(amount) : '—'}</span>}
            </button>
            <p className="text-center text-xs text-ink/55">Packs dès {fcfa(cfg.votePrice)} · Les votes sont crédités après confirmation du paiement.</p>
          </form>
        )}
      </div>
    </div>
  );
}
