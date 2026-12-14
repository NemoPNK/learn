# Architecture technique

## Vue d'ensemble

```text
Navigateur (React SPA)
   │  HTTPS, cookie de session httpOnly
   ▼
API Express  /api/v1  ── Zod (entrées) ── services ── Prisma ── PostgreSQL
   │
   └── ai/  (AiProvider) ── OpenAI   ← jamais appelé depuis le navigateur
```

- Le frontend ne connaît **aucune clé**. Tout appel IA passe par l'API, qui contrôle quota, cache et format de sortie.
- Le code de l'étudiant (V2) s'exécute **dans le navigateur**, dans un Web Worker isolé dans une iframe `sandbox`. Le serveur n'exécute jamais de code utilisateur.

## Stack et versions

Versions relevées sur npm et nodejs.org le 14/12/2026. À revérifier à l'installation.

| Domaine        | Choix                                            | Version                                  | Remarque                                                                    |
| -------------- | ------------------------------------------------ | ---------------------------------------- | --------------------------------------------------------------------------- |
| Runtime        | Node.js LTS                                      | 26.x (`.nvmrc`)                          | LTS active « Lithium »                                                      |
| Langage        | TypeScript                                       | 7.0                                      | `strict`, `noUncheckedIndexedAccess`, `verbatimModuleSyntax`                |
| Front          | React + Vite                                     | 19.3 / 8.4                               | SPA                                                                         |
| Routage        | React Router                                     | 8.5                                      | mode « librairie » (pas de SSR)                                             |
| Données front  | TanStack Query                                   | 5.108                                    | cache et états serveur                                                      |
| Style          | Tailwind CSS                                     | 4.3                                      | thèmes clair/sombre via variables CSS                                       |
| Éditeur (V2)   | @monaco-editor/react                             | 4.7                                      | chargé à la demande                                                         |
| API            | Express                                          | 5.3                                      | erreurs async gérées nativement                                             |
| Validation     | Zod                                              | 4.6                                      | schémas partagés front/back                                                 |
| ORM            | Prisma                                           | 7.10 (stable)                            | 8.0 encore en RC : ne pas l'utiliser                                        |
| Base           | PostgreSQL                                       | 18 (Docker en local, Neon en production) | Neon : URL « pooled » pour l’app, URL directe pour les migrations           |
| Auth           | Better Auth                                      | 1.7                                      | adaptateur Prisma, sessions en base, cookie httpOnly — validé le 14/12/2026 |
| IA             | SDK openai                                       | 7.x                                      | sorties structurées validées par Zod                                        |
| Extraction PDF | unpdf                                            | 3.1                                      | texte uniquement, côté serveur                                              |
| Sécurité HTTP  | helmet, express-rate-limit                       | 9.0 / 8.7                                |                                                                             |
| Logs           | pino                                             | 10.4                                     | champs sensibles masqués                                                    |
| Qualité        | ESLint (flat), Prettier, Vitest, Testing Library | 10 / 3.10 / 5.1                          | `jsx-a11y`, `react-hooks`, `typescript-eslint`                              |
| Infra          | Docker Compose, GitHub Actions                   |                                          |                                                                             |

**Pourquoi Better Auth plutôt qu'une auth maison** : le hachage, la rotation de session, la protection CSRF et la limitation des tentatives sont déjà faits et audités. La stack demandée exclut Supabase Auth ; Better Auth est la solution maintenue qui s'intègre à Express + Prisma.

## Organisation du dépôt

Monorepo npm workspaces. Trois paquets, pas plus.

