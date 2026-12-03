# Check-list Blender

Le fichier `blender/museum.blend` contient déjà les huit salles, les murs, les portes et les repères. Le site utilise le même plan pour les collisions et la mini-carte. On décore donc par-dessus cette base.

## À ne pas toucher

- [ ] Ne pas déplacer, tourner ni redimensionner les murs, les sols et les portes.
- [ ] Ne pas supprimer les repères (objets vides) `oeuvre_…`, `guide_…`, `spawn_…`.
- [ ] Ne pas modéliser les cadres des œuvres, les portraits des gardiens, les portes, ni leurs panneaux : le site les dessine.
- [ ] Ne pas relancer `npm run blender` après avoir commencé à décorer : la commande écrase `museum.blend`. Travailler dans une copie, `museum_decor.blend`.

## Repères

- Unité : le mètre. Une salle fait 12 × 12 m, les murs 4 m de haut, les portes 2,4 m de large et 2,7 m de haut.
- Axes : dans Blender, Z est le haut. Le nord du plan (haut de la mini-carte) est l'axe +Y.
- Une collection par salle : `salle_1_tech`, `salle_2_pop`, etc.
- Chaque œuvre occupe 2 m de large et 2,5 m de haut, centrée sur son repère `oeuvre_…` à 1,75 m du sol. Laisser cette zone du mur libre.
- Le visiteur arrive sur `spawn_…` et regarde vers le nord. Le portrait du gardien flotte au centre, sur `guide_…`.
- Le visiteur ne peut pas approcher à moins de 55 cm d'un mur. Tout objet posé au sol doit rester dans cette bande le long des murs, sinon il sera traversé.

## Salles

- [ ] Garder la couleur d'accent de chaque salle (matériau `accent_…`) : elle sert de repère visuel et correspond au plan.
- [ ] Donner une identité à chaque salle avec deux ou trois objets simples, posés le long des murs ou suspendus.
  - Salle 1, Tech : smartphone géant, puce électronique.
  - Salle 2, Pop : borne d'arcade, manette.
  - Salle 3, Sport : ballon, coupe, cage de but.
  - Salle 4, Santé : double hélice d'ADN, seringue stylisée.
  - Salle 5, IA : réseau de neurones en sphères et tubes.
  - Salle 6, Espace : fusée, satellite suspendu.
  - Salle 7, Futur : hoverboard qui flotte, voiture volante suspendue.
  - Salle 8, Nuit de l'Info : grande lune, chiffre 20.
- [ ] Plafond : pas de plafond plein (on voit le ciel étoilé). Des poutres ou un anneau lumineux suffisent.
- [ ] Bancs le long des murs sans œuvre, si le temps le permet.

## Socles et œuvres

- [ ] Les œuvres sont accrochées aux murs. Les socles servent aux objets de décor en volume.
- [ ] Socle type : cube de 0,6 × 0,6 × 1 m, placé à moins de 55 cm du mur, à côté d'une œuvre et jamais devant.
- [ ] Un seul maillage de socle, dupliqué en instance avec Alt + D.
- [ ] Les objets en volume restent très simples : moins de 2 000 triangles chacun.

## Géométrie et matériaux

- [ ] Budget total : moins de 100 000 triangles, moins de 5 Mo pour le GLB.
- [ ] Appliquer les échelles avant l'export : Ctrl + A, « Échelle ».
- [ ] Normales vers l'extérieur : en mode Édition, Maj + N.
- [ ] Matériaux : uniquement le nœud Principled BSDF (couleur, rugosité, métal, émission). Les nœuds procéduraux ne s'exportent pas.
- [ ] Peu de matériaux, réutilisés : chaque matériau coûte un appel de dessin.
- [ ] Sols et murs : garder les noms de matériaux `sol_<id>`, `mur_<id>` et `accent_<id>` (ex. `mur_tech`). Le site remplace ces matériaux par les siens : parquet, plâtre teinté et bandeau lumineux, avec textures et relief. Inutile de les texturer dans Blender.
- [ ] Autres textures : seulement si nécessaire, en 1024 px au plus, JPEG ou WebP. Une couleur unie vaut mieux qu'une texture.
- [ ] Fusionner les objets d'une même salle qui partagent un matériau : Ctrl + J.
- [ ] Nommer les objets, sans accents ni espaces.

## Éclairage

- [ ] Le site éclaire la scène lui-même : une lumière d'ambiance, des reflets d'environnement, une lumière chaude par salle et une lampe au-dessus de chaque tableau. Les lampes Blender ne sont pas exportées.
- [ ] Le site ajoute aussi les plafonds (avec verrière et néon), les cadres dorés, les portes coulissantes et le portrait du gardien sur son socle au centre de la salle. Ne pas les modéliser, et laisser libre un cercle de 85 cm de rayon au centre de chaque salle.
- [ ] Pour des points lumineux (néons, écrans, socles), utiliser un matériau avec de l'émission, force entre 0,5 et 2.
- [ ] Pas d'ombres calculées en direct. Pour des ombres douces, les cuire dans une texture (bake), une fois le décor fini et seulement s'il reste du temps.
- [ ] Vérifier le contraste : les murs restent sombres pour que les œuvres et les textes ressortent.

## Export glTF

Fichier > Exporter > glTF 2.0, vers `public/models/museum.glb` :

- [ ] Format : glTF Binaire (.glb).
- [ ] Inclure : objets visibles. Décocher Caméras et Lumières.
- [ ] Transformation : +Y vers le haut, coché.
- [ ] Maillage : Appliquer les modificateurs, coché.
- [ ] Compression : Draco, coché, niveau 6.
- [ ] Animation : décoché, sauf si un objet est animé.

Ou en une commande, sans ouvrir Blender :

```bash
/Applications/Blender.app/Contents/MacOS/Blender -b blender/museum_decor.blend -P blender/build_museum.py -- --export-only
```

## Vérifier après chaque export

- [ ] `npm run dev`, ouvrir la visite 3D : le décor apparaît, les portes sont au bon endroit, on ne traverse rien.
- [ ] Chaque œuvre est visible et pas cachée par un objet.
- [ ] Le fichier `museum.glb` fait moins de 5 Mo.
- [ ] Le site reste fluide sur le PC le plus modeste de l'équipe et sur un téléphone.
- [ ] Si le GLB pose problème : le renommer. Le site revient tout seul à l'architecture générée par le code.
