'use client';
import { useCallback, useEffect, useState } from 'react';
import { api, API, img, fcfa } from '@/lib/api';
import CountdownBoxes from '@/components/CountdownBoxes';

const KEY = 'fmsp_admin_token';
const nf = (n) => new Intl.NumberFormat('fr-FR').format(Number(n) || 0).replace(/[\u202f\u00a0]/g, ' ');
const fmtDate = (d) => (d ? new Date(d).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }) : '—');
const toLocal = (iso) => {
  if (!iso) return '';
  const d = new Date(iso);
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
};

export default function AdminPage() {
  const [token, setToken] = useState(null);
  useEffect(() => { setToken(localStorage.getItem(KEY) || ''); }, []);
  const logout = useCallback(() => { localStorage.removeItem(KEY); setToken(''); }, []);
  if (token === null) return null;
  return token ? (
    <Dashboard token={token} logout={logout} />
  ) : (
    <Login onLogin={(t) => { localStorage.setItem(KEY, t); setToken(t); }} />
  );
}

/* ------------------------------- Login ------------------------------ */
function Login({ onLogin }) {
  const [f, setF] = useState({ email: '', password: '' });
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    setBusy(true); setErr('');
    try { onLogin((await api('/api/admin/login', { method: 'POST', body: f })).token); }
    catch (x) { setErr(x.message); setBusy(false); }
  }
  return (
    <div className="grid min-h-screen place-items-center bg-cream px-5">
      <form onSubmit={submit} className="w-full max-w-sm bg-white p-8">
        <img src="/logo.jpg" alt="FMSP" className="logo-blend mx-auto mb-6 h-16 w-auto" />
        <h1 className="mb-6 text-center text-3xl">Espace admin</h1>
        <label className="label">Email</label>
        <input className="input mb-4" type="email" required autoComplete="username" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
        <label className="label">Mot de passe</label>
        <input className="input mb-6" type="password" required autoComplete="current-password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
        {err && <p className="mb-4 bg-red-50 p-3 text-sm text-red-800">{err}</p>}
        <button className="btn btn-solid w-full" disabled={busy}>{busy ? '…' : 'Se connecter'}</button>
      </form>
    </div>
  );
}

/* ----------------------------- Dashboard ---------------------------- */
const NAV = [
  ['stats', 'Aperçu', 'M18 20V10M12 20V4M6 20v-6'],
  ['cands', 'Candidats', 'M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75'],
  ['pays', 'Paiements', 'M2 5h20v14H2zM2 10h20'],
  ['set', 'Réglages', 'M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6'],
];

const Svg = ({ d, className = 'h-5 w-5' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true"><path d={d} /></svg>
);

function SidebarContent({ tab, go, logout }) {
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 border-b border-ink/10 px-5 py-5">
        <img src="/logo.jpg" alt="FMSP" className="logo-blend h-10 w-auto" />
        <span className="text-xs uppercase tracking-[0.25em]">Admin</span>
      </div>
      <nav className="flex-1 space-y-1 p-3" aria-label="Pages de l'admin">
        {NAV.map(([k, l, d]) => (
          <button key={k} onClick={() => go(k)} aria-current={tab === k ? 'page' : undefined}
            className={`flex w-full items-center gap-3 px-4 py-3.5 text-left text-sm uppercase tracking-[0.16em] transition-colors duration-200 ${tab === k ? 'bg-fmsp text-white' : 'text-ink/70 hover:bg-cream'}`}>
            <Svg d={d} />{l}
          </button>
        ))}
      </nav>
      <div className="space-y-1 border-t border-ink/10 p-3 text-sm uppercase tracking-[0.16em]">
        <a href="/" className="flex items-center gap-3 px-4 py-3 text-ink/70 hover:bg-cream"><Svg d="M7 17L17 7M8 7h9v9" />Voir le site</a>
        <button onClick={logout} className="flex w-full items-center gap-3 px-4 py-3 text-left text-red-700 hover:bg-red-50"><Svg d="M9 21H5V3h4M16 17l5-5-5-5M21 12H9" />Déconnexion</button>
      </div>
    </div>
  );
}

