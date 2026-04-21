import { useMemo } from 'react'
import * as THREE from 'three'
import { RigidBody, HeightfieldCollider } from '@react-three/rapier'
import { TERRAIN_CONFIG, sampleTerrainHeight, sampleTerrainNormal } from '../utils/terrainNoise'
import { TERRAIN_UNIFORMS_DEFAULTS, patchTerrainShader } from '../shaders/terrainShader'

export { sampleTerrainHeight } from '../utils/terrainNoise'

const SEGMENTS = 160

const PALETTE = {
  lightSand: new THREE.Color(0.5, 0.4, 0.26),
  sand: new THREE.Color(0.4, 0.31, 0.2),
  earth: new THREE.Color(0.3, 0.22, 0.13),
  darkEarth: new THREE.Color(0.18, 0.12, 0.07),
  pebble: new THREE.Color(0.34, 0.3, 0.26),
  ochre: new THREE.Color(0.42, 0.3, 0.16),
}

function buildSplatColor(x, z, height, slope, moisture, microNoise, target) {
  const p = PALETTE
  const pebbleW = THREE.MathUtils.smoothstep(slope, 0.38, 0.75)
  const sandW = (1 - pebbleW) * THREE.MathUtils.smoothstep(-slope, -0.25, 0)
  const ridgeLift = THREE.MathUtils.smoothstep(height, 0.4, 1.8)
  const lightSandW = sandW * ridgeLift * 0.8
  const flatSandW = sandW * (1 - ridgeLift) * (0.65 + moisture * 0.35)
  const earthW = (1 - pebbleW - sandW) * (0.6 - moisture * 0.25)
  const darkEarthW = (1 - pebbleW) * THREE.MathUtils.smoothstep(-height, 0.2, 1.4) * (1 - moisture * 0.4)
  const ochrePatch = microNoise > 0.58 && slope < 0.35 ? (microNoise - 0.58) * 0.9 : 0

  let r = 0, g = 0, b = 0
  const mix = (c, w) => {
    if (w <= 0) return
    r += c.r * w
    g += c.g * w
    b += c.b * w
  }
  mix(p.pebble, pebbleW)
  mix(p.lightSand, lightSandW)
  mix(p.sand, flatSandW)
  mix(p.earth, Math.max(0, earthW))
  mix(p.darkEarth, Math.max(0, darkEarthW))
  mix(p.ochre, ochrePatch)

  let total = pebbleW + lightSandW + flatSandW + Math.max(0, earthW) + Math.max(0, darkEarthW) + ochrePatch
  if (total < 0.0001) total = 1
  r /= total
  g /= total
  b /= total

  const grain = (microNoise - 0.5) * 0.12
  target.setRGB(
    THREE.MathUtils.clamp(r + grain, 0, 1),
    THREE.MathUtils.clamp(g + grain * 0.9, 0, 1),
    THREE.MathUtils.clamp(b + grain * 0.8, 0, 1),
  )
}

function hash2(x, z) {
  const s = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453
  return s - Math.floor(s)
}

function microNoise(x, z) {
  const f1 = hash2(x * 0.7, z * 0.7)
  const f2 = hash2(x * 2.3 + 11, z * 2.3 + 7)
  const f3 = hash2(x * 5.1 + 3, z * 5.1 + 19)
  return f1 * 0.55 + f2 * 0.3 + f3 * 0.15
}

function useTerrainMaterial() {
  return useMemo(() => {
    const uniforms = {
      uMossColor: { value: TERRAIN_UNIFORMS_DEFAULTS.uMossColor.value.clone() },
      uWetColor: { value: TERRAIN_UNIFORMS_DEFAULTS.uWetColor.value.clone() },
      uLichenColor: { value: TERRAIN_UNIFORMS_DEFAULTS.uLichenColor.value.clone() },
      uPebbleColor: { value: TERRAIN_UNIFORMS_DEFAULTS.uPebbleColor.value.clone() },
    }
    const mat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.95,
      metalness: 0.0,
      vertexColors: true,
      dithering: true,
    })
    mat.onBeforeCompile = (shader) => {
      patchTerrainShader(shader, uniforms)
      mat.userData.shader = shader
    }
    mat.customProgramCacheKey = () => 'terrain-shader-v1'
    return mat
  }, [])
}

export default function Terrain() {
  const material = useTerrainMaterial()
  const { geometry, heightfield } = useMemo(() => {
    const size = TERRAIN_CONFIG.size
    const geo = new THREE.PlaneGeometry(size, size, SEGMENTS, SEGMENTS)
    geo.rotateX(-Math.PI * 0.5)

    const positions = geo.attributes.position
    const colors = new Float32Array(positions.count * 3)
    const tmp = new THREE.Color()

    const fieldRes = 64
    const heights = new Float32Array(fieldRes * fieldRes)

    for (let i = 0; i < positions.count; i += 1) {
      const x = positions.getX(i)
      const z = positions.getZ(i)
      const y = sampleTerrainHeight(x, z)
      positions.setY(i, y)

      const n = sampleTerrainNormal(x, z)
      const slope = 1 - n[1]
      const moisture = 0.5 + Math.sin(x * 0.09 - z * 0.07) * 0.25
      const mNoise = microNoise(x, z)

      buildSplatColor(x, z, y, slope, moisture, mNoise, tmp)
      colors[i * 3 + 0] = tmp.r
      colors[i * 3 + 1] = tmp.g
      colors[i * 3 + 2] = tmp.b
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3))
    geo.computeVertexNormals()

    for (let j = 0; j < fieldRes; j += 1) {
      for (let i = 0; i < fieldRes; i += 1) {
        const x = (i / (fieldRes - 1) - 0.5) * size
        const z = (j / (fieldRes - 1) - 0.5) * size
        heights[j * fieldRes + i] = sampleTerrainHeight(x, z)
      }
    }

    return { geometry: geo, heightfield: { heights, size, resolution: fieldRes } }
  }, [])

  const heightfieldArgs = useMemo(() => {
    const { heights, size, resolution } = heightfield
    return [resolution - 1, resolution - 1, Array.from(heights), { x: size, y: 1, z: size }]
  }, [heightfield])

  return (
    <RigidBody type="fixed" colliders={false} friction={1}>
      <mesh geometry={geometry} material={material} receiveShadow />
      <HeightfieldCollider args={heightfieldArgs} />
    </RigidBody>
  )
}
