import { notFound } from 'next/navigation';
import { fetchCandidate, img } from '@/lib/api';
import { SITE_URL, SITE_NAME } from '@/lib/site';
import CandidateDetail from '@/components/CandidateDetail';

const label = (c) => (c.category === 'MISS' ? 'Miss' : 'Master');

// SEO + aperçu de partage (WhatsApp, Facebook, X…) propres à chaque candidat : sa photo, son nom, sa filière.
export async function generateMetadata({ params }) {
  const c = await fetchCandidate(params.id);
  if (!c) return { title: 'Candidat introuvable', robots: { index: false, follow: false } };
  const title = `${c.name} — ${label(c)} FMSP 2026-2027`;
  const description = c.bio
    ? c.bio.slice(0, 160)
    : `Soutenez ${c.name}${c.filiere ? ` (${c.filiere})` : ''}, candidat${c.category === 'MISS' ? 'e' : ''} ${label(c)} FMSP 2026-2027. Votez en quelques secondes.`;
  const image = c.photo ? img(c.photo) : '/logo.jpg';
  const url = `/candidat/${c.id}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { type: 'profile', locale: 'fr_FR', siteName: SITE_NAME, title, description, url, images: [{ url: image, alt: c.name }] },
    twitter: { card: 'summary_large_image', title, description, images: [image] },
  };
}

export default async function CandidatPage({ params }) {
  const c = await fetchCandidate(params.id);
  if (!c) notFound();
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    mainEntity: {
      '@type': 'Person',
      name: c.name,
      ...(c.photo ? { image: img(c.photo) } : {}),
      ...(c.filiere ? { description: c.filiere } : {}),
      url: `${SITE_URL}/candidat/${c.id}`,
    },
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />
      <CandidateDetail initial={c} />
    </>
  );
}
