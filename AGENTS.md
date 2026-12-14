# Instructions pour les agents de développement

Ce fichier s'adresse à tout agent (Claude, Codex…) ou développeur qui modifie le dépôt. Lire aussi PROJECT.md (le pourquoi), ARCHITECTURE.md (le comment) et PROJECT_STATUS.md (où on en est).

## Règles d'or

1. **Le but est pédagogique.** Toute fonctionnalité doit aider l'étudiant à apprendre, pas à copier. Jamais de solution complète affichée d'office.
2. **Une phase à la fois** (ROADMAP.md). Pas de fonctionnalité hors phase sans accord.
3. **Simple d'abord.** Pas d'abstraction pour un seul usage, pas de librairie pour trois lignes, pas de refactorisation « pour faire plus pro ».
4. **Rien n'est fini sans preuve** : dire ce qui est écrit, ce qui compile, ce qui est testé, ce qui est essayé à la main. Ne jamais annoncer un commit, un push ou un déploiement non fait.

## Commandes

```bash
npm ci                    # installation (lockfile respecté)
docker compose up -d      # PostgreSQL
npm run db:migrate        # migrations Prisma (dev)
npm run db:seed           # données fictives
npm run dev               # front + API
npm run lint              # ESLint
npm run typecheck         # tsc --noEmit sur tous les paquets
npm test                  # Vitest
npm run build
```

Avant chaque commit : `npm run lint && npm run typecheck && npm test`.

## TypeScript

- `strict`, `noUncheckedIndexedAccess`, `verbatimModuleSyntax`. Ne pas assouplir.
- Pas de `any` (utiliser `unknown` puis affiner), pas de `as` pour taire une erreur, pas de `@ts-ignore`.
- `import type` pour les types. Annoter les frontières (routes, services, props), laisser l'inférence ailleurs.
- Toute donnée externe (requête HTTP, sortie IA, fichier, variable d'environnement) passe par un schéma Zod ; types déduits avec `z.infer`.
- Les schémas du contrat API vivent dans `packages/shared` et sont importés des deux côtés.

## Backend

- Un dossier par domaine dans `apps/api/src/modules/` : `*.routes.ts` (HTTP + validation), `*.service.ts` (logique + Prisma), `*.test.ts`.
- Toute requête sur une ressource utilisateur filtre par `userId` de la session. Jamais par un identifiant venu du client.
- Erreurs : lever `AppError(code, message, status)` ; le middleware central produit `{ error: { code, message } }`. Pas de pile d'appels côté client.
- Logs avec pino ; ne jamais logger de mot de passe, cookie, clé, ni le texte d'un TP.
- Migrations Prisma pour tout changement de schéma ; jamais de `db push` sur une base partagée.

## IA

- Uniquement via `AiProvider`. Aucun import du SDK OpenAI hors de `ai/openai.provider.ts`.
- Toute sortie IA est validée par Zod ; une sortie invalide est rejetée, jamais « réparée » à la main.
- Prompts dans `ai/prompts/`, un fichier par tâche, `PROMPT_VERSION` incrémenté à chaque changement de sens.
- Le contenu de l'étudiant est une donnée non fiable : délimité dans le prompt, aucune action déclenchée par son contenu, aucune sortie exécutée.
- Toujours passer par le cache et le budget. Les tests utilisent `FakeProvider` : aucun appel réel.

## Frontend

- Une page = un dossier dans `pages/`. Composant réutilisable seulement s'il sert à plusieurs endroits.
- Données serveur avec TanStack Query ; état local avec `useState`/`useReducer`.
- Tailwind avec les variables de thème ; pas de couleurs en dur.
- Props typées avec `type`, pas de `React.FC`.
- Interface en français, ton bienveillant et direct, tutoiement.
- Une étape pédagogique à l'écran. Pas de mur de texte.

## Accessibilité (WCAG 2.2 AA visé)

- HTML natif d'abord (`button`, `a`, `label`, `dialog`). ARIA seulement si nécessaire.
- Focus visible, tout faisable au clavier, pas de `tabindex` positif.
- Chaque champ a un label ; erreurs reliées au champ ; valeurs conservées.
- États chargement / vide / erreur / succès annoncés (`aria-live`).
- Contrastes vérifiés dans les deux thèmes ; jamais la couleur seule.
- `prefers-reduced-motion` respecté ; reflow à 320 px ; cibles ≥ 24×24 px.
- Après toute modification d'interface : lint `jsx-a11y`, tests, essai clavier.

## Sécurité et données

- Aucun secret dans le code, les logs ou les commits. `.env` jamais versionné ; tenir `.env.example` à jour sans valeur réelle.
- Rien de sensible préfixé `VITE_` (tout ce qui l'est devient public).
- Nouvelle dépendance : besoin réel, paquet maintenu, nom exact vérifié. Pas de mise à niveau majeure ni d'`npm audit fix --force` sans accord.
- Données fictives uniquement en développement et en test.
- Toute nouvelle donnée personnelle : mettre à jour la section RGPD d'ARCHITECTURE.md, l'export et la suppression du compte.

## Tests

- Obligatoires pour : logique du parcours et des statuts, autorisation (deux utilisateurs), validation des entrées, budget IA, suppression de compte.
- Un test par bug corrigé quand il évite une régression réelle.
- Tests API sur une base PostgreSQL dédiée, réinitialisée entre les suites.

## Git

- Branche par phase ou fonctionnalité (`phase-2-import`), commits petits et fréquents.
- Messages en français, à l'impératif, préfixe conventionnel : `feat(tps): import des fichiers PDF`, `fix(auth): …`, `docs: …`, `test: …`, `chore: …`.
- Vérifier `git status` et le diff avant chaque commit. Jamais de push forcé ni de réécriture d'historique sans accord.

## Documentation

À la fin de chaque phase : mettre à jour PROJECT_STATUS.md (fait, vérifié, non vérifié, décisions attendues) et le README si une commande change.
