import * as THREE from 'three'
import { sampleTerrainHeight } from '../utils/terrainNoise'

const GRAVITY = -14
const GROUND_SPRING = 16
const GROUND_DAMPING = 6
const DRAG = 0.78
const CONSTRAINT_ITERATIONS = 3
const BEND_STIFFNESS = 0.08
const MIN_BEND_DOT = -0.45
const SELF_COLLIDE_STIFFNESS = 0.85

export class SnakeSpine {
  constructor({ segments = 18, spacing = 0.22, origin = new THREE.Vector3() }) {
    this.segments = segments
    this.spacing = spacing
    this.nodes = []
    this.tmpVec = new THREE.Vector3()

    for (let i = 0; i < segments; i += 1) {
      const p = origin.clone()
      p.x -= i * spacing
      this.nodes.push({
        position: p.clone(),
        previous: p.clone(),
        terrainY: p.y,
        lastSlitherOffset: 0,
      })
    }
  }

  get head() {
    return this.nodes[0]
  }

  setHead(position) {
    this.nodes[0].position.copy(position)
    this.nodes[0].previous.copy(position)
  }

  step(delta, substeps = 2) {
    const h = delta / substeps
    for (let s = 0; s < substeps; s += 1) {
      this.verletIntegrate(h)
      for (let k = 0; k < CONSTRAINT_ITERATIONS; k += 1) {
        this.satisfyDistance()
        this.satisfyBending()
      }
      this.trackGround(h)
    }
  }

  satisfyBending() {
    for (let i = 1; i < this.nodes.length - 1; i += 1) {
      const prev = this.nodes[i - 1].position
      const mid = this.nodes[i].position
      const next = this.nodes[i + 1].position

      const ax = mid.x - prev.x
      const ay = mid.y - prev.y
      const az = mid.z - prev.z
      const bx = next.x - mid.x
      const by = next.y - mid.y
      const bz = next.z - mid.z

      const la = Math.hypot(ax, ay, az) || 1
      const lb = Math.hypot(bx, by, bz) || 1
      const dot = (ax * bx + ay * by + az * bz) / (la * lb)

      const targetMidX = (prev.x + next.x) * 0.5
      const targetMidY = (prev.y + next.y) * 0.5
      const targetMidZ = (prev.z + next.z) * 0.5

      const stiffness = dot < MIN_BEND_DOT ? SELF_COLLIDE_STIFFNESS : BEND_STIFFNESS
      mid.x += (targetMidX - mid.x) * stiffness
      mid.y += (targetMidY - mid.y) * stiffness * 0.35
      mid.z += (targetMidZ - mid.z) * stiffness
    }
  }

  verletIntegrate(h) {
    for (let i = 1; i < this.nodes.length; i += 1) {
      const n = this.nodes[i]
      const vx = (n.position.x - n.previous.x) * DRAG
      const vy = (n.position.y - n.previous.y) * DRAG
      const vz = (n.position.z - n.previous.z) * DRAG
      n.previous.copy(n.position)
      n.position.x += vx
      n.position.y += vy + GRAVITY * h * h
      n.position.z += vz
    }
  }

  satisfyDistance() {
    for (let i = 0; i < this.nodes.length - 1; i += 1) {
      const a = this.nodes[i]
      const b = this.nodes[i + 1]
      const dx = b.position.x - a.position.x
      const dy = b.position.y - a.position.y
      const dz = b.position.z - a.position.z
      const dist = Math.hypot(dx, dy, dz) || 1
      const diff = (dist - this.spacing) / dist
      const ax = dx * 0.5 * diff
      const ay = dy * 0.5 * diff
      const az = dz * 0.5 * diff
      if (i > 0) {
        a.position.x += ax
        a.position.y += ay
        a.position.z += az
      } else {
        b.position.x -= ax * 2
        b.position.y -= ay * 2
        b.position.z -= az * 2
        continue
      }
      b.position.x -= ax
      b.position.y -= ay
      b.position.z -= az
    }
  }

  trackGround(h) {
    for (let i = 1; i < this.nodes.length; i += 1) {
      const n = this.nodes[i]
      const targetY = sampleTerrainHeight(n.position.x, n.position.z) + 0.12
      n.terrainY = targetY
      const offset = targetY - n.position.y
      const vy = n.position.y - n.previous.y
      const force = offset * GROUND_SPRING - vy * GROUND_DAMPING
      n.position.y += force * h * h
      if (n.position.y < targetY - 0.02) n.position.y = targetY - 0.02
    }
  }

  applySlither({ amplitude, wavelength, phase, forward }) {
    if (amplitude < 0.001) return

    const right = this.tmpVec
      .set(-forward.z, 0, forward.x)
      .normalize()

    const k = (Math.PI * 2) / wavelength

    for (let i = 1; i < this.nodes.length; i += 1) {
      const n = this.nodes[i]
      const s = i * this.spacing
      const currentOffset = Math.sin(s * k - phase) * amplitude
      const rampIn = Math.min(1, i / 2.5)
      const rampOut = Math.min(1, (this.nodes.length - i) / 2.5)
      const damp = rampIn * rampOut
      const delta = (currentOffset - n.lastSlitherOffset) * damp
      n.position.x += right.x * delta
      n.position.z += right.z * delta
      n.lastSlitherOffset = currentOffset
    }
  }

  getSplinePoints(target = []) {
    if (target.length !== this.nodes.length) {
      target.length = 0
      for (let i = 0; i < this.nodes.length; i += 1) target.push(new THREE.Vector3())
    }
    for (let i = 0; i < this.nodes.length; i += 1) {
      target[i].copy(this.nodes[i].position)
    }
    return target
  }
}
