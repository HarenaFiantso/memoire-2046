// Everything (2D, 3D, minimap, Blender script) derives from museum.json.
import data from './museum.json'
import { HOLO_OFFSET, HOLO_RADIUS, holograms } from './holograms.js'
import { npcs, RIG } from './npcs.js'

// images.json (optional): real photos and credits, keyed by artwork id or "host-<room>".
const imageFiles = import.meta.glob('./images.json', { eager: true })
export const images = Object.values(imageFiles)[0]?.default || {}

export const museum = data.museum

// Dimensions and geometry: see plan.js (shared with the Blender script).
import * as plan from './plan.js'
export { DOOR_H, DOOR_W, PARVIS, ROOM, SHAPE_NAMES, shapeOf, WALL_H, WALL_T } from './plan.js'
const { DOOR_W, PARVIS, ROOM } = plan
export const EYE = 1.65

const withImage = (item, key) => {
  const img = images[key]
  if (!img) return item
  return { ...item, image: img.image, alt: img.alt || item.alt, credit: img }
}

// The host portrait guards the room and asks the quiz. Without a photo, Mnémo steps in.
const MNEMO_HOST = { name: data.museum.guide.name, role: 'IA humanoïde de 2046', image: null, alt: 'Portrait de Mnémo, robot au visage rond.' }
const hostOf = (r) => {
  const img = images[`host-${r.id}`]
  if (!r.host || !img) return MNEMO_HOST
  return { ...r.host, image: img.image, alt: img.alt || `Portrait de ${r.host.name}`, credit: img }
}

export const rooms = data.rooms.map((r, index) => ({
  ...r,
  index,
  cx: r.grid[0] * ROOM,
  cz: r.grid[1] * ROOM,
  host: hostOf(r),
  artworks: r.artworks.map((a) => withImage(a, a.id)),
}))
export const roomById = Object.fromEntries(rooms.map((r) => [r.id, r]))
export const artworks = rooms.flatMap((r) => r.artworks.map((a) => ({ ...a, roomId: r.id })))
export const artworkById = Object.fromEntries(artworks.map((a) => [a.id, a]))

