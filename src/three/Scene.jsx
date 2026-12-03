import { Stars, useGLTF } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import {
  asset,
  CHEST,
  DOOR_H,
  DOOR_W,
  doors,
  gates,
  huntComplete,
  huntRooms,
  isUnlocked,
  placements,
  ROOM,
  roomById,
  roomProgress,
  rooms,
  WALL_H,
} from '../data/index.js'
import { TILTED } from '../data/npcs.js'
import { objectiveOf } from '../data/objective.js'
import { prefersReduced, useReducedMotion, useStore } from '../state/store.js'
import { Avatar, Npcs, Rig } from './Characters.jsx'
import { Holograms } from './Hologram.jsx'
import { getMaterials, glowTexture, materialFor, TILE, worldUV } from './materials.js'
import Player from './Player.jsx'
import { player } from './playerState.js'
import { drawFaded, drawMarker, drawMnemoPortrait, drawNameplate, drawPoster, drawSign, toTexture } from './textures.js'
import { Parvis, Sky, Solids } from './World.jsx'

const GLB_URL = asset('models/museum.glb')
const DRACO_PATH = asset('draco/')
const CLICK = 8 // px: beyond this it is a look-around drag, not a click
const SKY = 2.4 // half-width of the ceiling skylight
const WARM = '#fff1d6'

const pointer = {
  onPointerOver: () => (document.body.style.cursor = 'pointer'),
  onPointerOut: () => (document.body.style.cursor = ''),
}
// Frame-rate independent damping
const damp = (value, target, speed, dt) => value + (target - value) * (1 - Math.exp(-speed * dt))

export default function Scene() {
  const reduced = useReducedMotion()
  const hasModel = useModelAvailable()
  return (
    <>
      <color attach="background" args={['#07080c']} />
      <fog attach="fog" args={['#0b0c11', 34, 80]} />
      <Lighting />
      <Sky />
      <Stars radius={70} depth={30} count={1500} factor={4} fade speed={reduced ? 0 : 0.6} />

      {hasModel ? (
        <Suspense fallback={<Solids />}>
          <Model />
        </Suspense>
      ) : (
        <Solids />
      )}
      <Ceilings />

      {placements.map((p) => (
        <Artwork key={p.artwork.id} p={p} />
      ))}
      {rooms.map((r) => (
        <Host key={r.id} room={r} />
      ))}
      {doors.map((d) => (
        <Door key={d.id} d={d} />
      ))}
      {gates.map((g) => (
        <Gate key={g.id} g={g} />
      ))}
      <Parvis />
      <Npcs />
      <Rig />
      <Holograms />
      <Chest />
      <Waypoint />
      <Avatar />
      <Player />
    </>
  )
}

// ---------- Lighting ----------
// Studio environment for reflections, plus one warm ceiling light per room.
function Lighting() {
  const { gl, scene } = useThree()
  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl)
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
    scene.environment = env
    scene.environmentIntensity = 0.32
    return () => {
      scene.environment = null
      env.dispose()
      pmrem.dispose()
    }
  }, [gl, scene])
  return (
    <>
      <hemisphereLight args={['#e8e6e0', '#3a2a18', 0.8]} />
      {rooms.map((r) => (
        <pointLight key={r.id} position={[r.cx, 3.3, r.cz]} color={WARM} intensity={62} distance={16} decay={2} />
      ))}
    </>
  )
}

// ---------- Blender model (optional) ----------
// When public/models/museum.glb exists, it replaces the generated architecture.
function useModelAvailable() {
  const [ok, setOk] = useState(false)
  useEffect(() => {
    let alive = true
    fetch(GLB_URL, { method: 'HEAD' })
      .then((r) => r.ok && !(r.headers.get('content-type') || '').includes('text/html'))
      .catch(() => false)
      .then((v) => alive && setOk(v))
    return () => {
      alive = false
    }
  }, [])
  return ok
}

// Materials named in Blender (sol_<room>, mur_<room>, accent_<room>, dalle_parvis...)
// get the site's PBR materials. Any other GLB material is kept as is.
function Model() {
  const { scene } = useGLTF(GLB_URL, DRACO_PATH)
  useLayoutEffect(() => {
    scene.updateMatrixWorld(true)
    scene.traverse((o) => {
      if (!o.isMesh || o.userData.dressed) return
      const m = materialFor(o.material?.name, roomById)
      if (m) {
        if (m.tile) worldUV(o.geometry, m.tile, o.matrixWorld)
        o.material = m.material
      }
      o.userData.dressed = true
    })
  }, [scene])
  return <primitive object={scene} />
}

