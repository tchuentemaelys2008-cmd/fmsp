import { API } from '@/lib/api';
import { SITE_URL } from '@/lib/site';

export const revalidate = 600;

export default async function sitemap() {
  const now = new Date();
  const pages = [
    { url: `${SITE_URL}/`, lastModified: now, changeFrequency: 'daily', priority: 1 },
    { url: `${SITE_URL}/classement`, lastModified: now, changeFrequency: 'hourly', priority: 0.7 },
  ];
  try {
    const r = await fetch(`${API}/api/candidates`, { next: { revalidate: 600 } });
    const list = r.ok ? await r.json() : [];
    return [...pages, ...list.map((c) => ({ url: `${SITE_URL}/candidat/${c.id}`, lastModified: now, changeFrequency: 'daily', priority: 0.8 }))];
  } catch { return pages; }
}
