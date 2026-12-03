# Mémoire 2046

Le musée des réussites de l'Humanité entre 2006 et 2046. Projet de la Nuit de l'Info 2026 (20e édition).

On visite huit salles, en 3D ou en pages accessibles. Le guide Mnémo lit chaque œuvre à voix haute. Au centre de chaque salle, le portrait d'une personnalité pose un quiz : le réussir donne un badge et ouvre la porte de la salle suivante. Les œuvres pas encore vues sont floues : ce sont les souvenirs du futur qui s'effacent.

En bonus, une chasse au trésor : une énigme par salle désigne une œuvre, chaque œuvre trouvée donne une lettre, et les huit lettres forment le mot qui ouvre le coffre de la salle d'honneur.

La visite commence dehors, sur un parvis au coucher du soleil. Cinq personnages de fiction y attendent, et dans la salle 1 : Mnémo le guide, Nour, Basile, Inès et Maël. Chacun parle avec sa propre voix et quatre d'entre eux confient une quête annexe : miner 2 046 satoshis sans saturer le réseau électrique, redresser trois cadres penchés, photographier cinq œuvres, allumer les quatre lanternes du parvis.

Dans chaque salle, un projecteur holographique montre la personnalité qui garde la salle ou sa réussite : de vrais extraits vidéo sous licence libre (Kylian Mbappé au stade, Elon Musk en conférence, une boucle de Beeple, le vaccin à ARN messager, une protéine prédite par AlphaFold), ou la photo du portrait quand aucune vidéo libre n'existe. Aucune vidéo ni aucune voix d'une personne réelle n'est fabriquée.

L'interface reprend les codes d'un jeu de rôle en monde ouvert : écran titre, vue à la troisième personne derrière son personnage, dialogues à choix, objectif en cours, radar, menu pause à onglets, bandeau « Mission réussie ». Les couleurs sont volontairement sobres : du noir, du blanc cassé et un seul doré.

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
| `npm run plan` | écrit `blender/plan.json`, le plan du musée lu par Blender |
| `npm run blender` | lance `npm run plan`, puis régénère `blender/museum.blend` et `public/models/museum.glb` |
| `npm run audio` | génère les voix avec Google Cloud Text-to-Speech (voir « Voix du guide et des personnages ») |

## Architecture

Une seule source de contenu, `src/data/museum.json`, alimente tout le reste : les deux modes de visite, les quiz, le radar et la carte, les collisions et le script Blender.

La géométrie a elle aussi une seule source, `src/data/plan.js` : la forme de chaque salle, le parvis, les murs et les obstacles. Le site s'en sert pour les collisions, le radar et le décor de secours ; `npm run plan` l'écrit dans `blender/plan.json`, que Blender relit pour construire le modèle. Le site et le modèle ne peuvent donc pas diverger.

```
museum.json ─┐                  ┌─► accessible/   pages HTML (mode 2D)
 (contenu)   ├─► data/index.js ─┤
data/plan.js ┘                  └─► three/        scène 3D, joueur, HUD, radar, carte
 (géométrie) └─► scripts/export-plan.mjs ─► blender/plan.json
                   └─► blender/build_museum.py ─► museum.glb ─► three/
data/npcs.js     personnages, dialogues, quêtes, ferme de minage (commun aux 2 modes)
state/store.js   progression, quêtes et réglages, sauvegardés dans le navigateur (commun aux 2 modes)
lib/speech.js    voix (MP3 Google si présents, sinon Web Speech API) + sous-titres
lib/motion.js    animations GSAP des cartes (coupées si les animations sont réduites)
```

