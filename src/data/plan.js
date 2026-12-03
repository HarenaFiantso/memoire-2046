// Museum floor plan as pure geometry: rooms with shaped corners, doors, forecourt.
// Dependency-free: shared by the site (collisions, fallback 3D, radar) and
// scripts/export-plan.mjs, which derives blender/plan.json for the Blender model.
// Site axes: x east, z south, y up. Unit: meters.

export const ROOM = 12 // room side
export const WALL_H = 4
export const WALL_T = 0.15 // wall thickness on the room side
export const DOOR_W = 2.4
export const DOOR_H = 2.7

// ---------- Room shapes ----------
// No room is a plain square: chamfered corners, rounded corners or a cross plan.
// Corners never bite more than 2.2 m into a wall, so artworks keep their slots.
export const SHAPES = ['pans', 'ronde', 'croix']
export const SHAPE_NAMES = { pans: 'pans coupés', ronde: 'angles arrondis', croix: 'plan en croix' }
export const shapeOf = (room) => SHAPES[room.index % SHAPES.length]
const CUT = 2 // chamfer
const FILLET = 2.2 // rounded corner radius
const NOOK = 2 // inner corner of the cross plan
const HALF = ROOM / 2

// Outline of the four corners of a room, in local coordinates (room center).
export function cornerPaths(shape) {
  const out = []
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      let pts
      if (shape === 'pans') {
        pts = [
          [HALF - CUT, HALF],
          [HALF, HALF - CUT],
        ]
      } else if (shape === 'croix') {
        pts = [
          [HALF - NOOK, HALF],
          [HALF - NOOK, HALF - NOOK],
          [HALF, HALF - NOOK],
        ]
      } else {
        const c = HALF - FILLET
        const n = 5
        pts = Array.from({ length: n + 1 }, (_, i) => {
          const a = ((i / n) * Math.PI) / 2
          return [c + Math.sin(a) * FILLET, c + Math.cos(a) * FILLET]
        })
      }
      out.push(pts.map(([x, z]) => [x * sx, z * sz]))
    }
  }
  return out
}

// Is point (x, z) inside the room, at least `margin` meters from its walls?
export function insideRoom(room, x, z, margin = 0) {
  const dx = Math.abs(x - room.cx)
  const dz = Math.abs(z - room.cz)
  if (dx > HALF - margin || dz > HALF - margin) return false
  const shape = shapeOf(room)
  if (shape === 'pans') return dx + dz <= ROOM - CUT - margin * Math.SQRT2
  if (shape === 'croix') return !(dx > HALF - NOOK - margin && dz > HALF - NOOK - margin)
  const ax = dx - (HALF - FILLET)
  const az = dz - (HALF - FILLET)
  return !(ax > 0 && az > 0 && Math.hypot(ax, az) > FILLET - margin)
}

// ---------- Forecourt: the outdoors, west of the museum ----------
// The visit starts there at sunset. The main door leads to room 1,
// the small one to the hall of honor (open once that room is unlocked).
export const PARVIS = {
  x0: -24,
  x1: -ROOM / 2,
  z0: -7,
  z1: ROOM + 7,
  wall: 0.4, // low wall thickness
  facadeH: 5,
  spawn: { x: -17, z: 0, yaw: -Math.PI / 2 }, // facing the main door
  fountain: { x: -15, z: 6, r: 1.9 },
  lanterns: [
    { x: -10, z: -4.6, name: 'nord-est' },
    { x: -21.4, z: -4.6, name: 'nord-ouest' },
    { x: -21.4, z: 16.6, name: 'sud-ouest' },
    { x: -10, z: 16.6, name: 'sud-est' },
  ],
  trees: [
    { x: -22.2, z: 1.5, s: 1.1 },
    { x: -22.3, z: 10.5, s: 0.9 },
    { x: -15.5, z: -5.4, s: 1 },
    { x: -15.5, z: 17.4, s: 1.15 },
    { x: -7.6, z: 6, s: 0.85 },
  ],
  benches: [
    { x: -15, z: 2.4 },
    { x: -15, z: 9.6 },
  ],
}
PARVIS.cx = (PARVIS.x0 + PARVIS.x1) / 2
PARVIS.cz = (PARVIS.z0 + PARVIS.z1) / 2

