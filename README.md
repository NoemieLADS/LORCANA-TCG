# Lorcana Card Overlay pour vMix

Outil de recherche et d'affichage de cartes Lorcana en temps reel, concu pour etre utilise comme Browser Input dans vMix lors de captations de competitions.

## Installation

```bash
npm install
```

## Lancement

```bash
npm start
```

Le serveur demarre sur le port **4455**.

## URLs

| Page | URL | Usage |
|------|-----|-------|
| Dashboard | `http://localhost:4455/dashboard` | Interface operateur -- recherche de cartes, assignation aux joueurs, controle de l'affichage |
| Overlay | `http://localhost:4455/overlay` | A ajouter comme **Browser Input** dans vMix (fond transparent, 1920x1080) |

## Configuration dans vMix

1. Ajouter un **Input > Browser** dans vMix
2. URL : `http://localhost:4455/overlay`
3. Largeur : **1920**, Hauteur : **1080**
4. Activer la **transparence** (le fond de l'overlay est transparent)
5. Superposer cet input en overlay sur vos sources camera

## Utilisation du Dashboard

### Recherche de cartes
- Taper le nom d'une carte dans la barre de recherche (minimum 2 caracteres)
- Basculer entre **FR** (base officielle Ravensburger) et **EN** (API Lorcast) avec les boutons en haut a droite
- Cliquer sur l'image d'une carte pour la voir en grand (lightbox)

### Assignation aux joueurs
- Chaque resultat de recherche a deux boutons **J1** et **J2**
- Cliquer sur J1 ou J2 pour assigner la carte au joueur correspondant

### Affichage a l'antenne
- Bouton **Afficher / Masquer** sur chaque slot joueur (toggle)
- Bouton **Tout afficher / Tout masquer** pour les deux en meme temps

### Position des cartes
- Chaque slot joueur a des sliders **X**, **Y** et **Taille** (en %)
- Les positions se mettent a jour en temps reel sur l'overlay

## Raccourcis clavier

| Touche | Action |
|--------|--------|
| `1` | Toggle affichage joueur 1 |
| `2` | Toggle affichage joueur 2 |
| `Escape` | Tout masquer |

## Deploiement sur une autre machine

1. Copier le dossier du projet
2. `npm install`
3. `npm start`
4. Configurer le Browser Input dans vMix comme decrit ci-dessus

## Stack technique

- **Serveur** : Node.js + Express + WebSocket
- **Cartes FR** : LorcanaJSON (base officielle Ravensburger)
- **Cartes EN** : API Lorcast
- **Overlay** : HTML/CSS avec animations, fond transparent