```text
learn/
  apps/
    web/                 # React + Vite
      src/
        app/             # App, Router, providers (Query, thème)
        pages/           # une page = un dossier (Dashboard/, TpImport/, Module/…)
        components/      # composants vraiment réutilisables (Button, ProgressBar…)
        features/        # logique par domaine : auth, tps, paths, modules, quiz
        lib/             # client API (fetch typé), utilitaires
        styles/          # variables de thème, styles globaux
    api/                 # Express
      src/
        modules/         # un dossier par domaine : auth, tps, concepts, paths, modules, quiz, progress, account
          tps/
            tps.routes.ts
            tps.service.ts
            tps.service.test.ts
        ai/
          provider.ts          # interface AiProvider
          openai.provider.ts   # implémentation OpenAI
          fake.provider.ts     # réponses déterministes pour tests et dev sans clé
          prompts/             # prompts pédagogiques versionnés
          budget.ts            # quotas et journal des coûts
        lib/             # prisma, logger, erreurs, middlewares
        app.ts           # construction de l'app (testable)
        server.ts        # écoute du port
      prisma/
        schema.prisma
        migrations/
        seed.ts          # données fictives
  packages/
    shared/              # schémas Zod + types déduits (contrat API)
  docker-compose.yml
  .env.example
```

## Modèle de données

