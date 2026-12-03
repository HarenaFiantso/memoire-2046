// CC0 textures from Poly Haven (public/textures).
import * as THREE from 'three'
import { asset } from '../data/index.js'

const loader = new THREE.TextureLoader()

function tex(name, srgb = false) {
  const t = loader.load(asset(`textures/${name}.webp`))
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.anisotropy = 8
  if (srgb) t.colorSpace = THREE.SRGBColorSpace
  return t
}

// Real-world size of one pattern in meters; UVs are derived from world position.
export const TILE = { floor: 3.4, wall: 2.2, marble: 1.5, paving: 2.6 }

// Box-projects UVs per face so a texture keeps the same scale everywhere,
// on the generated museum and on the Blender GLB alike.
export function worldUV(geometry, tile, matrix = null) {
  const pos = geometry.attributes.position
  const nor = geometry.attributes.normal
  const uv = new Float32Array(pos.count * 2)
  const p = new THREE.Vector3()
  const n = new THREE.Vector3()
  const normalMatrix = matrix ? new THREE.Matrix3().getNormalMatrix(matrix) : null
  for (let i = 0; i < pos.count; i++) {
    p.fromBufferAttribute(pos, i)
    n.fromBufferAttribute(nor, i)
    if (matrix) {
      p.applyMatrix4(matrix)
      n.applyMatrix3(normalMatrix)
    }
    const ax = Math.abs(n.x)
    const ay = Math.abs(n.y)
    const az = Math.abs(n.z)
    let u
    let v
    if (ay >= ax && ay >= az) {
      u = p.x
      v = p.z
    } else if (ax >= az) {
      u = p.z
      v = p.y
    } else {
      u = p.x
      v = p.y
    }
    uv[i * 2] = u / tile
    uv[i * 2 + 1] = v / tile
  }
  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  return geometry
}

let shared = null
const perRoom = new Map()

export function getMaterials() {
  if (shared) return shared
  const plaster = { map: tex('plaster_diff', true), normalMap: tex('plaster_nor'), roughnessMap: tex('plaster_rough') }
  const marbleMap = tex('marble_diff', true)
  const marbleRough = tex('marble_rough')

  shared = {
    floor: new THREE.MeshStandardMaterial({
      map: tex('parquet_diff', true),
      normalMap: tex('parquet_nor'),
      roughnessMap: tex('parquet_rough'),
      roughness: 0.85,
      normalScale: new THREE.Vector2(0.8, 0.8),
      envMapIntensity: 0.9,
    }),
    ceiling: new THREE.MeshStandardMaterial({ ...plaster, color: '#1c1d22', roughness: 1 }),
    marble: new THREE.MeshStandardMaterial({ map: marbleMap, roughnessMap: marbleRough, roughness: 0.55, envMapIntensity: 1 }),
    gold: new THREE.MeshStandardMaterial({ color: '#d9b25a', metalness: 0.85, roughness: 0.32, envMapIntensity: 1.2 }),
    steel: new THREE.MeshStandardMaterial({ color: '#2f3238', metalness: 0.8, roughness: 0.4, envMapIntensity: 1 }),
    neon: new THREE.MeshBasicMaterial({ color: '#fff1d6', toneMapped: false }), // warm white skylight neon
    // --- forecourt ---
    paving: new THREE.MeshStandardMaterial({ map: marbleMap, roughnessMap: marbleRough, color: '#6d6f74', roughness: 0.9, envMapIntensity: 0.5 }),
    stone: new THREE.MeshStandardMaterial({ ...plaster, color: '#a8a49b', roughness: 0.95, envMapIntensity: 0.4 }),
    facade: new THREE.MeshStandardMaterial({ ...plaster, color: '#c4bfb4', roughness: 1, envMapIntensity: 0.4 }),
    grass: new THREE.MeshStandardMaterial({ color: '#14181a', roughness: 1, envMapIntensity: 0.1 }),
    wood: new THREE.MeshStandardMaterial({ color: '#3a2f27', roughness: 0.95 }),
    leaf: new THREE.MeshStandardMaterial({ color: '#2b3d33', roughness: 1, flatShading: true }),
    mat: new THREE.MeshStandardMaterial({ color: '#101114', roughness: 0.9 }),
    plaster,
    wall(room) {
      const key = `wall-${room.id}`
      if (!perRoom.has(key)) {
        // warm grey plaster, barely tinted by the room color: the artworks carry the color
        const color = new THREE.Color(room.color).lerp(new THREE.Color('#7d7b78'), 0.86)
        perRoom.set(key, new THREE.MeshStandardMaterial({ ...plaster, color, roughness: 1, envMapIntensity: 0.4 }))
      }
      return perRoom.get(key)
    },
    accent(room) {
      const key = `accent-${room.id}`
      if (!perRoom.has(key)) {
        // the room color, softened: a trim, not a fill
        const color = new THREE.Color(room.color).lerp(new THREE.Color('#fff1d6'), 0.45)
        perRoom.set(key, new THREE.MeshBasicMaterial({ color, toneMapped: false }))
      }
      return perRoom.get(key)
    },
  }
  return shared
}

// Site material for a plan material name (sol_<room>, mur_<room>, dalle_parvis...).
// tile: pattern size when the material is textured (UVs are then recomputed).
export function materialFor(name, roomById) {
  const M = getMaterials()
  const [kind, id] = String(name || '').split('_')
  const room = roomById[id]
  if (kind === 'sol') return { material: M.floor, tile: TILE.floor }
  if (kind === 'mur' && room) return { material: M.wall(room), tile: TILE.wall }
  if (kind === 'accent' && room) return { material: M.accent(room) }
  if (id !== 'parvis') return null
  if (kind === 'dalle') return { material: M.paving, tile: TILE.paving }
  if (kind === 'pierre') return { material: M.stone, tile: TILE.wall }
  if (kind === 'facade') return { material: M.facade, tile: TILE.wall }
  if (kind === 'herbe') return { material: M.grass }
  if (kind === 'metal') return { material: M.steel }
  if (kind === 'bois') return { material: M.wood }
  if (kind === 'feuillage') return { material: M.leaf }
  return null
}

// Soft radial halo: wall light behind artworks, light particles.
let glow = null
export function glowTexture() {
  if (glow) return glow
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const g = c.getContext('2d')
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  grad.addColorStop(0, 'rgba(255,255,255,1)')
  grad.addColorStop(0.35, 'rgba(255,255,255,0.45)')
  grad.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = grad
  g.fillRect(0, 0, 128, 128)
  glow = new THREE.CanvasTexture(c)
  return glow
}