```
index.html
vite.config.js
public/
  models/museum.glb      modèle Blender (facultatif : sans lui, le musée est généré par le code)
  draco/                 décodeur Draco servi en local (pas de CDN)
  images/                photos des œuvres et portraits (Wikimedia Commons)
  textures/              parquet, plâtre, marbre (Poly Haven, CC0)
  videos/                extraits muets des hologrammes (Wikimedia Commons) et leur image fixe
  audio/                 voix Google : MP3 + manifest.json (créés par `npm run audio`)
scripts/
  generate-audio.mjs     appelle Google Cloud Text-to-Speech (une voix par personnage)
  export-plan.mjs        écrit blender/plan.json depuis src/data/plan.js
blender/
  plan.json              plan généré : volumes, matériaux, repères (ne pas modifier à la main)
  build_museum.py        construit le musée et le parvis depuis plan.json
  museum.blend           fichier de travail Blender
src/
  main.jsx, App.jsx      point d'entrée, choix de la page
  styles.css             le style commun : identité visuelle, pages, écran titre (unités rem, contraste élevé, animations réduites)
  quests.css             dialogues, quêtes, ferme de minage, album photo
  data/
    museum.json          LE CONTENU : salles, œuvres, quiz, gardiens
    images.json          photo, texte alternatif et crédit de chaque œuvre et portrait
    narration.js         textes lus par le guide (partagé avec scripts/generate-audio.mjs)
    plan.js              géométrie : formes des salles, parvis, murs, volumes (aussi lu par Blender)
    npcs.js              personnages, voix, dialogues, quêtes annexes, règles du minage
    holograms.js         hologramme de chaque salle : vidéo ou photo, description, crédit
    index.js             plan du musée, portes, murs, collisions, progression
    objective.js         l'objectif en cours dans une salle (œuvres, quiz, porte suivante)
  state/store.js         état global (zustand + localStorage)
  lib/
    speech.js            lecture à voix haute, phrase par phrase
    router.js            mini-routeur par hash (#/3d, #/visite/…, #/chasse, #/quetes)
    motion.js            GSAP : entrée en cascade et inclinaison des cartes
    tips.js              astuces de l'écran de chargement
  components/            partagés par les deux modes
    ArtworkSheet.jsx     fiche d'une œuvre
    Quiz.jsx             quiz, badge, déblocage, bandeau « Mission réussie »
    Home.jsx             écran titre : menu principal, progression
    LoadingScreen.jsx    écran affiché pendant le téléchargement de la 3D
    Settings.jsx         réglages d'accessibilité
    Credits.jsx          page des crédits (#/credits)
    Hunt.jsx             page de la chasse au trésor (#/chasse)
    HuntPanel.jsx        règle, lettres, énigmes, coffre (page 2D et rubrique du menu pause en 3D)
    Quests.jsx           page des quêtes annexes (#/quetes)
    QuestsPanel.jsx      personnages, quêtes, album photo (page 2D et rubrique du menu pause en 3D)
    MiningPanel.jsx      ferme de minage : miner, acheter, jauge d'énergie
    HoloPanel.jsx        hologramme d'une salle : vidéo ou photo, description, crédit (2D et 3D)
    NpcFace.jsx, Toast.jsx   visage d'un personnage, message bref (« Quête terminée »)
    Modal, Poster, ListenButton, Subtitles, Header, Mnemo, PageHeading
  accessible/Visit2D.jsx visite accessible : plan, salle, œuvre, quiz
  three/                 chargé seulement si on ouvre la visite 3D
    Museum3D.jsx         canvas + fenêtres (fiche, quiz, dialogue, ferme de minage, menu pause, écran de départ)
    Scene.jsx            lumières, œuvres, portraits, portes, coffre, repère de l'objectif
    World.jsx            ciel du soir, parvis, lanternes, décor de secours si le GLB manque
    Characters.jsx       personnages, ferme de minage, avatar du visiteur
    Dialogue.jsx         dialogue avec un personnage : texte, voix, choix
    Hologram.jsx         projecteurs holographiques : vidéo en texture, teinte et lignes de balayage
    actions.js           actions possibles là où on se trouve (clavier et boutons)
    materials.js         matériaux PBR et textures
    Player.jsx           déplacement clavier / souris / tactile, collisions, caméra RPG ou première personne
    Hud.jsx              objectif, quêtes en cours, nom du lieu, actions proposées, joystick
    Radar.jsx            radar centré sur le visiteur (un clic ouvre la carte)
    PauseMenu.jsx        menu pause : carte, progression, quêtes, chasse, commandes, réglages
    Briefing.jsx         écran de départ : but et commandes
    hud.css              style de l'interface 3D
    textures.js          affiches, panneaux et plaques dessinés dans un canvas
    playerState.js       position du joueur
docs/
  PLANNING.md            plan de travail de la nuit
  BLENDER.md             check-list de modélisation et d'export
  CREDITS.md             source et licence de chaque photo, et de la police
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
- Après avoir changé `grid`, ajouté ou retiré une œuvre, ou touché à `plan.js` ou à la position d'un personnage, relancer `npm run blender`. Attention : cette commande écrase `museum.blend`.
- La forme d'une salle dépend de sa place dans la visite : pans coupés, angles arrondis, puis alcôves en croix, et ainsi de suite (`shapeOf` dans `plan.js`).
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

## Interface de la visite 3D

| Élément | Rôle |
|---|---|
| Écran de départ | le but et les commandes, puis « Commencer la visite » |
| Objectif (en haut à gauche) | l'étape en cours : entrer au musée, voir les œuvres, réussir le quiz, rejoindre la salle suivante. Les quêtes en cours s'affichent dessous |
| Vue RPG (en haut à droite) | bascule entre la caméra derrière le personnage et la première personne |
| Radar (en bas à gauche, en haut à droite sur mobile) | forme des salles et du parvis, œuvres à voir en doré, personnages en losange, portes ouvertes en vert, prochaine étape entourée d'un anneau doré. Un clic ouvre la carte |
| Anneau doré au sol | la prochaine étape : la grande porte, le portrait du quiz, puis la porte suivante |
| Personnages | un anneau au sol, une plaque à leur nom et un repère au-dessus de la tête : `!` quête à prendre, `…` en cours, `✓` terminée |
| Projecteur holographique | un par salle, dans un angle : l'extrait joue quand on est dans la salle. E ou un clic ouvre la vidéo, sa description et son crédit |
| Actions (en bas) | ce qu'on peut faire là où on est : parler, lire la fiche, écouter, photographier, redresser un cadre, allumer une lanterne, ouvrir la ferme de minage, regarder l'hologramme |
| Menu pause | carte et téléportation (parvis compris), progression, quêtes, chasse au trésor, commandes, réglages |

Touches : ZQSD ou flèches pour se déplacer, E pour l'action principale (parler, lire la fiche, répondre au quiz), L pour écouter l'œuvre, F pour la photographier, R pour redresser un cadre, V pour changer de vue, M pour la carte, Échap ou P pour le menu. Chaque action a aussi son bouton : tout reste accessible avec Tab et sur écran tactile.

### Quêtes annexes

| Personnage | Où | Quête | Récompense |
|---|---|---|---|
| Nour, mineuse de souvenirs | salle 1, près de sa ferme | miner 2 046 satoshis sans saturer le réseau | Mineur solaire |
| Basile, gardien de nuit | salle 1 | redresser les 3 cadres penchés | Œil du gardien |
| Inès, photographe | parvis | photographier 5 œuvres | Mémoire partagée |
| Maël, jardinier | parvis | allumer les 4 lanternes | Allumeur du soir |

La ferme de minage est un petit jeu de gestion : on clique pour miner, on achète des cartes graphiques (plus par clic) et des machines (production chaque seconde), et chaque achat consomme de l'électricité. Si la consommation dépasse la capacité, la production est divisée par deux : il faut des panneaux solaires. Les machines continuent de miner pendant la visite. Rien n'est réellement miné : c'est un compteur dans le navigateur, sans calcul ni réseau.

### Hologrammes

`src/data/holograms.js` décrit l'hologramme de chaque salle. Avec un champ `video`, le projecteur joue l'extrait ; sans, il projette le portrait de la salle.

| Salle | Hologramme | Source |
|---|---|---|
| 1 | photo de Steve Jobs en 1984 | portrait déjà crédité |
| 2 | boucle animée « Crysblast » de Beeple | vidéo, CC BY 3.0 |
| 3 | Kylian Mbappé au stade, 2025 | vidéo, CC BY-SA 4.0 |
| 4 | animation du vaccin à ARN messager (pour Katalin Karikó) | vidéo, CC BY-SA 4.0 |
| 5 | protéine prédite par AlphaFold (pour Demis Hassabis) | vidéo, CC BY 4.0 |
| 6 | Elon Musk en conférence | vidéo, CC BY 2.0 |
| 7 et 8 | photo du robot Sophia, photo des étudiants | portraits déjà crédités |

Il n'existe pas de vidéo libre de droits de Steve Jobs, Katalin Karikó ni Demis Hassabis : le musée montre leur photo ou leur réussite plutôt que d'inventer des images.

Pour ajouter un extrait : le déposer dans `public/videos/` en MP4 H.264 sans piste son (moins de 600 Ko, 10 secondes au plus) avec une image fixe en JPEG, puis remplir `video`, `poster`, `aspect`, `seconds`, `description` et `credit` dans `holograms.js`. Seulement des vidéos sous licence libre, et jamais de vidéo générée d'une personne réelle. Le crédit apparaît tout seul dans la page `#/credits` ; le reporter aussi dans `docs/CREDITS.md`.