const box = (b) => new THREE.BoxGeometry(b.w, b.h, b.d).translate(b.x, b.y, b.z)

// ---------- Ceilings: slab with a neon-edged skylight ----------
function Ceilings() {
  const M = getMaterials()
  const { slab, neons } = useMemo(() => {
    const half = ROOM / 2
    const side = half - SKY
    const y = WALL_H + 0.1
    const slabs = []
    const neonList = []
    for (const r of rooms) {
      slabs.push(
        box({ x: r.cx, y, z: r.cz - (half + SKY) / 2, w: ROOM, h: 0.2, d: side }),
        box({ x: r.cx, y, z: r.cz + (half + SKY) / 2, w: ROOM, h: 0.2, d: side }),
        box({ x: r.cx - (half + SKY) / 2, y, z: r.cz, w: side, h: 0.2, d: SKY * 2 }),
        box({ x: r.cx + (half + SKY) / 2, y, z: r.cz, w: side, h: 0.2, d: SKY * 2 }),
      )
      const ny = WALL_H - 0.04
      neonList.push({
        room: r,
        geometry: mergeGeometries([
          box({ x: r.cx, y: ny, z: r.cz - SKY, w: SKY * 2 + 0.08, h: 0.08, d: 0.08 }),
          box({ x: r.cx, y: ny, z: r.cz + SKY, w: SKY * 2 + 0.08, h: 0.08, d: 0.08 }),
          box({ x: r.cx - SKY, y: ny, z: r.cz, w: 0.08, h: 0.08, d: SKY * 2 }),
          box({ x: r.cx + SKY, y: ny, z: r.cz, w: 0.08, h: 0.08, d: SKY * 2 }),
        ]),
      })
    }
    return { slab: worldUV(mergeGeometries(slabs), TILE.wall), neons: neonList }
  }, [])
  return (
    <group>
      <mesh geometry={slab} material={M.ceiling} />
      {neons.map(({ room, geometry }) => (
        <mesh key={room.id} geometry={geometry} material={M.neon} />
      ))}
    </group>
  )
}

