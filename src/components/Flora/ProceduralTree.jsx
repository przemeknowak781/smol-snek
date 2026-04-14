import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useAnimatedWindMaterial } from '../../hooks/useAnimatedWindMaterial'
import { patchLeafShader } from '../../shaders/foliageShaders'

function createRng(seed) {
  let state = seed >>> 0

  return () => {
    state += 0x6d2b79f5
    let value = state
    value = Math.imul(value ^ (value >>> 15), value | 1)
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61)
    return ((value ^ (value >>> 14)) >>> 0) / 4294967296
  }
}

function generateTree(seed) {
  const random = createRng(seed)
  const branches = []
  const foliage = []

  function growBranch(start, direction, length, radius, depth) {
    const growth = direction
      .clone()
      .add(new THREE.Vector3((random() - 0.5) * 0.28, random() * 0.16, (random() - 0.5) * 0.28))
      .normalize()

    const end = start.clone().add(growth.multiplyScalar(length))

    branches.push({
      color: new THREE.Color().setHSL(0.08 + random() * 0.02, 0.34, 0.18 + depth * 0.03),
      end,
      radius,
      start,
    })

    if (depth >= 3 || radius < 0.045) {
      foliage.push({
        center: end,
        seed: Math.floor(random() * 100000),
        size: 0.55 + random() * 0.45,
      })
      return
    }

    const childCount = depth === 0 ? 3 : 2 + (random() > 0.45 ? 1 : 0)

    for (let childIndex = 0; childIndex < childCount; childIndex += 1) {
      const branchStart = start.clone().lerp(end, 0.45 + random() * 0.35)
      const branchDirection = growth
        .clone()
        .multiplyScalar(0.55)
        .add(new THREE.Vector3((random() - 0.5) * 1.25, 0.75 + random() * 0.45, (random() - 0.5) * 1.25))
        .normalize()

      growBranch(
        branchStart,
        branchDirection,
        length * (0.58 + random() * 0.16),
        radius * (0.55 + random() * 0.08),
        depth + 1,
      )
    }

    if (depth >= 2) {
      foliage.push({
        center: end.clone().lerp(start, 0.08),
        seed: Math.floor(random() * 100000),
        size: 0.38 + random() * 0.26,
      })
    }
  }

  const trunkTilt = new THREE.Vector3((random() - 0.5) * 0.08, 1, (random() - 0.5) * 0.08).normalize()
  growBranch(new THREE.Vector3(0, 0, 0), trunkTilt, 3.6 + random() * 1.4, 0.28 + random() * 0.05, 0)

  return { branches, foliage }
}

function LeafSpray({ center, scale, seed }) {
  const leavesRef = useRef(null)
  const materialRef = useRef(null)

  const leaves = useMemo(() => {
    const random = createRng(seed)
    return Array.from({ length: 12 }, () => ({
      color: new THREE.Color().setHSL(0.28 + random() * 0.05, 0.42, 0.28 + random() * 0.1),
      position: [
        (random() - 0.5) * scale,
        (random() - 0.15) * scale * 0.55,
        (random() - 0.5) * scale,
      ],
      rotation: [random() * Math.PI, random() * Math.PI, random() * Math.PI],
      stretch: [0.22 + random() * 0.12, 0.45 + random() * 0.18, 1],
    }))
  }, [scale, seed])

  const leafGeometry = useMemo(() => {
    const geometry = new THREE.PlaneGeometry(1, 1, 1, 4)
    geometry.translate(0, 0.5, 0)
    return geometry
  }, [])

  useAnimatedWindMaterial(materialRef, patchLeafShader, `leaf-wind-${seed}`)

  useLayoutEffect(() => {
    if (!leavesRef.current) {
      return
    }

    const dummy = new THREE.Object3D()

    leaves.forEach((leaf, index) => {
      dummy.position.set(...leaf.position)
      dummy.rotation.set(...leaf.rotation)
      dummy.scale.set(...leaf.stretch)
      dummy.updateMatrix()

      leavesRef.current.setMatrixAt(index, dummy.matrix)
      leavesRef.current.setColorAt(index, leaf.color)
    })

    leavesRef.current.instanceMatrix.needsUpdate = true

    if (leavesRef.current.instanceColor) {
      leavesRef.current.instanceColor.needsUpdate = true
    }
  }, [leaves])

  return (
    <group position={center.toArray()}>
      <instancedMesh ref={leavesRef} args={[leafGeometry, null, leaves.length]} castShadow>
        <meshStandardMaterial ref={materialRef} color="#74a653" roughness={0.84} side={THREE.DoubleSide} />
      </instancedMesh>
    </group>
  )
}

function BranchSegment({ branch }) {
  const geometry = useMemo(() => {
    const direction = new THREE.Vector3().subVectors(branch.end, branch.start)
    const length = direction.length()
    const cylinder = new THREE.CylinderGeometry(branch.radius * 0.72, branch.radius, length, 10)
    cylinder.translate(0, length * 0.5, 0)

    return cylinder
  }, [branch.end, branch.radius, branch.start])

  const rotation = useMemo(() => {
    const direction = new THREE.Vector3().subVectors(branch.end, branch.start).normalize()
    return new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction)
  }, [branch.end, branch.start])

  return (
    <mesh castShadow geometry={geometry} position={branch.start.toArray()} quaternion={rotation} receiveShadow>
      <meshStandardMaterial color={branch.color} roughness={0.96} />
    </mesh>
  )
}

export default function ProceduralTree({ position = [0, 0, 0], scale = 1, seed = 1 }) {
  const tree = useMemo(() => generateTree(seed), [seed])

  return (
    <group position={position} scale={scale}>
      {tree.branches.map((branch, index) => (
        <BranchSegment key={`branch-${seed}-${index}`} branch={branch} />
      ))}

      {tree.foliage.map((leafGroup, index) => (
        <LeafSpray
          key={`foliage-${seed}-${index}`}
          center={leafGroup.center}
          scale={leafGroup.size}
          seed={leafGroup.seed}
        />
      ))}
    </group>
  )
}
