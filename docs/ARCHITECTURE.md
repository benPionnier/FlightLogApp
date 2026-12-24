# FlightLogApp — Documentation technique

> Base de travail pour ajouter des fonctionnalités. Reflète l'état du code en décembre 2026.

## 1. Vue d'ensemble

FlightLogApp est un **front-end Angular** de carnet de vol. Il consomme une **API REST externe** (hors de ce dépôt) qui expose les pilotes, leur hangar et, à terme, leurs vols.

Fonctionnalités actuelles :

| Fonctionnalité | Où |
|---|---|
| Lister les pilotes dans une liste déroulante | `App` (`src/app/app.ts`) |
| Créer un pilote (dialogue) | `PilotComponent` |
| Modifier un pilote (dialogue) | `PilotComponent` |
| Supprimer un pilote, avec confirmation en ligne | `PilotComponent` |
| Lister les planeurs du hangar du pilote sélectionné (tableau) | `HangarComponent` |
| Ajouter un planeur au hangar, modifier ses caractéristiques, le retirer du hangar (dialogue) | `GliderComponent` |

Pas encore implémenté : 
- les **vols** (`flightLogs`) du pilote (tableau, ajout, modification et suppression), 
- le contenu de l'onglet **Flights** : `App` l'affiche pour le pilote sélectionné, avec un texte provisoire,
- le routage, 
- l'authentification.

## 2. Stack technique

| Élément | Version / choix |
|---|---|
| Framework | Angular 21 (composants **standalone**, nouveau control flow `@if` / `@for`) |
| UI | Angular Material 21 (Material 3), thème `azure` / `blue`, police Roboto |
| Formulaires | `ReactiveFormsModule` (sélection du pilote) et `FormsModule` / `ngModel` (dialogues pilote et planeur) |
| HTTP | `HttpClient` via `provideHttpClient()` |
| Réactivité | RxJS 7.8 ; signals pour l'état des dialogues et du hangar. Application **zoneless** : pas de `zone.js` |
| Tests | Vitest 4 + jsdom, lancés par `@angular/build:unit-test` |
| Formatage | Prettier (`printWidth: 100`, `singleQuote: true`) |
| Langage | TypeScript 5.9 |

## 3. Démarrage

```powershell
npm install
```

```powershell
npm start
```

L'application tourne sur `http://localhost:4200`. Elle attend l'API sur `https://localhost:7262/api/v1` (voir `src/environments/environment.ts`) : lancez l'API avant, sinon la liste des pilotes reste vide et un message d'erreur s'affiche en bas de l'écran.

```powershell
npm test
```

```powershell
npm run build
```

Le dossier `.claude/launch.json` déclare le serveur `flight-log-app` (port 4200) pour la prévisualisation dans Claude.

## 4. Structure du projet

```
src/
├── main.ts                      # bootstrapApplication(App, appConfig)
├── index.html
├── material-theme.scss          # mat.theme() : couleurs, typo, densité
├── styles.css                   # styles globaux (vide)
├── environments/
│   └── environment.ts           # apiBaseUrl
└── app/
    ├── app.config.ts            # providers globaux (HTTP, router, dates FR)
    ├── app.routes.ts            # routes (vide pour l'instant)
    ├── app.ts / .html / .css    # composant racine : sélection + actions pilote
    ├── app.spec.ts
    ├── models/
    │   ├── Glider.ts            # planeur + mapping JSON
    │   └── Pilot.ts             # classe métier + mapping JSON
    ├── services/
    │   ├── error-notifier.service.ts # message d'erreur à l'utilisateur (snackbar) + console
    │   ├── glider.service.ts    # catalogue /gliders et hangar /pilots/{id}/gliders
    │   └── pilot.service.ts     # CRUD HTTP /pilots
    ├── components/
    │   ├── glider/              # dialogue ajout / édition / retrait d'un planeur
    │   ├── hangar/              # tableau des planeurs du pilote (onglet Hangar)
    │   └── pilot/               # dialogue création / édition / suppression
    │       ├── pilot.component.ts / .html
    │       └── pilot.component.spec.ts
    └── shared/
        ├── dialog-form.css      # style commun des dialogues à formulaire
        ├── flight-time.ts       # minutes <-> « 203h04 »
        ├── fr-date-adapter.ts   # saisie des dates en jj/mm/aaaa
        ├── iso-date.ts          # « yyyy-MM-dd » <-> Date locale
        └── logbook-totals.ts    # reports et totaux d'un carnet (règles C3 à C6)
```

