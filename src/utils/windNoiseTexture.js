import * as THREE from 'three'
import { createNoise2D } from 'simplex-noise'

let cached = null

export function getWindNoiseTexture() {
  if (cached) return cached

  const size = 128
  const noise = createNoise2D()
  const data = new Uint8Array(size * size * 4)

  const sampleTileable = (u, v, freq) => {
    const twoPi = Math.PI * 2
    const x = Math.cos(u * twoPi) / twoPi
    const y = Math.sin(u * twoPi) / twoPi
    const z = Math.cos(v * twoPi) / twoPi
    const w = Math.sin(v * twoPi) / twoPi
    return noise(x * freq + z * freq * 1.7, y * freq + w * freq * 1.7)
  }

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const u = x / size
      const v = y / size
      let fbm = 0
      let amp = 1
      let freq = 1.5
      let norm = 0
      for (let o = 0; o < 4; o += 1) {
        fbm += sampleTileable(u, v, freq) * amp
        norm += amp
        amp *= 0.55
        freq *= 2
      }
      const n = (fbm / norm) * 0.5 + 0.5

      const angle = n * Math.PI * 2
      const dx = Math.cos(angle) * 0.5 + 0.5
      const dy = Math.sin(angle) * 0.5 + 0.5

      const idx = (y * size + x) * 4
      data[idx + 0] = Math.floor(dx * 255)
      data[idx + 1] = Math.floor(dy * 255)
      data[idx + 2] = Math.floor(n * 255)
      data[idx + 3] = 255
    }
  }

  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat)
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.magFilter = THREE.LinearFilter
  tex.minFilter = THREE.LinearFilter
  tex.needsUpdate = true
  cached = tex
  return tex
}
