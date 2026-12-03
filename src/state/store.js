import { useEffect, useState } from 'react'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { artworks, huntRoomOf, rooms } from '../data/index.js'
import { LANTERN_COUNT, MINE_GOAL, mineStats, PHOTO_GOAL, questById, TILTED, upgradeCost, UPGRADES } from '../data/npcs.js'

const defaultSettings = {
  textScale: 1, // 1 to 1.75
  highContrast: false,
  reduceMotion: 'auto', // 'auto' follows the system setting, else true/false
  subtitles: true,
  rate: 1,
  view: 'rpg', // 'rpg': camera behind the character; 'fps': first person
}

const defaultHunt = {
  active: false, // the treasure hunt is an opt-in mode
  found: {}, // { [roomId]: true }
  opened: false,
}

// Side quests given by the characters
const defaultQuests = {
  met: {}, // { [npcId]: true }
  started: {}, // { [questId]: true }
  done: {}, // { [questId]: true }
  frames: {}, // { [artworkId]: true } frame straightened
  photos: [], // ids of photographed artworks, in order
  lanterns: {}, // { [index]: true } lantern lit
}
const defaultMine = { sats: 0, mined: 0, gpu: 0, asic: 0, solar: 0 }

export const questProgress = (id, q, mine) => {
  if (id === 'mine') return { value: Math.min(Math.floor(mine.mined), MINE_GOAL), total: MINE_GOAL }
  if (id === 'cadres') return { value: TILTED.filter((a) => q.frames[a]).length, total: TILTED.length }
  if (id === 'photos') return { value: Math.min(q.photos.length, PHOTO_GOAL), total: PHOTO_GOAL }
  return { value: Object.keys(q.lanterns).length, total: LANTERN_COUNT }
}

// After each action, a started quest whose goal is reached gets completed (with a toast).
let toastId = 0
function settle(s, patch) {
  const quests = patch.quests || s.quests
  const mine = patch.mine || s.mine
  let done = quests.done
  let toast = patch.toast
  for (const id of Object.keys(quests.started)) {
    if (done[id]) continue
    const p = questProgress(id, quests, mine)
    if (p.value >= p.total) {
      done = { ...done, [id]: true }
      const q = questById[id]
      toast = { id: ++toastId, text: `Quête terminée : ${q.title}. Badge ${q.reward.badge} gagné.`, icon: q.reward.icon }
    }
  }
  return done === quests.done ? patch : { ...patch, quests: { ...quests, done }, toast }
}
const say = (text, icon = '') => ({ id: ++toastId, text, icon })

// Opening the artwork a room riddle points to, while the hunt is active, solves that riddle.
function solveClue(s, artworkId) {
  const room = huntRoomOf(artworkId)
  if (!s.hunt.active || !room || s.hunt.found[room.id]) return null
  return { hunt: { ...s.hunt, found: { ...s.hunt.found, [room.id]: true } } }
}

