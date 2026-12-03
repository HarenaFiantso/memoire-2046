# Mémoire 2046

Le musée des réussites de l'Humanité entre 2006 et 2046. Projet de la Nuit de l'Info 2026 (20e édition).

On visite huit salles, en 3D ou en pages accessibles. Le guide Mnémo lit chaque œuvre à voix haute. Au centre de chaque salle, le portrait d'une personnalité pose un quiz : le réussir donne un badge et ouvre la porte de la salle suivante. Les œuvres pas encore vues sont floues : ce sont les souvenirs du futur qui s'effacent.

En bonus, une chasse au trésor : une énigme par salle désigne une œuvre, chaque œuvre trouvée donne une lettre, et les huit lettres forment le mot qui ouvre le coffre de la salle d'honneur.

## Lancer le projet

```bash
npm install
npm run dev
```

Puis ouvrir http://localhost:5173.

| Commande | Effet |
|---|---|
| `npm run dev` | serveur de développement |
| `npm run build` | site statique dans `dist/` |
| `npm run preview` | sert `dist/` en local, pour tester avant de déployer |
| `npm run lint` | vérifie le code de `src/` |
| `npm run blender` | régénère `blender/museum.blend` et `public/models/museum.glb` |
| `npm run audio` | génère la voix du guide avec Google Cloud Text-to-Speech (voir « Voix du guide ») |

## Architecture

Une seule source de contenu, `src/data/museum.json`, alimente tout le reste : les deux modes de visite, les quiz, la mini-carte, les collisions et le script Blender.

```
museum.json ──► data/index.js ──┬─► accessible/   pages HTML (mode 2D)
 (salles, œuvres, quiz, plan)   ├─► three/        scène 3D, joueur, HUD, mini-carte
                                └─► blender/build_museum.py ──► museum.glb ──► three/
state/store.js   progression + réglages, sauvegardés dans le navigateur (commun aux 2 modes)
lib/speech.js    guide vocal (MP3 Google si présents, sinon Web Speech API) + sous-titres
```

```
index.html
vite.config.js
public/
  models/museum.glb      modèle Blender (facultatif : sans lui, le musée est généré par le code)
  draco/                 décodeur Draco servi en local (pas de CDN)
  images/                photos des œuvres et portraits (Wikimedia Commons)
  textures/              parquet, plâtre, marbre (Poly Haven, CC0)
  audio/                 voix Google : MP3 + manifest.json (créés par `npm run audio`)
scripts/
  generate-audio.mjs     appelle Google Cloud Text-to-Speech
blender/
  build_museum.py        génère la base du musée depuis museum.json
  museum.blend           fichier de travail Blender
src/
  main.jsx, App.jsx      point d'entrée, choix de la page
  styles.css             tout le style (unités rem, contraste élevé, animations réduites)
  data/
    museum.json          LE CONTENU : salles, œuvres, quiz, gardiens
    images.json          photo, texte alternatif et crédit de chaque œuvre et portrait
    narration.js         textes lus par le guide (partagé avec scripts/generate-audio.mjs)
    index.js             plan du musée, portes, murs, collisions, progression
  state/store.js         état global (zustand + localStorage)
  lib/
    speech.js            lecture à voix haute, phrase par phrase
    router.js            mini-routeur par hash (#/3d, #/visite/…, #/chasse)
  components/            partagés par les deux modes
    ArtworkSheet.jsx     fiche d'une œuvre
    Quiz.jsx             quiz, badge, déblocage
    Settings.jsx         réglages d'accessibilité
    Credits.jsx          page des crédits (#/credits)
    Hunt.jsx             page de la chasse au trésor (#/chasse)
    HuntPanel.jsx        règle, lettres, énigmes, coffre (page 2D et fenêtre 3D)
    Modal, Poster, ListenButton, Subtitles, Header, Home, Mnemo, PageHeading
  accessible/Visit2D.jsx visite accessible : plan, salle, œuvre, quiz
  three/                 chargé seulement si on ouvre la visite 3D
    Museum3D.jsx         canvas + fenêtres (fiche, quiz, chasse)
    Scene.jsx            architecture, lumières, œuvres, portraits, portes, coffre, poussières
    materials.js         matériaux PBR et textures
    Player.jsx           déplacement clavier / souris / tactile, collisions
    Hud.jsx              salle en cours, mini-carte, joystick
    textures.js          affiches, panneaux et plaques dessinés dans un canvas
    playerState.js       position du joueur
docs/
  PLANNING.md            plan de travail de la nuit
  BLENDER.md             check-list de modélisation et d'export
  CREDITS.md             source et licence de chaque photo
```

