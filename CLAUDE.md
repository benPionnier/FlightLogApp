# CLAUDE.md

Front-end Angular 21 (Material 3, Vitest) d'un carnet de vol de vol à voile. Il consomme une API REST externe, hors de ce dépôt.

## Documentation à lire selon la tâche

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) : structure, contrat de l'API, flux, recette pour ajouter une fonctionnalité, dette technique. À lire avant d'ajouter un modèle, un service ou un composant.
- [docs/REGLES-METIER.md](docs/REGLES-METIER.md) : règles numérotées (H = hangar, V = vols, C = carnet, L = ligne de vol) et exemples de totaux chiffrés. **À lire avant tout travail sur le hangar ou les vols.** Le hangar est implémenté ; les vols et les carnets ne le sont pas encore : pour eux, ce document est la spécification.

Mettre à jour ces documents quand un changement les rend faux.

## Commandes

```powershell
npm start                                                       # http://localhost:4200
npm run build                                                   # build de production
npm test -- --watch=false                                       # tous les tests, une seule passe
npm test -- --watch=false --include='src/app/app.spec.ts'       # un seul fichier
npx prettier --check <fichiers>                                 # formatage
```

- Sans `--watch=false`, `npm test` peut rester en mode watch.
- L'application attend l'API sur `https://localhost:7262/api/v1` (`src/environments/environment.ts`). Sans elle, la liste des pilotes reste vide et un message d'erreur s'affiche.
- Le build affiche un avertissement de budget déjà connu (bundle initial d'environ 880 kB pour 500 kB). Il n'échoue qu'à partir de 1 MB.
- Ni ESLint ni tests e2e : `ng lint` et `ng e2e` ne sont pas configurés, même si le README cite `ng e2e`.

## Conventions

- **Langue** : interface, code et commentaires en anglais ; documentation et messages de commit en français (préfixes Conventional Commits, ex. `test(pilot): …`).
- **Modèles** (`models/`) : classe avec constructeur à objet d'options et `static fromJson()` qui normalise la réponse de l'API. Pas de nouveau `any`.
- **Services** (`services/`) : sans état, `providedIn: 'root'`, méthodes renvoyant un `Observable` déjà mappé par `fromJson`.
- **Composants** : standalone, modules Material importés explicitement, `inject()` plutôt que l'injection par constructeur, `@if` / `@for`.
- **Erreurs HTTP** : `ErrorNotifier.notify(message, error)`, pas de `console.error` seul.
- **Dialogues** : suivre `PilotComponent` : travail sur une copie, flag `saving` contre le double envoi (remis à `false` en cas d'erreur), fermeture avec une union discriminée (`PilotDialogResult`), `undefined` si annulé.
- **Style** : variables `--mat-sys-*`, pas de couleur ni de police en dur.
- **Tests** : `*.spec.ts` à côté du code, `vi.fn()`, services remplacés par des stubs, aucun appel réseau.

## Pièges

- **Dates** : `yyyy-MM-dd` (chaîne) côté modèle et API, `Date` locale dans le datepicker. Ne jamais convertir avec `new Date('yyyy-MM-dd')` ou `toISOString()` : le jour peut se décaler. Utiliser `toDate` / `toIsoDate` de `shared/iso-date.ts`.
- **Zoneless** : pas de `zone.js`. Un état modifié dans un `subscribe` doit être un `signal`, sinon l'écran ne se rafraîchit pas.
- **Durées** : minutes entières partout, formatées seulement à l'affichage (`shared/flight-time.ts`).
- **Saisie des dates** : `FrDateAdapter` impose jj/mm/aaaa. Ne pas le remplacer par l'adaptateur natif.
- **API** : la date de naissance peut arriver sous `birthDay` ou `birthday`, et `PUT` peut répondre `204` sans corps. `Pilot.fromJson` et `PilotService` gèrent ces cas.
- **Planeurs** : `/gliders` est un catalogue commun à tous les pilotes, le hangar n'en référence qu'une partie. Retirer un planeur passe par `/pilots/{id}/gliders`, jamais par `DELETE /gliders`.
- **Liste des pilotes** : `App` la met à jour localement à partir du résultat du dialogue, sans la recharger.
- **Prettier** : la plupart des fichiers existants ne sont pas conformes. Formater le code ajouté, sans reformater un fichier entier dans un changement fonctionnel.
