// Top-down view centered on the visitor. It rotates with the view (up is what lies ahead);
// with reduced motion, north stays up.
// It is a button that opens the museum map. The drawing is decorative, the objective is written next to it.
import { useEffect, useRef } from 'react'
import { CHEST, doors, gates, isUnlocked, PARVIS, placements, roomById, rooms, shapeOf } from '../data/index.js'
import { npcs } from '../data/npcs.js'
import { cornerPaths } from '../data/plan.js'
import { objectiveOf } from '../data/objective.js'
import { prefersReduced, useStore } from '../state/store.js'
import { player } from './playerState.js'

const RANGE = 12.5 // meters visible around the visitor

// Outline of a room (its corners are not square), in local coordinates.
const OUTLINES = Object.fromEntries(
  ['pans', 'ronde', 'croix'].map((shape) => {
    // the four corners, clockwise
    const [nw, sw, ne, se] = cornerPaths(shape) // cornerPaths order: (-,-) (-,+) (+,-) (+,+)
    return [shape, [...ne, ...[...se].reverse(), ...sw, ...[...nw].reverse()]]
  }),
)
function roomPath(ctx, r) {
  const pts = OUTLINES[shapeOf(r)]
  ctx.beginPath()
  pts.forEach(([x, z], i) => (i ? ctx.lineTo(r.cx + x, r.cz + z) : ctx.moveTo(r.cx + x, r.cz + z)))
  ctx.closePath()
}

const rgba = (hex, a) => {
  const n = parseInt(hex.slice(1), 16)
  return `rgba(${n >> 16}, ${(n >> 8) & 255}, ${n & 255}, ${a})`
}