## Format de `museum.json`

```jsonc
{
  "museum": {
    "name": "Mémoire 2046",
    "quizPassScore": 2,                 // bonnes réponses nécessaires
    "guide": { "name": "Mnémo", "role": "…", "welcome": "…" },
    "hunt": { "intro": "Règle du jeu.", "badge": "Chasseur de souvenirs", "treasure": "Texte lu à l'ouverture du coffre." }
  },
  "rooms": [
    {
      "id": "tech",                     // identifiant unique, sans espace
      "number": 1,
      "name": "Tech & Mobile",
      "period": "2006 → 2020",
      "color": "#5cc8ff",               // couleur claire (texte sur fond sombre)
      "grid": [0, 0],                   // case [colonne, ligne] sur le plan, 12 m par case
      "intro": "Texte dit par Mnémo à l'entrée de la salle.",
      "host": { "name": "Steve Jobs", "role": "cofondateur d'Apple" },  // portrait qui pose le quiz
      "reward": { "badge": "Pouce agile", "icon": "📱", "fragment": "Souvenir fixé : …" },
      "hunt": {                         // chasse au trésor, facultatif
        "clue": "Énigme qui désigne une œuvre de la salle, sans la nommer.",
        "answer": "apple-m1",           // id de l'œuvre à ouvrir
        "letter": "M"                   // lettre gagnée
      },
      "artworks": [
        {
          "id": "iphone-2007",
          "title": "Le premier iPhone",
          "year": 2007,
          "kind": "past",               // "past" = fait réel, "projection" = futur imaginé
          "icon": "📱",                 // affiche générée si pas d'image
          "image": null,                // la photo se déclare dans images.json, voir plus bas
          "alt": "Texte alternatif de l'affiche ou de l'image.",
          "description": "3 à 5 phrases."
        }
      ],
      "quiz": [
        { "question": "…", "choices": ["A", "B", "C"], "answer": 1, "explanation": "…" }
      ]
    }
  ]
}
```

Règles :

- L'ordre des salles dans le fichier est l'ordre de la visite. Une porte relie chaque salle à la suivante : deux salles qui se suivent doivent occuper des cases voisines sur `grid`.
- Les œuvres s'accrochent toutes seules aux murs sans porte. Quatre œuvres par salle au maximum avec le plan actuel.
- Après avoir changé `grid`, ou ajouté ou retiré une œuvre, relancer `npm run blender`. Attention : cette commande écrase `museum.blend`.
- Une œuvre `"kind": "projection"` porte un bandeau « Projection » partout. Sa description doit dire que ce n'est pas un fait.
- Chasse au trésor : les lettres des salles, lues dans l'ordre de la visite, forment le mot du coffre (aujourd'hui « MÉMOIRES »). Changer une lettre change le mot. Une salle sans champ `hunt` ne compte pas dans la chasse. Le coffre est posé dans la dernière salle.

### Photos et portraits

Les photos sont décrites dans `src/data/images.json`, à part du contenu. La clé est l'`id` de l'œuvre, ou `host-<id de la salle>` pour le portrait du gardien :

```jsonc
{
  "iphone-2007": {
    "image": "images/iphone-2007.jpg",       // fichier dans public/
    "alt": "Description de la photo pour qui ne la voit pas.",
    "author": "Nom de l'auteur",
    "license": "CC BY-SA 4.0",
    "source": "https://commons.wikimedia.org/wiki/File:…"
  }
}
```

Pour ajouter ou changer une photo :

1. Déposer l'image dans `public/images/` (800 px de large, moins de 200 Ko).
2. Ajouter son entrée dans `images.json`, avec un vrai `alt`.
3. Utiliser seulement des images sous licence libre (Wikimedia Commons) et reporter la source dans `docs/CREDITS.md`. La page `#/credits` se remplit toute seule.

Une œuvre sans entrée garde son affiche dessinée par le site. Une salle sans portrait est gardée par Mnémo.

## Voix du guide

Sans rien faire, le site utilise la voix française du navigateur et choisit la meilleure qui est installée (« Google français » dans Chrome, voix « Natural » dans Edge).

Pour la voix de Google Cloud Text-to-Speech, la même sur tous les appareils :

1. Dans la console Google Cloud, activer l'API « Cloud Text-to-Speech » et créer une clé d'API limitée à cette API.
2. Créer le fichier `.env.local` à la racine du projet (il est ignoré par Git) :

   ```
   GOOGLE_TTS_API_KEY=la-clé
   ```

3. Lancer `npm run audio`.

