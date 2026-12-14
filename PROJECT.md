# Learn — Vision et périmètre

> Document de référence : toute évolution du périmètre passe par ce fichier.

## Le problème

Un étudiant en développement reçoit un énoncé de TP. Il ne sait pas toujours quelles notions il lui manque pour le réaliser. Les outils d'IA généralistes lui donnent la solution : le TP est rendu, mais rien n'est appris.

## La promesse

Learn lit l'énoncé, en déduit les notions nécessaires, mesure ce que l'étudiant sait déjà, puis lui fait apprendre **uniquement ce qui lui manque**, pas à pas, jusqu'à ce qu'il puisse réaliser le TP en autonomie.

## Principes pédagogiques (non négociables)

1. **Apprendre, pas copier.** La solution n'est jamais donnée d'office. Elle n'apparaît que sur demande explicite, après les indices.
2. **Une chose à la fois.** Un écran = une étape (explication, exemple, exercice ou question). Jamais un mur de texte.
3. **Aucun prérequis supposé.** Toute notion technique utilisée dans une explication est soit déjà maîtrisée par l'étudiant, soit expliquée.
4. **Pas de cours inutile.** Ce que l'évaluation montre comme acquis est sauté.
5. **Sources officielles.** Chaque notion renvoie vers la documentation officielle (MDN, docs du framework…).
6. **Sobriété.** Pas de gamification excessive (pas de points, ligues, séries punitives). La progression se voit, elle ne se « gagne » pas.

## Utilisateurs

- **Cible principale** : étudiant en développement (BTS SIO, BUT informatique, bootcamp, licence), niveau débutant à intermédiaire.
- **Hors cible V1** : enseignants (tableau de bord classe), entreprises.

## Périmètre

### V1 — « réellement utilisable »

| #   | Fonctionnalité    | Contenu V1                                                                                                                                                                                                           |
| --- | ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Initialisation    | Monorepo, Docker Compose, lint, tests, CI                                                                                                                                                                            |
| 2   | Authentification  | Inscription, connexion, déconnexion, suppression du compte (RGPD)                                                                                                                                                    |
| 3   | Import de TP      | PDF, Markdown, texte collé. Texte extrait conservé, fichier d'origine non stocké                                                                                                                                     |
| 4   | Analyse IA        | Objectifs, technologies, notions courtes (5 min max chacune), dépendances entre notions                                                                                                                              |
| 5   | Parcours          | Évaluation diagnostique avec indice de confiance, statut par notion, parcours ordonné et adapté                                                                                                                      |
| 6   | Modules et quiz   | Pré-test, explication, utilité, exemples progressifs, docs officielles, exercice (sans exécution), quiz à rappel actif (réponse écrite, prédiction de sortie, QCM), correction expliquée, « explique-moi autrement » |
| 7   | Révision et suivi | Rappels espacés mélangeant les notions, file « À faire aujourd'hui », progression par TP, reprise                                                                                                                    |

### V2 — Pratique

- Éditeur Monaco, exécution JavaScript isolée **dans le navigateur**, tests automatiques, indices progressifs, explication des erreurs.
- Mode accompagnement TP (erreur de compilation, ESLint, extrait de code, consigne).
- Assistant pédagogique conversationnel qui connaît le profil de l'étudiant.

### V3 — Ancrage

- Flashcards, exercices ciblés sur les erreurs, réévaluation complète, recommandations personnalisées, historique détaillé, graphe visuel des dépendances.

### Hors périmètre (toutes versions, sauf décision contraire)

- Exécution de code utilisateur sur le serveur.
- Correction automatique du TP complet de l'étudiant.
- Application mobile native, mode hors ligne.
- Espace enseignant, partage social, classement.

## Statuts d'une notion

| Statut          | Signification          | Déclencheur                                                                            |
| --------------- | ---------------------- | -------------------------------------------------------------------------------------- |
| `NOT_EVALUATED` | Non évaluée            | État initial                                                                           |
| `TO_LEARN`      | À apprendre            | Diagnostic < 40 %                                                                      |
| `TO_REVIEW`     | À réviser              | Diagnostic ≥ 40 %, une seule réussite, ou rappel échoué sur une notion maîtrisée       |
| `IN_PROGRESS`   | En cours d'acquisition | Module commencé                                                                        |
| `MASTERED`      | Maîtrisée              | Au moins 2 réussites (≥ 80 %) séparées d'au moins un jour, hors réponses « au hasard » |

Les seuils sont des valeurs de départ, réglables dans la configuration.

## Indicateurs de réussite V1

- Un étudiant peut, sans aide, importer un TP et terminer le premier module en moins de 15 minutes.
- L'analyse d'un énoncé de 5 pages coûte moins de 0,05 € de requêtes IA (à mesurer).
- Aucun accès aux données d'un autre utilisateur (tests d'autorisation verts).

## Contraintes

TypeScript strict, frontend/backend séparés, validation serveur (Zod), secrets hors Git, RGPD (minimisation, suppression du compte), coûts IA plafonnés, tests des fonctionnalités critiques, interface en français, accessibilité WCAG 2.2 AA visée.

