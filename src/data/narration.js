// No browser dependency: shared by the site and scripts/generate-audio.mjs,
// so the Google voice reads exactly the same text.

import { holoNarration } from './holograms.js'
import { npcNarration } from './npcs.js'

export function splitSentences(text) {
  return String(text)
    .split(/(?<=[.!?…])\s+(?=[A-ZÀ-ÖØ-Þ«0-9])/)
    .map((s) => s.trim())
    .filter(Boolean)
}

// Short text hash: when the text changes, the stale audio file is no longer used.
export function hashText(text) {
  let h = 5381
  for (const c of String(text)) h = ((h * 33) ^ c.codePointAt(0)) >>> 0
  return h.toString(36)
}

export const artworkSpeech = (a) => `${a.title}, ${a.year}. ${a.description}`
export const rewardSpeech = (room) => `Bravo ! Vous gagnez le badge ${room.reward.badge}. ${room.reward.fragment}`

export const KEYS = {
  welcome: 'accueil',
  intro: (roomId) => `intro-${roomId}`,
  reward: (roomId) => `quiz-${roomId}`,
  artwork: (artworkId) => artworkId,
  huntIntro: 'chasse',
  clue: (roomId) => `enigme-${roomId}`,
  treasure: 'tresor',
}

// Everything that can be read aloud: [{ key, text }]
export function narrationItems(data) {
  const items = [{ key: KEYS.welcome, text: data.museum.guide.welcome }]
  for (const room of data.rooms) {
    items.push({ key: KEYS.intro(room.id), text: room.intro })
    for (const a of room.artworks) items.push({ key: KEYS.artwork(a.id), text: artworkSpeech(a) })
    items.push({ key: KEYS.reward(room.id), text: rewardSpeech(room) })
    if (room.hunt) items.push({ key: KEYS.clue(room.id), text: room.hunt.clue })
  }
  if (data.museum.hunt) {
    items.push({ key: KEYS.huntIntro, text: data.museum.hunt.intro })
    items.push({ key: KEYS.treasure, text: data.museum.hunt.treasure })
  }
  // Character lines: each carries the voice profile of its speaker.
  items.push(...npcNarration())
  // Hologram descriptions, read by the guide.
  items.push(...holoNarration())
  return items
}
