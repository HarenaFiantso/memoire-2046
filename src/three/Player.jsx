// RPG view (default): the camera follows the character over the shoulder. V toggles first person.
// Reads e.code (physical key position) so ZQSD on AZERTY matches WASD on QWERTY.
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect } from 'react'
import { canWalk, EYE, holoByRoom, inSpace, obstacles, PARVIS, placements, roomAt } from '../data/index.js'
import { npcs, RIG } from '../data/npcs.js'
import { prefersReduced, useStore } from '../state/store.js'
import { artworkActions, interact } from './actions.js'
import { input, player } from './playerState.js'

const SPEED = 4.2 // m/s
const TURN = 1.9 // rad/s
const NEAR = 3.4 // meters within which an artwork counts as near
const NEAR_HOST = 2.6
const NEAR_NPC = 2.1
const NEAR_THING = 2.3 // lantern, mining farm, hologram
const CAM_BACK = 4.3 // camera distance in RPG view
const CAM_SIDE = 0.8 // offset over the right shoulder
const CAM_UP = 2.45
const MOVE_KEYS = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'])

const isPaused = (s) =>
  !!s.activeArtworkId || !!s.quizRoomId || s.settingsOpen || !!s.menu || s.briefing || !!s.talk || s.mining || !!s.holo
const BULKY = obstacles.filter((o) => o.r >= 0.8)
const damp = (value, target, speed, dt) => value + (target - value) * (1 - Math.exp(-speed * dt))