Le script écrit un MP3 par texte dans `public/audio/` (58 textes, environ 17 600 caractères), et le site les lit à la place de la voix du navigateur. La clé reste sur la machine : elle n'est jamais envoyée dans le site. Quand un texte de `museum.json` change, relancer `npm run audio` : seuls les textes modifiés sont régénérés, et en attendant le site repasse sur la voix du navigateur pour ce texte.

Option : `GOOGLE_TTS_VOICE=fr-FR-Neural2-A` dans `.env.local` impose une voix. Par défaut le script prend la plus naturelle disponible (Chirp 3 HD, puis Studio, Neural2, WaveNet).

## Accessibilité

- Visite accessible (`#/visite`) : le même contenu et la même progression que la 3D, en pages HTML avec titres, fil d'Ariane et focus placé sur le titre à chaque page.
- Tout se fait au clavier, y compris en 3D : ZQSD ou flèches, E pour ouvrir l'œuvre proche, Tab pour le plan et le quiz.
- Réglages : taille du texte (100 à 175 %), contraste élevé, animations réduites, sous-titres, vitesse de la voix.
- `prefers-reduced-motion` est respecté par défaut.
- Sous-titres : la phrase lue est surlignée dans la fiche, ou affichée dans un bandeau.
- Chasse au trésor : elle se joue en entier dans les deux modes, au clavier comme au lecteur d'écran. Les énigmes sont des textes (et peuvent être écoutées), la lettre gagnée est annoncée, et le coffre s'ouvre aussi par un bouton, sans avoir à viser en 3D.
- Audit axe-core (WCAG 2.1 A et AA, bonnes pratiques) : aucune violation sur l'accueil, le plan, une salle, une œuvre, un quiz, la chasse au trésor, la vue 3D et les réglages. À refaire avec Lighthouse sur le site déployé.

## Déploiement

Le site est en ligne sur https://museo360.tech, hébergé sur le VPS Hostinger `srv2191213.hstgr.cloud` (2.25.21.153).

Mettre à jour le site :

```bash
./deploy/deploy.sh
```

Le script construit le site et envoie `dist/` dans `/opt/museo360/site` avec `rsync`. Il n'y a rien à redémarrer. Il faut un accès SSH au compte administrateur du serveur (le compte `root` y est désactivé).

Comment c'est branché :

- Le musée tourne dans son propre conteneur (`deploy/compose.yml`, projet Docker `museo360`), un serveur de fichiers sans port publié. Sa configuration est `deploy/Caddyfile`.
- Le VPS héberge aussi une autre application, sans rapport avec ce projet. Son serveur Caddy est le seul à écouter sur les ports 80 et 443 : c'est lui qui fait le HTTPS de `museo360.tech` (certificat Let's Encrypt, renouvelé tout seul) et qui relaie vers le conteneur du musée, par le réseau Docker `finoana_edge`.
- Le bloc `museo360.tech` de ce serveur Caddy est dans ce dépôt : `deploy/museo360.caddy`. Rien du musée ne vit dans le dépôt de l'autre application.
- DNS (hPanel) : enregistrement A `@` vers 2.25.21.153, et `www` en CNAME vers le domaine. `www.museo360.tech` redirige vers `museo360.tech`.

**Si le site ne répond plus** (erreur de certificat ou page vide) : l'autre application a probablement été remise en production, ce qui remplace la configuration de Caddy et retire le bloc du musée. Le remettre :

```bash
./deploy/attach-caddy.sh
```

Le script ne fait rien si le bloc est déjà là, vérifie la nouvelle configuration avant de l'installer et recharge Caddy à chaud.

Relancer le conteneur après une modification de `deploy/compose.yml` ou `deploy/Caddyfile` :

```bash
rsync -az deploy/Caddyfile deploy/compose.yml <admin>@2.25.21.153:/opt/museo360/
ssh <admin>@2.25.21.153 'sudo docker compose -f /opt/museo360/compose.yml up -d --force-recreate'
```

Le site reste statique et ses chemins sont relatifs : `dist/` peut aussi se déposer tel quel sur n'importe quel autre hébergeur.

## Points à vérifier avant le rendu

- GTA VI : la fiche dit que la sortie est « fixée au 19 novembre 2026 ». Confirmer que le jeu est bien sorti et ajuster la phrase.
- Voix : lancer `npm run audio` avec une clé Google avant le rendu. Le script n'a pas encore tourné avec une vraie clé : écouter deux ou trois fiches après la génération.
- Photos : relire `docs/CREDITS.md` et la page `#/credits`.
- Chasse au trésor : faire la chasse une fois en entier sur un téléphone avant la démo.
- Bonus pas encore fait : faux écran d'iPhone 2007.
