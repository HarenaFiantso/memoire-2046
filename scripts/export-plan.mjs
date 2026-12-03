// Writes blender/plan.json: every fixed solid of the museum (floors, walls, room corners,
// forecourt), computed by src/data/plan.js, the same module the site uses, so the Blender
// model and the collisions always agree.
//
//   node scripts/export-plan.mjs      (run automatically by `npm run blender`)
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { npcs } from '../src/data/npcs.js'
import { artworkPlacements, buildSolids, PARVIS, PARVIS_MATERIALS, ROOM } from '../src/data/plan.js'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const data = JSON.parse(readFileSync(join(root, 'src', 'data', 'museum.json'), 'utf8'))
const rooms = data.rooms.map((r, index) => ({ ...r, index, cx: r.grid[0] * ROOM, cz: r.grid[1] * ROOM }))

const mix = (a, b, t) => {
  const h = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16))
  const [x, y] = [h(a), h(b)]
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('')
}
// Working colors in Blender (the site then applies its own materials by name).
const materials = { ...PARVIS_MATERIALS }
for (const r of rooms) {
  materials[`mur_${r.id}`] = { color: mix(r.color, '#7d7b78', 0.86), roughness: 0.9 }
  materials[`sol_${r.id}`] = { color: '#5a4636', roughness: 0.6 }
  materials[`accent_${r.id}`] = { color: mix(r.color, '#fff1d6', 0.45), roughness: 0.5, emission: 0.6 }
}

// Markers (empties): artworks, portraits, spawn points, characters, lanterns.
const markers = []
for (const r of rooms) {
  const coll = `salle_${r.number}_${r.id}`
  for (const p of artworkPlacements(r, rooms)) markers.push({ name: `oeuvre_${p.artwork.id}`, coll, x: p.x, y: p.y, z: p.z, rot: p.rotY })
  markers.push({ name: `guide_${r.id}`, coll, x: r.cx, y: 0, z: r.cz, rot: 0 })
  markers.push({ name: `spawn_${r.id}`, coll, x: r.cx, y: 0, z: r.cz + 3.4, rot: 0 })
}
markers.push({ name: 'spawn_parvis', coll: 'parvis', x: PARVIS.spawn.x, y: 0, z: PARVIS.spawn.z, rot: PARVIS.spawn.yaw })
PARVIS.lanterns.forEach((l, i) => markers.push({ name: `lanterne_${i + 1}`, coll: 'parvis', x: l.x, y: 2.4, z: l.z, rot: 0 }))
for (const n of npcs) {
  const room = rooms.find((r) => r.id === n.place)
  markers.push({ name: `pnj_${n.id}`, coll: room ? `salle_${room.number}_${room.id}` : 'parvis', x: n.x, y: 0, z: n.z, rot: 0 })
}

const round = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === 'number' ? Number(v.toFixed(4)) : v]))
const plan = { solids: buildSolids(rooms).map(round), materials, markers: markers.map(round) }
const out = join(root, 'blender', 'plan.json')
writeFileSync(out, JSON.stringify(plan, null, 1))
console.log(`Plan écrit : ${plan.solids.length} volumes, ${plan.markers.length} repères → blender/plan.json`)
