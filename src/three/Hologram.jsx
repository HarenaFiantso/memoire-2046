// Holographic projectors: in each room, a pedestal projects a real video (or the photo) of the
// room's host personality. The image is tinted, scan-lined, and turns toward the visitor.
// The video only plays in the current room, muted. With reduced motion it is a still image.
import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { asset, holos } from '../data/index.js'
import { prefersReduced, useReducedMotion, useStore } from '../state/store.js'
import { getMaterials } from './materials.js'
import { player } from './playerState.js'
import { drawNameplate, toTexture } from './textures.js'

const TINT = '#b4d8f0'
const CLICK = 8
const MAX_W = 2.5
const MAX_H = 1.65
const BASE_Y = 1.05 // bottom of the image

const vertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`
const fragmentShader = /* glsl */ `
  uniform sampler2D map;
  uniform float time;
  uniform float keep;
  uniform float power;
  uniform vec3 tint;
  varying vec2 vUv;
  void main() {
    vec2 uv = vUv;
    // a bright band moves down and slightly offsets the image
    float band = smoothstep(0.035, 0.0, abs(fract(time * 0.11) - (1.0 - uv.y)));
    uv.x += band * 0.012;
    vec4 c = texture2D(map, uv);
    float l = dot(c.rgb, vec3(0.2126, 0.7152, 0.0722));
    vec3 col = mix(tint * (0.22 + l * 1.4), c.rgb * 1.15, keep);
    float scan = 0.8 + 0.2 * sin(uv.y * 520.0 - time * 5.0);
    float flick = 0.95 + 0.05 * sin(time * 27.0) * sin(time * 3.1);
    float edge = smoothstep(0.0, 0.05, uv.x) * smoothstep(1.0, 0.95, uv.x) * smoothstep(0.0, 0.06, uv.y) * smoothstep(1.0, 0.94, uv.y);
    float a = (0.45 + 0.55 * smoothstep(0.01, 0.4, l)) * edge * power * flick;
    gl_FragColor = vec4(col * scan + tint * band * 0.2, a);
    #include <colorspace_fragment>
  }
`

const pointer = {
  onPointerOver: () => (document.body.style.cursor = 'pointer'),
  onPointerOut: () => (document.body.style.cursor = ''),
}

function Hologram({ h }) {
  const M = getMaterials()
  const here = useStore((s) => !s.outside && s.currentRoomId === h.roomId)
  const reduced = useReducedMotion()
  const openHolo = useStore((s) => s.openHolo)
  const notify = useStore((s) => s.notify)
  const turning = useRef(null)
  const mat = useRef(null)

  const aspect = h.aspect || 0.8
  const w = Math.min(MAX_W, MAX_H * aspect)
  const hgt = w / aspect

  // Still image: the video poster, or the portrait. Shown whenever the video is not playing.
  const still = useMemo(() => {
    const t = new THREE.TextureLoader().load(asset(h.poster || h.image))
    t.colorSpace = THREE.SRGBColorSpace
    return t
  }, [h])
  const uniforms = useMemo(
    () => ({
      map: { value: still },
      time: { value: 0 },
      keep: { value: h.keep ?? 0.3 },
      power: { value: 0.8 },
      tint: { value: new THREE.Color(TINT) },
    }),
    [still, h],
  )
  const plate = useMemo(() => toTexture(drawNameplate('Hologramme', h.title, '#cbd2dc')), [h])
  useEffect(
    () => () => {
      still.dispose()
      plate.dispose()
    },
    [still, plate],
  )

  // The video is only loaded and played in the room the visitor is in.
  useEffect(() => {
    if (!h.video || !here || reduced) return
    const video = document.createElement('video')
    video.src = asset(h.video)
    video.muted = true
    video.loop = true
    video.playsInline = true
    video.preload = 'auto'
    const texture = new THREE.VideoTexture(video)
    texture.colorSpace = THREE.SRGBColorSpace
    const material = mat.current
    const show = () => {
      if (material) material.uniforms.map.value = texture
    }
    video.addEventListener('playing', show, { once: true })
    video.play().catch(() => {}) // playback refused: the still image stays
    return () => {
      video.removeEventListener('playing', show)
      video.pause()
      if (material) material.uniforms.map.value = still
      video.removeAttribute('src')
      video.load()
      texture.dispose()
    }
  }, [h, here, reduced, still])

  useFrame(({ clock, camera }, delta) => {
    if (turning.current) turning.current.rotation.y = Math.atan2(camera.position.x - h.x, camera.position.z - h.z)
    const m = mat.current
    if (!m) return
    if (!prefersReduced()) m.uniforms.time.value = clock.elapsedTime
    // sharper in the current room
    const target = here ? 1 : 0.65
    m.uniforms.power.value += (target - m.uniforms.power.value) * Math.min(1, delta * 4)
  })

  return (
    <group
      position={[h.x, 0, h.z]}
      onClick={(e) => {
        e.stopPropagation()
        if (e.delta >= CLICK) return
        if (Math.hypot(player.x - h.x, player.z - h.z) > 6) notify('Approchez-vous du projecteur pour regarder l’hologramme', '📽️')
        else openHolo(h.roomId)
      }}
      {...pointer}
    >
      {/* projector pedestal */}
      <mesh position={[0, 0.09, 0]} material={M.steel}>
        <cylinderGeometry args={[0.4, 0.5, 0.18, 28]} />
      </mesh>
      <mesh position={[0, 0.19, 0]} rotation-x={Math.PI / 2}>
        <torusGeometry args={[0.3, 0.025, 8, 32]} />
        <meshBasicMaterial color={TINT} toneMapped={false} />
      </mesh>
      {/* beam */}
      <mesh position={[0, 0.2 + (BASE_Y - 0.2) / 2, 0]}>
        <cylinderGeometry args={[w / 2, 0.26, BASE_Y - 0.2, 28, 1, true]} />
        <meshBasicMaterial color={TINT} transparent opacity={0.1} side={THREE.DoubleSide} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
      </mesh>
      <group ref={turning}>
        <mesh position={[0, BASE_Y + hgt / 2, 0]} renderOrder={2}>
          <planeGeometry args={[w, hgt]} />
          <shaderMaterial
            ref={mat}
            uniforms={uniforms}
            vertexShader={vertexShader}
            fragmentShader={fragmentShader}
            transparent
            depthWrite={false}
            side={THREE.DoubleSide}
            toneMapped={false}
          />
        </mesh>
        <mesh position={[0, 0.66, 0.42]} rotation-x={-0.35}>
          <planeGeometry args={[0.8, 0.22]} />
          <meshBasicMaterial map={plate} toneMapped={false} />
        </mesh>
      </group>
      {here && <pointLight position={[0, 1.6, 0]} color={TINT} intensity={5} distance={5} decay={2} />}
    </group>
  )
}

export function Holograms() {
  return holos.map((h) => <Hologram key={h.roomId} h={h} />)
}
