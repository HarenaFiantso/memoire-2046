// Reads e.code (physical key position) so ZQSD on AZERTY matches WASD on QWERTY.
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect } from 'react'
import { canWalk, EYE, placements, roomAt } from '../data/index.js'
import { prefersReduced, useStore } from '../state/store.js'
import { input, player } from './playerState.js'

const SPEED = 4.2 // m/s
const TURN = 1.9 // rad/s
const NEAR = 3.4 // meters within which an artwork counts as near
const NEAR_HOST = 2.6
const MOVE_KEYS = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'])

const isPaused = (s) => !!s.activeArtworkId || !!s.quizRoomId || s.settingsOpen || s.huntOpen

export default function Player() {
  const { camera, gl } = useThree()

  useEffect(() => {
    const keys = (player.keys = {})
    const down = (e) => {
      const s = useStore.getState()
      if (isPaused(s) || e.metaKey || e.ctrlKey || e.altKey) return
      const tag = e.target?.tagName
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return
      if (MOVE_KEYS.has(e.code)) {
        keys[e.code] = true
        if (e.code.startsWith('Arrow')) e.preventDefault()
      }
      const onCanvas = tag !== 'BUTTON' && tag !== 'A' // Enter/Space keep their role on buttons
      if (e.code === 'KeyE' || (onCanvas && (e.code === 'Enter' || e.code === 'Space'))) {
        if (s.nearArtworkId) {
          e.preventDefault()
          s.openArtwork(s.nearArtworkId)
        } else if (s.nearHost) {
          e.preventDefault()
          s.openQuiz(s.currentRoomId)
        }
      }
    }
    const up = (e) => {
      keys[e.code] = false
    }
    const clear = () => Object.keys(keys).forEach((k) => (keys[k] = false))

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
        const sin = Math.sin(player.yaw)
        const cos = Math.cos(player.yaw)
        const nx = player.x + (-sin * fwd + cos * side) * SPEED * dt
        const nz = player.z + (-cos * fwd - sin * side) * SPEED * dt
        // Axes are tested separately so the player slides along walls.
        if (canWalk(nx, player.z, s.passed)) player.x = nx
        if (canWalk(player.x, nz, s.passed)) player.z = nz
        player.step = (player.step || 0) + dt * 9 // walk bobbing
      }
    }

    const bob = prefersReduced() ? 0 : Math.sin(player.step || 0) * 0.03
    camera.position.set(player.x, EYE + bob, player.z)
    camera.rotation.set(player.pitch, player.yaw, 0, 'YXZ')

    // The store is only updated when the room or nearest artwork changes.
    const room = roomAt(player.x, player.z)
    if (room && room.id !== s.currentRoomId) useStore.setState({ currentRoomId: room.id })
    let near = null
    let best = NEAR
    for (const p of placements) {
      if (!room || p.room !== room) continue
      const d = Math.hypot(p.x - player.x, p.z - player.z)
      // only offer artworks in front of the player
      const facing = (p.x - player.x) * -Math.sin(player.yaw) + (p.z - player.z) * -Math.cos(player.yaw)
      if (d < best && facing > 0) {
        best = d
        near = p.artwork.id
      }
    }
    if (near !== s.nearArtworkId) useStore.setState({ nearArtworkId: near })
    const nearHost = !!room && !near && Math.hypot(room.cx - player.x, room.cz - player.z) < NEAR_HOST
    if (nearHost !== s.nearHost) useStore.setState({ nearHost })
  })

  return null
}
