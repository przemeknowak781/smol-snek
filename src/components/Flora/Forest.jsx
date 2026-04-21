import { useMemo } from 'react'
import ProceduralTree from './ProceduralTree'
import { sampleTerrainHeight } from '../Terrain'

export function createForestLayout() {
  return [
    { scale: 1.15, seed: 12, x: -8, z: -4 },
    { scale: 0.95, seed: 21, x: -5, z: 7 },
    { scale: 1.25, seed: 33, x: 2, z: -6 },
    { scale: 0.86, seed: 41, x: 7, z: 4 },
    { scale: 1.08, seed: 58, x: 10, z: -8 },
    { scale: 0.92, seed: 77, x: -12, z: 2 },
    { scale: 0.72, seed: 91, x: 4, z: 9 },
  ]
}

export const FOREST_TREE_XZ = createForestLayout().map((t) => [t.x, t.z])

export default function Forest() {
  const trees = useMemo(
    () =>
      createForestLayout().map((tree) => ({
        ...tree,
        y: sampleTerrainHeight(tree.x, tree.z),
      })),
    [],
  )

  return (
    <group>
      {trees.map((tree) => (
        <ProceduralTree
          key={tree.seed}
          position={[tree.x, tree.y, tree.z]}
          scale={tree.scale}
          seed={tree.seed}
        />
      ))}
    </group>
  )
}
