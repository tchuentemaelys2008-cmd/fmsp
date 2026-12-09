import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-5 py-24 text-center">
      <h1 className="text-5xl">Candidat introuvable</h1>
      <p className="mt-6 text-base text-ink/75">Ce profil n'existe pas ou n'est plus visible.</p>
      <Link href="/#candidats" className="btn btn-solid mt-10">Voir tous les candidats</Link>
    </div>
  );
}