export const useStore = create(
  persist(
    (set) => ({
      // progress (persisted)
      visited: {}, // { [artworkId]: true }
      passed: {}, // { [roomId]: true }
      settings: defaultSettings,
      hunt: defaultHunt,
      quests: defaultQuests,
      mine: defaultMine,

      // UI (not persisted)
      activeArtworkId: null,
      quizRoomId: null,
      settingsOpen: false,
      menu: null, // 3D pause menu: null, or the open tab ('carte', 'chasse'...)
      lastMenu: 'carte', // last viewed tab
      briefing: true, // 3D visit start screen, shown once
      currentRoomId: rooms[0].id,
      nearArtworkId: null,
      nearHost: false,
      outside: true, // on the forecourt (the 3D visit starts outdoors)
      nearNpc: null, // character within talking range
      nearThing: null, // 'ferme', 'holo' or 'lanterne-<n>' within reach
      holo: null, // room whose hologram is being watched
      talk: null, // character being talked to
      mining: false,
      toast: null, // { id, text, icon }

      // side quests
      openTalk: (npcId) => set((s) => ({ talk: npcId, quests: { ...s.quests, met: { ...s.quests.met, [npcId]: true } } })),
      closeTalk: () => set({ talk: null }),
      openHolo: (roomId) => set({ holo: roomId }),
      closeHolo: () => set({ holo: null }),
      setMining: (mining) => set({ mining, talk: null }),
      notify: (text, icon) => set({ toast: say(text, icon) }),
      clearToast: (id) => set((s) => (s.toast?.id === id ? { toast: null } : s)),
      startQuest: (id) =>
        set((s) => {
          if (s.quests.started[id]) return s
          const quests = { ...s.quests, started: { ...s.quests.started, [id]: true } }
          return settle(s, { quests, toast: say(`Nouvelle quête : ${questById[id].title}`, '❗') })
        }),
      fixFrame: (artworkId) =>
        set((s) => {
          if (!TILTED.includes(artworkId) || s.quests.frames[artworkId]) return s
          const quests = { ...s.quests, frames: { ...s.quests.frames, [artworkId]: true } }
          const n = questProgress('cadres', quests, s.mine)
          return settle(s, { quests, toast: say(`Cadre redressé : ${n.value} sur ${n.total}`, '🖼️') })
        }),
      takePhoto: (artworkId) =>
        set((s) => {
          if (s.quests.photos.includes(artworkId)) return { toast: say("Cette œuvre est déjà dans l'album", '📷') }
          const quests = { ...s.quests, photos: [...s.quests.photos, artworkId] }
          const visited = s.visited[artworkId] ? s.visited : { ...s.visited, [artworkId]: true }
          const count = quests.photos.length
          const text = count <= PHOTO_GOAL ? `Photo ajoutée à l'album : ${count} sur ${PHOTO_GOAL}` : `Photo ajoutée à l'album (${count})`
          return settle(s, { quests, visited, ...solveClue(s, artworkId), toast: say(text, '📷') })
        }),
      lightLantern: (i) =>
        set((s) => {
          if (s.quests.lanterns[i]) return s
          const quests = { ...s.quests, lanterns: { ...s.quests.lanterns, [i]: true } }
          const n = questProgress('lanternes', quests, s.mine)
          return settle(s, { quests, toast: say(`Lanterne allumée : ${n.value} sur ${n.total}`, '🏮') })
        }),
      mineClick: () =>
        set((s) => {
          const gain = mineStats(s.mine).perClick
          return settle(s, { mine: { ...s.mine, sats: s.mine.sats + gain, mined: s.mine.mined + gain } })
        }),
      mineTick: (seconds = 1) =>
        set((s) => {
          const gain = mineStats(s.mine).perSecond * seconds
          if (!gain || s.quests.done.mine) return s
          return settle(s, { mine: { ...s.mine, sats: s.mine.sats + gain, mined: s.mine.mined + gain } })
        }),
      buyUpgrade: (id) =>
        set((s) => {
          const u = UPGRADES.find((x) => x.id === id)
          const cost = upgradeCost(u, s.mine[id])
          if (s.mine.sats < cost) return s
          return { mine: { ...s.mine, sats: s.mine.sats - cost, [id]: s.mine[id] + 1 } }
        }),
      resetQuests: () => set({ quests: defaultQuests, mine: defaultMine }),

      markVisited: (id) =>
        set((s) => {
          const solved = solveClue(s, id)
          if (s.visited[id] && !solved) return s
          return { visited: { ...s.visited, [id]: true }, ...solved }
        }),
      passRoom: (id) => set((s) => ({ passed: { ...s.passed, [id]: true } })),
      openArtwork: (id) =>
        set((s) => ({ activeArtworkId: id, visited: { ...s.visited, [id]: true }, ...solveClue(s, id) })),
      closeArtwork: () => set({ activeArtworkId: null }),
      openQuiz: (roomId) => set({ quizRoomId: roomId }),
      closeQuiz: () => set({ quizRoomId: null }),
      setSettingsOpen: (open) => set({ settingsOpen: open }),
      openMenu: (tab = 'carte') => set({ menu: tab, lastMenu: tab }),
      closeMenu: () => set({ menu: null }),
      closeBriefing: () => set({ briefing: false }),
      setHuntActive: (active) => set((s) => ({ hunt: { ...s.hunt, active } })),
      openChest: () => set((s) => ({ hunt: { ...s.hunt, opened: true } })),
      resetHunt: () => set((s) => ({ hunt: { ...defaultHunt, active: s.hunt.active } })),
      setSetting: (key, value) => set((s) => ({ settings: { ...s.settings, [key]: value } })),
      unlockAll: () =>
        set({
          visited: Object.fromEntries(artworks.map((a) => [a.id, true])),
          passed: Object.fromEntries(rooms.map((r) => [r.id, true])),
        }),
      resetProgress: () => set({ visited: {}, passed: {}, hunt: defaultHunt, quests: defaultQuests, mine: defaultMine }),
    }),
    {
      name: 'memoire-2046',
      version: 1,
      partialize: (s) => ({ visited: s.visited, passed: s.passed, settings: s.settings, hunt: s.hunt, quests: s.quests, mine: s.mine }),
      merge: (saved, current) => ({
        ...current,
        ...saved,
        settings: { ...defaultSettings, ...(saved?.settings || {}) },
        hunt: { ...defaultHunt, ...(saved?.hunt || {}) },
        quests: { ...defaultQuests, ...(saved?.quests || {}) },
        mine: { ...defaultMine, ...(saved?.mine || {}) },
      }),
    },
  ),
)

const mq = typeof matchMedia !== 'undefined' ? matchMedia('(prefers-reduced-motion: reduce)') : null

// Non-React access for the 3D render loop
export function prefersReduced() {
  const v = useStore.getState().settings.reduceMotion
  return v === 'auto' ? !!mq?.matches : !!v
}

export function useReducedMotion() {
  const v = useStore((s) => s.settings.reduceMotion)
  const [system, setSystem] = useState(!!mq?.matches)
  useEffect(() => {
    if (!mq) return
    const on = (e) => setSystem(e.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [])
  return v === 'auto' ? system : !!v
}