function Dashboard({ token, logout }) {
  const [tab, setTab] = useState('stats');
  const [drawer, setDrawer] = useState(false);
  const [closing, setClosing] = useState(false);
  const call = useCallback(
    (path, opts = {}) => api(path, { ...opts, token }).catch((e) => { if (e.status === 401) logout(); throw e; }),
    [token, logout]
  );
  const title = (NAV.find((n) => n[0] === tab) || NAV[0])[1];

  const closeDrawer = useCallback(() => {
    setClosing(true);
    setTimeout(() => { setDrawer(false); setClosing(false); }, 220);
  }, []);
  const go = (k) => { setTab(k); window.scrollTo({ top: 0 }); if (drawer) closeDrawer(); };

  useEffect(() => {
    if (!drawer) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') closeDrawer(); };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => { document.body.style.overflow = ''; window.removeEventListener('keydown', onKey); };
  }, [drawer, closeDrawer]);

  return (
    <div className="min-h-screen bg-cream/60 lg:grid lg:grid-cols-[260px_minmax(0,1fr)]">
      {/* Barre latérale (ordinateur) */}
      <aside className="hidden border-r border-ink/10 bg-white lg:sticky lg:top-0 lg:block lg:h-screen">
        <SidebarContent tab={tab} go={go} logout={logout} />
      </aside>

      <div className="min-w-0">
        {/* Barre du haut (mobile) */}
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-ink/10 bg-white/95 px-4 py-3 backdrop-blur lg:hidden">
          <button onClick={() => setDrawer(true)} aria-label="Ouvrir le menu" className="grid h-11 w-11 place-items-center border border-ink/15 transition active:scale-95"><Svg d="M4 6h16M4 12h16M4 18h16" /></button>
          <h1 className="flex-1 truncate font-serif text-2xl">{title}</h1>
          <img src="/logo.jpg" alt="FMSP" className="logo-blend h-9 w-auto" />
        </header>

        <main className="mx-auto max-w-5xl px-4 py-6 pb-24 sm:px-6 lg:px-10 lg:py-10">
          <h1 className="mb-8 hidden text-4xl lg:block">{title}</h1>
          <div key={tab} className="anim-fade-up">
            {tab === 'stats' && <Stats call={call} />}
            {tab === 'cands' && <Candidates call={call} />}
            {tab === 'pays' && <Payments call={call} />}
            {tab === 'set' && <Settings call={call} />}
          </div>
        </main>
      </div>

      {/* Tiroir (mobile) */}
      {drawer && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className={`backdrop-anim absolute inset-0 bg-black/55 ${closing ? 'is-closing' : ''}`} onClick={closeDrawer} />
          <aside className={`drawer-panel absolute inset-y-0 left-0 w-[82%] max-w-[300px] bg-white shadow-2xl ${closing ? 'is-closing' : ''}`}>
            <button onClick={closeDrawer} aria-label="Fermer le menu" className="absolute right-3 top-4 z-10 grid h-9 w-9 place-items-center text-ink/60"><Svg d="M6 6l12 12M18 6L6 18" /></button>
            <SidebarContent tab={tab} go={go} logout={logout} />
          </aside>
        </div>
      )}
    </div>
  );
}

/* ------------------------------- Aperçu ----------------------------- */
function Stats({ call }) {
  const [s, setS] = useState(null);
  const [cfg, setCfg] = useState(null);
  useEffect(() => {
    call('/api/admin/stats').then(setS).catch(() => {});
    call('/api/admin/settings').then(setCfg).catch(() => {});
  }, [call]);
  if (!s) return <p>Chargement…</p>;
  const max = Math.max(1, ...s.daily.map((d) => d.amount));
  const cards = [
    ['Revenu total', fcfa(s.revenue)], ['Votes crédités', nf(s.votes)], ['Paiements réussis', nf(s.paid)],
    ['En attente', nf(s.pending)], ['Échoués / à vérifier', nf(s.failed)],
  ];
  return (
    <div className="space-y-8">
      {cfg && <VotingClock cfg={cfg} />}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {cards.map(([l, v]) => (
          <div key={l} className="bg-white p-5"><p className="text-xs uppercase tracking-[0.15em] text-ink/55">{l}</p><p className="mt-2 font-serif text-2xl">{v}</p></div>
        ))}
      </div>
      <div className="grid gap-6 md:grid-cols-2">
        <div className="bg-white p-5">
          <h3 className="mb-4 text-xl">Par opérateur</h3>
          {s.byProvider.length === 0 && <p className="text-sm text-ink/55">Aucun paiement réussi.</p>}
          {s.byProvider.map((p) => (
            <div key={p.provider} className="flex justify-between border-b border-ink/10 py-2 text-sm uppercase tracking-[0.12em]"><span>{p.provider} ({p.count})</span><span>{fcfa(p.amount)}</span></div>
          ))}
        </div>
        <div className="bg-white p-5">
          <h3 className="mb-4 text-xl">14 derniers jours</h3>
          <div className="flex h-40 items-end gap-1.5">
            {s.daily.map((d) => (
              <div key={d.day} className="flex flex-1 flex-col items-center justify-end gap-1" title={`${d.day} — ${fcfa(d.amount)} · ${d.votes} votes`}>
                <div className="w-full bg-gold" style={{ height: `${Math.max(4, (d.amount / max) * 100)}%` }} />
                <span className="text-[10px] text-ink/50">{d.day.slice(8)}</span>
              </div>
            ))}
            {s.daily.length === 0 && <p className="text-sm text-ink/55">Pas encore de données.</p>}
          </div>
        </div>
      </div>
    </div>
  );
}

