// Holograms: one projector per room shows the room's host personality, or their achievement.
// Dependency-free: shared by the site and scripts/generate-audio.mjs.
//
// Rule: only real, freely licensed footage (Wikimedia Commons).
// No video or voice of a real person is ever fabricated. When no free video of a
// personality exists, the projector shows their photo, or a video of their achievement.
// Clips are muted: the description below says what they show.

// Projector position in the room, relative to the center (m).
export const HOLO_OFFSET = { x: -2.7, z: -2.7 }
export const HOLO_RADIUS = 0.6

// video: muted clip in public/. Without one, the projector shows the room portrait.
// keep: share of the original colors kept in the 3D hologram (0 = monochrome).
export const holograms = {
  tech: {
    title: 'Steve Jobs en 1984',
    description:
      "Le portrait de Steve Jobs en 1984, l'année du premier Macintosh, projeté en hologramme : costume sombre, mains jointes. Il n'existe pas de vidéo libre de droits de Steve Jobs. Le musée projette donc sa photo, sans inventer d'images.",
  },
  pop: {
    title: 'Une boucle animée de Beeple',
    video: 'videos/holo-pop.mp4',
    poster: 'videos/holo-pop.jpg',
    aspect: 16 / 9,
    seconds: 10,
    keep: 0.75,
    description:
      "Un extrait de « Crysblast », une boucle animée que Beeple a offerte sous licence libre. La caméra survole un paysage de cristaux rouges, roses et turquoise qui changent de couleur. Beeple publie une image par jour depuis 2007.",
    credit: {
      label: 'Beeple, « CRYSBLAST (loop) »',
      author: 'beeple',
      license: 'CC BY 3.0',
      source: 'https://commons.wikimedia.org/wiki/File:CRYSBLAST_(loop).webm',
      changes: 'extrait de 10 secondes, réduit, son retiré',
    },
  },
  sport: {
    title: 'Kylian Mbappé au stade',
    video: 'videos/holo-sport.mp4',
    poster: 'videos/holo-sport.jpg',
    aspect: 270 / 480,
    seconds: 7,
    keep: 0.35,
    description:
      "Kylian Mbappé filmé depuis les tribunes pendant un match de Ligue des champions du Real Madrid contre la Juventus, le 22 octobre 2025. La caméra balaie la pelouse et ses coéquipiers en maillot blanc, puis s'arrête sur lui.",
    credit: {
      label: 'Kylian Mbappé, Real Madrid – Juventus, 22 octobre 2025',
      author: 'SdHb',
      license: 'CC BY-SA 4.0',
      source:
        "https://commons.wikimedia.org/wiki/File:Kylian_Mbappe_at_Real_Madrid%27s_UEFA_Champions_League_game_versus_Juventus_Turin_on_22_October_2025_(video).webm",
      changes: 'vidéo réduite, son retiré',
    },
  },
  sante: {
    title: 'Le vaccin à ARN messager',
    video: 'videos/holo-sante.mp4',
    poster: 'videos/holo-sante.jpg',
    aspect: 16 / 9,
    seconds: 10,
    keep: 0.6,
    description:
      "Un extrait d'une animation de l'Académie suisse des sciences naturelles. On voit un coronavirus et l'ARN qu'il contient, puis un brin d'ARN messager à côté d'une page de code génétique, puis les petites protéines de pointe qu'il fait fabriquer. C'est le principe des vaccins que les travaux de Katalin Karikó ont rendus possibles. Il n'existe pas de vidéo libre de droits de Katalin Karikó.",
    credit: {
      label: '« Vaccins à ARNm contre le coronavirus »',
      author: 'SCNAT, Académie suisse des sciences naturelles',
      license: 'CC BY-SA 4.0',
      source: 'https://commons.wikimedia.org/wiki/File:Vaccins_%C3%A0_ARNm_contre_le_coronavirus.webm',
      changes: 'extrait de 10 secondes, réduit, couleurs inversées (fond sombre), son retiré',
    },
  },
  ia: {
    title: 'Une protéine prédite par AlphaFold',
    video: 'videos/holo-ia.mp4',
    poster: 'videos/holo-ia.jpg',
    aspect: 16 / 9,
    seconds: 4,
    keep: 0.6,
    description:
      "Une protéine tourne lentement sur elle-même : des rubans en spirale, des flèches plates et une longue queue souple. Sa forme a été prédite par AlphaFold, le programme de Google DeepMind, l'équipe que dirige Demis Hassabis. Il n'existe pas de vidéo libre de droits de Demis Hassabis.",
    credit: {
      label: 'Protéine DdrC, prédiction AlphaFold',
      author: 'Jumper et al., AlphaFold (Nature, 2021) ; base AlphaFold DB, EMBL-EBI',
      license: 'CC BY 4.0',
      source: 'https://commons.wikimedia.org/wiki/File:DdrC_Spin_Animation.webm',
      changes: 'vidéo réduite, couleurs inversées (fond sombre)',
    },
  },
  espace: {
    title: 'Elon Musk en conférence',
    video: 'videos/holo-espace.mp4',
    poster: 'videos/holo-espace.jpg',
    aspect: 4 / 3,
    seconds: 9,
    keep: 0.35,
    description:
      "Elon Musk debout derrière un pupitre en bois, en veste sombre, pendant une conférence sur l'espace à la Royal Aeronautical Society. Il parle au public en s'aidant de la main droite. L'image, ancienne, est un peu floue.",
    credit: {
      label: 'Elon Musk, SpaceX, à la Royal Aeronautical Society',
      author: 'Liline sur Flickr',
      license: 'CC BY 2.0',
      source: 'https://commons.wikimedia.org/wiki/File:Elon_Musk,_SpaceX_@_RAeS_(1).webm',
      changes: 'extrait de 9 secondes, réduit, son retiré',
    },
  },
  futur: {
    title: 'Sophia, robot humanoïde',
    description:
      "Le buste de Sophia, un robot humanoïde bien réel, projeté en hologramme : un visage réaliste et un crâne transparent. C'est elle qui prête ses traits à Mnémo, le guide de 2046.",
  },
  honneur: {
    title: 'Les Nuitudiants',
    description:
      "Une photo de groupe projetée en hologramme : des participants souriants à un hackathon, certains tiennent des pièces de puzzle en carton. Les personnalités de cette salle, ce sont les étudiants.",
  },
}

export const holoKey = (roomId) => `holo-${roomId}`
// [{ key, text }] for the voice generation script: Mnémo reads each description.
export const holoNarration = () => Object.entries(holograms).map(([id, h]) => ({ key: holoKey(id), text: `${h.title}. ${h.description}` }))
export const holoSpeech = (h) => `${h.title}. ${h.description}`
// Videos to credit: [{ roomId, ...credit }]
export const holoCredits = Object.entries(holograms)
  .filter(([, h]) => h.credit)
  .map(([roomId, h]) => ({ roomId, ...h.credit }))