export default function Radar({ onOpen }) {
  const ref = useRef(null)

  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas.getContext('2d')
    let raf
    let last = 0
    const draw = (now) => {
      raf = requestAnimationFrame(draw)
      if (now - last < 33) return // 30 fps is enough
      last = now
      const size = canvas.clientWidth
      if (!size) return
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      const px = Math.round(size * dpr)
      if (canvas.width !== px) canvas.width = canvas.height = px

      const s = useStore.getState()
      const contrast = s.settings.highContrast
      const reduced = prefersReduced()
      const R = size / 2
      const k = R / RANGE
      const rot = reduced ? 0 : player.yaw

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, size, size)
      ctx.save()
      ctx.beginPath()
      ctx.arc(R, R, R, 0, Math.PI * 2)
      ctx.clip()
      ctx.fillStyle = contrast ? '#000' : 'rgba(12, 12, 14, 0.84)'
      ctx.fillRect(0, 0, size, size)

      // World frame: 1 unit = 1 meter, visitor at the center.
      ctx.translate(R, R)
      ctx.rotate(rot)
      ctx.scale(k, k)
      ctx.translate(-player.x, -player.z)

      // The forecourt, to the west: paving, basin, lanterns.
      const P = PARVIS
      ctx.fillStyle = contrast ? '#000' : s.outside ? rgba('#ffd24a', 0.16) : 'rgba(255, 255, 255, 0.08)'
      ctx.fillRect(P.x0, P.z0, P.x1 - P.x0, P.z1 - P.z0)
      ctx.lineWidth = 0.34
      ctx.strokeStyle = contrast ? '#fff' : s.outside ? '#ffd24a' : 'rgba(255, 255, 255, 0.55)'
      ctx.strokeRect(P.x0 + 0.17, P.z0 + 0.17, P.x1 - P.x0 - 0.34, P.z1 - P.z0 - 0.34)
      ctx.beginPath()
      ctx.arc(P.fountain.x, P.fountain.z, P.fountain.r, 0, Math.PI * 2)
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)'
      ctx.stroke()
      P.lanterns.forEach((l, i) => {
        ctx.beginPath()
        ctx.arc(l.x, l.z, 0.45, 0, Math.PI * 2)
        ctx.fillStyle = s.quests.lanterns[i] ? '#ffd24a' : 'rgba(255, 255, 255, 0.35)'
        ctx.fill()
      })

      for (const r of rooms) {
        const open = isUnlocked(r, s.passed)
        const here = !s.outside && r.id === s.currentRoomId
        // Muted: grey for open rooms, gold for the current room.
        ctx.fillStyle = contrast ? '#000' : open ? (here ? rgba('#ffd24a', 0.22) : 'rgba(255, 255, 255, 0.12)') : 'rgba(255, 255, 255, 0.05)'
        roomPath(ctx, r)
        ctx.fill()
        ctx.lineWidth = 0.34
        ctx.strokeStyle = open ? (contrast ? '#fff' : here ? '#ffd24a' : 'rgba(255, 255, 255, 0.7)') : 'rgba(255, 255, 255, 0.3)'
        ctx.stroke()
      }

      // Doors: green when open, dull grey when locked.
      ctx.lineWidth = 0.9
      for (const d of doors) {
        ctx.strokeStyle = isUnlocked(d.to, s.passed) ? '#9af0ae' : 'rgba(255, 255, 255, 0.4)'
        ctx.beginPath()
        if (d.axis === 'x') {
          ctx.moveTo(d.x, d.z - 1.2)
          ctx.lineTo(d.x, d.z + 1.2)
        } else {
          ctx.moveTo(d.x - 1.2, d.z)
          ctx.lineTo(d.x + 1.2, d.z)
        }
        ctx.stroke()
      }

      for (const g of gates) {
        ctx.strokeStyle = g.isOpen(s.passed) ? '#9af0ae' : 'rgba(255, 255, 255, 0.4)'
        ctx.beginPath()
        ctx.moveTo(g.x, g.z - 1.2)
        ctx.lineTo(g.x, g.z + 1.2)
        ctx.stroke()
      }

      // Characters: ivory diamonds ringed with gold.
      for (const n of npcs) {
        ctx.save()
        ctx.translate(n.x, n.z)
        ctx.rotate(Math.PI / 4)
        ctx.fillStyle = contrast ? '#fff' : '#f3f0e8'
        ctx.fillRect(-0.45, -0.45, 0.9, 0.9)
        ctx.lineWidth = 0.2
        ctx.strokeStyle = '#ffd24a'
        ctx.strokeRect(-0.45, -0.45, 0.9, 0.9)
        ctx.restore()
      }

      // Artworks: golden while blurred, discreet once seen.
      for (const p of placements) {
        if (!isUnlocked(p.room, s.passed)) continue
        const seen = !!s.visited[p.artwork.id]
        const h = seen ? 0.32 : 0.5
        ctx.fillStyle = seen ? 'rgba(255, 255, 255, 0.5)' : '#ffd24a'
        ctx.fillRect(p.x - h, p.z - h, h * 2, h * 2)
      }

      // Hosts (at the center of open rooms) and the hunt chest.
      for (const r of rooms) {
        if (!isUnlocked(r, s.passed)) continue
        ctx.beginPath()
        ctx.arc(r.cx, r.cz, 0.6, 0, Math.PI * 2)
        ctx.fillStyle = contrast ? '#fff' : '#e8e4da'
        ctx.fill()
        ctx.lineWidth = 0.16
        ctx.strokeStyle = '#fff'
        ctx.stroke()
      }
      if (s.hunt.active && isUnlocked(CHEST.room, s.passed)) {
        ctx.save()
        ctx.translate(CHEST.x, CHEST.z)
        ctx.rotate(Math.PI / 4)
        ctx.fillStyle = '#ffd24a'
        ctx.fillRect(-0.5, -0.5, 1, 1)
        ctx.lineWidth = 0.16
        ctx.strokeStyle = '#fff'
        ctx.strokeRect(-0.5, -0.5, 1, 1)
        ctx.restore()
      }

      // Next step: pulsing white ring.
      const room = roomById[s.currentRoomId]
      const pulse = reduced ? 0.5 : (now % 1400) / 1400
      ctx.strokeStyle = contrast ? '#ffe600' : '#ffffff'
      const targets = s.outside ? [{ x: gates[0].x, z: gates[0].z }] : objectiveOf(room, s.visited, s.passed).targets
      for (const t of targets) {
        ctx.globalAlpha = reduced ? 1 : 1 - pulse * 0.75
        ctx.lineWidth = 0.28
        ctx.beginPath()
        ctx.arc(t.x, t.z, 0.9 + pulse * 0.9, 0, Math.PI * 2)
        ctx.stroke()
      }
      ctx.globalAlpha = 1
      ctx.restore()

      // The visitor: arrow at the center.
      ctx.save()
      ctx.translate(R, R)
      if (reduced) ctx.rotate(-player.yaw)
      ctx.beginPath()
      ctx.moveTo(0, -8)
      ctx.lineTo(6, 7)
      ctx.lineTo(0, 3.5)
      ctx.lineTo(-6, 7)
      ctx.closePath()
      ctx.fillStyle = '#fff'
      ctx.fill()
      ctx.lineWidth = 1.5
      ctx.strokeStyle = '#0c0c0e'
      ctx.stroke()
      ctx.restore()

      // North, on the rim.
      const nx = R + Math.sin(rot) * (R - 11)
      const ny = R - Math.cos(rot) * (R - 11)
      ctx.beginPath()
      ctx.arc(nx, ny, 8, 0, Math.PI * 2)
      ctx.fillStyle = '#0c0c0e'
      ctx.fill()
      ctx.fillStyle = '#fff'
      ctx.font = '700 11px system-ui, sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText('N', nx, ny + 0.5)
    }
    raf = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(raf)
  }, [])

  return (
    <button type="button" className="radar" onClick={onOpen} title="Carte du musée (touche M)">
      <canvas ref={ref} aria-hidden="true" />
      <span className="sr-only">Ouvrir la carte du musée pour se téléporter (touche M)</span>
    </button>
  )
}