function VotingClock({ cfg }) {
  const ends = cfg.voting_deadline ? Date.parse(cfg.voting_deadline) : null;
  const open = cfg.voting_open === 'true';
  const over = ends != null && ends <= Date.now();
  return (
    <div className="flex flex-col gap-4 bg-white p-5 md:flex-row md:items-center md:justify-between">
      <div>
        <p className="text-xs uppercase tracking-[0.2em] text-ink/55">Fin des votes</p>
        <p className="mt-1 font-serif text-2xl">
          {!open ? 'Votes fermés manuellement' : over ? 'Votes terminés' : ends ? fmtDate(cfg.voting_deadline) : 'Aucune date de fin définie'}
        </p>
        {!ends && open && <p className="mt-1 text-xs text-ink/55">Définissez-la dans Réglages → « Fin des votes » pour afficher le compte à rebours au public.</p>}
      </div>
      {open && ends && !over && <CountdownBoxes to={cfg.voting_deadline} />}
    </div>
  );
}

/* ------------------------------ Candidats --------------------------- */
const EMPTY = { id: null, name: '', category: 'MISS', filiere: '', number: '', bio: '', photo_id: null, photo: null, active: true };

async function resizeImage(file, max = 900) {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const cv = document.createElement('canvas');
  cv.width = Math.round(bmp.width * k);
  cv.height = Math.round(bmp.height * k);
  cv.getContext('2d').drawImage(bmp, 0, 0, cv.width, cv.height);
  return cv.toDataURL('image/jpeg', 0.85);
}

