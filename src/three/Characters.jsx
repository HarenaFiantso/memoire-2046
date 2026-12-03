// Low-poly characters: the museum NPCs, Nour's mining farm and the visitor avatar (RPG view).
// Each is recognizable from afar: silhouette, accessory, name plate and quest marker.
import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { npcs, RIG } from '../data/npcs.js'
import { prefersReduced, useStore } from '../state/store.js'
import { getMaterials, glowTexture } from './materials.js'
import { player } from './playerState.js'
import { drawMarker, drawNameplate, toTexture } from './textures.js'

const CLICK = 8
const pointer = {
  onPointerOver: () => (document.body.style.cursor = 'pointer'),
  onPointerOut: () => (document.body.style.cursor = ''),
}
const damp = (value, target, speed, dt) => value + (target - value) * (1 - Math.exp(-speed * dt))
// Turns an angle toward another along the shortest path.
function dampAngle(a, b, speed, dt) {
  const d = Math.atan2(Math.sin(b - a), Math.cos(b - a))
  return a + d * (1 - Math.exp(-speed * dt))
}

// Muted palette: grey, ivory, and a single touch of gold per character.
const GOLD = '#d9b25a'
const LOOKS = {
  casque: { coat: '#3c3f47', legs: '#22242a', skin: '#b98a66' },
  casquette: { coat: '#2b3140', legs: '#1c1f27', skin: '#e0b89a' },
  appareil: { coat: '#d8d3c8', legs: '#2a2c33', skin: '#8f6248' },
  chapeau: { coat: '#566056', legs: '#2a2c2a', skin: '#c99f7c' },
  visiteur: { coat: '#e8e3d8', legs: '#23252b', skin: '#c9a07e' },
}
const mats = new Map()
const flat = (color, extra = {}) => {
  const key = color + JSON.stringify(extra)
  if (!mats.has(key)) mats.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...extra }))
  return mats.get(key)
}

