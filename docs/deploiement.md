# Mettre KINORA en ligne

Trois étapes, dans cet ordre. Les deux premières suffisent pour utiliser
KINORA sans PC allumé ; la troisième rend les rappels indépendants de l'app.

| Étape | Service | Coût | Ce que ça donne |
|---|---|---|---|
| 1. Base de données | Neon | gratuit, sans date d'expiration | PostgreSQL en ligne |
| 2. Serveur | Render | gratuit | l'API KINORA en HTTPS |
| 3. Application | Expo (EAS Build) | gratuit | un fichier APK à installer |
| 4. Notifications serveur | Firebase + Expo | gratuit | rappels envoyés par le serveur (plus tard) |

> Pourquoi Neon et pas la base de Render ? La base gratuite de Render est
> **supprimée au bout de 30 jours** (c'est ce qui arrive à celle de Noushi le
> 18/12). Celle de Neon ne l'est pas.

## Étape 1 — La base (Neon)

1. Crée un compte sur **neon.tech** (connexion avec GitHub possible).
2. Nouveau projet : nom `kinora`, région **AWS Europe (Frankfurt)**, Postgres 17.
3. Copie la **chaîne de connexion** (« Connection string »), elle ressemble à
   `postgresql://…@ep-xxx.eu-central-1.aws.neon.tech/neondb?sslmode=require`.
   C'est un **secret** : ne la colle ni dans le dépôt, ni dans une discussion.

## Étape 2 — Le serveur (Render)

1. Sur **render.com** → New → **Blueprint** → choisis le dépôt `Thiamibrah/kinora`.
2. Render lit `render.yaml` et prépare le service `kinora-api`.
3. Il demande `DATABASE_URL` : colle la chaîne de Neon.
4. Le premier déploiement applique les 6 migrations puis démarre le serveur.
5. Vérifie : `https://<ton-service>.onrender.com/api/v1/health` doit répondre
   `{"status":"ok","database":"ok"}`.
6. Si l'adresse n'est pas `kinora-api.onrender.com` (nom déjà pris), remplace-la
   dans `mobile/eas.json`.

**Catalogue Découvrir :** rempli automatiquement à chaque démarrage
(`start:prod` lance `seed-discover.js`, qui met à jour les fiches sans les
dupliquer). Ajouter un lot = l'écrire dans `prisma/seed/discover/` puis `git push`.

**Adresse en ligne :** https://kinora-api-hj44.onrender.com (service `kinora-api`).

**À savoir sur le gratuit de Render :** le serveur s'endort après 15 minutes
sans requête ; la première ouverture de l'app après une pause prend alors
30 à 60 secondes (le loader l'absorbe).

**Mot de passe oublié :** sans fournisseur d'e-mail, le code à 6 chiffres
s'affiche dans les **journaux** du service sur Render (onglet Logs).

## Étape 3 — L'application Android (EAS Build)

1. Crée un compte sur **expo.dev**.
2. Dans PowerShell :
   ```powershell
   cd C:\Users\Thiam\Documents\kinora\mobile
   npx eas-cli@latest login
   npx eas-cli@latest init        # relie le projet à ton compte Expo
   npx eas-cli@latest build -p android --profile preview
   ```
3. La compilation se fait **dans le cloud d'Expo** (10 à 20 minutes), pas sur
   le PC. À la fin, un lien et un QR code permettent de télécharger l'APK.
4. Sur le téléphone : ouvre le lien, autorise l'installation d'applications
   inconnues pour ton navigateur, installe.

L'app installée parle directement au serveur Render : plus besoin du PC,
d'Expo Go, ni du même Wi-Fi.

## Étape 4 — Notifications envoyées par le serveur (plus tard)

Nécessite un projet Firebase (fichier `google-services.json` + clé de compte de
service FCM déposée sur expo.dev), une table des appareils et une tâche qui
envoie les rappels dus. À faire une fois l'APK validé.
