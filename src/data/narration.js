// Dependency-free: shared by the site and scripts/generate-audio.mjs,
// so the Google voice reads exactly the same text.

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
}

// Everything that can be read aloud: [{ key, text }]
export function narrationItems(data) {
  const items = [{ key: KEYS.welcome, text: data.museum.guide.welcome }]
  for (const room of data.rooms) {
    items.push({ key: KEYS.intro(room.id), text: room.intro })
    for (const a of room.artworks) items.push({ key: KEYS.artwork(a.id), text: artworkSpeech(a) })
    items.push({ key: KEYS.reward(room.id), text: rewardSpeech(room) })
  }
  return items
}
