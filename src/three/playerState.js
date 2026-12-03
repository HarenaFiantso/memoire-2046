// Shared by the 3D loop, the minimap and the touch controls.
// Kept out of React state because it changes 60 times a second.
import { rooms, spawnOf } from '../data/index.js'

export const player = { ...spawnOf(rooms[0]), pitch: 0 }
export const input = { joyX: 0, joyY: 0 } // touch joystick, -1 to 1

export function teleportTo(room) {
  Object.assign(player, spawnOf(room), { pitch: 0, flash: performance.now() }) // flash: fade-in on arrival
}

// Dev only: move the player by hand from the console with __player.
if (import.meta.env.DEV) window.__player = player