// ---------- Wall-mounted artwork ----------
function Artwork({ p }) {
  const M = getMaterials()
  const visited = useStore((s) => !!s.visited[p.artwork.id])
  const openArtwork = useStore((s) => s.openArtwork)
  const group = useRef(null)
  const veil = useRef(null)
  const wash = useRef(null)
  const anim = useRef({ veil: visited ? 0 : 1, hover: 0, pop: 0, wasVisited: visited })
  const [hovered, setHovered] = useState(false)
  // Basile's quest: some frames hang crooked until straightened.
  const tilted = useStore((s) => TILTED.includes(p.artwork.id) && !s.quests.frames[p.artwork.id])
  const tilt = useRef(tilted ? 1 : 0)
  // Inès's quest: a small camera marks the artworks already in the album.
  const shot = useStore((s) => s.quests.photos.includes(p.artwork.id))
  const shotBadge = useMemo(() => (shot ? toTexture(drawMarker('📷', '#f3f0e8')) : null), [shot])
  useEffect(() => () => shotBadge?.dispose(), [shotBadge])

  // Treasure hunt: the earned letter shows on the frame of the artwork the riddle pointed to.
  const letter = useStore((s) => {
    const clue = p.room.hunt
    return s.hunt.active && clue && clue.answer === p.artwork.id && s.hunt.found[p.room.id] ? clue.letter : null
  })
  const badge = useMemo(() => (letter ? toTexture(drawMarker(letter, '#ffd24a')) : null), [letter])
  useEffect(() => () => badge?.dispose(), [badge])

  const [sharp, faded] = useMemo(() => {
    const sharpCanvas = drawPoster(document.createElement('canvas'), p.artwork, p.room)
    const fadedCanvas = drawFaded(document.createElement('canvas'), sharpCanvas)
    const textures = [toTexture(sharpCanvas), toTexture(fadedCanvas)]
    if (p.artwork.image) {
      const img = new Image()
      img.onload = () => {
        drawPoster(sharpCanvas, p.artwork, p.room, img)
        drawFaded(fadedCanvas, sharpCanvas)
        textures.forEach((t) => (t.needsUpdate = true))
      }
      img.src = asset(p.artwork.image)
    }
    return textures
  }, [p])
  useEffect(() => () => [sharp, faded].forEach((t) => t.dispose()), [sharp, faded])

  useFrame(({ clock }, dt) => {
    const a = anim.current
    const still = prefersReduced()
    if (visited && !a.wasVisited) a.pop = 1 // memory just unlocked
    a.wasVisited = visited
    a.veil = still ? (visited ? 0 : 1) : damp(a.veil, visited ? 0 : 1, 2.2, dt)
    a.hover = still ? (hovered ? 1 : 0) : damp(a.hover, hovered ? 1 : 0, 10, dt)
    a.pop = still ? 0 : damp(a.pop, 0, 3, dt)
    if (veil.current) {
      // the veil stays opaque until visited: it flickers in brightness, not opacity
      const flicker = still || visited ? 1 : 0.8 + 0.2 * Math.sin(clock.elapsedTime * 2.2 + p.x + p.z)
      veil.current.color.setScalar(flicker)
      veil.current.opacity = a.veil
      veil.current.visible = a.veil > 0.01
    }
    if (wash.current) wash.current.opacity = (visited ? 0.5 : 0.16) + a.hover * 0.2 + a.pop * 0.5
    tilt.current = still ? (tilted ? 1 : 0) : damp(tilt.current, tilted ? 1 : 0, 6, dt)
    if (group.current) {
      group.current.scale.setScalar(1 + a.hover * 0.025 + a.pop * 0.06)
      group.current.rotation.z = -0.13 * tilt.current
    }
  })

  return (
    <group position={[p.x, p.y, p.z]} rotation-y={p.rotY}>
      {/* wall light halo */}
      <mesh position={[0, 0.15, -0.045]}>
        <planeGeometry args={[4.6, 5]} />
        <meshBasicMaterial
          ref={wash}
          map={glowTexture()}
          color={WARM}
          transparent
          opacity={0.3}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
      <group ref={group}>
        <mesh position={[0, 0, -0.01]} material={M.gold}>
          <boxGeometry args={[2.08, 2.58, 0.09]} />
        </mesh>
        <mesh position={[0, 0, 0.037]} material={M.mat}>
          <planeGeometry args={[1.92, 2.42]} />
        </mesh>
        <mesh
          position={[0, 0, 0.042]}
          onClick={(e) => {
            e.stopPropagation()
            if (e.delta < CLICK) openArtwork(p.artwork.id)
          }}
          onPointerOver={() => {
            setHovered(true)
            pointer.onPointerOver()
          }}
          onPointerOut={() => {
            setHovered(false)
            pointer.onPointerOut()
          }}
        >
          <planeGeometry args={[1.8, 2.3]} />
          <meshBasicMaterial map={sharp} toneMapped={false} />
        </mesh>
        <mesh position={[0, 0, 0.047]}>
          <planeGeometry args={[1.8, 2.3]} />
          <meshBasicMaterial ref={veil} map={faded} transparent toneMapped={false} />
        </mesh>
        {badge && (
          <mesh position={[1.02, 1.27, 0.1]}>
            <circleGeometry args={[0.24, 40]} />
            <meshBasicMaterial map={badge} transparent toneMapped={false} />
          </mesh>
        )}
        {shotBadge && (
          <mesh position={[-1.02, 1.27, 0.1]}>
            <circleGeometry args={[0.2, 40]} />
            <meshBasicMaterial map={shotBadge} transparent toneMapped={false} />
          </mesh>
        )}
        {/* picture light above the frame */}
        <mesh position={[0, 1.42, 0.12]} material={M.steel}>
          <boxGeometry args={[0.9, 0.05, 0.14]} />
        </mesh>
        <mesh position={[0, 1.39, 0.12]}>
          <boxGeometry args={[0.8, 0.012, 0.09]} />
          <meshBasicMaterial color={WARM} toneMapped={false} />
        </mesh>
      </group>
    </group>
  )
}

// ---------- Treasure hunt chest ----------
// It glows once the eight letters are collected, then opens and lets the secret word float.
// Clicking it opens the hunt.
const HUNT_WORD = huntRooms.map((r) => r.hunt.letter).join('')