Personnages, dialogues, quêtes et réglages du minage sont dans `src/data/npcs.js`. Les quêtes se jouent en entier dans la page `#/quetes`, sans la 3D.

## Voix du guide et des personnages

Sans rien faire, le site utilise la voix française du navigateur et choisit la meilleure qui est installée (« Google français » dans Chrome, voix « Natural » dans Edge).

Mnémo garde la voix du guide. Les quatre autres personnages ont chacun un profil (`voice` dans `npcs.js`) : une voix féminine ou masculine, une hauteur et un débit. Avec la voix du navigateur, le résultat dépend des voix françaises installées : s'il n'y en a qu'une, les personnages se distinguent seulement par la hauteur et le débit. Ce sont des personnages de fiction : aucune voix n'imite une personne réelle.

Pour la voix de Google Cloud Text-to-Speech, la même sur tous les appareils :

1. Dans la console Google Cloud, activer l'API « Cloud Text-to-Speech » et créer une clé d'API limitée à cette API.
2. Créer le fichier `.env.local` à la racine du projet (il est ignoré par Git) :

   ```
   GOOGLE_TTS_API_KEY=la-clé
   ```

3. Lancer `npm run audio`.

Le script écrit un MP3 par texte dans `public/audio/` (90 textes, environ 24 000 caractères, dont les 24 répliques des personnages et les 8 descriptions d'hologrammes), et le site les lit à la place de la voix du navigateur. Chaque personnage reçoit une voix Google différente, de la même famille que celle du guide. La clé reste sur la machine : elle n'est jamais envoyée dans le site. Quand un texte de `museum.json` change, relancer `npm run audio` : seuls les textes modifiés sont régénérés, et en attendant le site repasse sur la voix du navigateur pour ce texte.

Option : `GOOGLE_TTS_VOICE=fr-FR-Neural2-A` dans `.env.local` impose une voix. Par défaut le script prend la plus naturelle disponible (Chirp 3 HD, puis Studio, Neural2, WaveNet).

## Accessibilité

- Visite accessible (`#/visite`) : le même contenu et la même progression que la 3D, en pages HTML avec titres, fil d'Ariane et focus placé sur le titre à chaque page.
- Tout se fait au clavier, y compris en 3D : ZQSD ou flèches, E pour l'action proche, L, F et R pour les tableaux, V pour la vue, M pour la carte, Échap pour le menu, Tab pour l'objectif, le radar, les actions et le quiz.
- Le radar, le nom de salle animé et l'anneau au sol sont des aides visuelles : la même information est écrite dans l'objectif et annoncée aux lecteurs d'écran. Avec les animations réduites, le radar garde le nord en haut et ne tourne plus.
- Personnages et quêtes : la page `#/quetes` donne les mêmes personnages, les mêmes répliques (à lire ou à écouter) et les mêmes quêtes que la 3D, avec un bouton pour chaque geste (redresser un cadre, allumer une lanterne, miner). Le parvis y est décrit en texte. L'album d'Inès affiche chaque photo avec son texte alternatif.
- Dialogues : le texte s'écrit lettre à lettre à l'écran, mais il est donné en entier, tout de suite, aux lecteurs d'écran. Avec les animations réduites il s'affiche d'un coup. Un bouton « Afficher tout le texte » existe dans tous les cas.
- Hologrammes : les extraits sont muets et ne portent aucune information qui ne soit pas écrite. Chaque hologramme a une description en texte, que Mnémo peut lire, dans la fenêtre de la 3D et dans la page de la salle en visite accessible. La vidéo a ses commandes (lecture, pause). Elle ne démarre pas seule dans la visite accessible, ni nulle part avec les animations réduites : en 3D le projecteur montre alors une image fixe.
- Animations GSAP (entrée des cartes, inclinaison au survol, flash de la photo) : elles ne portent aucune information et sont coupées avec les animations réduites.
- Couleur : un seul doré sur fond sombre. Aucun état n'est donné par la couleur seule (les repères `!`, `…`, `✓` et les libellés disent la même chose).
- Réglages : taille du texte (100 à 175 %), contraste élevé, animations réduites, sous-titres, vitesse de la voix.
- `prefers-reduced-motion` est respecté par défaut.
- Sous-titres : la phrase lue est surlignée dans la fiche, ou affichée dans un bandeau.
- Chasse au trésor : elle se joue en entier dans les deux modes, au clavier comme au lecteur d'écran. Les énigmes sont des textes (et peuvent être écoutées), la lettre gagnée est annoncée, et le coffre s'ouvre aussi par un bouton, sans avoir à viser en 3D.
- Audit axe-core (WCAG 2.1 A et AA, bonnes pratiques) : aucune violation sur l'accueil, le plan, une salle, une œuvre, un quiz, la chasse au trésor, les crédits, la vue 3D, l'écran de départ et les rubriques du menu pause, en mode normal et en contraste élevé. Refait après l'ajout des personnages : page des quêtes, dialogue, ferme de minage et vue 3D, en largeur d'ordinateur et de téléphone, en contraste élevé avec les animations réduites. axe ne sait pas mesurer le contraste d'un texte posé sur un dégradé : celui des boutons principaux a été calculé à la main (au moins 6,8 pour 1). À refaire avec Lighthouse sur le site déployé.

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
- Voix : lancer `npm run audio` avec une clé Google avant le rendu. Le script n'a pas encore tourné avec une vraie clé : écouter deux ou trois fiches et une réplique de chaque personnage après la génération. Sans cela, écouter au moins les personnages sur la machine de la démo : leurs voix dépendent du navigateur.
- Personnages et quêtes : faire les quatre quêtes une fois sur un téléphone et au lecteur d'écran. Elles n'ont été testées que dans un navigateur d'ordinateur, y compris en largeur de téléphone.
- Photos : relire `docs/CREDITS.md` et la page `#/credits`.
- Chasse au trésor : faire la chasse une fois en entier sur un téléphone avant la démo.
- Bonus pas encore fait : faux écran d'iPhone 2007.
