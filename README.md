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