function Chest() {
  const M = getMaterials()
  const active = useStore((s) => s.hunt.active)
  const complete = useStore((s) => huntComplete(s.hunt.found))
  const opened = useStore((s) => s.hunt.opened)
  const openMenu = useStore((s) => s.openMenu)
  const lid = useRef(null)
  const glow = useRef(null)
  const word = useRef(null)
  const anim = useRef({ open: opened ? 1 : 0 })
  const wood = useMemo(() => new THREE.MeshStandardMaterial({ color: '#4a3524', roughness: 0.72, metalness: 0.05 }), [])
  const wordTexture = useMemo(() => toTexture(drawNameplate(HUNT_WORD, 'Le trésor du musée', '#ffd24a')), [])
  useEffect(
    () => () => {
      wood.dispose()
      wordTexture.dispose()
    },
    [wood, wordTexture],
  )

  useFrame(({ clock }, dt) => {
    const a = anim.current
    const still = prefersReduced()
    const target = opened ? 1 : 0
    a.open = still ? target : damp(a.open, target, 2.4, dt)
    if (lid.current) lid.current.rotation.x = -1.9 * a.open
    const pulse = still ? 1 : 0.82 + 0.18 * Math.sin(clock.elapsedTime * 2.4)
    if (glow.current) {
      glow.current.opacity = opened ? 0.55 * a.open * pulse : complete ? 0.4 * pulse : active ? 0.12 : 0
    }
    if (word.current) {
      word.current.visible = a.open > 0.5
      word.current.position.y = 1.8 + (still ? 0 : Math.sin(clock.elapsedTime * 1.3) * 0.05)
      word.current.material.opacity = Math.min(1, (a.open - 0.5) * 2.5)
    }
  })

  return (
    <group
      position={[CHEST.x, 0, CHEST.z]}
      rotation-y={CHEST.rotY}
      onClick={(e) => {
        e.stopPropagation()
        if (e.delta < CLICK) openMenu('chasse')
      }}
      {...pointer}
    >
      {/* box */}
      <mesh position={[0, 0.31, 0]} material={wood}>
        <boxGeometry args={[1.25, 0.62, 0.78]} />
      </mesh>
      {[-0.44, 0.44].map((x) => (
        <mesh key={x} position={[x, 0.31, 0]} material={M.gold}>
          <boxGeometry args={[0.09, 0.64, 0.8]} />
        </mesh>
      ))}
      <mesh position={[0, 0.5, 0.4]} material={M.gold}>
        <boxGeometry args={[0.2, 0.24, 0.05]} />
      </mesh>
      {/* lid, hinged on the back edge */}
      <group ref={lid} position={[0, 0.62, -0.39]}>
        <mesh position={[0, 0.13, 0.39]} material={wood}>
          <boxGeometry args={[1.25, 0.26, 0.78]} />
        </mesh>
        {[-0.44, 0.44].map((x) => (
          <mesh key={x} position={[x, 0.13, 0.39]} material={M.gold}>
            <boxGeometry args={[0.09, 0.28, 0.8]} />
          </mesh>
        ))}
      </group>
      {/* golden glow */}
      <mesh position={[0, 0.95, 0.05]}>
        <planeGeometry args={[2.8, 2.8]} />
        <meshBasicMaterial
          ref={glow}
          map={glowTexture()}
          color="#ffd24a"
          transparent
          opacity={0}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          side={THREE.DoubleSide}
          toneMapped={false}
        />
      </mesh>
      {opened && <pointLight position={[0, 1, 0.3]} color="#ffd24a" intensity={7} distance={5} decay={2} />}
      {/* the secret word, once the chest is open */}
      <mesh ref={word} position={[0, 1.8, 0]} visible={false}>
        <planeGeometry args={[2, 0.55]} />
        <meshBasicMaterial map={wordTexture} transparent side={THREE.DoubleSide} toneMapped={false} />
      </mesh>
    </group>
  )
}