function Candidates({ call }) {
  const [list, setList] = useState([]);
  const [f, setF] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const load = useCallback(() => call('/api/admin/candidates').then(setList).catch(() => {}), [call]);
  useEffect(() => { load(); }, [load]);

  async function upload(e) {
    const file = e.target.files[0];
    if (!file) return;
    setBusy(true); setMsg('');
    try {
      const r = await call('/api/admin/images', { method: 'POST', body: { dataUrl: await resizeImage(file) } });
      setF((o) => ({ ...o, photo_id: r.id, photo: r.url }));
    } catch (x) { setMsg(x.message); }
    setBusy(false);
  }
  async function save(e) {
    e.preventDefault();
    setBusy(true); setMsg('');
    try {
      await call(f.id ? `/api/admin/candidates/${f.id}` : '/api/admin/candidates', { method: f.id ? 'PUT' : 'POST', body: f });
      setF(EMPTY); await load();
    } catch (x) { setMsg(x.message); }
    setBusy(false);
  }
  async function adjust(c) {
    const v = window.prompt(`Ajouter (ou retirer avec un −) des votes pour ${c.name} :`, '10');
    if (!v) return;
    const note = window.prompt('Motif (optionnel) :', 'Votes en espèces') || '';
    try { await call(`/api/admin/candidates/${c.id}/adjust`, { method: 'POST', body: { delta: v, note } }); load(); } catch (x) { window.alert(x.message); }
  }
  async function remove(c) {
    if (!window.confirm(`Supprimer ${c.name} ? Préférez « inactif » pour conserver l'historique.`)) return;
    await call(`/api/admin/candidates/${c.id}`, { method: 'DELETE' }); load();
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[380px_1fr]">
      <form onSubmit={save} className="h-fit space-y-4 bg-white p-5">
        <h3 className="text-2xl">{f.id ? 'Modifier' : 'Ajouter'} un candidat</h3>
        <div className="flex items-center gap-4">
          <div className="h-28 w-20 shrink-0 overflow-hidden bg-cream">{f.photo && <img src={img(f.photo)} alt="" className="h-full w-full object-cover" />}</div>
          <label className="btn btn-line cursor-pointer !px-4 !py-3 !text-xs">Photo<input type="file" accept="image/*" hidden onChange={upload} /></label>
        </div>
        <input className="input" placeholder="Nom complet *" required value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
        <div className="grid grid-cols-2 gap-3">
          <select className="input" value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}><option value="MISS">Miss</option><option value="MASTER">Master</option></select>
          <input className="input" type="number" placeholder="N°" value={f.number ?? ''} onChange={(e) => setF({ ...f, number: e.target.value })} />
        </div>
        <input className="input" placeholder="Filière / niveau (ex. Médecine 3)" value={f.filiere} onChange={(e) => setF({ ...f, filiere: e.target.value })} />
        <textarea className="input" rows={4} placeholder="Présentation (optionnel)" value={f.bio} onChange={(e) => setF({ ...f, bio: e.target.value })} />
        <label className="flex items-center gap-3 text-sm"><input type="checkbox" className="accent-[#1E4D2B]" checked={f.active} onChange={(e) => setF({ ...f, active: e.target.checked })} /> Visible sur le site</label>
        {msg && <p className="bg-red-50 p-3 text-sm text-red-800">{msg}</p>}
        <div className="flex gap-3">
          <button className="btn btn-solid flex-1 !px-4" disabled={busy}>{busy ? '…' : 'Enregistrer'}</button>
          {f.id && <button type="button" className="btn btn-line !px-4" onClick={() => setF(EMPTY)}>Annuler</button>}
        </div>
      </form>

      <div className="space-y-2">
        {list.map((c) => (
          <div key={c.id} className={`flex flex-wrap items-center gap-x-4 gap-y-3 bg-white p-3 ${c.active ? '' : 'opacity-50'}`}>
            <div className="h-16 w-12 shrink-0 overflow-hidden bg-cream">{c.photo && <img src={img(c.photo)} alt="" className="h-full w-full object-cover" />}</div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm uppercase tracking-[0.14em]">{c.number != null ? `N°${c.number} · ` : ''}{c.name}</p>
              <p className="text-xs text-ink/55">{c.category} · {c.filiere || '—'} · <strong>{nf(c.votes)} votes</strong> · ♥ {nf(c.likes)}</p>
            </div>
            <div className="flex w-full flex-wrap gap-x-5 gap-y-2 border-t border-ink/10 pt-3 text-xs uppercase tracking-[0.12em] sm:w-auto sm:justify-end sm:border-0 sm:pt-0">
              <button className="border-b border-ink" onClick={() => adjust(c)}>± votes</button>
              <button className="border-b border-ink" onClick={() => { setF({ ...c, number: c.number ?? '' }); window.scrollTo({ top: 0, behavior: 'smooth' }); }}>Modifier</button>
              <button className="border-b border-red-700 text-red-700" onClick={() => remove(c)}>Suppr.</button>
            </div>
          </div>
        ))}
        {list.length === 0 && <p className="bg-white p-8 text-center text-sm text-ink/55">Aucun candidat. Ajoutez le premier avec le formulaire.</p>}
      </div>
    </div>
  );
}

/* ------------------------------ Paiements --------------------------- */
const TONE = { SUCCESS: 'bg-green-100 text-green-900', PENDING: 'bg-amber-100 text-amber-900', FAILED: 'bg-red-100 text-red-900', REVIEW: 'bg-purple-100 text-purple-900' };

