# État d'avancement

_Dernière mise à jour : 14/12/2026_

## Où en est-on

La V1 « révision » tourne en local : connexion, cours, leçons pas à pas avec pré-test, exercices avec indices, quiz, fiches, révision espacée, compte (export et suppression). Le contenu est rédigé à partir des PDF de Leopold (YAML dans `content/`), pas généré par l'IA.

| Élément                                | Statut                                   |
| -------------------------------------- | ---------------------------------------- |
| Cadrage (documents)                    | Validé                                   |
| Socle (monorepo, CI, Docker, Prisma)   | Fait                                     |
| Connexion (nom d'utilisateur + mdp)    | Fait                                     |
| Parcours de révision (O1–O8)           | Fait                                     |
| Cours CDA-M02 (14 chapitres, 133 quiz) | Fait                                     |
| PWA, examen blanc, jeu, flash          | Fait                                     |
| Mise en ligne Vercel + Neon            | Configurée (`vercel.json`), non déployée |
| Import de TP, analyse IA, podcast      | Plus tard                                |

## Vérifié

- `npm run lint`, `npm run typecheck`, `npm test` (42 tests), `prettier --check` : verts le 14/12.
- `content:check` et `content:import` : 13 chapitres valides, importés dans la base locale.
- Builds Vercel rejoués en local (web, puis API avec migrations et import).
- Parcours essayé dans un navigateur : chapitres 1 à 13 sur mobile (332 écrans, aucun débordement), examen blanc complet, fiches relues hors réseau, mode jeu (défilement, raccourcis, pause) à 390 px, 420×600 et sur ordinateur.

## Non vérifié

- Déploiement réel sur Vercel et connexion à Neon.
- `npm audit --omit=dev` : 3 alertes « high » via l'outillage Prisma (effect), pas dans le code livré au navigateur.

## Décisions prises

- 14/12 : options O1 à O8, Better Auth, nom Learn, login sans e-mail, Neon au lieu de Supabase.
- 14/12 : contenu rédigé par Claude à partir des PDF, pas par l'IA dans l'app.
- 14/12 : Vercel en deux services (`web`, `api`), migrations et import du contenu à chaque build.

## À faire par Leopold

1. Brancher Neon au projet Vercel (variables `DATABASE_URL` et `DATABASE_URL_UNPOOLED`).
2. Ajouter `BETTER_AUTH_SECRET` (32 caractères minimum) et `ALLOW_SIGNUP=true`, déployer, créer son compte, puis passer `ALLOW_SIGNUP=false`.
