# FlightLogApp — Règles d'utilisation

> Règles fonctionnelles de l'application. Elles servent de référence pour les développements à venir (carnets de vol) et pour les tests. Pour l'architecture technique, voir [ARCHITECTURE.md](ARCHITECTURE.md).

Toutes les données affichées dans les onglets **Hangar** et **Vols** concernent le **pilote sélectionné**.

## 1. Onglet Hangar

| # | Règle |
|---|---|
| H1 | Le hangar contient les planeurs / aéronefs utilisés par le pilote sélectionné. |
| H2 | Un planeur (identifié par son immatriculation) ne peut figurer **qu'une seule fois** dans le hangar d'un pilote (même si le planeur peut être utilisé par plusieurs pilotes). |
| H3 | Un planeur utilisé dans au moins une ligne de vol du pilote **ne peut pas être retiré** de son hangar. Le retrait n'est alors pas proposé. |
| H4 | Les caractéristiques d'un planeur (type, envergure, nombre de places) sont **communes à tous les pilotes** : les modifier depuis un hangar les modifie pour tous. À l'ajout d'un planeur déjà connu, elles sont reprises telles quelles. |
| H5 | L'**immatriculation** d'un planeur n'est **plus modifiable** une fois le planeur créé. |

## 2. Onglet Vols

| # | Règle |
|---|---|
| V1 | Un pilote possède **un ou plusieurs** carnets de vol. |
| V2 | Les carnets de vol se suivent dans l'ordre chronologique. |
| V3 | À l'ouverture de l'onglet, le **dernier** carnet de vol est sélectionné par défaut. |

## 3. Carnet de vol

Un carnet de vol contient des pages numérotées. Le nombre de pages et le nombre de vols par page peuvent différer d'un carnet à l'autre.

### Création d'un carnet

Informations à renseigner à la création :

| Information | Description |
|---|---|
| Nombre de pages | Nombre de pages du carnet |
| Nombre de vols par page | Nombre de lignes de vol que contient chaque page du carnet |
| Heures antérieures : double commande | hdv en double commande avant la délivrance du carnet |
| Heures antérieures : commandant de bord | hdv en commandant de bord avant la délivrance du carnet |
| Heures antérieures : instructeur | hdv instructeur avant la délivrance du carnet (0h00 par défaut) |

Le **total général** des heures antérieures n'est pas saisi : l'application le **calcule** (double commande + commandant de bord + instructeur) et l'affiche.

### Règles

| # | Règle |
|---|---|
| C1 | À l'affichage d'un carnet, la **page en cours de saisie** est sélectionnée par défaut : la dernière page contenant un vol, ou la page suivante si celle-ci est pleine (voir C10). Un carnet sans vol s'ouvre sur la **première page**, un carnet plein sur sa **dernière page**. |
| C2 | Une page contient au maximum le **nombre de vols par page** renseigné à la création du carnet. |
| C3 | **Haut de page — Report** : les totaux reprennent les « totaux à reporter » de la page précédente. |
| C4 | Sur la **première page** d'un carnet, le report est alimenté par les **heures antérieures** renseignées à la création du carnet. |
| C5 | **Bas de page — Totaux à reporter** : pour chaque colonne, total = report de la page + somme des vols de la page. |
| C6 | **Bas de page — Total général** : somme des trois totaux à reporter (double commande + commandant de bord + instructeur), affichée en heures et minutes. |
| C7 | Quand un carnet est **plein** (toutes les lignes de toutes ses pages sont remplies), l'application **propose** au pilote de créer un nouveau carnet. |
| C8 | Si le pilote a déjà un carnet, les heures antérieures du nouveau carnet sont **préremplies** avec les derniers totaux à reporter du carnet précédent. Elles restent modifiables à la création. |
| C9 | Le **nombre de pages** et le **nombre de vols par page** ne sont **plus modifiables** une fois le carnet créé. |
| C10 | Quand la dernière ligne d'une page est remplie, l'application affiche **automatiquement** la page suivante, avec ses totaux reportés. Sur la dernière page du carnet, c'est la règle C7 qui s'applique. |

Les totaux portent sur trois colonnes d'heures de vol (hdv) :

- hdv en **double commande** ;
- hdv en **commandant de bord** ;
- hdv **instructeur**.

