// URL publique du site (sert aux liens de partage / SEO). Sur Vercel elle est détectée automatiquement ;
// sinon définissez NEXT_PUBLIC_SITE_URL (ex. https://mon-domaine.com).
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`) ||
  (process.env.VERCEL_URL && `https://${process.env.VERCEL_URL}`) ||
  'http://localhost:3000'
).replace(/\/$/, '');

export const SITE_NAME = 'Parrainage Miss/Master FMSP 2026-2027';
export const AUTHOR = { name: 'Chris Xhris Dior', url: 'https://xhrisfolio.vercel.app' };