export function insideParvis(x, z, margin = 0) {
  const P = PARVIS
  return x >= P.x0 + P.wall + margin && x <= P.x1 - margin && z >= P.z0 + P.wall + margin && z <= P.z1 - P.wall - margin
}

// ---------- Doors ----------
const SIDES = { N: [0, -1], E: [1, 0], S: [0, 1], W: [-1, 0] }
const SIDE_NAMES = ['N', 'E', 'S', 'W']

// The two forecourt doors: first and last room, west wall.
export const gateRooms = (rooms) => [rooms[0], rooms[rooms.length - 1]]

export function doorSides(room, rooms) {
  const sides = new Set()
  for (const other of [rooms[room.index - 1], rooms[room.index + 1]]) {
    if (!other) continue
    const dx = Math.sign(other.grid[0] - room.grid[0])
    const dz = Math.sign(other.grid[1] - room.grid[1])
    sides.add(SIDE_NAMES.find((s) => SIDES[s][0] === dx && SIDES[s][1] === dz))
  }
  if (gateRooms(rooms).includes(room)) sides.add('W')
  return sides
}

// Wall boxes of a room: { x, y, z, w (x axis), h (y axis), d (z axis) }
export function wallBoxes(room, rooms) {
  const ds = doorSides(room, rooms)
  const out = []
  for (const side of SIDE_NAMES) {
    const [dx, dz] = SIDES[side]
    const alongX = dz !== 0
    const px = room.cx + dx * (HALF - WALL_T / 2)
    const pz = room.cz + dz * (HALF - WALL_T / 2)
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

// Straight wall between two floor points: a box rotated around the vertical axis.
function segment(ax, az, bx, bz, extra = {}) {
  return {
    kind: 'box',
    x: (ax + bx) / 2,
    y: WALL_H / 2,
    z: (az + bz) / 2,
    w: Math.hypot(bx - ax, bz - az) + WALL_T * 0.8,
    h: WALL_H,
    d: WALL_T,
    rot: Math.atan2(-(bz - az), bx - ax),
    ...extra,
  }
}

// Artworks hang on the door-less walls, in JSON order.
export function artworkPlacements(room, rooms) {
  const ds = doorSides(room, rooms)
  const free = SIDE_NAMES.filter((s) => !ds.has(s))
  const counts = free.map(() => 0)
  room.artworks.forEach((_, i) => counts[i % free.length]++)
  const out = []
  let k = 0
  free.forEach((side, wi) => {
    const [dx, dz] = SIDES[side]
    const inset = HALF - WALL_T - 0.06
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

// ---------- Every fixed solid of the museum ----------
// List of solids { kind: 'box' | 'cyl', group, mat, coll, x, y, z, ... }:
//   box: w, h, d (x, y, z axes) and rot (rotation around y, in radians)
//   cyl: r (bottom radius), r2 (top radius, 0 for a cone), h, seg
// mat is a material name: sol_<room>, mur_<room>, accent_<room>, then the forecourt ones.
export function buildSolids(rooms) {
  const out = []
  for (const room of rooms) {
    const id = room.id
    const coll = `salle_${room.number}_${id}`
    const wall = { group: `murs_${id}`, mat: `mur_${id}`, coll }
    const accent = { group: `accents_${id}`, mat: `accent_${id}`, coll }
    const ds = doorSides(room, rooms)

    out.push({ kind: 'box', group: `sol_${id}`, mat: `sol_${id}`, coll, x: room.cx, y: -0.05, z: room.cz, w: ROOM, h: 0.1, d: ROOM })
    for (const b of wallBoxes(room, rooms)) out.push({ kind: 'box', ...wall, ...b })

    // Corners: chamfered, rounded or inner, placed in front of the square's corners.
    for (const path of cornerPaths(shapeOf(room))) {
      for (let i = 0; i + 1 < path.length; i++) {
        const [ax, az] = path[i]
        const [bx, bz] = path[i + 1]
        out.push(segment(room.cx + ax, room.cz + az, room.cx + bx, room.cz + bz, wall))
      }
    }

    // Glowing baseboards along the walls
    for (const side of SIDE_NAMES) {
      const [dx, dz] = SIDES[side]
      const tx = room.cx + dx * (HALF - WALL_T - 0.02)
      const tz = room.cz + dz * (HALF - WALL_T - 0.02)
      const trim = (along, len) =>
        out.push(
          dz !== 0
            ? { kind: 'box', ...accent, x: room.cx + along, y: 0.08, z: tz, w: len, h: 0.16, d: 0.04 }
            : { kind: 'box', ...accent, x: tx, y: 0.08, z: room.cz + along, w: 0.04, h: 0.16, d: len },
        )
      if (!ds.has(side)) {
        trim(0, ROOM - 2 * WALL_T)
      } else {
        const seg = (ROOM - DOOR_W) / 2
        trim(-(DOOR_W / 2 + seg / 2), seg - 2 * WALL_T)
        trim(DOOR_W / 2 + seg / 2, seg - 2 * WALL_T)
      }
    }
    // Portrait pedestal, at the center
    out.push({ kind: 'cyl', ...accent, x: room.cx, y: 0.04, z: room.cz, r: 0.75, h: 0.08, seg: 32 })
  }

  // ----- Forecourt -----
  const P = PARVIS
  const coll = 'parvis'
  const w = P.x1 - P.x0
  const d = P.z1 - P.z0
  const stone = { group: 'parvis_pierre', mat: 'pierre_parvis', coll }
  const facade = { group: 'parvis_facade', mat: 'facade_parvis', coll }
  const metal = { group: 'parvis_metal', mat: 'metal_parvis', coll }

  out.push({ kind: 'box', group: 'parvis_herbe', mat: 'herbe_parvis', coll, x: P.cx, y: -0.2, z: P.cz, w: 150, h: 0.1, d: 150 })
  out.push({ kind: 'box', group: 'parvis_dalle', mat: 'dalle_parvis', coll, x: P.cx, y: -0.06, z: P.cz, w, h: 0.12, d })
  // North, south and west low walls: the horizon shows above them.
  out.push({ kind: 'box', ...stone, x: P.cx, y: 0.45, z: P.z0 + P.wall / 2, w, h: 0.9, d: P.wall })
  out.push({ kind: 'box', ...stone, x: P.cx, y: 0.45, z: P.z1 - P.wall / 2, w, h: 0.9, d: P.wall })
  out.push({ kind: 'box', ...stone, x: P.x0 + P.wall / 2, y: 0.45, z: P.cz, w: P.wall, h: 0.9, d })

  // Museum facade, pierced by the two doors
  const fx = P.x1 - 0.08
  const gates = gateRooms(rooms).map((r) => r.cz)
  let from = P.z0
  for (const gz of gates) {
    const to = gz - DOOR_W / 2
    out.push({ kind: 'box', ...facade, x: fx, y: P.facadeH / 2, z: (from + to) / 2, w: 0.16, h: P.facadeH, d: to - from })
    out.push({ kind: 'box', ...facade, x: fx, y: (DOOR_H + P.facadeH) / 2, z: gz, w: 0.16, h: P.facadeH - DOOR_H, d: DOOR_W })
    from = gz + DOOR_W / 2
  }
  out.push({ kind: 'box', ...facade, x: fx, y: P.facadeH / 2, z: (from + P.z1) / 2, w: 0.16, h: P.facadeH, d: P.z1 - from })
  out.push({ kind: 'box', ...stone, x: fx - 0.1, y: P.facadeH + 0.12, z: P.cz, w: 0.5, h: 0.24, d }) // corniche

  // Main door canopy, on two columns
  const gz = gates[0]
  out.push({ kind: 'box', ...stone, x: P.x1 - 1.3, y: 3.08, z: gz, w: 2.4, h: 0.16, d: 3.8 })
  for (const s of [-1, 1]) out.push({ kind: 'cyl', ...stone, x: P.x1 - 2.3, y: 1.5, z: gz + s * 1.7, r: 0.12, h: 3, seg: 16 })

  // Basin and stele at the center
  out.push({ kind: 'cyl', ...stone, x: P.fountain.x, y: 0.25, z: P.fountain.z, r: P.fountain.r, h: 0.5, seg: 40 })
  out.push({ kind: 'box', ...stone, x: P.fountain.x, y: 1.4, z: P.fountain.z, w: 0.7, h: 2.8, d: 0.7, rot: Math.PI / 4 })

  for (const b of P.benches) {
    out.push({ kind: 'box', ...stone, x: b.x, y: 0.4, z: b.z, w: 2.2, h: 0.1, d: 0.55 })
    for (const s of [-1, 1]) out.push({ kind: 'box', ...stone, x: b.x + s * 0.85, y: 0.18, z: b.z, w: 0.14, h: 0.36, d: 0.5 })
  }
  for (const l of P.lanterns) {
    out.push({ kind: 'cyl', ...metal, x: l.x, y: 0.06, z: l.z, r: 0.2, h: 0.12, seg: 16 })
    out.push({ kind: 'cyl', ...metal, x: l.x, y: 1.2, z: l.z, r: 0.055, h: 2.4, seg: 10 })
  }
  for (const t of P.trees) {
    out.push({ kind: 'cyl', group: 'parvis_bois', mat: 'bois_parvis', coll, x: t.x, y: 0.8 * t.s, z: t.z, r: 0.17, h: 1.6 * t.s, seg: 10 })
    const leaf = { kind: 'cyl', group: 'parvis_feuillage', mat: 'feuillage_parvis', coll, seg: 9, r2: 0 }
    out.push({ ...leaf, x: t.x, y: 2.7 * t.s, z: t.z, r: 1.25 * t.s, h: 2.6 * t.s })
    out.push({ ...leaf, x: t.x, y: 3.9 * t.s, z: t.z, r: 0.9 * t.s, h: 2 * t.s })
  }
  return out
}

// Base colors of the forecourt materials (the site then applies its own).
export const PARVIS_MATERIALS = {
  herbe_parvis: { color: '#15191a', roughness: 1 },
  dalle_parvis: { color: '#4c4f55', roughness: 0.9 },
  pierre_parvis: { color: '#8a8780', roughness: 0.85 },
  facade_parvis: { color: '#a39f96', roughness: 0.9 },
  metal_parvis: { color: '#23252b', roughness: 0.45 },
  bois_parvis: { color: '#3a2f27', roughness: 0.95 },
  feuillage_parvis: { color: '#25352c', roughness: 1 },
}

// Fixed forecourt obstacles, as circles { x, z, r } (characters are added elsewhere).
export function parvisObstacles(rooms) {
  const P = PARVIS
  const gz = gateRooms(rooms)[0].cz
  return [
    { x: P.fountain.x, z: P.fountain.z, r: P.fountain.r + 0.35 },
    ...P.lanterns.map((l) => ({ x: l.x, z: l.z, r: 0.4 })),
    ...P.trees.map((t) => ({ x: t.x, z: t.z, r: 0.55 })),
    ...P.benches.flatMap((b) => [-0.6, 0.6].map((o) => ({ x: b.x + o, z: b.z, r: 0.6 }))),
    ...[-1, 1].map((s) => ({ x: P.x1 - 2.3, z: gz + s * 1.7, r: 0.4 })),
  ]
}
