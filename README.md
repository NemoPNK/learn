# Learn

Application web qui aide un étudiant en développement à **apprendre les notions nécessaires à un TP**, au lieu de lui donner la solution. Elle analyse l'énoncé avec une IA, évalue ce que l'étudiant sait déjà, puis construit un parcours court et adapté.

> Statut : cadrage terminé, développement de la V1 pas encore commencé. Voir [PROJECT_STATUS.md](PROJECT_STATUS.md).

## Documentation

| Fichier                                | Contenu                                                        |
| -------------------------------------- | -------------------------------------------------------------- |
| [PROJECT.md](PROJECT.md)               | Vision, périmètre, parcours utilisateurs, options pédagogiques |
| [ARCHITECTURE.md](ARCHITECTURE.md)     | Stack, modèle de données, routes API, IA, sécurité, RGPD       |
| [ROADMAP.md](ROADMAP.md)               | Phases de développement                                        |
| [PROJECT_STATUS.md](PROJECT_STATUS.md) | État d'avancement                                              |
| [AGENTS.md](AGENTS.md)                 | Conventions pour les agents et contributeurs                   |

## Stack

React 19 · TypeScript · Vite · Tailwind CSS · TanStack Query · React Router · Express 5 · Zod · Prisma · PostgreSQL · OpenAI (derrière une abstraction) · Vitest · Docker Compose · GitHub Actions.

## Prérequis

- Node.js 26 (voir `.nvmrc`)
- Docker et Docker Compose
- Une clé API OpenAI (facultative en développement : `AI_PROVIDER=fake`)

## Démarrage

> Ces commandes seront valides à partir de la phase 0.

```bash
git clone <url-du-depot> learn && cd learn
cp .env.example .env          # puis remplir les valeurs (jamais commiter .env)
npm ci
docker compose up -d          # PostgreSQL
npm run db:migrate
npm run db:seed               # données fictives
npm run dev                   # web : http://localhost:5173 · API : http://localhost:3000
```

## Scripts

| Commande             | Rôle                               |
| -------------------- | ---------------------------------- |
| `npm run dev`        | Front et API en mode développement |
| `npm run lint`       | ESLint                             |
| `npm run typecheck`  | Vérification TypeScript            |
| `npm test`           | Tests Vitest                       |
| `npm run build`      | Build de production                |
| `npm run db:migrate` | Migrations Prisma                  |
| `npm run db:seed`    | Données de démonstration           |

## Sécurité et données personnelles

- Les clés (OpenAI, secret d'authentification) restent côté serveur, dans `.env`, jamais dans Git.
- Le code de l'étudiant n'est jamais exécuté sur le serveur.
- Chaque utilisateur peut exporter ou supprimer ses données depuis la page Compte.
- Les énoncés importés sont envoyés à OpenAI pour analyse : ne pas y laisser de données personnelles.

## Mise en ligne (Vercel + Neon)

Un seul projet Vercel, deux services déclarés dans `vercel.json` :

- `web` (`apps/web`, Vite) : public sur `/`, avec retour sur `index.html` pour les routes React.
- `api` (`apps/api`, Express) : public sur `/api/*`. Express reçoit le chemin complet (`/api/v1/...`).

Le front appelle l'API en relatif (`/api/v1`), sur le même domaine : pas de CORS ni de liaison entre services.

Le build de l'API applique les migrations (`prisma migrate deploy`, via `DATABASE_URL_UNPOOLED`) puis importe le contenu de `content/`.

Variables à définir dans Vercel :

| Variable                                | Valeur                                                      |
| --------------------------------------- | ----------------------------------------------------------- |
| `DATABASE_URL`, `DATABASE_URL_UNPOOLED` | posées par l'intégration Neon                               |
| `BETTER_AUTH_SECRET`                    | `openssl rand -base64 32` (32 caractères minimum)           |
| `ALLOW_SIGNUP`                          | `true` le temps de créer ton compte, puis `false`           |
| `WEB_ORIGIN`, `API_URL`                 | facultatives : par défaut `https://<domaine de production>` |
