// Everything (2D, 3D, minimap, Blender script) derives from museum.json.
import data from './museum.json'

// images.json (optional): real photos and credits, keyed by artwork id or "host-<room>".
const imageFiles = import.meta.glob('./images.json', { eager: true })
export const images = Object.values(imageFiles)[0]?.default || {}

export const museum = data.museum

// Dimensions in meters, shared with blender/build_museum.py
export const ROOM = 12 // room side
export const WALL_H = 4
export const WALL_T = 0.15 // wall thickness on the room side
export const DOOR_W = 2.4
export const DOOR_H = 2.7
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

const SIDES = { N: [0, -1], E: [1, 0], S: [0, 1], W: [-1, 0] }
const SIDE_NAMES = ['N', 'E', 'S', 'W']

export function doorSides(room) {
  const sides = new Set()
  for (const d of doors) {
    const other = d.from === room ? d.to : d.to === room ? d.from : null
    if (!other) continue
    const dx = Math.sign(other.grid[0] - room.grid[0])
    const dz = Math.sign(other.grid[1] - room.grid[1])
    sides.add(SIDE_NAMES.find((s) => SIDES[s][0] === dx && SIDES[s][1] === dz))
  }
  return sides
}

// Wall boxes of a room: { x, y, z, w (x axis), h (y axis), d (z axis) }
export function wallBoxes(room) {
  const ds = doorSides(room)
  const half = ROOM / 2
  const out = []
  for (const side of SIDE_NAMES) {
    const [dx, dz] = SIDES[side]
    const alongX = dz !== 0
    const px = room.cx + dx * (half - WALL_T / 2)
    const pz = room.cz + dz * (half - WALL_T / 2)
    const add = (along, len, y, h) =>
      out.push(
        alongX
          ? { x: room.cx + along, y, z: pz, w: len, h, d: WALL_T }
          : { x: px, y, z: room.cz + along, w: WALL_T, h, d: len },
      )
    if (!ds.has(side)) {
      add(0, ROOM, WALL_H / 2, WALL_H)
    } else {
      const seg = (ROOM - DOOR_W) / 2
      add(-(DOOR_W / 2 + seg / 2), seg, WALL_H / 2, WALL_H)
      add(DOOR_W / 2 + seg / 2, seg, WALL_H / 2, WALL_H)
      add(0, DOOR_W, DOOR_H + (WALL_H - DOOR_H) / 2, WALL_H - DOOR_H) // lintel
    }
  }
  return out
}

// Artworks hang on the door-less walls, in JSON order.
export function artworkPlacements(room) {
  const ds = doorSides(room)
  const free = SIDE_NAMES.filter((s) => !ds.has(s))
  const counts = free.map(() => 0)
  room.artworks.forEach((_, i) => counts[i % free.length]++)
  const out = []
  let k = 0
  free.forEach((side, wi) => {
    const [dx, dz] = SIDES[side]
    const inset = ROOM / 2 - WALL_T - 0.06
    for (let j = 0; j < counts[wi]; j++) {
      const along = (j - (counts[wi] - 1) / 2) * 5.2
      const artwork = room.artworks[k++]
      out.push({
        artwork,
        room,
        side,
        x: room.cx + dx * inset + (dz !== 0 ? along : 0),
        y: 1.75,
        z: room.cz + dz * inset + (dx !== 0 ? along : 0),
        rotY: Math.atan2(-dx, -dz), // the artwork faces into the room
      })
    }
  })
  return out
}
export const placements = rooms.flatMap(artworkPlacements)

export const spawnOf = (room) => ({ x: room.cx, z: room.cz + 3.4, yaw: 0 })

export function roomAt(x, z) {
  const col = Math.round(x / ROOM)
  const row = Math.round(z / ROOM)
  return rooms.find((r) => r.grid[0] === col && r.grid[1] === row) || null
}

// Collision: walkable inside a room, or through an already unlocked door.
const MARGIN = 0.55
export const HOST_RADIUS = 0.85 // portrait pedestal, at the center of each room
export function canWalk(x, z, passed) {
  for (const r of rooms) {
    if (Math.abs(x - r.cx) <= ROOM / 2 - MARGIN && Math.abs(z - r.cz) <= ROOM / 2 - MARGIN) {
      if (Math.hypot(x - CHEST.x, z - CHEST.z) < CHEST.radius) return false
      return Math.hypot(x - r.cx, z - r.cz) >= HOST_RADIUS
    }
  }
  for (const d of doors) {
    if (!isUnlocked(d.to, passed)) continue
    const along = d.axis === 'x' ? Math.abs(x - d.x) : Math.abs(z - d.z)
    const across = d.axis === 'x' ? Math.abs(z - d.z) : Math.abs(x - d.x)
    if (along <= MARGIN + 0.05 && across <= DOOR_W / 2 - 0.35) return true
  }
  return false
}
