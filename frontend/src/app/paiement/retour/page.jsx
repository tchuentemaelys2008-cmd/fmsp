'use client';
import { Suspense, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { api, fcfa } from '@/lib/api';
import Confetti from '@/components/Confetti';

function Retour() {
  const ref = useSearchParams().get('ref');
  const [s, setS] = useState({ status: 'PENDING' });
  const [gaveUp, setGaveUp] = useState(false);
  const tries = useRef(0);

  useEffect(() => {
    if (!ref) return undefined;
    let stop = false;
    let t;
    const tick = async () => {
      try {
        const r = await api(`/api/payments/${encodeURIComponent(ref)}/status`);
        if (stop) return;
        setS(r);
        if (r.status === 'SUCCESS' || r.status === 'FAILED') return;
      } catch (e) {
        if (e.status === 404) { setS({ status: 'NOTFOUND' }); return; }
      }
      if (++tries.current >= 45) { setGaveUp(true); return; }
      t = setTimeout(tick, 4000);
    };
    tick();
    return () => { stop = true; clearTimeout(t); };
  }, [ref]);

  let title, body, tone = 'text-ink';
  if (!ref || s.status === 'NOTFOUND') { title = 'Paiement introuvable'; body = "Nous n'avons pas retrouvé cette transaction."; }
  else if (s.status === 'SUCCESS') {
    title = 'Merci !'; tone = 'text-fmsp';
    body = `${s.votes} vote${s.votes > 1 ? 's' : ''} ${s.votes > 1 ? 'ont été ajoutés' : 'a été ajouté'}${s.candidate ? ` pour ${s.candidate}` : ''} (${fcfa(s.amount)}).`;
  } else if (s.status === 'FAILED') { title = 'Paiement non abouti'; tone = 'text-red-800'; body = "Le paiement a échoué ou a été annulé. Vous n'avez pas été débité de votes."; }
  else if (s.status === 'REVIEW') { title = 'Vérification en cours'; body = "Votre paiement est en cours de vérification par l'organisation. Vos votes seront crédités après validation."; }
  else if (gaveUp) { title = 'Toujours en attente'; body = "Si vous avez été débité, vos votes seront crédités automatiquement d'ici quelques minutes. Vous pouvez fermer cette page."; }
  else { title = 'Confirmation du paiement…'; body = "Nous vérifions votre paiement auprès de l'opérateur. Ne fermez pas cette page."; }

  const pending = ref && ['PENDING'].includes(s.status) && !gaveUp;
  return (
    <div className="mx-auto max-w-xl px-5 py-24 text-center">
      {s.status === 'SUCCESS' && <Confetti />}
      {s.status === 'SUCCESS' && (
        <svg viewBox="0 0 56 56" className="mx-auto mb-8 h-20 w-20 text-fmsp" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle className="check-circle" cx="28" cy="28" r="26.5" />
          <path className="check-mark" d="M16 29.5l8 8 16-17" />
        </svg>
      )}
      {pending && <div className="mx-auto mb-8 h-10 w-10 animate-spin rounded-full border-2 border-ink/15 border-t-fmsp" />}
      <h1 key={title} className={`anim-fade-up text-5xl ${tone} ${s.status === 'FAILED' ? 'anim-shake' : ''}`}>{title}</h1>
      <p key={body} className="anim-fade-up mt-6 text-base leading-relaxed text-ink/75" style={{ animationDelay: '.15s' }}>{body}</p>
      <div className="anim-fade-up mt-10 flex flex-col justify-center gap-3 sm:flex-row">
        <Link href="/#candidats" className="btn btn-solid">{s.status === 'SUCCESS' ? 'Voter encore' : 'Retour aux candidats'}</Link>
        <Link href="/classement" className="btn btn-line">Classement</Link>
      </div>
    </div>
  );
}

export default function Page() {
  return <Suspense fallback={null}><Retour /></Suspense>;
}