function Payments({ call }) {
  const [rows, setRows] = useState([]);
  const [status, setStatus] = useState('');
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(false);
  const load = useCallback(() => {
    setLoading(true);
    const qs = new URLSearchParams({ ...(status ? { status } : {}), ...(q ? { q } : {}) }).toString();
    return call(`/api/admin/payments?${qs}`).then(setRows).catch(() => {}).finally(() => setLoading(false));
  }, [call, status, q]);
  useEffect(() => { const t = setTimeout(load, 250); return () => clearTimeout(t); }, [load]);

  async function act(p, what) {
    if (what === 'force' && !window.confirm(`Créditer ${p.votes} vote(s) sans confirmation de l'opérateur ?`)) return;
    try { await call(`/api/admin/payments/${p.id}/${what}`, { method: 'POST' }); load(); } catch (x) { window.alert(x.message); }
  }
  function exportCsv() {
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const head = ['Date', 'Référence', 'Opérateur', 'Candidat', 'Votes', 'Montant', 'Statut', 'Nom', 'Téléphone', 'Email'];
    const lines = rows.map((p) => [fmtDate(p.created_at), p.reference, p.provider, p.candidate, p.votes, p.amount, p.status, p.voter_name, p.voter_phone, p.voter_email].map(esc).join(','));
    const url = URL.createObjectURL(new Blob(['\ufeff' + [head.map(esc).join(','), ...lines].join('\n')], { type: 'text/csv;charset=utf-8' }));
    Object.assign(document.createElement('a'), { href: url, download: `paiements-fmsp-${Date.now()}.csv` }).click();
    URL.revokeObjectURL(url);
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap gap-3">
        <select className="input !w-full sm:!w-auto" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">Tous les statuts</option><option value="SUCCESS">Réussis</option><option value="PENDING">En attente</option><option value="FAILED">Échoués</option><option value="REVIEW">À vérifier</option>
        </select>
        <input className="input !w-full sm:!w-auto sm:flex-1" placeholder="Rechercher (réf., nom, tél., candidat)" value={q} onChange={(e) => setQ(e.target.value)} />
        <button className="btn btn-line !px-4 !py-3 !text-xs" onClick={load}>{loading ? '…' : 'Actualiser'}</button>
        <button className="btn btn-line !px-4 !py-3 !text-xs" onClick={exportCsv}>Export CSV</button>
      </div>
      <div className="space-y-3 md:hidden">
        {rows.map((p) => (
          <div key={p.id} className="bg-white p-4 text-sm">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate font-medium">{p.candidate || '—'}</p>
                <p className="font-mono text-[11px] text-ink/55">{p.reference}</p>
              </div>
              <span className={`shrink-0 px-2 py-1 text-xs ${TONE[p.status] || ''}`}>{p.status}</span>
            </div>
            <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
              <div><p className="text-ink/50">Votes</p><p className="mt-0.5 text-sm">{p.votes}</p></div>
              <div><p className="text-ink/50">Montant</p><p className="mt-0.5 text-sm">{fcfa(p.amount)}</p></div>
              <div><p className="text-ink/50">Opérateur</p><p className="mt-0.5 text-sm uppercase">{p.provider}</p></div>
            </div>
            <p className="mt-3 text-xs text-ink/55">{fmtDate(p.created_at)}{p.voter_name || p.voter_phone ? ` · ${p.voter_name} ${p.voter_phone}` : ''}</p>
            {p.note && <p className="mt-1 text-xs text-ink/55">{p.note}</p>}
            {p.status !== 'SUCCESS' && p.provider !== 'MANUAL' && (
              <div className="mt-3 flex gap-5 border-t border-ink/10 pt-3 text-xs uppercase tracking-[0.1em]">
                <button className="border-b border-ink" onClick={() => act(p, 'recheck')}>Revérifier</button>
                <button className="border-b border-ink" onClick={() => act(p, 'force')}>Valider</button>
              </div>
            )}
          </div>
        ))}
        {rows.length === 0 && <p className="bg-white p-10 text-center text-sm text-ink/55">Aucun paiement.</p>}
      </div>
      <div className="hidden overflow-x-auto bg-white md:block">
        <table className="w-full min-w-[820px] text-left text-sm">
          <thead className="border-b border-ink/10 text-xs uppercase tracking-[0.12em] text-ink/55">
            <tr>{['Date', 'Référence', 'Candidat', 'Votes', 'Montant', 'Opérateur', 'Statut', ''].map((h) => <th key={h} className="p-3 font-medium">{h}</th>)}</tr>
          </thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.id} className="border-b border-ink/5 align-top">
                <td className="whitespace-nowrap p-3">{fmtDate(p.created_at)}</td>
                <td className="p-3 font-mono text-xs">{p.reference}{p.voter_name && <div className="font-sans text-ink/55">{p.voter_name} {p.voter_phone}</div>}</td>
                <td className="p-3">{p.candidate || '—'}</td>
                <td className="p-3">{p.votes}</td>
                <td className="whitespace-nowrap p-3">{fcfa(p.amount)}</td>
                <td className="p-3 text-xs uppercase">{p.provider}</td>
                <td className="p-3"><span className={`px-2 py-1 text-xs ${TONE[p.status] || ''}`}>{p.status}</span>{p.note && <div className="mt-1 max-w-[200px] text-xs text-ink/55">{p.note}</div>}</td>
                <td className="whitespace-nowrap p-3 text-xs uppercase tracking-[0.1em]">
                  {p.status !== 'SUCCESS' && p.provider !== 'MANUAL' && (
                    <><button className="mr-3 border-b border-ink" onClick={() => act(p, 'recheck')}>Revérifier</button><button className="border-b border-ink" onClick={() => act(p, 'force')}>Valider</button></>
                  )}
                </td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={8} className="p-10 text-center text-ink/55">Aucun paiement.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ------------------------------ Réglages ---------------------------- */
function Settings({ call }) {
  const [f, setF] = useState(null);
  const [msg, setMsg] = useState('');
  useEffect(() => {
    call('/api/admin/settings').then((s) => setF({
      ...s, voting_open: s.voting_open === 'true', show_votes: s.show_votes === 'true',
      deadline: toLocal(s.voting_deadline), providers: s.providers_enabled.split(',').filter(Boolean),
    })).catch(() => {});
  }, [call]);
  if (!f) return <p>Chargement…</p>;
  const toggleProv = (id) => setF({ ...f, providers: f.providers.includes(id) ? f.providers.filter((x) => x !== id) : [...f.providers, id] });

  async function save(e) {
    e.preventDefault(); setMsg('');
    try {
      await call('/api/admin/settings', { method: 'PUT', body: {
        event_title: f.event_title, event_season: f.event_season, vote_price: f.vote_price, voting_open: f.voting_open,
        show_votes: f.show_votes, voting_deadline: f.deadline ? new Date(f.deadline).toISOString() : '',
        providers_enabled: f.providers.join(','), contact_whatsapp: f.contact_whatsapp, rules: f.rules,
      } });
      setMsg('✓ Réglages enregistrés');
    } catch (x) { setMsg(x.message); }
  }
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
      <form onSubmit={save} className="space-y-5 bg-white p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="label">Prix d'un vote (FCFA)</label><input className="input" type="number" min="100" step="50" value={f.vote_price} onChange={set('vote_price')} /></div>
          <div><label className="label">Fin des votes (optionnel)</label><input className="input" type="datetime-local" value={f.deadline} onChange={set('deadline')} /></div>
        </div>
        <label className="flex items-center gap-3 text-sm"><input type="checkbox" className="accent-[#1E4D2B]" checked={f.voting_open} onChange={(e) => setF({ ...f, voting_open: e.target.checked })} /> Votes ouverts</label>
        <label className="flex items-center gap-3 text-sm"><input type="checkbox" className="accent-[#1E4D2B]" checked={f.show_votes} onChange={(e) => setF({ ...f, show_votes: e.target.checked })} /> Afficher les votes et le classement au public</label>
        <div>
          <span className="label">Moyens de paiement proposés</span>
          <div className="flex gap-6 text-sm">
            {['fapshi', 'geniuspay'].map((id) => (
              <label key={id} className="flex items-center gap-2"><input type="checkbox" className="accent-[#1E4D2B]" checked={f.providers.includes(id)} onChange={() => toggleProv(id)} /> {id === 'fapshi' ? 'Fapshi' : 'GeniusPay'}</label>
            ))}
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div><label className="label">Titre</label><input className="input" value={f.event_title} onChange={set('event_title')} /></div>
          <div><label className="label">Édition</label><input className="input" value={f.event_season} onChange={set('event_season')} /></div>
        </div>
        <div><label className="label">Règlement affiché sous les candidats</label><textarea className="input" rows={3} value={f.rules} onChange={set('rules')} /></div>
        <div className="flex items-center gap-4"><button className="btn btn-solid">Enregistrer</button>{msg && <span className="text-sm">{msg}</span>}</div>
      </form>

      <div className="h-fit space-y-4 bg-white p-6 text-sm">
        <h3 className="text-xl">URLs de webhook</h3>
        <p className="text-ink/65">À coller dans les tableaux de bord des opérateurs :</p>
        <div><p className="label">Fapshi</p><code className="block break-all bg-cream p-3 text-xs">{API}/api/webhooks/fapshi</code></div>
        <div><p className="label">GeniusPay</p><code className="block break-all bg-cream p-3 text-xs">{API}/api/webhooks/geniuspay</code></div>
      </div>
    </div>
  );
}
