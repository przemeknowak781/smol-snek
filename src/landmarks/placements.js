import { mulberry32 } from './primitives'
import { LANDMARK_REGISTRY, REGISTRY_BY_ID } from './registry'
import { sampleTerrainHeight, sampleTerrainNormal } from '../utils/terrainNoise'
import { FOREST_TREE_XZ } from '../components/Flora/Forest'

const DEFAULT_ARGS = {
  seed: 4242,
  count: 780,
  radius: 24,
  treePositions: FOREST_TREE_XZ,
  treeRadius: 1.4,
}

const FAMILY_EXCLUSION = {
  patch: 0.55,
  rock: 0.4,
  nature: 0.28,
}

let cache = null

function slopeAt(x, z) {
  return 1 - sampleTerrainNormal(x, z)[1]
}

function computePlacements(args) {
  const { seed, count, radius, treePositions, treeRadius } = args
  const rng = mulberry32(seed)
  const totalWeight = LANDMARK_REGISTRY.reduce((a, t) => a + t.weight, 0)
  const placements = []

  let placed = 0
  let guard = 0
  while (placed < count && guard < count * 6) {
    guard += 1
    const angle = rng() * Math.PI * 2
    const r = Math.sqrt(rng()) * radius
    const x = Math.cos(angle) * r
    const z = Math.sin(angle) * r

    let tooClose = false
    for (let i = 0; i < treePositions.length; i += 1) {
      const tp = treePositions[i]
      const dx = tp[0] - x
      const dz = tp[1] - z
      if (dx * dx + dz * dz < treeRadius * treeRadius) {
        tooClose = true
        break
      }
    }
    if (tooClose) continue

    const slope = slopeAt(x, z)
    const roll = rng() * totalWeight
    let acc = 0
    let chosen = null
    for (let i = 0; i < LANDMARK_REGISTRY.length; i += 1) {
      acc += LANDMARK_REGISTRY[i].weight
      if (roll <= acc) {
        chosen = LANDMARK_REGISTRY[i]
        break
      }
    }
    if (!chosen) continue
    if (slope < chosen.slopeRange[0] || slope > chosen.slopeRange[1]) continue

    const y = sampleTerrainHeight(x, z)
    const yaw = rng() * Math.PI * 2
    const [sMin, sMax] = chosen.scale
    const scale = sMin + rng() * (sMax - sMin)

    placements.push({
      x, y, z, yaw, scale,
      typeId: chosen.id,
      family: chosen.family,
      exclusion: (FAMILY_EXCLUSION[chosen.family] || 0.3) * scale,
      instanceSeed: Math.floor(rng() * 1e9),
    })
    placed += 1
  }

  return placements
}

export function getLandmarkPlacements(partialArgs = {}) {
  const args = { ...DEFAULT_ARGS, ...partialArgs }
  const key = `${args.seed}|${args.count}|${args.radius}|${args.treePositions.length}|${args.treeRadius}`
  if (cache && cache.key === key) return cache.data
  const data = computePlacements(args)
  cache = { key, data }
  return data
}

export function buildPlacementLookup(placements, cellSize = 2) {
  const cells = new Map()
  for (const p of placements) {
    const cx = Math.floor(p.x / cellSize)
    const cz = Math.floor(p.z / cellSize)
    const key = `${cx}|${cz}`
    let bucket = cells.get(key)
    if (!bucket) {
      bucket = []
      cells.set(key, bucket)
    }
    bucket.push(p)
  }

  return {
    isBlocked(x, z) {
      const cx = Math.floor(x / cellSize)
      const cz = Math.floor(z / cellSize)
      for (let dz = -1; dz <= 1; dz += 1) {
        for (let dx = -1; dx <= 1; dx += 1) {
          const bucket = cells.get(`${cx + dx}|${cz + dz}`)
          if (!bucket) continue
          for (let i = 0; i < bucket.length; i += 1) {
            const p = bucket[i]
            const ddx = p.x - x
            const ddz = p.z - z
            if (ddx * ddx + ddz * ddz < p.exclusion * p.exclusion) return true
          }
        }
      }
      return false
    },
  }
}