// ---------- Room host portrait: clicking it starts the quiz ----------
function Host({ room }) {
  const M = getMaterials()
  const host = room.host
  const floating = useRef(null)
  const ring = useRef(null)
  const marker = useRef(null)
  const openQuiz = useStore((s) => s.openQuiz)
  const done = useStore((s) => !!s.passed[room.id])
  const ready = useStore((s) => !s.passed[room.id] && roomProgress(room, s.visited).complete)

  const [portrait, plate] = useMemo(() => {
    let face
    if (host.image) {
      face = new THREE.TextureLoader().load(asset(host.image))
      face.colorSpace = THREE.SRGBColorSpace
      face.anisotropy = 4
    } else {
      face = toTexture(drawMnemoPortrait(room.color))
    }
    return [face, toTexture(drawNameplate(host.name, host.role, room.color))]
  }, [host, room])
  const badge = useMemo(
    () =>
      toTexture(
        done ? drawMarker('✓', '#7be07b') : ready ? drawMarker('!', '#ffd24a') : drawMarker('?', '#c9c7c0'),
      ),
    [done, ready],
  )
  useEffect(() => () => [portrait, plate].forEach((t) => t.dispose()), [portrait, plate])
  useEffect(() => () => badge.dispose(), [badge])

  useFrame(({ clock, camera }) => {
    const still = prefersReduced()
    const t = clock.elapsedTime
    if (floating.current) {
      floating.current.rotation.y = Math.atan2(camera.position.x - room.cx, camera.position.z - room.cz)
      floating.current.position.y = still ? 0 : 0.05 * Math.sin(t * 1.5 + room.index)
    }
    if (ring.current && !still) ring.current.rotation.z = t * 0.6
    if (marker.current) {
      // the "!" bounces when the quiz is ready
      marker.current.position.y = 2.72 + (ready && !still ? 0.07 * Math.abs(Math.sin(t * 3.2)) : 0)
    }
  })

  return (
    <group
      position={[room.cx, 0, room.cz]}
      onClick={(e) => {
        e.stopPropagation()
        if (e.delta < CLICK) openQuiz(room.id)
      }}
      {...pointer}
    >
      <mesh position={[0, 0.36, 0]} material={M.marble}>
        <cylinderGeometry args={[0.4, 0.5, 0.72, 28]} />
      </mesh>
      <mesh ref={ring} position={[0, 0.74, 0]} rotation-x={Math.PI / 2} material={M.accent(room)}>
        <torusGeometry args={[0.32, 0.025, 8, 6]} />
      </mesh>
      {/* projection beam */}
      <mesh position={[0, 0.98, 0]}>
        <cylinderGeometry args={[0.52, 0.3, 0.48, 24, 1, true]} />
        <meshBasicMaterial
          color={room.color}
          transparent
          opacity={0.16}
          side={THREE.DoubleSide}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
      <group ref={floating}>
        <mesh position={[0, 1.95, -0.02]} material={M.gold}>
          <boxGeometry args={[1.08, 1.32, 0.07]} />
        </mesh>
        <mesh position={[0, 1.95, 0.02]}>
          <planeGeometry args={[0.96, 1.2]} />
          <meshBasicMaterial map={portrait} toneMapped={false} />
        </mesh>
        <mesh position={[0, 1.13, 0]}>
          <planeGeometry args={[1.08, 0.297]} />
          <meshBasicMaterial map={plate} toneMapped={false} />
        </mesh>
        <mesh ref={marker} position={[0, 2.72, 0]}>
          <planeGeometry args={[0.3, 0.3]} />
          <meshBasicMaterial map={badge} transparent toneMapped={false} />
        </mesh>
      </group>
    </group>
  )
}

// ---------- Sliding door: opens on approach once unlocked ----------
// x, z: center; axis: passage axis; dirX, dirZ: forward direction; signs: texts of both signs.
function SlidingDoor({ x, z, axis, dirX, dirZ, unlocked, toText, backText, toColor, backColor, off = 0.17 }) {
  const M = getMaterials()
  const left = useRef(null)
  const right = useRef(null)
  const opening = useRef(0) // 0 closed, 1 open
  const statusColor = unlocked ? '#6dff9c' : '#ff4d6d'

  const [toSign, backSign] = useMemo(
    () => [toTexture(drawSign(toText, toColor)), toTexture(drawSign(backText, backColor))],
    [toText, backText, toColor, backColor],
  )
  useEffect(() => () => [toSign, backSign].forEach((t) => t.dispose()), [toSign, backSign])

  useFrame((_, dt) => {
    const near = Math.hypot(player.x - x, player.z - z) < 4.4
    const target = unlocked && near ? 1 : 0
    opening.current = prefersReduced() ? target : damp(opening.current, target, 7, dt)
    const slide = opening.current * (DOOR_W / 2 - 0.02)
    if (left.current) left.current.position.x = -DOOR_W / 4 - slide
    if (right.current) right.current.position.x = DOOR_W / 4 + slide
  })

  const panel = (ref, side) => (
    <group ref={ref} position={[(side * DOOR_W) / 4, DOOR_H / 2, 0]}>
      <mesh material={M.steel}>
        <boxGeometry args={[DOOR_W / 2, DOOR_H, 0.08]} />
      </mesh>
      {/* edge light: red when locked, green when open (and 🔒 on the sign) */}
      <mesh position={[(-side * DOOR_W) / 4 + side * 0.07, 0, 0]}>
        <boxGeometry args={[0.05, DOOR_H - 0.3, 0.1]} />
        <meshBasicMaterial color={statusColor} toneMapped={false} />
      </mesh>
    </group>
  )

  return (
    <group>
      <group position={[x, 0, z]} rotation-y={axis === 'x' ? Math.PI / 2 : 0}>
        {panel(left, -1)}
        {panel(right, 1)}
      </group>
      {/* signs above the door, on both sides */}
      <mesh position={[x - dirX * off, 3.35, z - dirZ * off]} rotation-y={Math.atan2(-dirX, -dirZ)}>
        <planeGeometry args={[2.3, 0.48]} />
        <meshBasicMaterial map={toSign} toneMapped={false} />
      </mesh>
      <mesh position={[x + dirX * off, 3.35, z + dirZ * off]} rotation-y={Math.atan2(dirX, dirZ)}>
        <planeGeometry args={[2.3, 0.48]} />
        <meshBasicMaterial map={backSign} toneMapped={false} />
      </mesh>
    </group>
  )
}

