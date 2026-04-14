import { useMemo } from 'react'
import * as THREE from 'three'

export function sampleTerrainHeight(x, z) {
  const broadWave = Math.sin(x * 0.12) * 0.45 + Math.cos(z * 0.1) * 0.38
  const ridge = Math.sin((x + z) * 0.22) * 0.18
  const detail = Math.cos(x * 0.42 - z * 0.28) * 0.06
  return broadWave + ridge + detail
}

export default function Terrain() {
  const geometry = useMemo(() => {
    const terrain = new THREE.PlaneGeometry(64, 64, 180, 180)
    terrain.rotateX(-Math.PI * 0.5)

    const positions = terrain.attributes.position
    const colors = []
    const color = new THREE.Color()

    for (let index = 0; index < positions.count; index += 1) {
      const x = positions.getX(index)
      const z = positions.getZ(index)
      const y = sampleTerrainHeight(x, z)

      positions.setY(index, y)

      const moisture = 0.5 + Math.sin((x - z) * 0.08) * 0.14

      if (y < -0.15) {
        color.setRGB(0.16, 0.23 + moisture * 0.08, 0.12)
      } else if (y < 0.35) {
        color.setRGB(0.19, 0.29 + moisture * 0.1, 0.14)
      } else {
        color.setRGB(0.26, 0.31, 0.17)
      }

      colors.push(color.r, color.g, color.b)
    }

    terrain.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3))
    terrain.computeVertexNormals()

    return terrain
  }, [])

  return (
    <mesh geometry={geometry} receiveShadow>
      <meshStandardMaterial color="#405133" roughness={0.96} vertexColors />
    </mesh>
  )
}
