// Museum characters and side quests. Dependency-free: shared by the site and
// scripts/generate-audio.mjs (each character has its own voice).
// All of them are fictional: no voice imitates a real person.

// voice: null = the guide's voice. Otherwise gender picks a French voice of that gender when available,
// variant picks another one when there are several, pitch and rate give it character.
export const npcs = [
  {
    id: 'mnemo',
    name: 'Mnémo',
    role: 'Guide du musée, IA de 2046',
    look: 'robot',
    place: 'parvis',
    where: 'Sur le parvis, près de la grande porte',
    x: -8.9,
    z: -2.7,
    voice: null, // Mnémo keeps the guide's voice, the one reading the artworks
    hello:
      "Bienvenue sur le parvis du musée. Je suis Mnémo, votre guide venu de 2046. À l'intérieur, vos souvenirs du futur s'effacent : approchez-vous des tableaux pour les fixer, puis répondez au quiz du portrait de chaque salle.",
    topics: [
      {
        id: 'quoi',
        q: 'Que dois-je faire ?',
        a: 'Entrez par la grande porte. Dans chaque salle, regardez les œuvres, puis parlez au portrait au centre : son quiz ouvre la salle suivante. Huit salles, huit badges.',
      },
      {
        id: 'qui',
        q: 'Qui sont les autres personnages ?',
        a: "Quatre habitués du musée ont besoin d'aide. Nour mine des souvenirs dans la salle 1, Basile le gardien y fait sa ronde, Inès photographie le parvis et Maël s'occupe des lanternes. Chacun vous confiera une quête annexe.",
      },
      {
        id: 'pourquoi',
        q: 'Pourquoi 2046 ?',
        a: "Ce musée retrace quarante ans de réussites, de 2006 à 2046. La première moitié, vous l'avez vécue. La seconde, je vous la raconte depuis le futur, comme une promesse à tenir.",
      },
    ],
  },
  {
    id: 'nour',
    name: 'Nour',
    role: 'Mineuse de souvenirs',
    look: 'casque',
    place: 'tech',
    where: 'Salle 1, près de sa ferme de minage',
    x: 4.6,
    z: 1.75,
    voice: { gender: 'f', variant: 1, pitch: 1.15, rate: 1.06 },
    quest: 'mine',
    hello:
      "Salut ! Moi c'est Nour. Je mine des satoshis, la plus petite unité du bitcoin : il en faut cent millions pour faire un seul bitcoin. Tu veux essayer ma ferme ? Objectif : 2 046 satoshis, et sans faire sauter le réseau électrique.",
    progress:
      "La ferme tourne. Surveille la jauge d'énergie : si tes machines consomment plus que tes panneaux solaires ne produisent, tout ralentit.",
    done: "2 046 satoshis, et à l'énergie solaire ! Tu vois, miner n'est pas magique : ce sont des machines qui calculent et de l'électricité qui se dépense. En 2046, on a appris à compter les deux.",
    topics: [
      {
        id: 'miner',
        q: "C'est quoi, miner ?",
        a: "Le bitcoin est né en 2009. Il n'a pas de banque centrale : des milliers d'ordinateurs vérifient les échanges en résolvant des calculs. Celui qui trouve gagne des bitcoins tout neufs. C'est ça, miner.",
      },
      {
        id: 'energie',
        q: "Pourquoi l'énergie compte autant ?",
        a: "Parce que tous ces calculs consomment énormément d'électricité : le réseau entier en demande autant qu'un pays. La vraie réussite, ce n'est pas la pièce, c'est d'apprendre à la produire avec une énergie propre.",
      },
    ],
  },
  {
    id: 'basile',
    name: 'Basile',
    role: 'Gardien de nuit',
    look: 'casquette',
    place: 'tech',
    where: 'Salle 1, près de la porte de la salle 2',
    x: 4.7,
    z: -2.0,
    voice: { gender: 'm', variant: 0, pitch: 0.72, rate: 0.92 },
    quest: 'cadres',
    hello:
      "Bonsoir. Basile, gardien de nuit. Quarante ans que je fais ma ronde ici. Cette nuit, quelqu'un a bousculé des tableaux : trois cadres penchent. Mon dos ne me laisse plus les redresser. Vous voulez bien vous en charger ?",
    progress:
      'Cherchez les cadres de travers. Approchez-vous, et redressez-les. Il y en a deux dans cette salle, le troisième est dans la salle suivante.',
    done: "Tout est droit. Merci. Un musée, c'est comme une mémoire : il suffit d'un rien pour que tout penche, et de quelqu'un d'attentif pour que tout tienne.",
    topics: [
      {
        id: 'prefere',
        q: 'Quel est votre tableau préféré ?',
        a: "Le premier téléphone tactile, ici même. En 2007 je trouvais ça trop fragile pour durer. Je me suis trompé, et j'aime bien un musée qui me rappelle que je peux me tromper.",
      },
      {
        id: 'nuit',
        q: 'Que se passe-t-il la nuit ?',
        a: "La nuit, les souvenirs flous bougent un peu. Rien de grave. C'est pour ça qu'il faut des visiteurs : un souvenir qu'on regarde ne s'efface plus.",
      },
    ],
  },
  {
    id: 'ines',
    name: 'Inès',
    role: 'Photographe du musée',
    look: 'appareil',
    place: 'parvis',
    where: 'Sur le parvis, face au coucher du soleil',
    x: -18.6,
    z: 8.4,
    voice: { gender: 'f', variant: 2, pitch: 1.32, rate: 1.1 },
    quest: 'photos',
    hello:
      "Oh, bonjour ! Inès, photographe. Je prépare l'album du musée pour celles et ceux qui ne peuvent pas venir. Tu m'aides ? Photographie cinq œuvres que tu veux garder en mémoire.",
    progress:
      "Continue ! Devant un tableau, choisis Photographier. Chaque photo rejoint l'album, avec sa description pour qui ne peut pas la voir.",
    done: "Cinq photos, cinq souvenirs à partager. Regarde l'album : chaque image a son texte. Une photo sans description, c'est un souvenir que certains ne pourront jamais ouvrir.",
    topics: [
      {
        id: 'decrire',
        q: 'Pourquoi décrire les photos ?',
        a: "Parce qu'une personne aveugle écoute les images avec un lecteur d'écran. Sans texte, elle n'entend que le mot image. Avec une bonne description, elle voit avec les mots.",
      },
      {
        id: 'ici',
        q: 'Tu photographies quoi, ici ?',
        a: "Le coucher de soleil sur la façade. La lumière est la même qu'en 2006. C'est tout ce qu'il y a derrière les murs qui a changé.",
      },
    ],
  },
  {
    id: 'mael',
    name: 'Maël',
    role: 'Jardinier du parvis',
    look: 'chapeau',
    place: 'parvis',
    where: 'Sur le parvis, au pied des arbres',
    x: -20.6,
    z: 12.6,
    voice: { gender: 'm', variant: 1, pitch: 0.96, rate: 0.98 },
    quest: 'lanternes',
    hello:
      "Bonsoir ! Maël, jardinier du parvis. Le soleil se couche et mes quatre lanternes sont éteintes. Avec mon arrosoir dans les mains, je n'y arrive pas. Tu peux les allumer ? Elles sont aux quatre coins du parvis.",
    progress: 'Il reste des lanternes éteintes. Fais le tour du parvis, elles sont près des murets.',
    done: "Les quatre brûlent. Regarde comme le parvis change. Ici on allume la lumière avant la nuit, pas après : c'est une vieille habitude du musée.",
    topics: [
      {
        id: 'arbres',
        q: 'Ces arbres ont quel âge ?',
        a: "Je les ai plantés à l'ouverture du musée. Un arbre, c'est une réussite lente : personne n'applaudit, et un jour il fait de l'ombre à tout le monde.",
      },
      {
        id: 'porte',
        q: "On peut entrer par l'autre porte ?",
        a: "La petite porte donne sur la salle d'honneur. Elle s'ouvre quand tu as gagné les badges des sept premières salles. Un raccourci, ça se mérite.",
      },
    ],
  },
]
// Nour's mining farm: a rack of machines against the east wall of room 1.
export const RIG = { x: 5.32, z: 3.2, r: 0.85, rotY: -Math.PI / 2 }