Les calculs se font en heures et minutes (60 minutes = 1 heure).

### Exemple 1 — page sur une seule année (2026)

| | Double commande | Cdt de bord | Instructeur | Total général |
|---|---|---|---|---|
| Report (page précédente) | 203h04 | 90h38 | 0h00 | 293h42 |
| Vols de la page (6 vols) | 0h06 | 14h56 | 0h00 | |
| **Totaux à reporter** | **203h10** | **105h34** | **0h00** | **308h44** |

### Exemple 2 — page à cheval sur deux années (2014 → 2015)

Vols de la page :

| Date | Type | Immat. | Fonction | Nature | Lancement | DC | CdB | Instr. |
|---|---|---|---|---|---|---|---|---|
| 22/09/2014 | Arcus | D-6160 | P | L | T | 0h10 | | |
| 26/09/2014 | LS8 | F-CHPL | P | L | T | | 3h00 | |
| *— 2015 —* | | | | | | | | |
| 14/03/2015 | ASK 21 | F-CGKF | P | L | T | | 0h20 | |
| 12/04/2015 | ASK 21 | F-CGKF | P | L | T | | 0h07 | |
| 19/04/2015 | Arcus | D-6160 | P | L | T | | 0h47 | |
| 19/04/2015 | Arcus | D-6160 | P | L | T | | 0h20 | |
| 17/05/2015 | Pégase C90 | F-CHKG | P | C | T | | 4h12 | |
| 14/06/2015 | Duo Discus | F-CHTR | P | L | T | | 0h50 | |
| 28/06/2015 | Pégase C90 | F-CHKG | P | L | T | | 0h17 | |
| 28/08/2015 | Pégase C90 | F-CHKG | P | L | T | | 0h58 | |

Totaux :

| | Double commande | Cdt de bord | Instructeur | Total général |
|---|---|---|---|---|
| Report (page précédente) | 189h52 | 581h16 | 0h00 | 771h08 |
| Vols de la page (10 vols) | 0h10 | 10h51 | 0h00 | |
| **Totaux à reporter** | **190h02** | **592h07** | **0h00** | **782h09** |

Cet exemple montre aussi qu'un vol en **Pilote** peut être compté en **double commande** (22/09/2014) : la fonction à bord n'impose pas la colonne d'heures. /!\ erreur de saisie possible sur cette ligne /!\

## 4. Ligne de vol

### Contenu

Les colonnes suivent la présentation du carnet de vol papier de vol à voile.

| Champ | Description | Valeurs |
|---|---|---|
| Date | Date du vol (l'année figure en en-tête de page) | jj/mm/aaaa |
| Type | Type du planeur | ex. ASK-21, Pégase, LS8-18 |
| Immatriculation | Immatriculation du planeur | ex. F-CHPL |
| Fonction à bord | Rôle du pilote pendant le vol | **E.P** Élève-Pilote · **P** Pilote |
| Nature du vol | | **L** Local · **C** Circuit |
| Mode de lancement | | **T** Treuil · **R** Remorqué |
| Double commande | Durée en double commande | h:mm |
| Commandant de bord | Durée en commandant de bord | h:mm |
| Instructeur | Durée en instructeur | h:mm |
| Observations | Texte libre (observations, visa de l'instructeur ou de l'autorité habilitée) | facultatif |

### Règles

| # | Règle |
|---|---|
| L1 | Une ligne de vol doit avoir un planeur renseigné. |
| L2 | Ce planeur doit être présent dans le **hangar du pilote**. Le type et l'immatriculation sont repris du hangar. |
| L3 | La durée du vol est renseignée dans **une seule** des trois colonnes : double commande, **ou** commandant de bord, **ou** instructeur. Les deux autres restent vides. |
| L4 | Fonction à bord : Élève-Pilote ou Pilote. |
| L5 | Nature du vol : Local ou Circuit. |
| L6 | Mode de lancement : Treuil ou Remorqué. |
| L7 | Les vols sont saisis dans l'**ordre chronologique** : la date d'un vol ne peut pas être antérieure à celle du vol précédent. Plusieurs vols le même jour sont possibles. |
| L8 | La fonction à bord **n'impose pas** la colonne d'heures : un Élève-Pilote comme un Pilote peut renseigner l'une ou l'autre des trois colonnes (dans le respect de L3). |

