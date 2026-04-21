import * as THREE from 'three'
import {
  bladeCluster,
  frondPlane,
  jaggedDisc,
  mushroomPrimitive,
  noisyBlob,
  safeMerge,
  scatterPieces,
  sphereEllipsoid,
  spikyCone,
  stemWithBloom,
  taperedCylinder,
} from './primitives'

const MAT = (opts) => ({
  color: '#888888',
  roughness: 0.85,
  metalness: 0.02,
  ...opts,
})

export const LANDMARK_REGISTRY = [
  {
    id: 'grass_tuft',
    family: 'patch',
    weight: 20,
    slopeRange: [0, 0.35],
    scale: [0.8, 1.2],
    material: MAT({ color: '#6b8f3f', roughness: 0.92, side: THREE.DoubleSide }),
    build: (rng) => bladeCluster({ count: 14, height: 0.42, spread: 0.22, rng }),
  },
  {
    id: 'moss_patch',
    family: 'patch',
    weight: 12,
    slopeRange: [0, 0.55],
    scale: [0.9, 1.5],
    material: MAT({ color: '#3e5d2a', roughness: 0.98 }),
    build: (rng) => jaggedDisc({ radius: 0.45, segments: 14, edgeNoise: 0.35, rng }),
  },
  {
    id: 'dirt_patch',
    family: 'patch',
    weight: 8,
    slopeRange: [0, 0.6],
    scale: [0.8, 1.4],
    material: MAT({ color: '#5b4228', roughness: 0.96 }),
    build: (rng) => jaggedDisc({ radius: 0.5, segments: 18, edgeNoise: 0.22, rng }),
  },
  {
    id: 'sand_patch',
    family: 'patch',
    weight: 5,
    slopeRange: [0, 0.25],
    scale: [0.9, 1.3],
    material: MAT({ color: '#d4b885', roughness: 0.95 }),
    build: (rng) => jaggedDisc({ radius: 0.55, segments: 20, edgeNoise: 0.18, rng }),
  },
  {
    id: 'mud_puddle',
    family: 'patch',
    weight: 4,
    slopeRange: [0, 0.15],
    scale: [0.7, 1.1],
    material: MAT({ color: '#2b2118', roughness: 0.4, metalness: 0.15 }),
    build: (rng) => jaggedDisc({ radius: 0.4, segments: 22, edgeNoise: 0.12, rng }),
  },
  {
    id: 'gravel_patch',
    family: 'patch',
    weight: 7,
    slopeRange: [0, 0.5],
    scale: [0.8, 1.3],
    material: MAT({ color: '#7e7565', roughness: 0.88 }),
    build: (rng) =>
      scatterPieces(
        14,
        0.35,
        (r) => noisyBlob({ radius: 0.04 + r() * 0.04, detail: 0, noise: 0.4, squash: 0.6, rng: r }),
        rng,
      ),
  },
  {
    id: 'fallen_leaves',
    family: 'patch',
    weight: 6,
    slopeRange: [0, 0.4],
    scale: [0.8, 1.2],
    material: MAT({ color: '#aa6a2c', roughness: 0.9 }),
    build: (rng) =>
      scatterPieces(
        12,
        0.35,
        () => {
          const g = new THREE.PlaneGeometry(0.08, 0.14, 1, 1)
          g.rotateX(-Math.PI * 0.5)
          return g
        },
        rng,
      ),
  },
  {
    id: 'pine_needles',
    family: 'patch',
    weight: 4,
    slopeRange: [0, 0.45],
    scale: [0.7, 1.1],
    material: MAT({ color: '#3b3422', roughness: 0.94 }),
    build: (rng) => jaggedDisc({ radius: 0.3, segments: 16, edgeNoise: 0.3, rng }),
  },
  {
    id: 'flower_patch',
    family: 'patch',
    weight: 6,
    slopeRange: [0, 0.3],
    scale: [0.9, 1.25],
    material: MAT({ color: '#e7c8dd', roughness: 0.6 }),
    build: (rng) =>
      scatterPieces(
        6,
        0.22,
        (r) => stemWithBloom({
          stemHeight: 0.18 + r() * 0.12,
          bloomRadius: 0.04 + r() * 0.025,
          rng: r,
        }),
        rng,
      ),
  },
  {
    id: 'clover_patch',
    family: 'patch',
    weight: 5,
    slopeRange: [0, 0.3],
    scale: [0.9, 1.2],
    material: MAT({ color: '#4f7f32', roughness: 0.88 }),
    build: (rng) =>
      scatterPieces(
        8,
        0.28,
        (r) => sphereEllipsoid({ radius: 0.045, scaleX: 1, scaleY: 0.35, scaleZ: 1, detail: 0 }),
        rng,
      ),
  },

  {
    id: 'pebble',
    family: 'rock',
    weight: 15,
    slopeRange: [0, 0.8],
    scale: [0.8, 1.4],
    material: MAT({ color: '#7a7264', roughness: 0.85 }),
    build: (rng) => noisyBlob({ radius: 0.07 + rng() * 0.03, detail: 0, noise: 0.45, squash: 0.6, rng }),
  },
  {
    id: 'stone',
    family: 'rock',
    weight: 10,
    slopeRange: [0, 0.85],
    scale: [0.9, 1.5],
    material: MAT({ color: '#6d6458', roughness: 0.82 }),
    build: (rng) => noisyBlob({ radius: 0.22 + rng() * 0.06, detail: 1, noise: 0.35, squash: 0.7, rng }),
  },
  {
    id: 'boulder',
    family: 'rock',
    weight: 4,
    slopeRange: [0.1, 0.9],
    scale: [0.9, 1.6],
    material: MAT({ color: '#5d574b', roughness: 0.8 }),
    build: (rng) => noisyBlob({ radius: 0.62 + rng() * 0.25, detail: 2, noise: 0.3, squash: 0.75, rng }),
  },
  {
    id: 'flat_slab',
    family: 'rock',
    weight: 5,
    slopeRange: [0, 0.4],
    scale: [0.9, 1.4],
    material: MAT({ color: '#747065', roughness: 0.78 }),
    build: (rng) => noisyBlob({ radius: 0.45, detail: 1, noise: 0.22, squash: 0.25, rng }),
  },
  {
    id: 'stone_cairn',
    family: 'rock',
    weight: 2,
    slopeRange: [0, 0.3],
    scale: [1, 1.3],
    material: MAT({ color: '#6a6257', roughness: 0.82 }),
    build: (rng) => {
      const pieces = []
      let y = 0
      for (let i = 0; i < 3; i += 1) {
        const r = 0.18 - i * 0.04
        const g = noisyBlob({ radius: r, detail: 1, noise: 0.3, squash: 0.55, rng })
        g.translate((rng() - 0.5) * 0.05, y + r * 0.55, (rng() - 0.5) * 0.05)
        pieces.push(g)
        y += r * 1.1
      }
      return safeMerge(pieces)
    },
  },
  {
    id: 'mossy_boulder',
    family: 'rock',
    weight: 3,
    slopeRange: [0.1, 0.7],
    scale: [0.9, 1.5],
    material: MAT({ color: '#45502b', roughness: 0.85, vertexColors: true }),
    build: (rng) => {
      const g = noisyBlob({ radius: 0.55 + rng() * 0.2, detail: 2, noise: 0.28, squash: 0.75, rng })
      const pos = g.attributes.position
      const colors = new Float32Array(pos.count * 3)
      const rockColor = new THREE.Color('#5a5245')
      const mossColor = new THREE.Color('#4b6f2c')
      for (let i = 0; i < pos.count; i += 1) {
        const y = pos.getY(i)
        const topness = THREE.MathUtils.smoothstep(y, 0, 0.4)
        const c = rockColor.clone().lerp(mossColor, topness)
        colors[i * 3 + 0] = c.r
        colors[i * 3 + 1] = c.g
        colors[i * 3 + 2] = c.b
      }
      g.setAttribute('color', new THREE.BufferAttribute(colors, 3))
      return g
    },
  },
  {
    id: 'cracked_rock',
    family: 'rock',
    weight: 4,
    slopeRange: [0.1, 0.8],
    scale: [0.9, 1.4],
    material: MAT({ color: '#3d372f', roughness: 0.92 }),
    build: (rng) => noisyBlob({ radius: 0.3 + rng() * 0.08, detail: 1, noise: 0.5, squash: 0.65, rng }),
  },
  {
    id: 'quartz_cluster',
    family: 'rock',
    weight: 2,
    slopeRange: [0.2, 0.9],
    scale: [0.8, 1.2],
    material: MAT({ color: '#d9dce2', roughness: 0.25, metalness: 0.08 }),
    build: (rng) => {
      const spikes = []
      const baseCount = 4 + Math.floor(rng() * 3)
      for (let i = 0; i < baseCount; i += 1) {
        const h = 0.12 + rng() * 0.14
        const r = 0.03 + rng() * 0.02
        const s = spikyCone({ radius: r, height: h, segments: 5 })
        const tilt = new THREE.Matrix4().makeRotationZ((rng() - 0.5) * 0.5)
        const yaw = new THREE.Matrix4().makeRotationY(rng() * Math.PI * 2)
        const pos = new THREE.Matrix4().makeTranslation(
          (rng() - 0.5) * 0.08,
          0,
          (rng() - 0.5) * 0.08,
        )
        s.applyMatrix4(pos.multiply(yaw).multiply(tilt))
        spikes.push(s)
      }
      return safeMerge(spikes)
    },
  },
  {
    id: 'river_stone',
    family: 'rock',
    weight: 6,
    slopeRange: [0, 0.35],
    scale: [0.9, 1.4],
    material: MAT({ color: '#8a847a', roughness: 0.45 }),
    build: (rng) => sphereEllipsoid({
      radius: 0.12 + rng() * 0.05,
      scaleX: 1.4, scaleY: 0.5, scaleZ: 1,
      detail: 1,
    }),
  },
  {
    id: 'rubble_pile',
    family: 'rock',
    weight: 3,
    slopeRange: [0.1, 0.9],
    scale: [0.9, 1.3],
    material: MAT({ color: '#615a4f', roughness: 0.85 }),
    build: (rng) =>
      scatterPieces(
        6,
        0.25,
        (r) => noisyBlob({ radius: 0.08 + r() * 0.07, detail: 1, noise: 0.45, squash: 0.6, rng: r }),
        rng,
      ),
  },

  {
    id: 'fallen_log',
    family: 'nature',
    weight: 2,
    slopeRange: [0, 0.4],
    scale: [0.9, 1.3],
    material: MAT({ color: '#5e4327', roughness: 0.92 }),
    build: (rng) => {
      const g = taperedCylinder({
        radiusTop: 0.14 + rng() * 0.03,
        radiusBottom: 0.18 + rng() * 0.03,
        height: 1.6 + rng() * 0.8,
        radialSegments: 10,
      })
      g.rotateZ(Math.PI * 0.5)
      return g
    },
  },
  {
    id: 'tree_stump',
    family: 'nature',
    weight: 2,
    slopeRange: [0, 0.4],
    scale: [0.9, 1.2],
    material: MAT({ color: '#7a5a3a', roughness: 0.9 }),
    build: (rng) =>
      taperedCylinder({
        radiusTop: 0.22 + rng() * 0.05,
        radiusBottom: 0.3 + rng() * 0.05,
        height: 0.28 + rng() * 0.12,
        radialSegments: 10,
      }),
  },
  {
    id: 'mushroom_cluster',
    family: 'nature',
    weight: 5,
    slopeRange: [0, 0.5],
    scale: [0.9, 1.3],
    material: MAT({ color: '#c0563c', roughness: 0.7 }),
    build: (rng) =>
      scatterPieces(
        4 + Math.floor(rng() * 3),
        0.18,
        (r) => mushroomPrimitive({
          stemHeight: 0.07 + r() * 0.05,
          capRadius: 0.05 + r() * 0.03,
          rng: r,
        }),
        rng,
      ),
  },
  {
    id: 'fern',
    family: 'nature',
    weight: 4,
    slopeRange: [0, 0.4],
    scale: [0.9, 1.3],
    material: MAT({ color: '#3e6f2c', roughness: 0.85, side: THREE.DoubleSide }),
    build: (rng) => {
      const fronds = []
      const count = 3 + Math.floor(rng() * 3)
      for (let i = 0; i < count; i += 1) {
        const f = frondPlane({ height: 0.35 + rng() * 0.15, width: 0.14 + rng() * 0.05 })
        const yaw = new THREE.Matrix4().makeRotationY((i / count) * Math.PI * 2 + rng() * 0.5)
        const lean = new THREE.Matrix4().makeRotationX(-0.8 - rng() * 0.3)
        f.applyMatrix4(yaw.multiply(lean))
        fronds.push(f)
      }
      return safeMerge(fronds)
    },
  },
  {
    id: 'dead_branches',
    family: 'nature',
    weight: 5,
    slopeRange: [0, 0.6],
    scale: [0.9, 1.3],
    material: MAT({ color: '#554537', roughness: 0.95 }),
    build: (rng) =>
      scatterPieces(
        4 + Math.floor(rng() * 2),
        0.25,
        (r) => {
          const g = taperedCylinder({
            radiusTop: 0.008,
            radiusBottom: 0.014,
            height: 0.25 + r() * 0.2,
            radialSegments: 5,
          })
          g.rotateZ(Math.PI * 0.5)
          g.rotateY((r() - 0.5) * 1.2)
          return g
        },
        rng,
      ),
  },
  {
    id: 'wildflower',
    family: 'nature',
    weight: 6,
    slopeRange: [0, 0.35],
    scale: [0.9, 1.3],
    material: MAT({ color: '#f7c94b', roughness: 0.55 }),
    build: (rng) => stemWithBloom({
      stemHeight: 0.45 + rng() * 0.15,
      bloomRadius: 0.06 + rng() * 0.02,
      rng,
    }),
  },
  {
    id: 'bush',
    family: 'nature',
    weight: 4,
    slopeRange: [0, 0.45],
    scale: [1, 1.5],
    material: MAT({ color: '#47682f', roughness: 0.85 }),
    build: (rng) => {
      const balls = []
      const count = 4 + Math.floor(rng() * 3)
      for (let i = 0; i < count; i += 1) {
        const b = noisyBlob({ radius: 0.15 + rng() * 0.08, detail: 1, noise: 0.3, squash: 0.85, rng })
        b.translate((rng() - 0.5) * 0.2, 0.1 + rng() * 0.2, (rng() - 0.5) * 0.2)
        balls.push(b)
      }
      return safeMerge(balls)
    },
  },
  {
    id: 'thistle',
    family: 'nature',
    weight: 2,
    slopeRange: [0, 0.4],
    scale: [0.9, 1.2],
    material: MAT({ color: '#7a548c', roughness: 0.7 }),
    build: (rng) => {
      const stem = taperedCylinder({
        radiusTop: 0.012,
        radiusBottom: 0.02,
        height: 0.45,
        radialSegments: 6,
      })
      const head = spikyCone({ radius: 0.06, height: 0.12, segments: 8 })
      head.translate(0, 0.45, 0)
      return safeMerge([stem, head])
    },
  },
  {
    id: 'reed_clump',
    family: 'nature',
    weight: 3,
    slopeRange: [0, 0.25],
    scale: [0.9, 1.3],
    material: MAT({ color: '#a3a35a', roughness: 0.9, side: THREE.DoubleSide }),
    build: (rng) => bladeCluster({ count: 10, height: 0.9, spread: 0.1, rng }),
  },
  {
    id: 'bone',
    family: 'nature',
    weight: 1,
    slopeRange: [0, 0.5],
    scale: [0.9, 1.2],
    material: MAT({ color: '#e6e0cf', roughness: 0.6 }),
    build: (rng) => {
      const shaft = sphereEllipsoid({ radius: 0.04, scaleX: 4, scaleY: 0.6, scaleZ: 0.6, detail: 1 })
      const endA = sphereEllipsoid({ radius: 0.05, scaleX: 1, scaleY: 0.8, scaleZ: 1, detail: 1 })
      endA.translate(0.16, 0, 0)
      const endB = sphereEllipsoid({ radius: 0.05, scaleX: 1, scaleY: 0.8, scaleZ: 1, detail: 1 })
      endB.translate(-0.16, 0, 0)
      return safeMerge([shaft, endA, endB])
    },
  },
]

export const REGISTRY_BY_ID = Object.fromEntries(LANDMARK_REGISTRY.map((l) => [l.id, l]))