## Parcours utilisateurs principaux (V1)

### P1 — Premier lancement

1. L'étudiant arrive sur la page d'accueil, crée un compte (e-mail + mot de passe).
2. Il indique son niveau ressenti (facultatif) et voit un tableau de bord vide avec un seul appel à l'action : « Importer un TP ».

### P2 — Importer et analyser un TP

1. Il dépose un PDF ou un Markdown, ou colle le texte de l'énoncé, et donne un titre.
2. L'application affiche l'avancement de l'analyse (annoncé aux lecteurs d'écran).
3. Il voit : objectifs du TP, technologies, liste des notions nécessaires, regroupées par technologie, avec leurs dépendances.
4. En cas d'échec (fichier illisible, quota atteint) : message clair et action possible (réessayer, coller le texte).

### P3 — Évaluer son niveau

1. Depuis le TP, il lance l'évaluation : quelques questions courtes, une à la fois, avec « Je ne sais pas » toujours proposé.
2. À la fin, il voit chaque notion avec son statut, et combien de notions seront sautées.

### P4 — Suivre son parcours

1. Le parcours affiche les notions dans l'ordre, l'étape courante en avant, les notions maîtrisées repliées.
2. Il ouvre un module (5 minutes maximum) : pré-test (1–2 questions avant le cours) → explication simple → utilité en projet → exemples progressifs → documentation officielle → exercice → quiz de validation.
3. Une étape à l'écran. Boutons « Continuer » et « Explique-moi autrement ».
4. Au quiz, il répond (texte libre, prédiction de sortie ou QCM) puis indique sa confiance. Chaque réponse reçoit une correction expliquée. ≥ 80 % → première réussite, la notion revient en rappel le lendemain ; sinon, retour ciblé sur l'étape concernée.

### P5 — Réviser chaque jour

1. À la connexion, le tableau de bord affiche « À faire aujourd'hui » : les rappels dus (quelques questions courtes mélangeant notions et TP) puis « Reprendre : <notion>, étape 3/5 ».
2. Chaque rappel réussi espace le suivant (J+1, J+3, J+7, J+21…) ; un rappel raté le ramène au lendemain.
3. Il voit sa progression par TP et ses notions par statut.

### P6 — Gérer ses données

1. Dans « Compte », il exporte ses données (JSON) ou supprime son compte après confirmation explicite.
2. Il peut supprimer un TP isolé.

## Choix pédagogiques pour réviser efficacement (retenus le 14/12/2026)

Le seul but du produit est que l'étudiant retienne et sache appliquer. Ces choix s'appuient sur des effets bien établis en sciences de l'apprentissage. Leopold les a tous retenus pour la V1.

| #   | Option                                                                                                                                              | Effet visé                                                     | Impact sur le plan                                                                                     |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| O1  | **Rappels espacés dès la V1** : chaque notion validée revient en quiz court à J+1, J+3, J+7, J+21…                                                  | Effet d'espacement : on oublie beaucoup moins                  | `nextReviewAt` existe déjà ; ajoute une file « À revoir aujourd'hui » en phase 6 (≈ 1 jour de travail) |
| O2  | **Essayer avant d'expliquer** : chaque module commence par 1–2 questions sur la notion, avant le cours                                              | Pré-test : l'erreur prépare l'apprentissage                    | Ordre des étapes du module changé, pas de surcoût                                                      |
| O3  | **Modules très courts** : 3 à 5 écrans, 5 minutes maximum par notion ; découper les notions trop larges                                             | Charge cognitive faible, sessions faciles à reprendre          | Contrainte ajoutée au prompt d'analyse et au prompt de module                                          |
| O4  | **Mélanger les notions en révision** : une session de rappel alterne plusieurs notions et plusieurs TP                                              | Entrelacement : apprendre à reconnaître quelle notion utiliser | Simple tri aléatoire pondéré dans la file de révision                                                  |
| O5  | **Maîtrise = plusieurs réussites espacées** : une notion n'est `MASTERED` qu'après ≥ 2 réussites séparées d'au moins un jour                        | Évite la fausse maîtrise d'après-cours                         | Seuils de statut revus (calcul pur, testé)                                                             |
| O6  | **Rappel actif plutôt que relecture** : questions où l'étudiant écrit ou prédit (« que va afficher ce code ? ») plutôt que QCM seuls                | Récupération en mémoire, plus efficace que la reconnaissance   | Nouveaux types de question ; correction des réponses libres par l'IA = coût à surveiller               |
| O7  | **Indice de confiance** : après chaque réponse, « J'étais sûr / J'ai hésité / Au hasard »                                                           | Repère les réussites par chance, cible mieux les révisions     | Un champ de plus sur `QuizAttempt`                                                                     |
| O8  | **V1 resserrée** : importer → extraire les notions → tester → cours courts → rappels. Historique détaillé et graphe des dépendances visuel reportés | Arriver plus vite à un outil qui fait réviser                  | Phases 4–6 réorganisées ; tableau de bord réduit à « À faire aujourd'hui » + progression               |
