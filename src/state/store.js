import { useEffect, useState } from 'react'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { artworks, huntRoomOf, rooms } from '../data/index.js'

const defaultSettings = {
  textScale: 1, // 1 to 1.75
  highContrast: false,
  reduceMotion: 'auto', // 'auto' follows the system setting, else true/false
  subtitles: true,
  rate: 1,
}

const defaultHunt = {
  active: false, // the treasure hunt is an opt-in mode
  found: {}, // { [roomId]: true }
  opened: false,
}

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

      // UI (not persisted)
      activeArtworkId: null,
      quizRoomId: null,
      settingsOpen: false,
      huntOpen: false, // treasure hunt modal (3D visit)
      currentRoomId: rooms[0].id,
      nearArtworkId: null,
      nearHost: false,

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
      setHuntOpen: (open) => set({ huntOpen: open }),
      setHuntActive: (active) => set((s) => ({ hunt: { ...s.hunt, active } })),
      openChest: () => set((s) => ({ hunt: { ...s.hunt, opened: true } })),
      resetHunt: () => set((s) => ({ hunt: { ...defaultHunt, active: s.hunt.active } })),
      setSetting: (key, value) => set((s) => ({ settings: { ...s.settings, [key]: value } })),
      unlockAll: () =>
        set({
          visited: Object.fromEntries(artworks.map((a) => [a.id, true])),
          passed: Object.fromEntries(rooms.map((r) => [r.id, true])),
        }),
      resetProgress: () => set({ visited: {}, passed: {}, hunt: defaultHunt }),
    }),
    {
      name: 'memoire-2046',
      version: 1,
      partialize: (s) => ({ visited: s.visited, passed: s.passed, settings: s.settings, hunt: s.hunt }),
      merge: (saved, current) => ({
        ...current,
        ...saved,
        settings: { ...defaultSettings, ...(saved?.settings || {}) },
        hunt: { ...defaultHunt, ...(saved?.hunt || {}) },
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
