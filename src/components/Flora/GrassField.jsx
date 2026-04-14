import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useAnimatedWindMaterial } from '../../hooks/useAnimatedWindMaterial'
import { patchGrassShader } from '../../shaders/foliageShaders'
import { sampleTerrainHeight } from '../Terrain'

function createGrassPatch(count, radius) {
  const blades = []

  for (let index = 0; index < count; index += 1) {
    const angle = Math.random() * Math.PI * 2
    const distance = Math.sqrt(Math.random()) * radius
    const x = Math.cos(angle) * distance
    const z = Math.sin(angle) * distance
    const height = sampleTerrainHeight(x, z)
    const lean = (Math.random() - 0.5) * 0.16

    blades.push({
      color: new THREE.Color().setHSL(0.28 + Math.random() * 0.05, 0.45, 0.25 + Math.random() * 0.1),
      pitch: lean,
      position: new THREE.Vector3(x, height - 0.02, z),
      scale: new THREE.Vector3(0.7 + Math.random() * 0.6, 0.75 + Math.random() * 1.25, 1),
      yaw: Math.random() * Math.PI * 2,
    })
  }

  return blades
}

export default function GrassField({ count = 9000, radius = 24 }) {
  const grassRef = useRef(null)
  const materialRef = useRef(null)

  const bladeGeometry = useMemo(() => {
    const geometry = new THREE.PlaneGeometry(0.14, 1, 1, 5)
    geometry.translate(0, 0.5, 0)
    return geometry
  }, [])

  const grassPatch = useMemo(() => createGrassPatch(count, radius), [count, radius])

  useAnimatedWindMaterial(materialRef, patchGrassShader, 'grass-wind-v1')

  useLayoutEffect(() => {
    if (!grassRef.current) {
      return
    }

    const dummy = new THREE.Object3D()

    grassPatch.forEach((blade, index) => {
      dummy.position.copy(blade.position)
      dummy.rotation.set(blade.pitch, blade.yaw, blade.pitch * 0.6)
      dummy.scale.copy(blade.scale)
      dummy.updateMatrix()

      grassRef.current.setMatrixAt(index, dummy.matrix)
      grassRef.current.setColorAt(index, blade.color)
    })

    grassRef.current.instanceMatrix.needsUpdate = true

    if (grassRef.current.instanceColor) {
      grassRef.current.instanceColor.needsUpdate = true
    }
  }, [grassPatch])

  return (
    <instancedMesh ref={grassRef} args={[bladeGeometry, null, grassPatch.length]} castShadow receiveShadow>
      <meshStandardMaterial
        ref={materialRef}
        alphaTest={0.4}
        color="#5d7c3d"
        roughness={0.88}
        side={THREE.DoubleSide}
      />
    </instancedMesh>
  )
}