Schéma Prisma de référence (les tables de Better Auth `user`, `session`, `account`, `verification` sont générées par l'outil et reliées à `User`).

```prisma
enum ConceptStatus { NOT_EVALUATED TO_LEARN TO_REVIEW IN_PROGRESS MASTERED }
enum TpSourceType  { PDF MARKDOWN TEXT }
enum TpStatus      { UPLOADED ANALYZING ANALYZED FAILED }
enum StepKind      { PRETEST EXPLANATION USE_CASE EXAMPLE DOCS EXERCISE QUIZ }
enum QuestionType  { SINGLE_CHOICE MULTI_CHOICE FREE_TEXT PREDICT_OUTPUT }
enum Confidence    { SURE HESITANT GUESS }

model User {
  id            String   @id @default(cuid())
  email         String   @unique
  name          String?
  level         String?  // auto-déclaré : débutant / intermédiaire
  createdAt     DateTime @default(now())
  tps           Tp[]
  conceptStates UserConceptState[]
  paths         LearningPath[]
  attempts      QuizAttempt[]
  events        ActivityEvent[]
  aiUsage       AiUsage[]
}

// Énoncé importé. Le fichier d'origine n'est pas conservé : seul le texte extrait l'est.
model Tp {
  id           String       @id @default(cuid())
  userId       String
  user         User         @relation(fields: [userId], references: [id], onDelete: Cascade)
  title        String
  sourceType   TpSourceType
  rawText      String       // texte extrait, plafonné (≈ 60 000 caractères)
  contentHash  String       // sha256 du texte : cache d'analyse
  status       TpStatus     @default(UPLOADED)
  objectives   Json?        // string[] validé par Zod
  technologies Json?        // string[]
  createdAt    DateTime     @default(now())
  concepts     TpConcept[]
  path         LearningPath?
  @@index([userId])
}

// Catalogue global des notions, dédupliqué par slug (« js-promises », « react-useeffect »).
model Concept {
  id          String   @id @default(cuid())
  slug        String   @unique
  name        String
  technology  String   // « JavaScript », « React », « SQL »…
  summary     String
  docsLinks   Json     // { label, url }[] — domaines officiels en liste blanche
  prerequisites ConceptDependency[] @relation("dependent")
  dependents    ConceptDependency[] @relation("prerequisite")
  tps         TpConcept[]
  module      Module?
  states      UserConceptState[]
}

// Graphe orienté : prerequisite doit être acquis avant dependent.
model ConceptDependency {
  prerequisiteId String
  dependentId    String
  prerequisite   Concept @relation("prerequisite", fields: [prerequisiteId], references: [id], onDelete: Cascade)
  dependent      Concept @relation("dependent",    fields: [dependentId],    references: [id], onDelete: Cascade)
  @@id([prerequisiteId, dependentId])
}

model TpConcept {
  tpId       String
  conceptId  String
  importance Int     // 1 = utile, 3 = indispensable
  tp         Tp      @relation(fields: [tpId], references: [id], onDelete: Cascade)
  concept    Concept @relation(fields: [conceptId], references: [id])
  @@id([tpId, conceptId])
}

// État d'une notion pour un étudiant, tous TP confondus.
model UserConceptState {
  userId          String
  conceptId       String
  status          ConceptStatus @default(NOT_EVALUATED)
  score           Int?          // dernier score 0–100
  successCount    Int           @default(0) // réussites espacées (≥ 1 jour d'écart)
  lastSuccessAt   DateTime?
  lastEvaluatedAt DateTime?
  reviewInterval  Int           @default(0) // jours : 1, 3, 7, 21, 60
  nextReviewAt    DateTime?     // rappel espacé suivant
  user            User    @relation(fields: [userId], references: [id], onDelete: Cascade)
  concept         Concept @relation(fields: [conceptId], references: [id])
  @@id([userId, conceptId])
}

model LearningPath {
  id         String     @id @default(cuid())
  userId     String
  tpId       String     @unique
  createdAt  DateTime   @default(now())
  user       User       @relation(fields: [userId], references: [id], onDelete: Cascade)
  tp         Tp         @relation(fields: [tpId], references: [id], onDelete: Cascade)
  steps      PathStep[]
}

// Ordre = tri topologique du graphe, notions maîtrisées marquées « skipped ».
model PathStep {
  id         String       @id @default(cuid())
  pathId     String
  conceptId  String
  position   Int
  skipped    Boolean      @default(false)
  completedAt DateTime?
  path       LearningPath @relation(fields: [pathId], references: [id], onDelete: Cascade)
  @@unique([pathId, position])
}

// Contenu pédagogique, généré une fois par notion puis réutilisé (coût IA).
model Module {
  id         String       @id @default(cuid())
  conceptId  String       @unique
  version    Int          @default(1)
  promptVersion String
  concept    Concept      @relation(fields: [conceptId], references: [id])
  steps      ModuleStep[]
  questions  QuizQuestion[]
}

model ModuleStep {
  id        String   @id @default(cuid())
  moduleId  String
  position  Int
  kind      StepKind
  content   Json     // forme validée par un schéma Zod par `kind`
  module    Module   @relation(fields: [moduleId], references: [id], onDelete: Cascade)
  @@unique([moduleId, position])
}

// Questions de diagnostic (purpose = DIAGNOSTIC) et de validation (VALIDATION).
model QuizQuestion {
  id          String  @id @default(cuid())
  moduleId    String
  purpose     String  // DIAGNOSTIC | PRETEST | VALIDATION | REVIEW
  type        QuestionType
  prompt      String
  code        String?  // extrait pour PREDICT_OUTPUT
  choices     Json?    // { id, label }[] pour les QCM
  answer      Json     // ids, sortie attendue ou critères de correction — jamais envoyé au client avant la réponse
  explanation String
  module      Module  @relation(fields: [moduleId], references: [id], onDelete: Cascade)
}

model QuizAttempt {
  id          String   @id @default(cuid())
  userId      String
  questionId  String
  response    Json      // ids choisis ou texte saisi
  correct     Boolean
  confidence  Confidence
  feedback    String?   // correction IA pour FREE_TEXT
  createdAt   DateTime @default(now())
  user        User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  @@index([userId, createdAt])
}

// Historique affiché sur le tableau de bord et point de reprise.
model ActivityEvent {
  id        String   @id @default(cuid())
  userId    String
  type      String   // TP_IMPORTED, DIAGNOSTIC_DONE, STEP_COMPLETED, MODULE_VALIDATED…
  payload   Json     // identifiants seulement, aucun texte libre
  createdAt DateTime @default(now())
  user      User     @relation(fields: [userId], references: [id], onDelete: Cascade)
  @@index([userId, createdAt])
}

// Journal des appels IA pour les quotas et le suivi des coûts.
model AiUsage {
  id           String   @id @default(cuid())
  userId       String?
  task         String   // ANALYZE_TP, GENERATE_MODULE, EXPLAIN_MORE…
  model        String
  inputTokens  Int
  outputTokens Int
  cached       Boolean  @default(false)
  createdAt    DateTime @default(now())
  user         User?    @relation(fields: [userId], references: [id], onDelete: SetNull)
  @@index([userId, createdAt])
}
```

**Choix structurants**

- **Notions globales, état par utilisateur.** Une notion vue dans deux TP n'est apprise qu'une fois. Les modules sont partagés : un module généré sert à tous, ce qui divise les coûts IA.
- **Révision espacée** : intervalles 1 → 3 → 7 → 21 → 60 jours. Réussite (hors « au hasard ») → intervalle suivant ; échec → retour à 1 jour. `MASTERED` exige `successCount ≥ 2`.
- **Rappel actif** : les réponses `FREE_TEXT` sont corrigées par l'IA (modèle économique, réponse plafonnée à 500 caractères, quota) ; `PREDICT_OUTPUT` est comparé sans IA après normalisation.
- **Le niveau est porté par `UserConceptState`**, pas par le module. L'adaptation fine (« explique-moi autrement ») est une génération ponctuelle, non stockée.
- **Suppression en cascade** depuis `User` : supprimer le compte efface TP, états, tentatives, historique. `AiUsage` est détaché (`SetNull`) pour garder le suivi des coûts sans donnée personnelle.
- Les réponses attendues (`answer`) ne quittent le serveur qu'après la soumission.

## Routes API (`/api/v1`)

Toutes les routes, sauf `auth` et `health`, exigent une session. Toute ressource est filtrée par `userId` de la session (jamais par un identifiant envoyé par le client). Corps et paramètres validés par Zod.

| Méthode | Route                         | Rôle                                                                                        | Phase |
| ------- | ----------------------------- | ------------------------------------------------------------------------------------------- | ----- |
| GET     | `/health`                     | État de l'API et de la base                                                                 | 0     |
| \*      | `/auth/*`                     | Inscription, connexion, déconnexion, session (Better Auth)                                  | 1     |
| GET     | `/me`                         | Profil courant                                                                              | 1     |
| PATCH   | `/me`                         | Nom, niveau déclaré                                                                         | 1     |
| GET     | `/me/export`                  | Export JSON de ses données (RGPD)                                                           | 1     |
| DELETE  | `/me`                         | Suppression définitive du compte (confirmation requise)                                     | 1     |
| POST    | `/tps`                        | Import : `multipart` (PDF/MD ≤ 5 Mo) ou JSON `{ title, text }`                              | 2     |
| GET     | `/tps`                        | Liste des TP de l'utilisateur                                                               | 2     |
| GET     | `/tps/:id`                    | Détail : objectifs, technologies, notions, statut                                           | 2     |
| DELETE  | `/tps/:id`                    | Suppression d'un TP                                                                         | 2     |
| POST    | `/tps/:id/analyze`            | Lance l'analyse IA (idempotent, cache par `contentHash`)                                    | 3     |
| GET     | `/tps/:id/concepts`           | Notions du TP + dépendances + statut utilisateur                                            | 3     |
| POST    | `/tps/:id/diagnostic`         | Génère ou renvoie le questionnaire diagnostique                                             | 4     |
| POST    | `/tps/:id/diagnostic/answers` | Soumet les réponses → statuts mis à jour                                                    | 4     |
| POST    | `/tps/:id/path`               | Crée ou recalcule le parcours                                                               | 4     |
| GET     | `/tps/:id/path`               | Parcours ordonné, étape courante                                                            | 4     |
| GET     | `/concepts/:id/module`        | Module de la notion (généré à la demande puis mis en cache)                                 | 5     |
| POST    | `/concepts/:id/explain`       | « Explique-moi autrement » `{ stepId, question? }`                                          | 5     |
| POST    | `/path-steps/:id/complete`    | Marque une étape terminée                                                                   | 5     |
| POST    | `/quiz/answers`               | Réponse (avec confiance) à une question de pré-test ou de validation → correction expliquée | 5     |
| GET     | `/reviews/today`              | Rappels dus aujourd'hui, notions mélangées                                                  | 6     |
| POST    | `/reviews/answers`            | Réponse à un rappel → nouvel intervalle                                                     | 6     |
| GET     | `/dashboard`                  | « À faire aujourd'hui », progression par TP, notions par statut, reprise                    | 6     |

Format d'erreur unique : `{ "error": { "code": "TP_TOO_LARGE", "message": "Le fichier dépasse 5 Mo." } }`. Jamais de pile d'appels ni de SQL côté client.

## Couche IA

```ts
interface AiProvider {
  generateStructured<T>(args: {
    task: AiTask; // sert au quota et au journal
    schema: z.ZodType<T>; // la sortie est refusée si elle ne valide pas
    system: string; // prompt pédagogique versionné
    input: string; // contenu non fiable, délimité
    userId?: string;
  }): Promise<T>;
}
```

- **Implémentations** : `OpenAiProvider` (sorties structurées JSON Schema dérivé de Zod, puis revalidation Zod) et `FakeProvider` (tests, dev sans clé). Choix par `AI_PROVIDER`.
- **Prompts** dans `ai/prompts/`, un fichier par tâche, avec `PROMPT_VERSION`. Règles communes : français, ne rien supposer connu, une idée par étape, liens uniquement vers des domaines officiels (liste blanche), jamais de solution complète au TP.
- **Injection de prompt** : l'énoncé est traité comme une donnée, délimité, et l'IA n'a aucun outil. La sortie n'est jamais exécutée ; les URL sont filtrées par liste blanche ; le Markdown est assaini à l'affichage.
- **Maîtrise des coûts**
  - Cache : analyse par `contentHash`, module par notion, questions de diagnostic par notion.
  - Quotas par utilisateur et par jour (`AI_DAILY_REQUESTS`), plafond global (`AI_MONTHLY_BUDGET_EUR`) qui coupe les générations au-delà.
  - Texte d'entrée tronqué ; modèle économique par défaut, modèle plus fort réservé à l'analyse (variables d'environnement).
  - Rate limiting sur toutes les routes qui déclenchent l'IA.
- **Robustesse** : délai max, une seule nouvelle tentative, statut `FAILED` affiché proprement avec bouton « Réessayer ».

## Algorithme du parcours

1. Graphe des notions du TP (+ prérequis transitifs absents).
2. Diagnostic : 2 à 3 questions par notion, avec indice de confiance (une réponse « au hasard » compte comme non sue), en commençant par les notions sans prérequis. Si une notion de base est ratée, ses dépendantes sont marquées `TO_LEARN` sans les tester (moins de questions).
3. Statuts mis à jour selon les seuils (voir PROJECT.md).
4. Tri topologique ; à égalité, importance décroissante. Notions `MASTERED` → `skipped`.
5. Recalcul après chaque quiz de validation et chaque rappel.

## Algorithme de révision

- File du jour : notions dont `nextReviewAt ≤ maintenant`, toutes TP confondus, plafonnée (20 questions), mélangées (pas deux questions de suite sur la même notion quand c'est possible).
- Questions de rappel tirées du stock `REVIEW`/`VALIDATION` de la notion, en évitant la dernière posée.
- Fonctions pures dans `reviews/review.logic.ts`, testées unitairement.

Fonctions pures dans `paths/path.logic.ts`, testées unitairement (c'est le cœur du produit).

## Frontend

- **Pages V1** : Connexion, Inscription, Tableau de bord (« À faire aujourd'hui »), Révision du jour, Import, Détail TP (notions), Diagnostic, Parcours, Module (une étape à l'écran), Compte.
- **Mise en page** : barre latérale (TP, Tableau de bord, Historique, Compte), contenu centré, largeur de lecture limitée.
- **Thème** clair/sombre : `prefers-color-scheme` + choix mémorisé ; variables CSS consommées par Tailwind.
- **Données** : TanStack Query, clés par ressource, invalidation après mutation. Client `fetch` typé avec les schémas de `packages/shared`.
- **Accessibilité** : HTML natif, focus visible, annonces `aria-live` pour chargement et résultats, `prefers-reduced-motion`, contrastes vérifiés dans les deux thèmes.
- **Contenu IA** affiché en Markdown assaini (pas de HTML brut), blocs de code en lecture seule (Monaco seulement en V2, chargé à la demande).

## Sécurité

- Cookie de session `httpOnly`, `Secure`, `SameSite=Lax` ; CORS limité à l'origine du front.
- `helmet` (CSP, HSTS en prod, `nosniff`, `Referrer-Policy`).
- Rate limiting : auth (strict), import, routes IA.
- Upload : `multer` en mémoire, 5 Mo max, type vérifié par signature (PDF) et extension, texte plafonné.
- Autorisation par ressource dans chaque service (`where: { id, userId }`), testée avec deux utilisateurs.
- Erreurs : classe `AppError` → message client neutre ; détails dans les logs (sans corps de requête ni texte de TP).
- Secrets : `.env` ignoré, `.env.example` documenté, `OPENAI_API_KEY` côté API uniquement, aucune variable `VITE_` sensible.

## RGPD

| Traitement        | Données                              | Finalité               | Durée proposée (à valider)                             |
| ----------------- | ------------------------------------ | ---------------------- | ------------------------------------------------------ |
| Compte            | e-mail, nom, mot de passe haché      | Accès au service       | Vie du compte ; suppression après 24 mois d'inactivité |
| TP importés       | texte de l'énoncé                    | Analyse et parcours    | Jusqu'à suppression du TP ou du compte                 |
| Progression       | statuts, réponses, historique        | Personnalisation       | Vie du compte                                          |
| Appels IA         | énoncé et questions envoyés à OpenAI | Génération pédagogique | Rétention côté OpenAI selon contrat API (à vérifier)   |
| Journal des coûts | compteurs de tokens                  | Maîtrise des coûts     | 12 mois, détaché de l'utilisateur à la suppression     |

- Minimisation : pas de nom obligatoire, pas de fichier d'origine stocké, pas de texte libre dans l'historique.
- Droits : export JSON (`GET /me/export`) et suppression (`DELETE /me`) dans l'application.
- Sous-traitant IA : OpenAI. À vérifier avant mise en ligne : DPA, non-utilisation pour l'entraînement (par défaut sur l'API), rétention, région de traitement. Mention dans la page de confidentialité ; conseiller à l'étudiant de ne pas coller de données personnelles.
- Base légale, mentions et durées : à faire confirmer (pas de validation juridique ici).
- Aucun traceur tiers prévu → pas de bandeau cookies (cookie de session strictement nécessaire).

## Tests

- **Unitaires (Vitest)** : logique du parcours, calcul des statuts, intervalles de révision, schémas Zod, budget IA, extraction de texte.
- **API (Vitest + supertest)** sur une base PostgreSQL de test : auth, import, autorisation à deux utilisateurs, suppression de compte, erreurs.
- **Front (Testing Library)** : formulaires (labels, erreurs), étape de module, quiz.
- L'IA est remplacée par `FakeProvider` dans tous les tests : aucun appel réseau, aucun coût.

## Environnements

| Variable                                     | Où  | Exemple                                         |
| -------------------------------------------- | --- | ----------------------------------------------- |
| `DATABASE_URL`                               | api | `postgresql://learn:learn@localhost:5432/learn` |
| `BETTER_AUTH_SECRET`                         | api | (généré localement)                             |
| `WEB_ORIGIN`                                 | api | `http://localhost:5173`                         |
| `AI_PROVIDER`                                | api | `openai` ou `fake`                              |
| `OPENAI_API_KEY`                             | api | (secret, jamais commité)                        |
| `AI_MODEL_ANALYSIS`, `AI_MODEL_CONTENT`      | api | modèles choisis à l'installation                |
| `AI_DAILY_REQUESTS`, `AI_MONTHLY_BUDGET_EUR` | api | `30`, `20`                                      |
| `VITE_API_URL`                               | web | `http://localhost:3000/api/v1`                  |