export const asset = (path) => import.meta.env.BASE_URL + String(path).replace(/^\//, '')

// ---------- Treasure hunt ----------
// One riddle per room points to an artwork. Finding it gives a letter; all letters open the chest.
export const hunt = data.museum.hunt
export const huntRooms = rooms.filter((r) => r.hunt)
export const huntRoomOf = (artworkId) => huntRooms.find((r) => r.hunt.answer === artworkId) || null
export const huntCount = (found) => huntRooms.filter((r) => found[r.id]).length
export const huntComplete = (found) => huntRooms.length > 0 && huntRooms.every((r) => found[r.id])
// The chest sits in a corner of the last room, facing the center.
const lastRoom = rooms[rooms.length - 1]
export const CHEST = { room: lastRoom, x: lastRoom.cx - 4.1, z: lastRoom.cz + 4.1, rotY: (3 * Math.PI) / 4, radius: 0.95 }

// ---------- Progress ----------
export const isUnlocked = (room, passed) => room.index === 0 || !!passed[rooms[room.index - 1].id]
export function roomProgress(room, visited) {
  const seen = room.artworks.filter((a) => visited[a.id]).length
  return { seen, total: room.artworks.length, complete: seen === room.artworks.length }
}
export const nextRoom = (room) => rooms[room.index + 1] || null

// ---------- Layout: doors, walls, artwork slots ----------
// A door links each room to the next one (serpentine path).
export const doors = rooms.slice(0, -1).map((from, i) => {
  const to = rooms[i + 1]
  return {
    id: `${from.id}-${to.id}`,
    from,
    to,
    axis: to.grid[0] !== from.grid[0] ? 'x' : 'z',
    x: (from.cx + to.cx) / 2,
    z: (from.cz + to.cz) / 2,
  }
})

export const doorSides = (room) => plan.doorSides(room, rooms)
export const wallBoxes = (room) => plan.wallBoxes(room, rooms)
export const artworkPlacements = (room) => plan.artworkPlacements(room, rooms)
export const placements = rooms.flatMap(artworkPlacements)

export const spawnOf = (room) => ({ x: room.cx, z: room.cz + 3.4, yaw: 0 })

// Every fixed solid (floors, walls, corners, forecourt): the fallback 3D and the Blender model derive from it.
export const solids = plan.buildSolids(rooms)

// ---------- Forecourt: the two doors leading outside ----------
const [firstRoom, honorRoom] = plan.gateRooms(rooms)
export const gates = [
  { id: 'entree', room: firstRoom, x: PARVIS.x1, z: firstRoom.cz, label: 'Entrée', isOpen: () => true },
  { id: 'sortie', room: honorRoom, x: PARVIS.x1, z: honorRoom.cz, label: 'Sortie', isOpen: (passed) => isUnlocked(honorRoom, passed) },
]
export const inParvis = (x, z) => plan.insideParvis(x, z, 0)

export function roomAt(x, z) {
  const col = Math.round(x / ROOM)
  const row = Math.round(z / ROOM)
  return rooms.find((r) => r.grid[0] === col && r.grid[1] === row) || null
}

// ---------- Holograms ----------
// One projector per room: a free video of the personality or their achievement, else their portrait.
export const holos = rooms
  .map((r) => {
    const h = holograms[r.id]
    if (!h || (!h.video && !r.host.image)) return null
    return {
      ...h,
      roomId: r.id,
      room: r,
      x: r.cx + HOLO_OFFSET.x,
      z: r.cz + HOLO_OFFSET.z,
      // without a video, the room portrait is projected (already credited with the photos)
      image: h.video ? null : r.host.image,
      alt: h.video ? null : r.host.alt,
    }
  })
  .filter(Boolean)
export const holoByRoom = Object.fromEntries(holos.map((h) => [h.roomId, h]))

// ---------- Collisions ----------
// Walkable: inside a room (whose corners are not square), on the forecourt,
// or through an already unlocked door. Obstacles are circles.
const MARGIN = 0.55
export const HOST_RADIUS = 0.85 // portrait pedestal, at the center of each room
// Obstacles: basin, trees, lanterns, chest, pedestals, characters, mining farm, projectors.
export const obstacles = [
  ...plan.parvisObstacles(rooms),
  { x: CHEST.x, z: CHEST.z, r: CHEST.radius },
  ...rooms.map((r) => ({ x: r.cx, z: r.cz, r: HOST_RADIUS })),
  ...npcs.map((n) => ({ x: n.x, z: n.z, r: 0.5 })),
  { x: RIG.x, z: RIG.z, r: RIG.r },
  ...holos.map((h) => ({ x: h.x, z: h.z, r: HOLO_RADIUS })),
]

// Is the point in an open space (ignoring obstacles)? Also used by the camera.
export function inSpace(x, z, passed, margin = MARGIN) {
  for (const r of rooms) if (plan.insideRoom(r, x, z, margin)) return true
  if (plan.insideParvis(x, z, margin)) return true
  const across = DOOR_W / 2 - Math.min(0.35, margin)
  for (const d of doors) {
    if (!isUnlocked(d.to, passed)) continue
    const a = d.axis === 'x' ? Math.abs(x - d.x) : Math.abs(z - d.z)
    const b = d.axis === 'x' ? Math.abs(z - d.z) : Math.abs(x - d.x)
    if (a <= margin + 0.08 && b <= across) return true
  }
  for (const g of gates) {
    if (g.isOpen(passed) && Math.abs(x - g.x) <= margin + 0.08 && Math.abs(z - g.z) <= across) return true
  }
  return false
}

export function canWalk(x, z, passed) {
  if (!inSpace(x, z, passed)) return false
  for (const o of obstacles) if (Math.hypot(x - o.x, z - o.z) < o.r) return false
  return true
}
