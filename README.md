# Parrainage Miss/Master FMSP 2026-2027

- `backend/` → Railway (Express + PostgreSQL, tables créées automatiquement au démarrage)
- `frontend/` → Vercel (Next.js 14 + Tailwind)

## 1. Backend sur Railway
1. Pousse le projet sur GitHub, puis Railway → **New Project → Deploy from GitHub repo** → *Settings → Root Directory* = `backend`.
2. Ajoute un service **PostgreSQL** au projet.
3. Variables du service API (voir `backend/.env.example`) :
   - `DATABASE_URL` = `${{Postgres.DATABASE_URL}}`
   - `ADMIN_EMAIL`, `ADMIN_PASSWORD` (identifiants de `/admin`), `JWT_SECRET` (longue chaîne aléatoire)
   - `FRONTEND_URL` = URL Vercel (plusieurs séparées par des virgules ; `*.vercel.app` accepté)
   - `FAPSHI_API_USER`, `FAPSHI_API_KEY` (clé `FAK_TEST_…` = sandbox, `FAK_…` = live)
   - `GENIUSPAY_API_KEY`, `GENIUSPAY_API_SECRET`, `GENIUSPAY_WEBHOOK_SECRET`
   - `GENIUSPAY_BASE_URL` (optionnel, défaut `https://geniuspay.ci/api/v1/merchant`)
4. *Settings → Networking → Generate Domain* pour obtenir l'URL publique de l'API.

## 2. Frontend sur Vercel
1. **Add New Project** → même repo → *Root Directory* = `frontend`.
2. Variable : `NEXT_PUBLIC_API_URL` = URL Railway de l'API (sans `/` final). Puis redéploie.

## 3. Webhooks (à coller chez les opérateurs)
- Fapshi : `https://<api>.up.railway.app/api/webhooks/fapshi`
- GeniusPay : `https://<api>.up.railway.app/api/webhooks/geniuspay`

Le statut est toujours revérifié auprès de l'opérateur avant de créditer, et un rattrapage automatique
(toutes les 2 min) crédite les paiements dont le webhook aurait été perdu.

## 4. Admin
`https://<ton-site>/admin` → Aperçu, Candidats (photos, ± votes), Paiements (revérifier, export CSV), Réglages
(prix du vote, fin des votes, affichage du classement, moyens de paiement).

## Dev local
```
cd backend && cp .env.example .env && npm i && npm run dev     # port 4000
cd frontend && cp .env.example .env.local && npm i && npm run dev
```
