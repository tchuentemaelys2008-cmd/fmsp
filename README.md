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

## 5. Nouveautés (likes, pages candidats, SEO, admin mobile)
- **Page par candidat** : `/candidat/<id>` (photo, filière, bio, likes, bouton « Voter » fixe en bas, autres candidats). Le lien partagé affiche
  la photo et le nom du candidat sur WhatsApp / Facebook / X (balises Open Graph générées côté serveur). `sitemap.xml` et `robots.txt` sont générés automatiquement.
- **Likes** : un seul par IP et par candidat (table `candidate_likes`, créée automatiquement). Liker / retirer à répétition ne cumule rien.
  L'IP n'est jamais stockée en clair (empreinte SHA-256, sel optionnel `LIKE_SALT`).
- **Compte à rebours** : s'affiche dès qu'une date est définie dans Admin → Réglages → « Fin des votes » (accueil, fiche candidat, aperçu admin).
- **Admin** : barre latérale sur ordinateur, menu tiroir et listes en cartes sur mobile.
- Variable optionnelle côté frontend : `NEXT_PUBLIC_SITE_URL` (domaine personnalisé pour les liens de partage ; détecté automatiquement sur Vercel).

## 6. Mise à jour v3 (thème rouge/noir/or, pourcentages, packs, likes par appareil)
- **Thème** : palette rouge / noir / or, avec interrupteur clair/sombre (header du site et admin), mémorisé sur l'appareil.
- **Votes masqués au public** : les visiteurs ne voient que des **pourcentages** (par catégorie) ; le nombre de votes n'est renvoyé par l'API qu'à l'admin.
  Réglages → « Afficher les pourcentages et le classement au public » pour les masquer complètement.
- **Packs de votes** (calculés par le serveur, `backend/src/packs.js`) : 100 F = 1, 500 F = 6, 1 000 F = 12, 2 000 F = 24, 5 000 F = 55, 10 000 F = 110, 20 000 F = 220, 50 000 F = 550…
  Un montant libre (multiple de 100 F) est décomposé en packs.
- **Likes** : désormais reconnus par **appareil** (identifiant anonyme) **et** par IP — changer d'IP (4G / Wi-Fi) ne permet plus de re-liker.
- **Ordre d'affichage** : les candidats suivent le **N°** défini dans l'admin (le classement reste trié par résultats).
- **Logo** : emblème « Parrainage Académique » (header, admin, partage SEO `public/og.jpg`) ; logo de l'école dans le footer.
- **Admin** : bouton « Réinitialiser tous les votes » (Candidats) et « Supprimer » une transaction (Paiements), avec confirmation.
