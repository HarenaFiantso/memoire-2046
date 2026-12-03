// Shared by the 3D loop, the radar and the touch controls.
// Kept out of React state because it changes 60 times a second.
import { PARVIS, spawnOf } from '../data/index.js'

// The visit starts outdoors, on the forecourt, facing the main door.
export const player = { ...PARVIS.spawn, pitch: 0 }
export const input = { joyX: 0, joyY: 0 } // touch joystick, -1 to 1

function jump(spot) {
  // flash: fade-in on arrival; heading: the character looks straight ahead
  Object.assign(player, spot, { pitch: 0, heading: spot.yaw, flash: performance.now() })
}
export const teleportTo = (room) => jump(spawnOf(room))
export const teleportToParvis = () => jump(PARVIS.spawn)

// Dev only: move the player by hand from the console with __player.
if (import.meta.env.DEV) window.__player = player
