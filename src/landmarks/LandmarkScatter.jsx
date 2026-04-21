import { useMemo } from 'react'
import * as THREE from 'three'
import { REGISTRY_BY_ID } from './registry'
import { mulberry32, safeMerge } from './primitives'
import { getLandmarkPlacements } from './placements'

function buildMergedMeshes(placements) {
  const bucketsById = new Map()
  for (const p of placements) {
    let b = bucketsById.get(p.typeId)
    if (!b) {
      b = []
      bucketsById.set(p.typeId, b)
    }
    b.push(p)
  }

  const merges = []
  bucketsById.forEach((entries, typeId) => {
    const def = REGISTRY_BY_ID[typeId]
    if (!def) return

    const geoms = []
    for (const e of entries) {
      const instanceRng = mulberry32(e.instanceSeed)
      const base = def.build(instanceRng)
      if (!base) continue
      const m = new THREE.Matrix4()
        .makeTranslation(e.x, e.y, e.z)
        .multiply(new THREE.Matrix4().makeRotationY(e.yaw))
        .multiply(new THREE.Matrix4().makeScale(e.scale, e.scale, e.scale))
      base.applyMatrix4(m)
      geoms.push(base)
    }
    if (geoms.length === 0) return
    const merged = safeMerge(geoms)
    if (!merged) return
    merged.computeBoundingSphere()
    merges.push({ id: typeId, geometry: merged, material: def.material })
  })

  return merges
}

export default function LandmarkScatter() {
  const merges = useMemo(() => {
    const placements = getLandmarkPlacements()
    return buildMergedMeshes(placements)
  }, [])

  return (
    <group>
      {merges.map(({ id, geometry, material }) => (
        <mesh key={id} geometry={geometry} castShadow receiveShadow>
          <meshStandardMaterial {...material} />
        </mesh>
      ))}
    </group>
  )
}