Convention : **un dossier par couche** (`models`, `services`, `components`, `shared`) puis un sous-dossier par composant.

## 5. Architecture

```mermaid
flowchart LR
    subgraph Front["FlightLogApp (Angular)"]
        App["App<br/>(composant racine)"]
        Dlg["PilotComponent<br/>(MatDialog)"]
        Svc["PilotService"]
        Model["Pilot<br/>(modèle)"]
        Hangar["HangarComponent<br/>(onglet Hangar)"]
        GDlg["GliderComponent<br/>(MatDialog)"]
        GSvc["GliderService"]
        GModel["Glider<br/>(modèle)"]
    end
    API[("API REST<br/>/api/v1")]

    App -- "open(data: {pilot})" --> Dlg
    Dlg -- "afterClosed(): PilotDialogResult" --> App
    App -- getPilots --> Svc
    Dlg -- "create / update / delete" --> Svc
    Svc -- HttpClient --> API
    Svc -- "Pilot.fromJson" --> Model
    App -- "[pilot]" --> Hangar
    Hangar -- "open(data: {pilotId, glider})" --> GDlg
    GDlg -- "afterClosed(): GliderDialogResult" --> Hangar
    Hangar -- "getHangar / getFlownRegistrations" --> GSvc
    GDlg -- "getGliders / addToHangar / updateGlider / removeFromHangar" --> GSvc
    GSvc -- HttpClient --> API
    GSvc -- "Glider.fromJson" --> GModel
```

### Couches

