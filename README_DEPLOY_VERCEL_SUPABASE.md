# Flash Pret — Guide GitHub, Supabase & Vercel

## 1. Mettre le projet sur GitHub
Décompresse ce `.zip` et pousse le dossier `flash-trust-loans-main` vers ton dépôt GitHub.

## 2. Configurer la base de données Supabase
1. Ouvre ton projet dans **Supabase → SQL Editor**.
2. Exécute d'abord les fichiers de base existants dans `database/` (ex. `schema.sql` s'il est présent), puis exécute **`database/migration_flasshpay_cdf.sql`**.
3. Dans **Supabase → Project Settings → API**, récupère :
   - `Project URL` → `SUPABASE_URL`
   - `anon public key` → `SUPABASE_ANON_KEY`
   - `service_role secret key` → `SUPABASE_SERVICE_ROLE_KEY`

## 3. Configurer Vercel (Variables d'environnement)
Dans **Vercel → Settings → Environment Variables**, ajoute les clés listées dans `.env.example` :
- `SUPABASE_URL`
- `SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `FLASHPAY_KEY` (clé serveur flasshpay — ne jamais exposer côté client)
- `FLASHPAY_WEBHOOK_SECRET`
- `APP_URL` (ton domaine Vercel en `https://...`)
- `VAPID_PUBLIC_KEY` / `VAPID_PRIVATE_KEY` / `VAPID_SUBJECT`
- `BREVO_API_KEY`, `EMAIL_FROM` (e-mails)
- `SMS_API_URL`, `SMS_CLIENT_ID`, `SMS_API_KEY`, `SMS_SENDER` (SMS wsms.tech : versement, rappels, retards)

Les rappels partent grâce aux visites du site : aucune tâche planifiée à configurer.

Exécute aussi `database/migration_sms_et_numeros.sql` puis `database/migration_penalites_sans_cron.sql` dans Supabase avant cette mise à jour.

## 4. Fichiers clés inclus
- `src/lib/loan.ts` — Plafonds CDF (`14 000 FC → 1 000 000 FC`), Niveau 1 = **5 jours** (+6 000 FC → 20 000 FC total), pénalité **5 %/j**, reset Niv. 1 après **2 j**.
- `src/lib/fraud.ts` — Détection IP multi-comptes, doublons `+243`, e-mails jetables, vitesse de soumission, score `0–100`.
- `src/lib/flasshpay.ts` + `src/routes/api.flasshpay.*.tsx` — Paiement direct Orange Money & Airtel Money (0 FC frais client) + webhook HMAC-SHA256.
- `public/orange-money.webp`, `public/airtel-money.png`, `public/logo.jpg`
- `public/manifest.webmanifest` + `public/sw.js` — Support PWA Android/iOS (actif dès l'hébergement HTTPS).
- `public/apercu-flash-pret-complet.html` — Maquette complète validée.
- `public/flash-pret-presentation.mp4` — Vidéo motion design avec voix off et SFX.
