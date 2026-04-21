import { createNoise2D } from 'simplex-noise'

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

const TERRAIN_SEED = 1337
const rng = mulberry32(TERRAIN_SEED)
const noise2D = createNoise2D(rng)
const ridgeNoise2D = createNoise2D(mulberry32(TERRAIN_SEED + 17))

export const TERRAIN_CONFIG = {
  size: 64,
  amplitude: 2.2,
  baseFrequency: 0.055,
  octaves: 5,
  lacunarity: 2.05,
  persistence: 0.48,
  ridgeMix: 0.28,
  flattenPower: 1.15,
}

export function sampleTerrainHeight(x, z, config = TERRAIN_CONFIG) {
  let amplitude = 1
  let frequency = config.baseFrequency
  let sum = 0
  let normalization = 0

  for (let o = 0; o < config.octaves; o += 1) {
    sum += noise2D(x * frequency, z * frequency) * amplitude
    normalization += amplitude
    amplitude *= config.persistence
    frequency *= config.lacunarity
  }

  let value = sum / normalization

  const ridge = 1 - Math.abs(ridgeNoise2D(x * 0.07, z * 0.07))
  value = value * (1 - config.ridgeMix) + (ridge * 2 - 1) * config.ridgeMix

  const sign = Math.sign(value)
  value = sign * Math.pow(Math.abs(value), config.flattenPower)

  return value * config.amplitude
}

export function sampleTerrainNormal(x, z, eps = 0.35) {
  const hL = sampleTerrainHeight(x - eps, z)
  const hR = sampleTerrainHeight(x + eps, z)
  const hD = sampleTerrainHeight(x, z - eps)
  const hU = sampleTerrainHeight(x, z + eps)
  const nx = (hL - hR) / (2 * eps)
  const nz = (hD - hU) / (2 * eps)
  const len = Math.hypot(nx, 1, nz) || 1
  return [nx / len, 1 / len, nz / len]
}
