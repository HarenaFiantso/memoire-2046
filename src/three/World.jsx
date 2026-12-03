import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { PARVIS, roomById, solids } from '../data/index.js'
import { prefersReduced, useStore } from '../state/store.js'
import { getMaterials, glowTexture, materialFor, worldUV } from './materials.js'
import { player } from './playerState.js'
import { drawSign, toTexture } from './textures.js'

const CLICK = 8
const pointer = {
  onPointerOver: () => (document.body.style.cursor = 'pointer'),
  onPointerOut: () => (document.body.style.cursor = ''),
}

// ---------- Solids generated from the plan (GLB fallback) ----------
function solidGeometry(s) {
  let g
  if (s.kind === 'cyl') g = new THREE.CylinderGeometry(s.r2 ?? s.r, s.r, s.h, s.seg || 20)
  else {
    g = new THREE.BoxGeometry(s.w, s.h, s.d)
    if (s.rot) g.rotateY(s.rot)
  }
  return g.translate(s.x, s.y, s.z)
}

export function Solids() {
  const parts = useMemo(() => {
    const byMat = new Map()
    for (const s of solids) {
      if (!byMat.has(s.mat)) byMat.set(s.mat, [])
      byMat.get(s.mat).push(solidGeometry(s))
    }
    const out = []
    for (const [name, list] of byMat) {
      const m = materialFor(name, roomById)
      if (!m) continue
      // boxes and cylinders do not share the same index attributes: normalize before merging
      const geometry = mergeGeometries(list.map((g) => (g.index ? g.toNonIndexed() : g)))
      if (m.tile) worldUV(geometry, m.tile)
      out.push({ name, geometry, material: m.material })
    }
    return out
  }, [])
  useEffect(() => () => parts.forEach((p) => p.geometry.dispose()), [parts])
  return (
    <group>
      {parts.map((p) => (
        <mesh key={p.name} geometry={p.geometry} material={p.material} />
      ))}
    </group>
  )
}

