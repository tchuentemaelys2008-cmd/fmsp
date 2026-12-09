export const API = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000').replace(/\/$/, '');
export const img = (p) => (!p ? null : p.startsWith('http') ? p : API + p);
export const fcfa = (n) =>
  `${new Intl.NumberFormat('fr-FR').format(Number(n) || 0).replace(/[\u202f\u00a0]/g, ' ')} FCFA`;

// Identifiant anonyme de l'appareil : permet de reconnaître un like même si l'IP change (4G, Wi-Fi...).
function deviceId() {
  if (typeof window === 'undefined') return null;
  try {
    let d = localStorage.getItem('fmsp_device');
    if (!d) {
      d = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : Array.from({ length: 32 }, () => Math.floor(Math.random() * 16).toString(16)).join('');
      localStorage.setItem('fmsp_device', d);
    }
    return d;
  } catch { return null; }
}

export async function api(path, { method = 'GET', body, token } = {}) {
  const res = await fetch(API + path, {
    method,
    cache: 'no-store',
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(deviceId() ? { 'X-Device-Id': deviceId() } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = null;
  try { data = await res.json(); } catch { /* pas de JSON */ }
  if (!res.ok) {
    const e = new Error((data && data.error) || `Erreur ${res.status}`);
    e.status = res.status;
    throw e;
  }
  return data;
}

// Pourcentage affiché au public (ex. « 34,5 % »)
export const pct = (n) => `${new Intl.NumberFormat('fr-FR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(Number(n) || 0)} %`;

// Likes (1 par appareil / IP et par candidat, gérés côté serveur). Les deux appels sont idempotents.
export const setLike = (id, on) => api(`/api/candidates/${id}/like`, { method: on ? 'POST' : 'DELETE' });

// Récupération côté serveur (SEO / métadonnées de partage)
export async function fetchCandidate(id) {
  try {
    const r = await fetch(`${API}/api/candidates/${encodeURIComponent(id)}`, { next: { revalidate: 60 } });
    return r.ok ? await r.json() : null;
  } catch { return null; }
}
