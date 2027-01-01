# atelier vds planning

Un planner complet pour chacun, à partager avec ses proches : on sait où en est l'autre sans avoir à lui demander.

**Adresse prévue :** https://planning.ateliervds.fr

## Ce que fait l'app

- **Aujourd'hui** : ma journée (agenda, tâches, repas, sport, budget), et celle des personnes qui partagent leur planner avec moi (« Cours jusqu'à 17:00 », « Libre jusqu'à 14:00 »).
- **Agenda** : vues jour, semaine et mois, événements répétés. On ajoute des agendas comme dans Google Agenda :
  - **lien iCal** : mis à jour à l'ouverture du planner, au plus une fois par heure ;
  - **fichier `.ics`** : à réimporter quand il change ;
  - **agenda vide**, à remplir dans l'app.

  L'agenda des proches qui partagent leur planner avec moi s'affiche aussi dans le mien (une couleur par personne, à masquer d'un clic), et on peut chercher un événement.

- **Tâches** : pense-bête avec date facultative. Un invité en modification peut m'en laisser une.
- **Menus** : midi et soir, plats favoris avec ingrédients, liste de courses remplie depuis les menus. On garde son menu perso et on peut ouvrir des **menus communs**, avec leur propre liste de courses.
- **Budget** : revenus, dépenses, lignes fixes mensuelles (modifiables pour un seul mois ou pour la suite), plafond par catégorie, comptes joints.
- **Sport** : séances et objectif par semaine.
- **Eau** : verre à remplir sur l'accueil, objectif réglable.
- **Cycle** : règles, prochaines dates estimées, symptômes. La rubrique apparaît quand on choisit « Femme » dans son profil.
- **Objectifs** de l'année : case à cocher ou nombre à atteindre.
- **Animaux** : réserves (croquettes, pâtée, litière…) avec les jours restants et un bouton vers la liste de courses, soins répétés (vaccin, vermifuge…), pâtées aimées ou non. Ce qui presse s'affiche sur l'accueil.
- **Bibliothèque** : livres en cours, à lire, souhaités et lus (note, date de fin). On scanne le code-barres, ou on cherche un titre français dans le [catalogue de la BnF](https://catalogue.bnf.fr). Couvertures (et livres absents de la BnF) via [Open Library](https://openlibrary.org), puis la BnF. Les deux sont gratuits et sans clé.
- **Films et séries** : à voir, en cours (saison et épisode) et vus, avec note en demi-étoiles, coup de cœur, avis et journal par mois. Titres et affiches en français via [TMDB](https://www.themoviedb.org) (clé gratuite, à mettre dans `TMDB_KEY`).
- **Recherche et partage** : films et livres se cherchent, et chaque liste peut s'envoyer par lien.
- **Cadeaux** : listes à envoyer par lien. Les proches réservent sans compte.
- **Récap** : chiffres du mois comparés au précédent, et tableau de l'année.
- **Installable sur iPhone** : Safari → Partager → **Sur l'écran d'accueil**.

## Qui voit quoi

- Un planner est **privé par défaut**. On invite par un lien (page **Partage**), valable 7 jours et une seule fois.
- **Lecture** : voir sans modifier. **Modification** : ajouter, modifier, supprimer.
- Le partage va dans un sens : chacun invite l'autre. La personne qui accepte peut partager en retour au même moment.
- **Privé** : un événement (ou un agenda entier) devient « Occupé » chez les autres. Une tâche, une séance, une dépense ou un objectif privé est invisible, et absent des totaux. Les menus, les courses, l'eau, les animaux, les livres, les films et les listes de cadeaux n'ont pas cette option.
- **Cycle** : invisible pour les autres par défaut. Si la personne le rend visible, ses proches voient les dates et les estimations, jamais les symptômes ni les notes. Elle seule peut le modifier. Le sexe indiqué dans le profil n'est montré à personne.
- **Compte joint** : seuls ses titulaires le voient, et ils peuvent tous le modifier, quel que soit leur rôle sur le planner.
- **Menu commun** : même règle, seuls ses membres le voient et le modifient.
- **Liste de films ou de livres partagée** : toute personne qui a le lien voit les titres et les étoiles, jamais les avis ni les notes écrites. Seul le propriétaire crée ou coupe le lien.
- **Liste de cadeaux partagée** : toute personne qui a le lien voit la liste et peut réserver. Les réservations ne sont jamais envoyées au propriétaire connecté. Il peut couper le lien.
- Seul le propriétaire gère ses agendas importés. Le lien iCal ne quitte jamais le serveur.

## Démarrer en local

Prérequis : Node 22+ et Docker.

```bash
npm install
cp .env.example .env.local
cp .env.example .env            # lu par drizzle-kit
openssl rand -base64 32         # colle le résultat dans BETTER_AUTH_SECRET (dans les 2 fichiers)

npm run db:up                   # Postgres local dans Docker (port 5433)
npm run db:migrate              # crée les tables
npm run dev                     # http://localhost:3000
```

Crée un compte sur `/inscription` : tu arrives directement sur ton planner.

> Pour tester sur ton téléphone en local : `npm run dev -- -H 0.0.0.0`, puis ouvre `http://<ip-de-ton-mac>:3000` (même Wi-Fi).

### Commandes utiles

| Commande              | Effet                                                   |
| --------------------- | ------------------------------------------------------- |
| `npm run dev`         | Serveur de développement                                |
| `npm run check`       | Lint + types + tests                                    |
| `npm run format`      | Formate tout le code (la CI refuse un code mal formaté) |
| `npm run db:generate` | Crée une migration après avoir modifié un `schema.ts`   |
| `npm run db:migrate`  | Applique les migrations                                 |
| `npm run db:studio`   | Interface web pour voir et modifier la base             |

Avant chaque push : `npm run format && npm run check`.

## Comment c'est construit

Même socle que les autres projets de l'atelier : Next.js 16, Tailwind CSS 4, Neon + Drizzle, Better Auth, Vercel, GitHub Actions, Vitest. S'y ajoute **ical.js** pour lire les agendas.

```
src/
├─ app/(app)/
│  ├─ planner/[planner]/      # « moi » ou l'id de la personne chez qui on est
│  ├─ partage/                # invitations et rôles
│  ├─ invitation/[token]/     # accepter une invitation
│  └─ tableau-de-bord/        # profil
├─ app/liste/[token]/         # liste de cadeaux publique, sans compte
├─ app/collection/[token]/    # films ou livres partagés par lien
├─ features/
│  ├─ planner/access.ts       # ⭐ qui voit et modifie quoi
│  ├─ agenda/                 # occurrences.ts (répétitions, mise en page), ics.ts, sync.ts
│  ├─ budget/access.ts        # droits des comptes joints
│  ├─ menus/access.ts         # droits des menus communs
│  ├─ cycle/                  # access.ts (qui le voit), rules.ts (calculs)
│  ├─ collections/            # liens publics vers films et livres
│  └─ aujourdhui/ taches/ menus/ sport/ eau/
│     objectifs/ animaux/ livres/ films/ cadeaux/ recap/ profil/
├─ components/                # UI partagée
└─ lib/dates.ts               # tout est à l'heure de Paris
```

Pour ajouter une rubrique, copie `src/features/taches/`. Toute lecture passe par `getPlanner()`, avec `visibleTo()` pour cacher le privé ; toute écriture passe par `editPlanner()`, qui vérifie les droits et valide les données.

---

## Mise en ligne (une seule fois par projet)

### 1. GitHub

1. Pousse ce dossier dans un nouveau dépôt.
2. Dans **Settings → General**, coche **Template repository** sur ce dépôt-ci : chaque nouveau projet se crée ensuite avec **Use this template**.

### 2. Neon (base de données)

1. Crée un compte sur [neon.com](https://neon.com), puis un projet en région **AWS Europe (Frankfurt)**.
2. Copie la **connection string poolée** (`…-pooler…`) : c'est ta base de production.
3. **Account settings → API keys** : crée une clé (pour les bases de preview).
4. Note l'**ID du projet** (Settings → General).

### 3. Vercel (hébergement)

1. Crée un compte sur [vercel.com](https://vercel.com) avec GitHub, puis **Add New → Project** et importe le dépôt.
2. Dans **Settings → Environment Variables** :

   | Variable             | Production                | Preview                      |
   | -------------------- | ------------------------- | ---------------------------- |
   | `DATABASE_URL`       | URL poolée Neon           | _(injectée par la pipeline)_ |
   | `BETTER_AUTH_SECRET` | `openssl rand -base64 32` | une autre clé                |
   | `BETTER_AUTH_URL`    | `https://ton-domaine.fr`  | _(vide)_                     |
   | `TMDB_KEY`           | clé TMDB (films)          | la même                      |

3. **Settings → Deployment Protection → Protection Bypass for Automation** : génère un secret (pour que la pipeline puisse tester les previews).
4. En local : `npx vercel link`, puis ouvre `.vercel/project.json` pour récupérer `orgId` et `projectId`.
5. Crée un token sur [vercel.com/account/tokens](https://vercel.com/account/tokens).

`vercel.json` désactive les déploiements automatiques de Vercel : c'est la pipeline GitHub qui décide quand déployer, après les tests.

### 4. Secrets GitHub

Dans le dépôt : **Settings → Secrets and variables → Actions**.

| Type     | Nom                               | Valeur                   |
| -------- | --------------------------------- | ------------------------ |
| Secret   | `VERCEL_TOKEN`                    | token Vercel             |
| Secret   | `VERCEL_ORG_ID`                   | `orgId`                  |
| Secret   | `VERCEL_PROJECT_ID`               | `projectId`              |
| Secret   | `VERCEL_AUTOMATION_BYPASS_SECRET` | secret de l'étape 3.3    |
| Secret   | `PROD_DATABASE_URL`               | URL Neon de production   |
| Secret   | `NEON_API_KEY`                    | clé API Neon             |
| Variable | `NEON_PROJECT_ID`                 | ID du projet Neon        |
| Variable | `SITE_URL`                        | `https://ton-domaine.fr` |

Conseil : dans **Settings → Environments → production**, ajoute-toi en _required reviewer_ si tu veux valider chaque mise en prod d'un clic.

### 5. Nom de domaine OVH

1. Vercel → projet → **Settings → Domains** → ajoute `ton-domaine.fr` et `www.ton-domaine.fr`.
2. Vercel affiche les enregistrements DNS à créer. Dans OVH : **Web Cloud → Noms de domaine → ton domaine → Zone DNS** :
   - supprime les enregistrements `A` et `CNAME` existants pour `@` et `www` (ceux d'OVH par défaut) ;
   - ajoute le `A` pour `@` et le `CNAME` pour `www` avec **les valeurs exactes données par Vercel**.
3. Attends la propagation (quelques minutes à quelques heures). Le certificat HTTPS est automatique.
4. Si tu actives GitHub OAuth, mets la callback `https://ton-domaine.fr/api/auth/callback/github`.

> Un domaine, plusieurs projets : utilise des sous-domaines (`flechettes.ton-domaine.fr`, `repas.ton-domaine.fr`), un `CNAME` chacun vers Vercel.

---

## Comment marche la pipeline

```
Pull request ─► verify ─► branche Neon "preview/pr-N" ─► migrations ─► deploy preview ─► smoke test ─► lien commenté sur la PR
Push main    ─► verify ─► migrations prod ─► deploy prod ─► smoke test sur /api/health
PR fermée    ─► suppression de la branche Neon
```

`verify` = format, lint, types, tests, migrations sur une base vide, vérif que les migrations sont commitées, build. Si une étape échoue, rien n'est déployé.

Chaque PR a donc **son site et sa base à elle**, copie de la prod : tu peux tester une migration sans risque.