export const npcById = Object.fromEntries(npcs.map((n) => [n.id, n]))

// ---------- Side quests ----------
export const MINE_GOAL = 2046
export const PHOTO_GOAL = 5
// Frames Basile asks to straighten (artwork ids).
export const TILTED = ['iphone-2007', 'apple-m1', 'nft']
export const LANTERN_COUNT = 4

export const quests = [
  {
    id: 'mine',
    npc: 'nour',
    title: 'La ferme de Nour',
    goal: 'Miner 2 046 satoshis sans saturer le réseau électrique',
    reward: { icon: '⛏️', badge: 'Mineur solaire' },
  },
  {
    id: 'cadres',
    npc: 'basile',
    title: 'Les cadres de travers',
    goal: 'Redresser les 3 cadres penchés',
    reward: { icon: '🖼️', badge: 'Œil du gardien' },
  },
  {
    id: 'photos',
    npc: 'ines',
    title: "L'album d'Inès",
    goal: 'Photographier 5 œuvres',
    reward: { icon: '📷', badge: 'Mémoire partagée' },
  },
  {
    id: 'lanternes',
    npc: 'mael',
    title: 'Les lanternes du parvis',
    goal: 'Allumer les 4 lanternes',
    reward: { icon: '🏮', badge: 'Allumeur du soir' },
  },
]
export const questById = Object.fromEntries(quests.map((q) => [q.id, q]))

