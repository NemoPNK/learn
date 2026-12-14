# Feuille de route

Une phase = un ensemble testable de bout en bout, livré par petits commits. On ne commence une phase que lorsque la précédente est verte (lint, typecheck, tests) et vérifiée à la main.

## V1 — Réellement utilisable

### Phase 0 — Initialisation

- Monorepo npm workspaces (`apps/web`, `apps/api`, `packages/shared`).
- TypeScript strict partout, ESLint flat + Prettier, Vitest.
- Docker Compose : PostgreSQL (+ base de test).
- Prisma initialisé, `GET /api/v1/health`.
- Front : Vite + React + Tailwind + React Router + TanStack Query, layout avec barre latérale, thème clair/sombre.
- GitHub Actions : install, lint, typecheck, tests, build.
- `.env.example`, `.gitignore`, `.nvmrc`.
- **Terminé quand** : `docker compose up -d && npm run dev` affiche l'app et `/health` répond `ok` ; CI verte.

### Phase 1 — Authentification

- Better Auth (e-mail + mot de passe), sessions en base, cookie httpOnly.
- Pages Inscription / Connexion, routes protégées, déconnexion.
- `GET/PATCH /me`, `GET /me/export`, `DELETE /me`.
- Rate limiting sur l'auth.
- **Tests** : inscription, mauvais mot de passe, accès refusé sans session, suppression de compte en cascade.

### Phase 2 — Import des TP

- Upload PDF/MD (5 Mo max) ou texte collé ; extraction et nettoyage du texte.
- Liste, détail, suppression des TP.
- **Tests** : chaque format, fichier trop gros, mauvais type, PDF sans texte, TP d'un autre utilisateur inaccessible.

### Phase 3 — Analyse des prérequis par l'IA

- Interface `AiProvider`, `OpenAiProvider`, `FakeProvider`.
- Prompt d'analyse : objectifs, technologies, notions courtes (5 min max, découpées si trop larges), dépendances.
- Jeux d'essai : les PDF de TP fournis par Leopold dans le projet (texte extrait, jamais commités s'ils contiennent des données personnelles).
- Fusion dans le catalogue global de notions ; cache par empreinte du texte.
- Quotas, journal `AiUsage`, budget mensuel.
- Écran du TP analysé (notions par technologie, dépendances).
- **Tests** : sortie IA invalide refusée, cache utilisé, quota dépassé, lien hors liste blanche supprimé.

### Phase 4 — Évaluation et parcours

- Génération des questions de diagnostic par notion (mises en cache).
- Diagnostic une question à la fois, « Je ne sais pas » inclus, indice de confiance après chaque réponse.
- Calcul des statuts (réponse « au hasard » = non sue), tri topologique, notions maîtrisées sautées.
- Écran du parcours (liste ordonnée, pas de graphe visuel).
- **Tests** : logique de parcours (cycles, notions isolées, tout maîtrisé), seuils de statut.

### Phase 5 — Modules et questionnaires

- Génération du module d'une notion (3 à 5 écrans, pré-test en tête), mise en cache.
- Lecteur d'étapes, « Explique-moi autrement », quiz de validation à rappel actif (texte libre corrigé par l'IA, prédiction de sortie, QCM), confiance, correction expliquée.
- Mise à jour des statuts et recalcul du parcours.
- **Tests** : réponses correctes jamais envoyées avant soumission, statut mis à jour, Markdown assaini.

### Phase 6 — Révision espacée et suivi

- Intervalles 1 → 3 → 7 → 21 → 60 jours ; maîtrise après 2 réussites espacées.
- File « À faire aujourd'hui » : rappels mélangeant notions et TP, plafonnée.
- Tableau de bord : À faire aujourd'hui, progression par TP, notions par statut, « Reprendre ».
- **Tests** : intervalles, échec qui ramène à J+1, mélange de la file, reprise sur la bonne étape.

**Fin de V1** : audit (sécurité, accessibilité, RGPD), mise à jour de README et PROJECT_STATUS, tag `v1.0.0`.

## V2 — Pratique

### Phase 7 — Éditeur et exercices exécutables

- Monaco chargé à la demande, exercices JavaScript avec tests attendus.
- Exécution dans un Web Worker, dans une iframe `sandbox` sans accès réseau ni stockage, délai maximal, arrêt forcé.
- Indices progressifs, explication des erreurs, recommencer.

### Phase 8 — Mode accompagnement TP

- Formulaire : erreur de compilation, erreur ESLint, extrait de code, consigne.
- Réponse en étapes : problème → notions manquantes → explication → documentation → indices → solution sur demande seulement.

### Phase 9 — Assistant pédagogique

- Conversation contextualisée par le profil (statuts, difficultés, TP en cours, historique), résumé de contexte compact pour limiter les coûts.

## V3 — Ancrage

### Phase 10 — Ancrage avancé

- Flashcards, exercices ciblés sur les erreurs, réévaluation complète, recommandations, historique détaillé, graphe visuel des dépendances.

## Décisions

- 14/12/2026 : options pédagogiques O1 à O8 toutes retenues pour la V1 ; Better Auth validé ; nom : Learn.

## Décisions ouvertes

- Hébergement : Vercel (front + API) et Neon (PostgreSQL), région UE à choisir à la création.
- Modèles OpenAI et budget mensuel de départ.
