import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { patchGrassShader } from '../../shaders/foliageShaders'
import { sampleTerrainHeight } from '../../utils/terrainNoise'
import { usePlayerStore } from '../../store/usePlayerStore'
import { buildPlacementLookup, getLandmarkPlacements } from '../../landmarks/placements'

function mulberry32(seed) {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const NEAR_RADIUS = 7
const MID_RADIUS = 14
const CULL_RADIUS = 22
const HYSTERESIS = 0.8

const LOD_TIERS = {
  near: { densityMul: 1.25, segments: 5, width: 0.13 },
  mid: { densityMul: 1.0, segments: 3, width: 0.12 },
  far: { densityMul: 0.55, segments: 2, width: 0.11 },
}

function tierForDistance(dist) {
  if (dist < NEAR_RADIUS) return 'near'
  if (dist < MID_RADIUS) return 'mid'
  return 'far'
}

function buildChunkBlades(seed, originX, originZ, chunkSize, baseDensity, tierCfg, blockerLookup) {
  const rng = mulberry32(seed)
  const count = Math.round(chunkSize * chunkSize * baseDensity * tierCfg.densityMul)
  const blades = []

  for (let i = 0; i < count; i += 1) {
    const lx = (rng() - 0.5) * chunkSize
    const lz = (rng() - 0.5) * chunkSize
    const x = originX + lx
    const z = originZ + lz
    if (blockerLookup && blockerLookup.isBlocked(x, z)) continue
    const y = sampleTerrainHeight(x, z)
    const lean = (rng() - 0.5) * 0.18
    blades.push({
      x, y: y - 0.02, z, lean,
      yaw: rng() * Math.PI * 2,
      scale: [0.6 + rng() * 0.55, 0.35 + rng() * 0.5, 1],
      hue: 0.27 + rng() * 0.06,
      lightness: 0.24 + rng() * 0.12,
    })
  }

  return blades
}

function buildBladeGeometry(tierCfg) {
  const g = new THREE.PlaneGeometry(tierCfg.width, 1, 1, tierCfg.segments)
  g.translate(0, 0.5, 0)
  return g
}

function useSharedGrassMaterial() {
  return useMemo(() => {
    const mat = new THREE.MeshStandardMaterial({
      color: '#5d7c3d',
      roughness: 0.9,
      side: THREE.DoubleSide,
      alphaTest: 0.4,
    })
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = shader.uniforms.uTime ?? { value: 0 }
      patchGrassShader(shader)
      mat.userData.shader = shader
    }
    mat.customProgramCacheKey = () => 'grass-shared-v1'
    return mat
  }, [])
}

function GrassChunk({ chunk, material, meshRegister }) {
  const meshRef = useRef(null)

  useLayoutEffect(() => {
    const mesh = meshRef.current
    if (!mesh) return
    const dummy = new THREE.Object3D()
    const tmp = new THREE.Color()

    chunk.blades.forEach((blade, i) => {
      dummy.position.set(blade.x, blade.y, blade.z)
      dummy.rotation.set(blade.lean, blade.yaw, blade.lean * 0.6)
      dummy.scale.set(...blade.scale)
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
      tmp.setHSL(blade.hue, 0.48, blade.lightness)
      mesh.setColorAt(i, tmp)
    })
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true

    mesh.boundingSphere = new THREE.Sphere(
      new THREE.Vector3(chunk.originX, 0, chunk.originZ),
      chunk.chunkSize * 0.75 + 1.2,
    )
    mesh.frustumCulled = true

    meshRegister(chunk.key, mesh, chunk)
    return () => meshRegister(chunk.key, null, chunk)
  }, [chunk, meshRegister])

  return (
    <instancedMesh
      ref={meshRef}
      args={[chunk.geometry, material, chunk.blades.length]}
      receiveShadow
    />
  )
}

export default function GrassField({
  radius = CULL_RADIUS,
  chunkSize = 3.5,
  density = 110,
}) {
  const material = useSharedGrassMaterial()

  const geometries = useMemo(
    () => ({
      near: buildBladeGeometry(LOD_TIERS.near),
      mid: buildBladeGeometry(LOD_TIERS.mid),
      far: buildBladeGeometry(LOD_TIERS.far),
    }),
    [],
  )

  const chunks = useMemo(() => {
    const placements = getLandmarkPlacements()
    const blockerLookup = buildPlacementLookup(placements, 2)

    const list = []
    const steps = Math.ceil((radius * 2) / chunkSize)
    const start = -steps * 0.5 * chunkSize + chunkSize * 0.5
    for (let iz = 0; iz < steps; iz += 1) {
      for (let ix = 0; ix < steps; ix += 1) {
        const ox = start + ix * chunkSize
        const oz = start + iz * chunkSize
        const r = Math.hypot(ox, oz)
        if (r > radius + chunkSize * 0.5) continue

        const tier = tierForDistance(r)
        const tierCfg = LOD_TIERS[tier]
        const seed = (ix * 73856093) ^ (iz * 19349663)
        const blades = buildChunkBlades(seed, ox, oz, chunkSize, density, tierCfg, blockerLookup)

        list.push({
          key: `${ox.toFixed(2)}_${oz.toFixed(2)}`,
          originX: ox,
          originZ: oz,
          chunkSize,
          blades,
          geometry: geometries[tier],
          initialTier: tier,
        })
      }
    }
    return list
  }, [radius, chunkSize, density, geometries])

  const registry = useRef(new Map())
  const meshRegister = useMemo(
    () => (key, mesh, chunk) => {
      if (mesh) registry.current.set(key, { mesh, chunk, lastTier: null })
      else registry.current.delete(key)
    },
    [],
  )

  useFrame((state) => {
    const shader = material.userData.shader
    if (shader?.uniforms?.uTime) shader.uniforms.uTime.value = state.clock.elapsedTime

    const player = usePlayerStore.getState().position

    registry.current.forEach((entry) => {
      const { mesh, chunk } = entry
      const dx = chunk.originX - player.x
      const dz = chunk.originZ - player.z
      const d = Math.hypot(dx, dz)

      const visible = d <= CULL_RADIUS + chunk.chunkSize
      if (mesh.visible !== visible) mesh.visible = visible
      if (!visible) return

      const newTier =
        d < NEAR_RADIUS - (entry.lastTier === 'near' ? 0 : HYSTERESIS)
          ? 'near'
          : d < MID_RADIUS - (entry.lastTier === 'mid' ? 0 : HYSTERESIS)
          ? 'mid'
          : 'far'

      if (newTier !== entry.lastTier) {
        mesh.castShadow = newTier === 'near'
        entry.lastTier = newTier
      }
    })
  })

  return (
    <group>
      {chunks.map((c) => (
        <GrassChunk
          key={c.key}
          chunk={c}
          material={material}
          meshRegister={meshRegister}
        />
      ))}
    </group>
  )
}