// ---------- Mining farm ----------
// Three purchases. Machines consume, panels produce: beyond capacity,
// the grid saturates and everything runs at half speed.
export const UPGRADES = [
  { id: 'gpu', name: 'Carte graphique', effect: '+1 satoshi par clic', icon: '🎛️', cost: 12, growth: 1.5, kw: 1 },
  { id: 'asic', name: 'Machine de minage', effect: '+5 satoshis par seconde', icon: '🖥️', cost: 50, growth: 1.55, kw: 3 },
  { id: 'solar', name: 'Panneau solaire', effect: '+4 kW de capacité', icon: '☀️', cost: 30, growth: 1.45, kw: -4 },
]
export const GRID_KW = 3 // starting capacity, without panels
export const upgradeCost = (u, owned) => Math.round(u.cost * u.growth ** owned)
export function mineStats(m) {
  const used = m.gpu * 1 + m.asic * 3
  const capacity = GRID_KW + m.solar * 4
  const saturated = used > capacity
  const factor = saturated ? 0.5 : 1
  return {
    used,
    capacity,
    saturated,
    perClick: Math.max(1, Math.round((1 + m.gpu) * factor)),
    perSecond: m.asic * 5 * factor,
  }
}

// ---------- Texts read aloud ----------
export const npcKey = (npcId, line) => `pnj-${npcId}-${line}`
export function npcLines(npc) {
  const lines = [{ line: 'hello', text: npc.hello }]
  if (npc.progress) lines.push({ line: 'progress', text: npc.progress })
  if (npc.done) lines.push({ line: 'done', text: npc.done })
  for (const t of npc.topics || []) lines.push({ line: t.id, text: t.a })
  return lines.map((l) => ({ ...l, key: npcKey(npc.id, l.line) }))
}
// [{ key, text, voice }] for the voice generation script
export const npcNarration = () => npcs.flatMap((n) => npcLines(n).map((l) => ({ key: l.key, text: l.text, voice: n.voice, speaker: n.name })))
