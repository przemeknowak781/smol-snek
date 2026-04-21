import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { RigidBody, CylinderCollider } from '@react-three/rapier'
import { useAnimatedWindMaterial } from '../../hooks/useAnimatedWindMaterial'
import { patchBarkShader, patchLeafShader } from '../../shaders/foliageShaders'

function createRng(seed) {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function generateSkeleton(seed) {
  const rng = createRng(seed)
  const branches = []
  const foliage = []
  const colliders = []

  function grow(start, direction, length, radius, depth) {
    const jitter = new THREE.Vector3(
      (rng() - 0.5) * 0.32,
      rng() * 0.22,
      (rng() - 0.5) * 0.32,
    )
    const growthDir = direction.clone().add(jitter).normalize()
    const mid = start.clone().add(growthDir.clone().multiplyScalar(length * 0.45)).add(
      new THREE.Vector3((rng() - 0.5) * length * 0.18, (rng() - 0.5) * length * 0.08, (rng() - 0.5) * length * 0.18),
    )
    const end = start.clone().add(growthDir.clone().multiplyScalar(length))

    branches.push({
      start,
      mid,
      end,
      radiusStart: radius,
      radiusEnd: radius * (0.55 + rng() * 0.12),
      depth,
    })

    if (depth <= 1 && radius > 0.09) {
      colliders.push({
        start: start.clone(),
        end: end.clone(),
        radius: radius * 0.9,
      })
    }

    if (depth >= 3 || radius < 0.05) {
      foliage.push({ center: end, seed: Math.floor(rng() * 100000), size: 0.6 + rng() * 0.5 })
      return
    }

    const childCount = depth === 0 ? 3 : 2 + (rng() > 0.4 ? 1 : 0)
    for (let c = 0; c < childCount; c += 1) {
      const branchStart = start.clone().lerp(end, 0.5 + rng() * 0.3)
      const branchDir = growthDir
        .clone()
        .multiplyScalar(0.5)
        .add(new THREE.Vector3((rng() - 0.5) * 1.35, 0.7 + rng() * 0.5, (rng() - 0.5) * 1.35))
        .normalize()

      grow(
        branchStart,
        branchDir,
        length * (0.55 + rng() * 0.18),
        radius * (0.55 + rng() * 0.08),
        depth + 1,
      )
    }

    if (depth >= 2) {
      foliage.push({
        center: end.clone().lerp(start, 0.1),
        seed: Math.floor(rng() * 100000),
        size: 0.42 + rng() * 0.3,
      })
    }
  }

  const trunkTilt = new THREE.Vector3((rng() - 0.5) * 0.1, 1, (rng() - 0.5) * 0.1).normalize()
  grow(new THREE.Vector3(0, 0, 0), trunkTilt, 3.8 + rng() * 1.4, 0.3 + rng() * 0.05, 0)

  return { branches, foliage, colliders }
}

function buildBranchMesh(branch) {
  const curve = new THREE.CatmullRomCurve3([branch.start, branch.mid, branch.end])
  const tubular = 6
  const radial = 6
  const geom = new THREE.TubeGeometry(curve, tubular, 1, radial, false)

  const position = geom.attributes.position
  const count = position.count
  const swayWeights = new Float32Array(count)

  const depthBase = THREE.MathUtils.clamp(0.1 + branch.depth * 0.22, 0.1, 0.95)

  for (let i = 0; i < count; i += 1) {
    const segmentIndex = Math.floor(i / (radial + 1))
    const t = segmentIndex / tubular
    const radius = THREE.MathUtils.lerp(branch.radiusStart, branch.radiusEnd, t)

    const cx = position.getX(i)
    const cy = position.getY(i)
    const cz = position.getZ(i)
    const pointOnCurve = curve.getPoint(t)
    const dx = cx - pointOnCurve.x
    const dy = cy - pointOnCurve.y
    const dz = cz - pointOnCurve.z
    const len = Math.hypot(dx, dy, dz) || 1
    position.setXYZ(
      i,
      pointOnCurve.x + (dx / len) * radius,
      pointOnCurve.y + (dy / len) * radius,
      pointOnCurve.z + (dz / len) * radius,
    )

    swayWeights[i] = depthBase * (0.4 + t * 0.6)
  }

  geom.setAttribute('aSwayWeight', new THREE.BufferAttribute(swayWeights, 1))
  geom.computeVertexNormals()
  return geom
}

function buildTrunkGeometry(branches) {
  const geoms = branches.map(buildBranchMesh)
  const merged = mergeGeometries(geoms, false)
  geoms.forEach((g) => g.dispose())
  return merged
}

const SHARED_LEAF_GEOMETRY = (() => {
  const g = new THREE.PlaneGeometry(1, 1, 1, 4)
  g.translate(0, 0.5, 0)
  return g
})()

function buildLeafInstances(foliage) {
  const instances = []
  foliage.forEach((f) => {
    const rng = createRng(f.seed)
    const perGroup = 12
    for (let i = 0; i < perGroup; i += 1) {
      instances.push({
        center: f.center,
        scale: f.size,
        offset: [(rng() - 0.5) * f.size, (rng() - 0.15) * f.size * 0.6, (rng() - 0.5) * f.size],
        rotation: [rng() * Math.PI, rng() * Math.PI, rng() * Math.PI],
        stretch: [0.22 + rng() * 0.14, 0.45 + rng() * 0.2, 1],
        color: new THREE.Color().setHSL(0.27 + rng() * 0.06, 0.42, 0.28 + rng() * 0.12),
      })
    }
  })
  return instances
}

function LeafCloud({ foliage }) {
  const meshRef = useRef(null)
  const materialRef = useRef(null)

  const instances = useMemo(() => buildLeafInstances(foliage), [foliage])

  useAnimatedWindMaterial(materialRef, patchLeafShader, 'leaf-flowfield-v3')

  useLayoutEffect(() => {
    const mesh = meshRef.current
    if (!mesh) return
    const dummy = new THREE.Object3D()
    instances.forEach((it, i) => {
      dummy.position.set(
        it.center.x + it.offset[0],
        it.center.y + it.offset[1],
        it.center.z + it.offset[2],
      )
      dummy.rotation.set(...it.rotation)
      dummy.scale.set(...it.stretch)
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
      mesh.setColorAt(i, it.color)
    })
    mesh.instanceMatrix.needsUpdate = true
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
  }, [instances])

  return (
    <instancedMesh
      ref={meshRef}
      args={[SHARED_LEAF_GEOMETRY, null, instances.length]}
      castShadow={false}
      receiveShadow={false}
    >
      <meshStandardMaterial
        ref={materialRef}
        alphaTest={0.35}
        color="#74a653"
        roughness={0.82}
        side={THREE.DoubleSide}
      />
    </instancedMesh>
  )
}

function TrunkMesh({ branches }) {
  const materialRef = useRef(null)
  const geometry = useMemo(() => buildTrunkGeometry(branches), [branches])
  useAnimatedWindMaterial(materialRef, patchBarkShader, 'bark-sway-v1')

  return (
    <mesh geometry={geometry} castShadow receiveShadow>
      <meshStandardMaterial
        ref={materialRef}
        color="#4a3520"
        roughness={0.95}
        metalness={0.02}
      />
    </mesh>
  )
}

export default function ProceduralTree({ position = [0, 0, 0], scale = 1, seed = 1 }) {
  const skeleton = useMemo(() => generateSkeleton(seed), [seed])

  return (
    <RigidBody type="fixed" colliders={false} position={position} scale={scale}>
      <TrunkMesh branches={skeleton.branches} />
      <LeafCloud foliage={skeleton.foliage} />
      {skeleton.colliders.map((c, i) => {
        const dir = new THREE.Vector3().subVectors(c.end, c.start)
        const length = dir.length()
        const mid = c.start.clone().lerp(c.end, 0.5)
        const q = new THREE.Quaternion().setFromUnitVectors(
          new THREE.Vector3(0, 1, 0),
          dir.clone().normalize(),
        )
        return (
          <CylinderCollider
            key={`c-${seed}-${i}`}
            args={[length * 0.5, c.radius]}
            position={[mid.x, mid.y, mid.z]}
            rotation={new THREE.Euler().setFromQuaternion(q).toArray().slice(0, 3)}
          />
        )
      })}
    </RigidBody>
  )
}
