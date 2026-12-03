# Plan de travail de la nuit

Heures officielles (Paris). À La Réunion, ajouter 3 heures : le rendu de 8 h 01 tombe à 11 h 01.

Règle de la nuit : le site en ligne doit marcher à tout moment. On fusionne de petites choses, souvent, et on redéploie à chaque étape.

## Rôles

| Rôle | Mission | Fichiers |
|---|---|---|
| A · 3D web | scène, déplacements, HUD, intégration du GLB | `src/three/` |
| B · Blender | décor des salles, éclairage, export | `blender/`, `public/models/` |
| C · Contenu et accessibilité | textes, quiz, images, mode 2D, audits | `src/data/museum.json`, `src/accessible/`, `src/components/` |
| D · Intégration | dépôt Git, déploiement, tests, défis annexes, démo | `README.md`, `docs/` |

À trois, D se partage entre A et C. À deux : une personne A + D, une personne B + C.

## Déjà fait (état de départ)

- Musée 3D visitable, déplacement clavier, souris et tactile, mini-carte avec téléportation.
- 8 salles, 31 œuvres, 24 questions de quiz dans `museum.json`.
- Fiches d'œuvres, guide vocal avec sous-titres, quiz, badges, déblocage des salles.
- Visite accessible complète, réglages d'accessibilité, zéro violation axe.
- Base Blender générée (`museum.blend`) et GLB compressé Draco chargé par le site.
- Ambiance de jeu : parquet, plâtre et marbre texturés, plafonds à verrière, cadres dorés éclairés, portes coulissantes, portraits des gardiens qui posent les quiz.
- Vraies photos (Wikimedia Commons) avec page de crédits. Voix Google prête : il reste à lancer `npm run audio` avec une clé.

## Heure par heure

| Heure (Paris) | A · 3D web | B · Blender | C · Contenu et accessibilité | D · Intégration |
|---|---|---|---|---|
| 20 h 00 – 20 h 30 | Tout le monde : cloner, `npm install`, `npm run dev`, faire la visite une fois, lire le README. | | | Créer le dépôt, **premier déploiement en ligne**. |
| 20 h 30 – 22 h 00 | Tester sur un vrai téléphone, régler vitesse et sensibilité. | Ouvrir `museum.blend`, décorer les salles 1 et 2 (voir BLENDER.md). Premier export. | Relire toutes les fiches, vérifier GTA VI. Images libres pour les salles 1 à 3. | Déploiement automatique à chaque push. Lire les défis annexes, en choisir un ou deux. |
| 22 h 00 – 00 h 00 | Intégrer le premier GLB décoré. Effet « souvenir qui s'efface » plus marqué (particules légères). | Salles 3 à 6. Export et test dans le site toutes les heures. | Images des salles 4 à 8, textes alternatifs. Test complet au clavier seul. | Lighthouse sur le site en ligne. Commencer le défi annexe. |
| **00 h 00** | **Point d'équipe, 10 minutes : démo sur le site en ligne, on décide des bonus.** | | | |
| 00 h 00 – 02 h 00 | Bonus : chasse au trésor (faite : une énigme par salle, coffre en salle d'honneur). Relire les énigmes. | Salles 7 et 8, salle d'honneur soignée. | Bonus : faux écran d'iPhone 2007 dans la fiche de l'œuvre. | Test au lecteur d'écran (VoiceOver ou NVDA). Défi annexe. |
| 02 h 00 – 04 h 00 | Performances : mesurer les images par seconde sur un PC modeste. | Éclairage, textures légères, poids du GLB sous 5 Mo. | Deuxième audit d'accessibilité, corrections. | Écrire le scénario de la démo (3 minutes). |
| 04 h 00 – 05 h 00 | Dernières fonctionnalités. | Dernier export. | Relecture finale des textes. | Captures d'écran, courte vidéo. |
| **05 h 00** | **Gel des fonctionnalités. À partir d'ici : corrections de bugs seulement.** | | | |
| 05 h 00 – 06 h 30 | Corriger les bugs trouvés par D. | Aide aux tests sur mobile. | Aide aux tests au clavier. | Recette complète : les 8 salles, dans les deux modes, sur 3 appareils. |
| 06 h 30 – 07 h 30 | Tout le monde : déploiement final, vérification du lien, rendu des défis, répétition de la démo. | | | |
| 07 h 30 – 08 h 01 | Marge. Rendre à 7 h 45 au plus tard, ne plus rien toucher ensuite. | | | |

## Ordre de priorité si on prend du retard

1. Le site en ligne marche de bout en bout (déjà le cas, à ne pas casser).
2. Décor Blender des salles 1, 2 et de la salle d'honneur : ce sont celles que le jury verra.
3. Images des œuvres.
4. Bonus : faux iPhone (la chasse au trésor est faite).

## Scénario de démo (3 minutes)

1. Accueil : rappeler le sujet en une phrase, écouter Mnémo dix secondes.
2. Visite 3D : entrer salle 1, montrer une œuvre floue, l'ouvrir, lancer la lecture avec le surlignage.
   Puis s'approcher du portrait au centre, réussir le quiz et montrer la porte qui s'ouvre.
3. Ouvrir Réglages, « Tout débloquer (mode démo) », se téléporter salle 7 par la mini-carte, montrer le bandeau « Projection ».
4. Réglages, « Recommencer la visite », passer en visite accessible : naviguer au clavier seul, agrandir le texte, activer le contraste élevé, réussir un quiz.
5. Chasse au trésor : la lancer depuis l'accueil, lire l'énigme de la salle 1, ouvrir « La puce Apple M1 » et montrer la lettre gagnée.
   Si le temps manque, préparer les sept premières lettres avant la démo et ne trouver que la dernière devant le jury.
6. Conclure sur la salle d'honneur : ouvrir le coffre, puis les 20 ans de la Nuit de l'Info.