// ---------- Evening sky: gradient dome, low sun in the west ----------
function skyTexture() {
  const c = document.createElement('canvas')
  c.width = 4
  c.height = 512
  const g = c.getContext('2d')
  const grad = g.createLinearGradient(0, 0, 0, 512) // top of the image = zenith
  grad.addColorStop(0, '#05060b')
  grad.addColorStop(0.28, '#0b0e17')
  grad.addColorStop(0.42, '#1a1c26')
  grad.addColorStop(0.485, '#4a4038')
  grad.addColorStop(0.5, '#8a6a48')
  grad.addColorStop(0.512, '#1a1714')
  grad.addColorStop(1, '#08090c')
  g.fillStyle = grad
  g.fillRect(0, 0, 4, 512)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

export function Sky() {
  const map = useMemo(() => skyTexture(), [])
  const group = useRef(null)
  useEffect(() => () => map.dispose(), [map])
  // The sky follows the visitor so the horizon and the sun stay at infinity.
  useFrame(({ camera }) => group.current?.position.set(camera.position.x, 0, camera.position.z))
  return (
    <group ref={group}>
      <mesh>
        <sphereGeometry args={[125, 32, 24]} />
        <meshBasicMaterial map={map} side={THREE.BackSide} fog={false} depthWrite={false} toneMapped={false} />
      </mesh>
      {/* the sun sets in the west, along the forecourt axis */}
      <group position={[-112, 7, PARVIS.cz]} rotation-y={Math.PI / 2}>
        <mesh>
          <planeGeometry args={[110, 60]} />
          <meshBasicMaterial
            map={glowTexture()}
            color="#ffcf8f"
            transparent
            opacity={0.5}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            fog={false}
            toneMapped={false}
          />
        </mesh>
        <mesh position={[0, 0, 0.5]}>
          <circleGeometry args={[5.5, 48]} />
          <meshBasicMaterial color="#ffe2b0" fog={false} toneMapped={false} />
        </mesh>
      </group>
    </group>
  )
}

// ---------- Forecourt: basin water, facade sign, evening light ----------
export function Parvis() {
  const water = useRef(null)
  const sign = useMemo(() => toTexture(drawSign('MÉMOIRE 2046', '#ffd24a', 1280, 190)), [])
  const sub = useMemo(() => toTexture(drawSign('Musée des réussites · 2006 → 2046', '#8a8780', 1024, 110)), [])
  useEffect(
    () => () => {
      sign.dispose()
      sub.dispose()
    },
    [sign, sub],
  )
  useFrame(({ clock }) => {
    if (water.current && !prefersReduced()) water.current.material.opacity = 0.55 + 0.08 * Math.sin(clock.elapsedTime * 0.9)
  })
  const f = PARVIS.fountain
  return (
    <group>
      {/* low sunset light, limited to the forecourt */}
      <pointLight position={[PARVIS.x0 + 2, 7, PARVIS.cz]} color="#ffcf9a" intensity={230} distance={34} decay={2} />
      <pointLight position={[PARVIS.x1 - 4, 3.4, 0]} color="#fff1d6" intensity={26} distance={12} decay={2} />
      <mesh ref={water} position={[f.x, 0.44, f.z]} rotation-x={-Math.PI / 2}>
        <circleGeometry args={[f.r - 0.22, 40]} />
        <meshBasicMaterial color="#8a7a66" transparent opacity={0.6} toneMapped={false} />
      </mesh>
      <mesh position={[PARVIS.x1 - 0.18, 4.45, 0]} rotation-y={-Math.PI / 2}>
        <planeGeometry args={[5.4, 0.8]} />
        <meshBasicMaterial map={sign} toneMapped={false} />
      </mesh>
      <mesh position={[PARVIS.x1 - 0.18, 3.86, 0]} rotation-y={-Math.PI / 2}>
        <planeGeometry args={[3.6, 0.39]} />
        <meshBasicMaterial map={sub} toneMapped={false} />
      </mesh>
      {PARVIS.lanterns.map((l, i) => (
        <Lantern key={i} index={i} l={l} />
      ))}
    </group>
  )
}

// Lantern: unlit and grey, then golden once lit (Maël's quest).
function Lantern({ index, l }) {
  const M = getMaterials()
  const lit = useStore((s) => !!s.quests.lanterns[index])
  const lightLantern = useStore((s) => s.lightLantern)
  const notify = useStore((s) => s.notify)
  const glow = useRef(null)
  useFrame(({ clock }) => {
    if (!glow.current) return
    const flicker = prefersReduced() ? 1 : 0.9 + 0.1 * Math.sin(clock.elapsedTime * 7 + index * 2)
    glow.current.material.opacity = lit ? 0.75 * flicker : 0
  })
  return (
    <group
      position={[l.x, 0, l.z]}
      onClick={(e) => {
        e.stopPropagation()
        if (e.delta >= CLICK) return
        if (Math.hypot(player.x - l.x, player.z - l.z) > 4.5) notify('Approchez-vous de la lanterne pour l’allumer', '🏮')
        else lightLantern(index)
      }}
      {...pointer}
    >
      <mesh position={[0, 2.62, 0]} material={M.steel}>
        <boxGeometry args={[0.34, 0.06, 0.34]} />
      </mesh>
      <mesh position={[0, 2.44, 0]}>
        <boxGeometry args={[0.24, 0.32, 0.24]} />
        <meshBasicMaterial color={lit ? '#ffd98a' : '#3a3b40'} toneMapped={false} />
      </mesh>
      <mesh position={[0, 2.27, 0]} material={M.steel}>
        <boxGeometry args={[0.3, 0.04, 0.3]} />
      </mesh>
      <sprite ref={glow} position={[0, 2.44, 0]} scale={[2.6, 2.6, 1]}>
        <spriteMaterial map={glowTexture()} color="#ffcf7a" transparent opacity={0} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
      </sprite>
      {lit && <pointLight position={[0, 2.3, 0]} color="#ffcf7a" intensity={16} distance={9} decay={2} />}
    </group>
  )
}