function Door({ d }) {
  const unlocked = useStore((s) => isUnlocked(d.to, s.passed))
  return (
    <SlidingDoor
      x={d.x}
      z={d.z}
      axis={d.axis}
      dirX={Math.sign(d.to.cx - d.from.cx)}
      dirZ={Math.sign(d.to.cz - d.from.cz)}
      unlocked={unlocked}
      toText={`${unlocked ? '→' : '🔒'} Salle ${d.to.number} · ${d.to.name}`}
      backText={`→ Salle ${d.from.number} · ${d.from.name}`}
      toColor={d.to.color}
      backColor={d.from.color}
    />
  )
}

// Forecourt doors: the main one (always open) and the small one, to the hall of honor.
function Gate({ g }) {
  const unlocked = useStore((s) => g.isOpen(s.passed))
  return (
    <SlidingDoor
      x={g.x}
      z={g.z}
      axis="x"
      dirX={1}
      dirZ={0}
      off={0.2}
      unlocked={unlocked}
      toText={`${unlocked ? '→' : '🔒'} ${g.label} · Salle ${g.room.number}`}
      backText="→ Parvis"
      toColor="#ffd24a"
      backColor="#c9c7c0"
    />
  )
}

// ---------- Objective marker: golden ring on the floor (quiz portrait, door to cross) ----------
function Waypoint() {
  const room = useStore((s) => roomById[s.currentRoomId])
  const visited = useStore((s) => s.visited)
  const passed = useStore((s) => s.passed)
  const ring = useRef(null)
  const beam = useRef(null)
  const outside = useStore((s) => s.outside)
  const kind = outside ? 'parvis' : objectiveOf(room, visited, passed).kind

  let pos = null
  let radius = 0.7
  if (kind === 'quiz') {
    pos = [room.cx, room.cz]
    radius = 1.15 // around the portrait pedestal
  } else if (kind === 'porte') {
    const d = doors.find((x) => x.from === room)
    // one step before the door, on the current room side
    if (d) pos = [d.x - Math.sign(d.to.cx - room.cx) * 1.4, d.z - Math.sign(d.to.cz - room.cz) * 1.4]
  } else if (kind === 'parvis') {
    pos = [gates[0].x - 1.6, gates[0].z] // in front of the main door
  }

  useFrame(({ clock }) => {
    const t = prefersReduced() ? 0.4 : (clock.elapsedTime % 1.6) / 1.6
    if (ring.current) {
      ring.current.scale.setScalar(1 + t * 0.3)
      ring.current.material.opacity = 0.95 - t * 0.65
    }
    if (beam.current) beam.current.material.opacity = 0.1 + (1 - t) * 0.12
  })

  if (!pos) return null
  return (
    <group position={[pos[0], 0, pos[1]]}>
      <mesh ref={ring} rotation-x={-Math.PI / 2} position-y={0.04}>
        <ringGeometry args={[radius, radius + 0.13, 48]} />
        <meshBasicMaterial color="#ffd24a" transparent depthWrite={false} toneMapped={false} />
      </mesh>
      {kind !== 'quiz' && (
        <mesh ref={beam} position-y={1.5}>
          <cylinderGeometry args={[0.55, 0.55, 3, 24, 1, true]} />
          <meshBasicMaterial
            color="#ffd24a"
            transparent
            opacity={0.16}
            blending={THREE.AdditiveBlending}
            side={THREE.DoubleSide}
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      )}
    </group>
  )
}
