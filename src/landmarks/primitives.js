import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

function normalizeAttributes(geoms) {
  const keepAttrs = ['position', 'normal']
  const anyColor = geoms.some((g) => g.attributes.color)
  if (anyColor) keepAttrs.push('color')

  return geoms.map((g) => {
    const flat = g.index ? g.toNonIndexed() : g.clone()
    for (const key of Object.keys(flat.attributes)) {
      if (!keepAttrs.includes(key)) flat.deleteAttribute(key)
    }
    if (anyColor && !flat.attributes.color) {
      const count = flat.attributes.position.count
      const white = new Float32Array(count * 3).fill(1)
      flat.setAttribute('color', new THREE.BufferAttribute(white, 3))
    }
    if (!flat.attributes.normal) flat.computeVertexNormals()
    g.dispose()
    return flat
  })
}

export function safeMerge(geoms) {
  if (geoms.length === 0) return null
  const normalized = normalizeAttributes(geoms)
  const merged = mergeGeometries(normalized, false)
  normalized.forEach((g) => g.dispose())
  return merged
}

export function mulberry32(seed) {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function noisyBlob({ radius = 0.3, detail = 1, noise = 0.3, squash = 1, rng }) {
  const geom = new THREE.IcosahedronGeometry(radius, detail)
  const position = geom.attributes.position
  for (let i = 0; i < position.count; i += 1) {
    const x = position.getX(i)
    const y = position.getY(i)
    const z = position.getZ(i)
    const n = 1 + (rng() - 0.5) * noise
    position.setXYZ(i, x * n, y * n * squash, z * n)
  }
  geom.computeVertexNormals()
  return geom
}

export function jaggedDisc({ radius = 0.5, segments = 16, thickness = 0.02, edgeNoise = 0.2, rng }) {
  const positions = []
  const indices = []
  positions.push(0, thickness, 0)
  for (let i = 0; i < segments; i += 1) {
    const angle = (i / segments) * Math.PI * 2
    const r = radius * (1 + (rng() - 0.5) * edgeNoise)
    positions.push(Math.cos(angle) * r, thickness, Math.sin(angle) * r)
  }
  for (let i = 0; i < segments; i += 1) {
    indices.push(0, i + 1, ((i + 1) % segments) + 1)
  }
  const geom = new THREE.BufferGeometry()
  geom.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geom.setIndex(indices)
  geom.computeVertexNormals()
  return geom
}

export function bladeCluster({ count = 14, height = 0.35, spread = 0.18, rng }) {
  const geoms = []
  for (let i = 0; i < count; i += 1) {
    const g = new THREE.PlaneGeometry(0.04 + rng() * 0.02, height * (0.6 + rng() * 0.6), 1, 3)
    g.translate(0, g.parameters.height * 0.5, 0)
    const angle = rng() * Math.PI * 2
    const r = Math.sqrt(rng()) * spread
    const rotMat = new THREE.Matrix4().makeRotationY(rng() * Math.PI * 2)
    const lean = new THREE.Matrix4().makeRotationX((rng() - 0.5) * 0.35)
    const pos = new THREE.Matrix4().makeTranslation(Math.cos(angle) * r, 0, Math.sin(angle) * r)
    g.applyMatrix4(pos.multiply(lean).multiply(rotMat))
    geoms.push(g)
  }
  return safeMerge(geoms)
}

export function taperedCylinder({ radiusTop = 0.08, radiusBottom = 0.12, height = 0.4, radialSegments = 6 }) {
  const g = new THREE.CylinderGeometry(radiusTop, radiusBottom, height, radialSegments, 1)
  g.translate(0, height * 0.5, 0)
  return g
}

export function spikyCone({ radius = 0.1, height = 0.3, segments = 6 }) {
  const g = new THREE.ConeGeometry(radius, height, segments, 1, false)
  g.translate(0, height * 0.5, 0)
  return g
}

export function sphereEllipsoid({ radius = 0.1, scaleX = 1, scaleY = 1, scaleZ = 1, detail = 1 }) {
  const g = new THREE.IcosahedronGeometry(radius, detail)
  g.scale(scaleX, scaleY, scaleZ)
  g.computeVertexNormals()
  return g
}

export function stemWithBloom({ stemHeight = 0.35, stemRadius = 0.012, bloomRadius = 0.05, rng }) {
  const stem = new THREE.CylinderGeometry(stemRadius * 0.7, stemRadius, stemHeight, 5, 1)
  stem.translate(0, stemHeight * 0.5, 0)
  const bloom = new THREE.IcosahedronGeometry(bloomRadius, 0)
  bloom.scale(1, 0.6 + (rng?.() ?? 0.5) * 0.4, 1)
  bloom.translate(0, stemHeight, 0)
  return safeMerge([stem, bloom])
}

export function mushroomPrimitive({ stemHeight = 0.08, stemRadius = 0.018, capRadius = 0.05, rng }) {
  const stem = new THREE.CylinderGeometry(stemRadius * 0.8, stemRadius, stemHeight, 6, 1)
  stem.translate(0, stemHeight * 0.5, 0)
  const cap = new THREE.SphereGeometry(capRadius, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.55)
  cap.scale(1, 0.7 + (rng?.() ?? 0.5) * 0.3, 1)
  cap.translate(0, stemHeight, 0)
  return safeMerge([stem, cap])
}

export function frondPlane({ height = 0.35, width = 0.12, segmentsY = 6 }) {
  const g = new THREE.PlaneGeometry(width, height, 1, segmentsY)
  g.translate(0, height * 0.5, 0)
  const pos = g.attributes.position
  for (let i = 0; i < pos.count; i += 1) {
    const y = pos.getY(i)
    const taper = 1 - (y / height) * 0.7
    pos.setX(i, pos.getX(i) * taper)
  }
  g.computeVertexNormals()
  return g
}

export function scatterPieces(count, radius, buildOne, rng) {
  const geoms = []
  for (let i = 0; i < count; i += 1) {
    const g = buildOne(rng, i)
    const angle = rng() * Math.PI * 2
    const r = Math.sqrt(rng()) * radius
    const yaw = rng() * Math.PI * 2
    const scale = 0.7 + rng() * 0.6
    const m = new THREE.Matrix4()
      .makeTranslation(Math.cos(angle) * r, 0, Math.sin(angle) * r)
      .multiply(new THREE.Matrix4().makeRotationY(yaw))
      .multiply(new THREE.Matrix4().makeScale(scale, scale, scale))
    g.applyMatrix4(m)
    geoms.push(g)
  }
  return safeMerge(geoms)
}