export default function Player() {
  const { camera, gl } = useThree()

  useEffect(() => {
    const keys = (player.keys = {})
    const clear = () => Object.keys(keys).forEach((k) => (keys[k] = false))
    const down = (e) => {
      const s = useStore.getState()
      if (isPaused(s) || e.metaKey || e.ctrlKey || e.altKey) return
      const tag = e.target?.tagName
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return
      // Pause menu: Escape or P. Map: M.
      if (e.code === 'Escape' || e.code === 'KeyP' || e.code === 'KeyM') {
        e.preventDefault()
        clear()
        s.openMenu(e.code === 'KeyM' ? 'carte' : s.lastMenu || 'carte')
        return
      }
      if (e.code === 'KeyV') {
        s.setSetting('view', s.settings.view === 'rpg' ? 'fps' : 'rpg')
        return
      }
      if (MOVE_KEYS.has(e.code)) {
        keys[e.code] = true
        if (e.code.startsWith('Arrow')) e.preventDefault()
      }
      const onCanvas = tag !== 'BUTTON' && tag !== 'A' // Enter/Space keep their role on buttons
      if (e.code === 'KeyE' || (onCanvas && (e.code === 'Enter' || e.code === 'Space'))) {
        if (interact()) {
          e.preventDefault()
          clear()
        }
        return
      }
      // Actions on the nearest artwork: L listen, F photograph, R straighten
      const action = artworkActions(s).find((a) => a.code === e.code)
      if (action) {
        e.preventDefault()
        action.run()
      }
    }
    const up = (e) => {
      keys[e.code] = false
    }

    // Drag to look around (mouse and touch, without pointer lock)
    const el = gl.domElement
    let drag = null
    const pDown = (e) => {
      drag = { id: e.pointerId, x: e.clientX, y: e.clientY }
    }
    const pMove = (e) => {
      if (!drag || drag.id !== e.pointerId) return
      const k = e.pointerType === 'touch' ? 0.006 : 0.004
      player.yaw += (e.clientX - drag.x) * k
      player.pitch = Math.max(-1, Math.min(1, player.pitch + (e.clientY - drag.y) * k))
      drag.x = e.clientX
      drag.y = e.clientY
    }
    const pUp = (e) => {
      if (drag && drag.id === e.pointerId) drag = null
    }

    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', clear)
    el.addEventListener('pointerdown', pDown)
    window.addEventListener('pointermove', pMove)
    window.addEventListener('pointerup', pUp)
    window.addEventListener('pointercancel', pUp)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', clear)
      el.removeEventListener('pointerdown', pDown)
      window.removeEventListener('pointermove', pMove)
      window.removeEventListener('pointerup', pUp)
      window.removeEventListener('pointercancel', pUp)
    }
  }, [gl])

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.05)
    const s = useStore.getState()
    const keys = player.keys || {}
    const sin = Math.sin(player.yaw)
    const cos = Math.cos(player.yaw)
    const still = prefersReduced()
    let moving = false

    if (!isPaused(s)) {
      const turn = (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0)
      player.yaw -= turn * TURN * dt
      let fwd = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0) - input.joyY
      let side = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0) + input.joyX
      const len = Math.hypot(fwd, side)
      if (len > 1) {
        fwd /= len
        side /= len
      }
      if (len > 0.01) {
        const vx = -sin * fwd + cos * side
        const vz = -cos * fwd - sin * side
        const nx = player.x + vx * SPEED * dt
        const nz = player.z + vz * SPEED * dt
        // Axes are tested separately so the player slides along walls.
        if (canWalk(nx, player.z, s.passed)) player.x = nx
        if (canWalk(player.x, nz, s.passed)) player.z = nz
        player.step = (player.step || 0) + dt * 9 // walk bobbing
        player.heading = Math.atan2(-vx, -vz) // the character faces where it walks
        moving = true
      }
    }
    player.moving = moving
    if (player.heading === undefined) player.heading = player.yaw

    if (s.settings.view === 'rpg') {
      // Over-the-shoulder camera: pull back as long as it stays in open space (not inside a wall).
      let back = 0
      for (let d = 0.25; d <= CAM_BACK + 0.001; d += 0.25) {
        const cx = player.x + sin * d
        const cz = player.z + cos * d
        // neither in a wall nor in a large obstacle (portrait pedestal, basin, mining farm)
        if (!inSpace(cx, cz, s.passed, 0.35) || BULKY.some((o) => Math.hypot(cx - o.x, cz - o.z) < o.r)) break
        back = d
      }
      let sideOff = CAM_SIDE * Math.min(1, back / 1.5)
      if (!inSpace(player.x + sin * back + cos * sideOff, player.z + cos * back - sin * sideOff, s.passed, 0.3)) sideOff = 0
      const jumped = performance.now() - (player.flash || -1e6) < 120 // teleport: no easing
      player.camDist = still || jumped || player.camDist === undefined ? back : damp(player.camDist, back, back < player.camDist ? 18 : 5, dt)
      player.camSide = still || jumped || player.camSide === undefined ? sideOff : damp(player.camSide, sideOff, 8, dt)
      const d = player.camDist
      const k = Math.min(1, d / CAM_BACK)
      camera.position.set(
        player.x + sin * d + cos * player.camSide,
        EYE + (CAM_UP - EYE) * k,
        player.z + cos * d - sin * player.camSide,
      )
      camera.rotation.set(player.pitch - 0.13 * k, player.yaw, 0, 'YXZ')
    } else {
      const bob = still ? 0 : Math.sin(player.step || 0) * 0.03
      player.camDist = 0
      camera.position.set(player.x, EYE + bob, player.z)
      camera.rotation.set(player.pitch, player.yaw, 0, 'YXZ')
    }

    // Where are we, and what is within reach? (the store is only updated on change)
    const outside = player.x < PARVIS.x1 // west of the facade
    const room = outside ? null : roomAt(player.x, player.z)
    if (outside !== s.outside) useStore.setState({ outside })
    if (room && room.id !== s.currentRoomId) useStore.setState({ currentRoomId: room.id })

    // in front: dot product with the view direction
    const facing = (x, z) => (x - player.x) * -sin + (z - player.z) * -cos

    let nearNpc = null
    let best = NEAR_NPC
    for (const n of npcs) {
      const d = Math.hypot(n.x - player.x, n.z - player.z)
      if (d < best && facing(n.x, n.z) > 0) {
        best = d
        nearNpc = n.id
      }
    }
    if (nearNpc !== s.nearNpc) useStore.setState({ nearNpc })

    let nearThing = null
    if (!nearNpc) {
      if (outside) {
        PARVIS.lanterns.forEach((l, i) => {
          if (!s.quests.lanterns[i] && Math.hypot(l.x - player.x, l.z - player.z) < NEAR_THING) nearThing = `lanterne-${i}`
        })
      } else if (Math.hypot(RIG.x - player.x, RIG.z - player.z) < NEAR_THING + 0.4) nearThing = 'ferme'
      else {
        const h = room && holoByRoom[room.id]
        if (h && Math.hypot(h.x - player.x, h.z - player.z) < NEAR_THING) nearThing = 'holo'
      }
    }
    if (nearThing !== s.nearThing) useStore.setState({ nearThing })

    let near = null
    best = NEAR
    if (room && !nearNpc && !nearThing) {
      for (const p of placements) {
        if (p.room !== room) continue
        const d = Math.hypot(p.x - player.x, p.z - player.z)
        // only offer artworks in front of the player
        if (d < best && facing(p.x, p.z) > 0) {
          best = d
          near = p.artwork.id
        }
      }
    }
    if (near !== s.nearArtworkId) useStore.setState({ nearArtworkId: near })
    const nearHost = !!room && !near && !nearNpc && !nearThing && Math.hypot(room.cx - player.x, room.cz - player.z) < NEAR_HOST
    if (nearHost !== s.nearHost) useStore.setState({ nearHost })
  })

  return null
}