// ---------- Human figure (front faces -z, like the camera) ----------
// swing (ref): walk phase; legs and arms swing with it.
function Human({ look, swing }) {
  const L = LOOKS[look] || LOOKS.visiteur
  const legL = useRef(null)
  const legR = useRef(null)
  const armL = useRef(null)
  const armR = useRef(null)
  useFrame(() => {
    const a = swing ? Math.sin(swing.current.phase) * swing.current.amount * 0.6 : 0
    if (legL.current) legL.current.rotation.x = a
    if (legR.current) legR.current.rotation.x = -a
    if (armL.current) armL.current.rotation.x = -a * 0.8
    if (armR.current) armR.current.rotation.x = a * 0.8
  })
  const gold = flat(GOLD, { metalness: 0.6, roughness: 0.4 })
  return (
    <group>
      {/* legs, hinged at the hip */}
      <group ref={legL} position={[-0.12, 0.86, 0]}>
        <mesh position={[0, -0.43, 0]} material={flat(L.legs)}>
          <cylinderGeometry args={[0.095, 0.085, 0.86, 10]} />
        </mesh>
      </group>
      <group ref={legR} position={[0.12, 0.86, 0]}>
        <mesh position={[0, -0.43, 0]} material={flat(L.legs)}>
          <cylinderGeometry args={[0.095, 0.085, 0.86, 10]} />
        </mesh>
      </group>
      {/* torso */}
      <mesh position={[0, 1.2, 0]} material={flat(L.coat)}>
        <capsuleGeometry args={[0.23, 0.38, 6, 14]} />
      </mesh>
      {/* arms, hinged at the shoulder */}
      <group ref={armL} position={[-0.31, 1.42, 0]}>
        <mesh position={[0, -0.3, 0]} material={flat(L.coat)}>
          <cylinderGeometry args={[0.07, 0.06, 0.6, 8]} />
        </mesh>
      </group>
      <group ref={armR} position={[0.31, 1.42, 0]}>
        <mesh position={[0, -0.3, 0]} material={flat(L.coat)}>
          <cylinderGeometry args={[0.07, 0.06, 0.6, 8]} />
        </mesh>
      </group>
      {/* head */}
      <mesh position={[0, 1.74, 0]} material={flat(L.skin)}>
        <sphereGeometry args={[0.185, 18, 14]} />
      </mesh>

      {look === 'casque' && (
        <>
          {/* golden hard hat and headlamp */}
          <mesh position={[0, 1.8, 0]} material={gold}>
            <sphereGeometry args={[0.215, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
          </mesh>
          <mesh position={[0, 1.8, -0.02]} material={gold}>
            <cylinderGeometry args={[0.25, 0.25, 0.025, 20]} />
          </mesh>
          <mesh position={[0, 1.88, -0.2]}>
            <boxGeometry args={[0.08, 0.06, 0.05]} />
            <meshBasicMaterial color="#fff1d6" toneMapped={false} />
          </mesh>
        </>
      )}
      {look === 'casquette' && (
        <>
          {/* guard cap, golden braid, flashlight on the belt */}
          <mesh position={[0, 1.9, 0]} material={flat('#1c1f27')}>
            <cylinderGeometry args={[0.2, 0.19, 0.11, 18]} />
          </mesh>
          <mesh position={[0, 1.855, -0.17]} material={flat('#1c1f27')}>
            <boxGeometry args={[0.3, 0.02, 0.16]} />
          </mesh>
          <mesh position={[0, 1.9, -0.195]} material={gold}>
            <boxGeometry args={[0.1, 0.06, 0.02]} />
          </mesh>
          <mesh position={[0.26, 1.0, -0.05]} rotation-x={Math.PI / 2.4} material={gold}>
            <cylinderGeometry args={[0.035, 0.045, 0.24, 10]} />
          </mesh>
        </>
      )}
      {look === 'appareil' && (
        <>
          {/* dark beret and camera on a strap */}
          <mesh position={[0.03, 1.9, 0]} rotation-z={-0.2} material={flat('#22242a')}>
            <sphereGeometry args={[0.2, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2.2]} />
          </mesh>
          <mesh position={[0, 1.22, -0.27]} material={flat('#1a1b1f')}>
            <boxGeometry args={[0.24, 0.16, 0.1]} />
          </mesh>
          <mesh position={[0, 1.22, -0.35]} rotation-x={Math.PI / 2} material={gold}>
            <cylinderGeometry args={[0.055, 0.055, 0.08, 14]} />
          </mesh>
        </>
      )}
      {look === 'chapeau' && (
        <>
          {/* wide-brimmed straw hat and watering can */}
          <mesh position={[0, 1.87, 0]} material={flat('#c9b98a')}>
            <cylinderGeometry args={[0.36, 0.36, 0.025, 22]} />
          </mesh>
          <mesh position={[0, 1.94, 0]} material={flat('#c9b98a')}>
            <cylinderGeometry args={[0.15, 0.19, 0.13, 16]} />
          </mesh>
          <mesh position={[0.34, 0.86, -0.1]} material={gold}>
            <cylinderGeometry args={[0.1, 0.12, 0.22, 12]} />
          </mesh>
          <mesh position={[0.34, 0.92, -0.26]} rotation-x={-Math.PI / 3} material={gold}>
            <cylinderGeometry args={[0.02, 0.03, 0.26, 8]} />
          </mesh>
        </>
      )}
      {look === 'visiteur' && (
        <>
          {/* hair, golden scarf, backpack */}
          <mesh position={[0, 1.79, 0.03]} material={flat('#2a2622')}>
            <sphereGeometry args={[0.195, 16, 10, 0, Math.PI * 2, 0, Math.PI / 1.9]} />
          </mesh>
          <mesh position={[0, 1.53, 0]} rotation-x={Math.PI / 2} material={gold}>
            <torusGeometry args={[0.17, 0.055, 8, 18]} />
          </mesh>
          <mesh position={[0, 1.2, 0.27]} material={flat('#2f3238')}>
            <boxGeometry args={[0.3, 0.38, 0.14]} />
          </mesh>
        </>
      )}
    </group>
  )
}

// ---------- Mnémo: floating guide robot ----------
function Robot() {
  const body = useRef(null)
  const ring = useRef(null)
  useFrame(({ clock }) => {
    if (prefersReduced()) return
    if (body.current) body.current.position.y = 0.06 * Math.sin(clock.elapsedTime * 1.6)
    if (ring.current) ring.current.rotation.z = clock.elapsedTime * 0.8
  })
  const shell = flat('#e8e3d8', { roughness: 0.35, metalness: 0.2 })
  return (
    <group ref={body}>
      <mesh position={[0, 1.02, 0]} material={shell}>
        <capsuleGeometry args={[0.24, 0.3, 6, 16]} />
      </mesh>
      <mesh position={[0, 1.62, 0]} material={shell}>
        <sphereGeometry args={[0.26, 22, 16]} />
      </mesh>
      {/* dark visor and two golden eyes */}
      <mesh position={[0, 1.63, -0.19]} material={flat('#141518', { roughness: 0.3 })}>
        <boxGeometry args={[0.34, 0.15, 0.14]} />
      </mesh>
      {[-0.08, 0.08].map((x) => (
        <mesh key={x} position={[x, 1.63, -0.262]}>
          <circleGeometry args={[0.035, 16]} />
          <meshBasicMaterial color="#ffd24a" side={THREE.DoubleSide} toneMapped={false} />
        </mesh>
      ))}
      <mesh position={[0, 1.98, 0]} material={flat(GOLD, { metalness: 0.6, roughness: 0.4 })}>
        <cylinderGeometry args={[0.012, 0.012, 0.22, 6]} />
      </mesh>
      <mesh position={[0, 2.1, 0]}>
        <sphereGeometry args={[0.04, 10, 8]} />
        <meshBasicMaterial color="#ffd24a" toneMapped={false} />
      </mesh>
      {/* hover ring */}
      <mesh ref={ring} position={[0, 0.5, 0]} rotation-x={Math.PI / 2}>
        <torusGeometry args={[0.3, 0.022, 8, 6]} />
        <meshBasicMaterial color="#ffd24a" toneMapped={false} />
      </mesh>
    </group>
  )
}

// ---------- Museum character ----------
function Npc({ npc }) {
  const openTalk = useStore((s) => s.openTalk)
  const state = useStore((s) => {
    if (!npc.quest) return s.quests.met[npc.id] ? 'vu' : 'nouveau'
    if (s.quests.done[npc.quest]) return 'fini'
    return s.quests.started[npc.quest] ? 'encours' : 'nouveau'
  })
  const near = useStore((s) => s.nearNpc === npc.id)
  const body = useRef(null)
  const label = useRef(null)
  const marker = useRef(null)
  const ring = useRef(null)
  const plate = useMemo(() => toTexture(drawNameplate(npc.name, npc.role, '#ffd24a')), [npc])
  const badge = useMemo(
    () =>
      toTexture(
        state === 'fini'
          ? drawMarker('✓', '#7be07b')
          : state === 'encours'
            ? drawMarker('…', '#c9c7c0')
            : state === 'vu'
              ? drawMarker('?', '#c9c7c0')
              : drawMarker('!', '#ffd24a'),
      ),
    [state],
  )
  useEffect(() => () => plate.dispose(), [plate])
  useEffect(() => () => badge.dispose(), [badge])

  useFrame(({ clock, camera }, dt) => {
    const still = prefersReduced()
    const t = clock.elapsedTime
    const dist = Math.hypot(player.x - npc.x, player.z - npc.z)
    // the character turns toward the visitor when approached
    if (body.current && dist < 7) {
      const want = Math.atan2(-(player.x - npc.x), -(player.z - npc.z))
      body.current.rotation.y = still ? want : dampAngle(body.current.rotation.y, want, 5, dt)
    }
    const face = Math.atan2(camera.position.x - npc.x, camera.position.z - npc.z)
    if (label.current) label.current.rotation.y = face
    if (marker.current) {
      marker.current.rotation.y = face
      marker.current.position.y = 2.78 + (state === 'nouveau' && !still ? 0.08 * Math.abs(Math.sin(t * 3.2)) : 0)
    }
    if (ring.current) ring.current.material.opacity = near ? 0.95 : 0.45
  })

  return (
    <group
      position={[npc.x, 0, npc.z]}
      onClick={(e) => {
        e.stopPropagation()
        if (e.delta < CLICK) openTalk(npc.id)
      }}
      {...pointer}
    >
      <group ref={body}>{npc.look === 'robot' ? <Robot /> : <Human look={npc.look} />}</group>
      {/* ground ring: shows from afar who can be talked to */}
      <mesh ref={ring} rotation-x={-Math.PI / 2} position-y={0.03}>
        <ringGeometry args={[0.52, 0.6, 40]} />
        <meshBasicMaterial color="#ffd24a" transparent opacity={0.45} depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh ref={label} position={[0, 2.36, 0]}>
        <planeGeometry args={[1.2, 0.33]} />
        <meshBasicMaterial map={plate} toneMapped={false} />
      </mesh>
      <mesh ref={marker} position={[0, 2.78, 0]}>
        <planeGeometry args={[0.32, 0.32]} />
        <meshBasicMaterial map={badge} transparent toneMapped={false} />
      </mesh>
    </group>
  )
}

export function Npcs() {
  return npcs.map((n) => <Npc key={n.id} npc={n} />)
}

// ---------- Nour's mining farm: a rack of machines with blinking lights ----------
export function Rig() {
  const M = getMaterials()
  const leds = useRef([])
  const started = useStore((s) => !!s.quests.started.mine)
  const saturated = useStore((s) => s.mine.gpu + s.mine.asic * 3 > 3 + s.mine.solar * 4)
  const machines = useStore((s) => Math.min(9, 1 + s.mine.gpu + s.mine.asic))
  const setMining = useStore((s) => s.setMining)
  const openTalk = useStore((s) => s.openTalk)
  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    const still = prefersReduced()
    leds.current.forEach((m, i) => {
      if (!m) return
      const on = i < machines
      const blink = still ? 1 : 0.55 + 0.45 * Math.sin(t * (saturated ? 9 : 3) + i * 1.7)
      m.material.color.set(on ? (saturated ? '#ff9a7a' : '#ffd24a') : '#2a2b30')
      m.material.color.multiplyScalar(on ? blink : 1)
    })
  })
  return (
    <group
      position={[RIG.x, 0, RIG.z]}
      rotation-y={RIG.rotY}
      onClick={(e) => {
        e.stopPropagation()
        if (e.delta >= CLICK) return
        if (started) setMining(true)
        else openTalk('nour')
      }}
      {...pointer}
    >
      <mesh position={[0, 0.95, 0]} material={M.steel}>
        <boxGeometry args={[1.3, 1.9, 0.6]} />
      </mesh>
      {[0, 1, 2].map((row) => (
        <group key={row} position={[0, 0.45 + row * 0.55, 0.31]}>
          <mesh material={M.mat}>
            <boxGeometry args={[1.14, 0.42, 0.03]} />
          </mesh>
          {[0, 1, 2].map((col) => (
            <mesh key={col} ref={(m) => (leds.current[row * 3 + col] = m)} position={[-0.38 + col * 0.38, 0, 0.02]}>
              <boxGeometry args={[0.26, 0.05, 0.02]} />
              <meshBasicMaterial color="#2a2b30" toneMapped={false} />
            </mesh>
          ))}
        </group>
      ))}
      {/* solar panel leaning on the rack, symbol of the quest */}
      <mesh position={[0, 2.06, 0.05]} rotation-x={-0.5} material={M.mat}>
        <boxGeometry args={[1.2, 0.04, 0.5]} />
      </mesh>
      <mesh position={[0, 2.085, 0.06]} rotation-x={-0.5}>
        <boxGeometry args={[1.1, 0.01, 0.42]} />
        <meshBasicMaterial color={started ? '#3d5a7a' : '#26303c'} toneMapped={false} />
      </mesh>
    </group>
  )
}

// ---------- Visitor avatar (RPG view) ----------
export function Avatar() {
  const group = useRef(null)
  const swing = useRef({ phase: 0, amount: 0 })
  const shadow = useRef(null)
  const view = useStore((s) => s.settings.view)
  useFrame((_, dt) => {
    const g = group.current
    if (!g) return
    g.position.set(player.x, 0, player.z)
    const still = prefersReduced()
    g.rotation.y = still ? player.heading : dampAngle(g.rotation.y, player.heading ?? player.yaw, 12, dt)
    swing.current.phase = player.step || 0
    swing.current.amount = still ? 0 : damp(swing.current.amount, player.moving ? 1 : 0, 10, dt)
    // too close to the camera (back to a wall): hide it so it does not block the view
    g.visible = view === 'rpg' && (player.camDist ?? 3) > 0.9
  })
  if (view !== 'rpg') return null
  return (
    <group ref={group}>
      <Human look="visiteur" swing={swing} />
      <mesh ref={shadow} rotation-x={-Math.PI / 2} position-y={0.02}>
        <circleGeometry args={[0.42, 24]} />
        <meshBasicMaterial map={glowTexture()} color="#000000" transparent opacity={0.55} depthWrite={false} />
      </mesh>
    </group>
  )
}
