# Lorcana Card Overlay pour vMix

Outil de recherche et d'affichage de cartes Lorcana en temps reel, avec controle vMix integre, concu pour etre utilise lors de captations de competitions.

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
| Dashboard | `http://localhost:4455/dashboard` | Interface operateur (2 onglets : Cartes + vMix Control) |
| Overlay | `http://localhost:4455/overlay` | A ajouter comme **Browser Input** dans vMix (fond transparent, 1920x1080) |

## Configuration dans vMix

1. Ajouter un **Input > Browser** dans vMix
2. URL : `http://localhost:4455/overlay`
3. Largeur : **1920**, Hauteur : **1080**
4. Activer la **transparence** (le fond de l'overlay est transparent)
5. Superposer cet input en overlay sur vos sources camera

## Onglet Cartes

### Recherche de cartes
- Taper le nom d'une carte dans la barre de recherche (minimum 2 caracteres)
- Basculer entre **FR** (base officielle Ravensburger) et **EN** (API Lorcast)
- Cliquer sur l'image d'une carte pour la voir en grand (lightbox)

### Assignation aux joueurs
- Chaque resultat de recherche a deux boutons **J1** et **J2**
- Cliquer sur J1 ou J2 pour assigner la carte au joueur correspondant
- Les deux slots joueurs sont affiches cote a cote

### Affichage a l'antenne
- Bouton **Afficher / Masquer** sur chaque slot joueur
- Bouton **Tout afficher / Tout masquer** pour les deux en meme temps
- Bouton **Dos** pour afficher le dos de la carte (un second clic restaure la carte precedente)
- Bouton **Mise en avant** pour un spotlight anime au centre de l'ecran (si la carte est deja affichee, l'animation part de sa position)

### Position des cartes
- Sliders **X**, **Y** et **Taille** (en %) pour chaque joueur
- Les positions se mettent a jour en temps reel sur l'overlay et sont sauvegardees en localStorage

## Onglet vMix Control

Controle integre des habillages vMix, communiquant via l'API HTTP de vMix (proxy sur le port 4455 pour eviter les problemes CORS).

### Noms des joueurs
- Champ texte pour chaque joueur, envoye a vMix sur Enter ou perte de focus

### Compteur de Lore (0-20)
- Selecteur par grille cliquable (pas de scroll)
- Boutons d'increment rapide (+1 a +7)
- Bouton **Valider** pour envoyer le score a vMix et lancer le script d'affichage
- **Auto-win** : quand le lore atteint 20, le win correspondant est declenche automatiquement
  - 1er win a 20 : animation Win 1, lore remis a 0
  - 2eme win a 20 : animation Win 2, le lore reste a 20 (match termine)

### Encres
- 4 selecteurs (Encre 1 et 2 pour chaque joueur)
- 6 couleurs : Ambre, Amethyste, Emeraude, Rubis, Saphir, Acier

### Victoire
- Boutons **1 WIN** / **2 WIN** manuels par joueur (en complement de l'auto-win)

### Chronometre
- Chrono ascendant (depart a 00:00)
- Boutons **Start**, **Pause**, **Reset**
- Envoye a vMix en temps reel

### Categorie de match
- Liste deroulante avec TOP 4, TOP 8, FINALE
- Possibilite d'ajouter des categories personnalisees (sauvegardees en localStorage)

### Reinitialisation
- Bouton de reset global avec confirmation (double-clic)
- Remet a zero : scores, wins, chrono, categorie, encres

### Indicateur de connexion
- Statut vMix affiche en temps reel (poll toutes les 5 secondes)

## Raccourcis clavier (onglet Cartes)

| Touche | Action |
|--------|--------|
| `1` | Toggle affichage joueur 1 |
| `2` | Toggle affichage joueur 2 |
| `Escape` | Tout masquer |

## Persistance

Tous les reglages (positions, noms, lore, encres, categories, wins) sont sauvegardes en localStorage et restaures au rechargement de la page.

## Stack technique

- **Serveur** : Node.js + Express + WebSocket
- **Cartes FR** : LorcanaJSON (base officielle Ravensburger)
- **Cartes EN** : API Lorcast
- **Overlay** : HTML/CSS avec animations, fond transparent
- **vMix** : Proxy HTTP integre au serveur (port 8088)
