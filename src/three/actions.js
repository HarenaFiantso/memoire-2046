// What the visitor can do from where they stand: talk, light, mine, and act on an artwork.
// Shared by the keyboard (Player.jsx) and the HUD buttons: same actions, same labels.
import { artworkById } from '../data/index.js'
import { artworkSpeech, KEYS } from '../data/narration.js'
import { npcById, TILTED } from '../data/npcs.js'
import { toggleSpeak } from '../lib/speech.js'
import { useStore } from '../state/store.js'

// Actions on the nearest artwork: [{ id, code, key, label, run }]
export function artworkActions(s = useStore.getState()) {
  const a = s.nearArtworkId ? artworkById[s.nearArtworkId] : null
  if (!a) return []
  const list = [
    { id: 'fiche', code: 'KeyE', key: 'E', label: 'Lire la fiche', run: () => s.openArtwork(a.id) },
    {
      id: 'ecouter',
      code: 'KeyL',
      key: 'L',
      label: 'Écouter',
      run: () => {
        s.markVisited(a.id) // listening already unlocks the memory
        toggleSpeak(artworkSpeech(a), KEYS.artwork(a.id))
      },
    },
  ]
  if (!s.quests.photos.includes(a.id)) {
    list.push({ id: 'photo', code: 'KeyF', key: 'F', label: 'Photographier', run: () => s.takePhoto(a.id) })
  }
  if (TILTED.includes(a.id) && !s.quests.frames[a.id]) {
    list.push({ id: 'cadre', code: 'KeyR', key: 'R', label: 'Redresser le cadre', run: () => s.fixFrame(a.id) })
  }
  return list
}

// The main action (E key): { label, run }, or null when nothing is within reach.
export function mainAction(s = useStore.getState()) {
  if (s.nearNpc) {
    const npc = npcById[s.nearNpc]
    return { label: `Parler à ${npc.name}`, run: () => s.openTalk(npc.id) }
  }
  if (s.nearThing === 'ferme') {
    return s.quests.started.mine
      ? { label: 'Ouvrir la ferme de minage', run: () => s.setMining(true) }
      : { label: 'Parler à Nour de sa ferme', run: () => s.openTalk('nour') }
  }
  if (s.nearThing === 'holo') {
    return { label: 'Regarder l’hologramme', run: () => s.openHolo(s.currentRoomId) }
  }
  if (s.nearThing?.startsWith('lanterne-')) {
    const i = Number(s.nearThing.split('-')[1])
    return { label: 'Allumer la lanterne', run: () => s.lightLantern(i) }
  }
  const art = artworkActions(s)[0]
  if (art) return art
  if (s.nearHost && !s.outside) {
    return { label: 'quiz', run: () => s.openQuiz(s.currentRoomId) }
  }
  return null
}

export function interact() {
  const action = mainAction()
  if (!action) return false
  action.run()
  return true
}
