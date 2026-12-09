export const API = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000').replace(/\/$/, '');
export const img = (p) => (!p ? null : p.startsWith('http') ? p : API + p);
export const fcfa = (n) =>
  `${new Intl.NumberFormat('fr-FR').format(Number(n) || 0).replace(/[\u202f\u00a0]/g, ' ')} FCFA`;

export async function api(path, { method = 'GET', body, token } = {}) {
  const res = await fetch(API + path, {
    method,
    cache: 'no-store',
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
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

// Likes (1 par IP et par candidat, gérés côté serveur). Les deux appels sont idempotents.
export const setLike = (id, on) => api(`/api/candidates/${id}/like`, { method: on ? 'POST' : 'DELETE' });

// Récupération côté serveur (SEO / métadonnées de partage)
export async function fetchCandidate(id) {
  try {
    const r = await fetch(`${API}/api/candidates/${encodeURIComponent(id)}`, { next: { revalidate: 60 } });
    return r.ok ? await r.json() : null;
  } catch { return null; }
}
