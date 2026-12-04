# KINORA

*Your life, in motion.*

Application mobile personnelle : activités à son propre rythme, rappels
d'inactivité, tâches, découvertes quotidiennes et suivi de progression.

## État

Sprint 0 (fondations) : serveur avec santé et gestion des erreurs, application
mobile avec navigation à 5 onglets et design system « sombre chaud ».

- `docs/cahier-des-charges.html` : cahier des charges complet (ouvrir dans un navigateur).
- `docs/decisions.md` : décisions validées et en attente.

## Démarrer

Prérequis : Node 20+, PostgreSQL avec les bases `kinora` et `kinora_test`
(propriétaire `noushi`), l'application **Expo Go** sur le téléphone Android.

```bash
# Serveur
cd backend
npm install            # génère aussi le client Prisma
cp .env.example .env
npm run dev            # http://localhost:3000/api/v1/health
npm test               # sur la base kinora_test

# Application mobile (autre terminal)
cd mobile
cp .env.example .env   # mettre l'IP Wi-Fi du PC dans EXPO_PUBLIC_API_URL
npx expo start         # scanner le QR code avec Expo Go
```

## Si le téléphone ne se connecte pas

`Failed to download remote update` dans Expo Go, ou « Serveur injoignable » :
le pare-feu Windows bloque les ports 3000 (API) et 8081 (Metro) sur le réseau
privé. Une fois, dans PowerShell **administrateur** :

```powershell
New-NetFirewallRule -DisplayName "KINORA dev (ports 3000 et 8081)" -Direction Inbound -Protocol TCP -LocalPort 3000,8081 -Action Allow -Profile Private
```

Test depuis le navigateur du téléphone : `http://<IP-du-PC>:3000/api/v1/health`.
Si le PC change de Wi-Fi, mettre à jour l'IP dans `mobile/.env`.

## Structure

```
backend/   Express 5 + Prisma 7 + PostgreSQL ; src/modules/<domaine>/ (repository → service → controller → routes)
mobile/    Expo SDK 58 + Expo Router ; app/ = écrans (un fichier = une route), src/ = thème, composants, services
docs/      conception et décisions
```