- **Modèle** (`models/`) : classes TypeScript avec un constructeur à objet d'options, des méthodes métier (`getFullName()`) et une fabrique `static fromJson(json)` qui normalise la réponse API.
- **Service** (`services/`) : `@Injectable({ providedIn: 'root' })`, injecté par `inject()`. Chaque méthode renvoie un `Observable<Modèle>` déjà mappé via `fromJson`. Le service ne garde **aucun état** (pas de cache).
- **Composant racine** (`App`) : détient la liste `pilots` en mémoire et la met à jour localement à partir du résultat du dialogue (pas de rechargement depuis l'API).
- **Hangar** (`HangarComponent`) : reçoit le pilote par `input()`, recharge la liste quand l'`id` du pilote change (`switchMap` : une réponse tardive du pilote précédent est ignorée), puis la met à jour localement à partir du résultat du dialogue.
- **Dialogues** (`PilotComponent`, `GliderComponent`) : reçoivent les données par `MAT_DIALOG_DATA`, appellent le service eux-mêmes, puis se ferment avec un résultat typé.
- **Shared** (`shared/`) : éléments transverses et fonctions pures (dates, durées, totaux du carnet).
- **Erreurs** : dans le `error` d'un `subscribe`, appeler `ErrorNotifier.notify(message, error)`. Il affiche une snackbar et écrit le détail dans la console.
- **État modifié dans un callback asynchrone** : utiliser un `signal`. Sans `zone.js`, changer un champ simple dans un `subscribe` ne rafraîchit pas l'écran.

### Configuration globale (`app.config.ts`)

| Provider | Rôle |
|---|---|
| `provideBrowserGlobalErrorListeners()` | Remonte les erreurs non gérées |
| `provideHttpClient()` | Active `HttpClient` |
| `provideRouter(routes)` | Routage (aucune route pour l'instant) |
| `provideNativeDateAdapter()` + `FrDateAdapter` | Dates natives, saisie `jj/mm/aaaa` |
| `MAT_DATE_LOCALE = 'fr-FR'` | Affichage des dates en français |

## 6. Modèle de données

### `Pilot`

| Champ | Type | Remarque |
|---|---|---|
| `id` | `string` | Vide (`""`) pour un nouveau pilote ; attribué par l'API |
| `firstName` | `string` | Obligatoire (formulaire) |
| `lastName` | `string` | Obligatoire |
| `birthDay` | `string` | Format **`yyyy-MM-dd`** |
| `licenseNumber` | `string` | Obligatoire |
| `flightLogs` | `any[]` | Non typé, non utilisé dans l'UI — point d'entrée de la future fonctionnalité Vols |

`Pilot.fromJson` gère deux incohérences de l'API :
- la casse du champ date (`birthDay` **ou** `birthday`) ;
- un datetime ISO complet, tronqué aux 10 premiers caractères.

### `Glider`

| Champ | Type | Remarque |
|---|---|---|
| `registration` | `string` | Clé, non modifiable après création ; enregistrée en majuscules et sans espaces autour. Lettres, chiffres et tirets (contrôle du formulaire, à l'ajout seulement) |
| `type` | `string` | Obligatoire (formulaire) ; peut être `null` côté API |
| `wingspan` | `number \| null` | Mètres entiers, de 1 à 99 (formulaire), 15 par défaut ; `null` seulement quand le champ est vide |
| `isSingleSeat` | `boolean` | Monoplace ; `false` par défaut |

### Gestion des dates

Les dates circulent en **chaîne `yyyy-MM-dd`** entre le modèle et l'API, et en **`Date` locale** dans le datepicker. La conversion est faite par `toDate()` / `toIsoDate()` (`shared/iso-date.ts`), qui évitent volontairement `new Date("yyyy-MM-dd")` et `toISOString()` (décalage UTC d'un jour). `FrDateAdapter` corrige la saisie clavier (`04/03/1980` = 4 mars, pas 3 avril) et rejette les dates impossibles (`31/02/2000`).

> Pour toute nouvelle date (ex. date de vol), réutiliser ces fonctions.

### Durées et totaux

Les durées sont des **minutes entières**, côté API comme côté front ; `formatFlightTime` / `parseFlightTime` ne servent qu'à l'affichage et à la saisie. `computePageTotals(priorHours, pages)` calcule les reports et totaux de toutes les pages à partir des heures antérieures. Il est testé sur les exemples de REGLES-METIER.

## 7. Contrat de l'API

Base : `environment.apiBaseUrl` = `https://localhost:7262/api/v1`

| Méthode | URL | Corps | Réponse attendue |
|---|---|---|---|
| `GET` | `/pilots` | — | `PilotApiDto[]` |
| `GET` | `/pilots/{id}` | — | `PilotApiDto` (méthode non utilisée par l'UI) |
| `POST` | `/pilots` | `Pilot` | `PilotApiDto` créé (avec `id`) |
| `PUT` | `/pilots/{id}` | `Pilot` sans `flightLogs` | `PilotApiDto` **ou** `204 No Content` (le service renvoie alors le pilote envoyé) |
| `DELETE` | `/pilots/{id}` | — | vide |

`PilotApiDto` : `{ id, firstName, lastName, birthDay, licenseNumber }`. Le schéma OpenAPI annonce `birthday` et `flightLogs`, mais l'API renvoie `birthDay` et omet `flightLogs`.

### Autres ressources

Le front utilise `/gliders` (sauf `DELETE`), `/pilots/{id}/gliders` et `/pilots/{id}/flightlogs` (seulement les immatriculations des vols). Les autres ressources ne sont pas encore utilisées.

Contrat publié par l'API : `https://localhost:7262/openapi/v1.json`. Chaque ressource offre `GET` (liste et unitaire), `POST` (201), `PUT` (204) et `DELETE` (204). Les erreurs 400 / 404 ont en général un corps JSON `ProblemDetails` ; seuls le hangar (404 / 409) et le refus métier de `POST /flights` (400) renvoient un message texte. Ne pas afficher `error.error` sans vérifier son type.

| Ressource | Clé | Champs |
|---|---|---|
| `/gliders` | `registration` | `type`, `wingspan` (15 par défaut), `isSingleSeat` |
| `/flightlogs` | `id` | `flightLogNumber`, `pilotId`, `pageCount` (1 à 125), `flightsPerPage` (1 à 12), `pages` |
| `/pages` | `id` | `flightLogId`, `pageNumber`, `previousPageFlightTimeTotal`, `previousPageDualFlightTimeTotal`, `previousPagePilotFlightTimeTotal`, `previousPageInstructorFlightTimeTotal`, `flights` |
| `/flights` | `id` | `pageId`, `lineNumber` (1 à 12), `date`, `gliderRegistration`, `function`, `flightType`, `launchMethod`, `dualFlightTime`, `pilotFlightTime`, `instructorFlightTime`, `comments` (2000 caractères au plus) |

Constaté sur l'API locale en décembre 2026 :

- les durées sont en **minutes** ; une colonne vide vaut `0` ;
- sur `/flightlogs` et `/pages`, `pages` et `flights` sont renvoyés à `null`, même en lecture unitaire ;
- pour les carnets d'un pilote, utiliser `/pilots/{id}/flightlogs` (ci-dessous), qui renvoie tout imbriqué ;
- `/gliders` est un catalogue **commun à tous les pilotes** : ne pas utiliser son `DELETE` pour retirer un planeur d'un hangar. Un `PUT` modifie le planeur pour **tous** les pilotes.

### Routes par pilote

> Disponibles sur `main` de FlightLogAPI, avec `pageCount`, `flightsPerPage` et `lineNumber`.

| Méthode | URL | Corps | Réponse | Règles |
|---|---|---|---|---|
| `GET` | `/pilots/{id}/gliders` | — | Planeurs du hangar, triés par immatriculation | H1 |
| `POST` | `/pilots/{id}/gliders` | `{ registration }` | `201` et le planeur ; `404` si le pilote ou le planeur n'existe pas ; `409` s'il est déjà dans le hangar | H2 |
| `DELETE` | `/pilots/{id}/gliders/{registration}` | — | `204` ; `404` s'il n'est pas dans le hangar ; `409` s'il est utilisé dans un vol du pilote | H3 |
| `GET` | `/pilots/{id}/flightlogs` | — | Carnets triés par numéro, avec pages, vols (triés par ligne) et planeurs | V1 à V3, C1 |

- Les deux `GET` renvoient `[]` si le pilote est inconnu ou n'a rien.
- Un planeur absent du catalogue doit d'abord être créé par `POST /gliders`.
- `pageCount` et `flightsPerPage` sont ignorés par `PUT /flightlogs/{id}` (C9).
- L'API **ne contrôle pas** que le planeur d'un vol est dans le hangar (L2), qu'une page n'est pas pleine (C2) ni que `lineNumber` est unique dans la page : c'est au front de le garantir.

Les heures antérieures (C4) sont stockées dans les champs `previousPage…` de la page 1. Pour les pages suivantes, le front recalcule les reports et n'utilise pas les valeurs stockées, qui deviendraient fausses après la correction d'un ancien vol.

À confirmer : la signification des codes entiers `function`, `flightType` et `launchMethod` (valeurs observées : 1, 0 et 2).

## 8. Flux principaux

### Chargement
`App.ngOnInit` → `getPilots()` → `pilots` rempli, **premier pilote présélectionné**. En cas d'erreur : message par `ErrorNotifier`.

### Création / édition
1. `openPilotDialog(pilot | null)` ouvre `PilotComponent` (largeur 500px).
2. Le dialogue travaille sur une **copie** (`Pilot.fromJson(data.pilot)`), donc *Cancel* ne modifie rien.
3. Mode édition si `pilot.id` est renseigné → `updatePilot`, sinon `createPilot`.
4. Le flag `saving` empêche le double envoi et la fermeture du dialogue (*Cancel*, Échap, clic à l'extérieur) tant que l'API n'a pas répondu.
5. Fermeture avec `{ action: 'saved', pilot }` → `App` remplace ou ajoute le pilote et le sélectionne.

### Suppression
1. Bouton *Delete* (mode édition seulement) → `confirmingDelete = true` : les actions du dialogue sont remplacées par « Delete X? » + *No* / *Delete*.
2. `deletePilot(id)` → fermeture avec `{ action: 'deleted', id }`.
3. `App` retire le pilote et sélectionne le premier restant (ou `null`).

### Hangar

1. **Chargement** : `HangarComponent` appelle `getHangar(pilotId)`. Tant que la liste n'est pas chargée (ou si le chargement échoue), ni le tableau ni *Add glider* ne sont affichés.
2. **Ajout** : le dialogue charge le catalogue. Si l'immatriculation saisie y figure déjà, ses caractéristiques sont reprises et verrouillées ; la saisie précédente est rétablie si l'immatriculation redevient inconnue. `addToHangar` tente l'ajout au hangar ; sur `404`, il vérifie que le pilote existe (l'API répond aussi `404` pour un pilote inconnu), crée le planeur dans le catalogue puis recommence. Sur `409`, un message indique que le planeur est déjà dans le hangar (H2).
3. **Modification** : `updateGlider` modifie le catalogue, donc le planeur de tous les pilotes ; le dialogue le signale. L'immatriculation est en lecture seule.
4. **Retrait** : corbeille sur la ligne du tableau (le dialogue s'ouvre alors avec `removeOnly`, sans formulaire) ou bouton *Remove* du dialogue d'édition, avec confirmation → `removeFromHangar`. Les deux ne sont visibles que si le pilote n'a aucun vol sur ce planeur (H3) : `getFlownRegistrations` lit les immatriculations dans `/pilots/{id}/flightlogs`. Si cette lecture échoue, le retrait n'est pas proposé. Cette liste est relue au changement de pilote et à la réouverture de l'onglet Hangar. Le planeur reste dans le catalogue. Sur `409`, un message indique qu'il est utilisé dans un vol (vol ajouté entre-temps).

### Type de retour du dialogue

```ts
type PilotDialogResult =
  | { action: 'saved'; pilot: Pilot }
  | { action: 'deleted'; id: string };

type GliderDialogResult =
  | { action: 'saved'; glider: Glider }
  | { action: 'removed'; registration: string };
```

`undefined` = dialogue annulé. Ce modèle d'**union discriminée** est à reproduire pour les futurs dialogues.

## 9. UI et style

- Material 3 : utiliser les variables système `--mat-sys-*` (couleurs, typo) plutôt que des valeurs en dur. Exemple : `.delete-button` s'appuie sur `--mat-sys-error`.
- La classe `.mat-headline-large` de `app.css` applique la typo M3.
- Formulaires : `mat-form-field appearance="outline"`, lignes en `flex-wrap` (`.form-row`), messages via `<mat-error>` avec `@if`.
- Dialogues à formulaire : réutiliser `shared/dialog-form.css` dans `styleUrls`.
- Icônes : `mat-icon` (police Material Icons).
- Budget CSS par composant : 4 kB (alerte) / 8 kB (erreur) en build production.
- Les libellés de l'interface sont en **anglais**, les commentaires du code en anglais.

## 10. Tests

- Fichiers `*.spec.ts` à côté du code, exécutés par Vitest (`vi.fn()`, `describe`/`it`/`expect` globaux).
- Les services sont **remplacés par des stubs** (`{ provide: PilotService, useValue: ... }`) : aucun test n'appelle l'API.
- Pour un dialogue : fournir `MatDialogRef` (stub avec `close: vi.fn()`), `MAT_DIALOG_DATA` et `provideNativeDateAdapter()`.
- Interaction par le DOM (`button.click()` puis `await fixture.whenStable()`).

Couverture actuelle : création de `App` et du titre ; création de `PilotComponent`, absence de *Delete* en création, suppression confirmée et refusée. Sont aussi couverts : la sauvegarde et les erreurs du dialogue, `PilotService`, `Pilot.fromJson`, le hangar (`HangarComponent`, `GliderComponent`, `GliderService`, `Glider`), `ErrorNotifier`, les dates, les durées et les totaux. **Non couverts** : `FrDateAdapter`, la mise à jour de la liste dans `App`.

## 11. Ajouter une fonctionnalité : recette

Exemple : **gérer les vols d'un pilote** (`FlightLog`).

1. **Modèle** — `src/app/models/FlightLog.ts` : classe avec constructeur à options, `fromJson`, champs typés (date au format `yyyy-MM-dd`). Remplacer `flightLogs: any[]` par `FlightLog[]` dans `Pilot` et mapper dans `Pilot.fromJson`.
2. **Service** — `src/app/services/flight-log.service.ts` : `providedIn: 'root'`, `inject(HttpClient)`, URL bâtie sur `environment.apiBaseUrl`, un type `...ApiDto`, mapping `fromJson` dans un `pipe(map(...))`. Vérifier le contrat réel de l'API (ex. `/pilots/{id}/flightlogs` ou `/flightlogs`).
3. **Composant** — `ng generate component components/flight-log` puis passer en standalone avec les modules Material importés explicitement. Pour un formulaire en dialogue : reprendre le schéma `PilotDialogData` / `PilotDialogResult`.
4. **Branchement** — soit dans `app.html` (dans l'onglet concerné, en passant `selectedPilot()` en `input()` ; les onglets ne sont pas recréés au changement de pilote, le composant doit donc recharger ses données quand cet `input()` change), soit via une **route** dans `app.routes.ts` + `<router-outlet>` dans `app.html` si l'application devient multi-pages.
5. **Dates et durées** — réutiliser `shared/iso-date.ts` et `shared/flight-time.ts`.
6. **Tests** — un `*.spec.ts` par composant et service, avec stubs ; pour un service, utiliser `provideHttpClientTesting()` et `HttpTestingController`.
7. **Vérifier** — `npm test`, `npm run build`, puis l'application avec l'API démarrée.

### Checklist rapide

- [ ] Modèle avec `fromJson`, pas de `any`
- [ ] Service sans état, `Observable` mappé
- [ ] Composant standalone, imports Material explicites
- [ ] Erreurs HTTP gérées : `ErrorNotifier.notify` et `saving` remis à `false`
- [ ] Protection contre le double envoi
- [ ] Variables `--mat-sys-*` pour le style
- [ ] Tests avec stubs, aucun appel réseau

## 12. Dette technique et points d'attention

| Point | Où | Suggestion |
|---|---|---|
| `flightLogs: any[]` | `Pilot.ts`, `pilot.service.ts` | Modèle `FlightLog` |
| Une seule configuration d'environnement | `environment.ts` | Ajouter `environment.development.ts` + `fileReplacements` |
| Classe vide `AppModule` et imports inutilisés (`NgModule`, `MatSlideToggle`, `FormsModule`, `PilotService`… ) | `app.ts`, `pilot.component.ts` | Nettoyer |
| `@Inject(MAT_DIALOG_DATA)` en constructeur, alors que le reste utilise `inject()` | `pilot.component.ts` | Uniformiser sur `inject()` |
| Pas de routage | `app.routes.ts` | À introduire dès le 2e écran |
| `PilotComponent` est en réalité un dialogue | nommage | `PilotDialogComponent` si d'autres vues pilote arrivent |
| Mélange tabulations / espaces | `pilot.service.ts`, `Pilot.ts` | Lancer Prettier |
| Signals absents de la liste `pilots` d'`App`, pas d'`OnPush` | composants | Migration progressive |
| `README.md` = texte généré par Angular CLI | racine | Pointer vers ce document |
