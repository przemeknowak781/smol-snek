import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { RigidBody, BallCollider } from '@react-three/rapier'
import { SnakeSpine } from './snakeSpine'
import { patchSnakeSkinShader } from './snakeShader'
import { sampleTerrainHeight } from '../utils/terrainNoise'
import {
  playerPositionUniform,
  playerRadiusUniform,
  usePlayerStore,
} from '../store/usePlayerStore'
import {
  approachYaw,
  readCameraRelativeInput,
  updateFollowCamera,
  updateHeadAndEyes,
  updateTubeGeometry,
  yawToVec,
} from './snakeController'

const TUBULAR = 48
const RADIAL = 10

const CAMERA_CONFIG = {
  back: 5.5,
  up: 5.2,
  targetUp: 0.3,
  response: 0.01,
  minAboveGround: 1.2,
}

const FACING_RESPONSE = 0.00005
const MAX_DELTA = 1 / 15

function buildWormHeadGeometry() {
  const g = new THREE.IcosahedronGeometry(1, 4)
  g.scale(0.92, 0.7, 1.35)

  const pos = g.attributes.position
  for (let i = 0; i < pos.count; i += 1) {
    let x = pos.getX(i)
    let y = pos.getY(i)
    const z = pos.getZ(i)

    const tSnout = THREE.MathUtils.smoothstep(-z, 0.3, 1.3)
    const taper = 1 - tSnout * 0.42
    x *= taper
    y *= taper

    if (tSnout > 0.25) y += (tSnout - 0.25) * 0.11
    if (y < 0 && tSnout > 0.3) y *= 0.82

    const eyeBulge =
      Math.exp(-Math.pow((z + 0.35) * 2.4, 2)) *
      Math.exp(-Math.pow(y * 2.2, 2)) * 0.14
    x += (x > 0 ? 1 : -1) * eyeBulge

    const backSoften = THREE.MathUtils.smoothstep(z, 0.9, 1.35)
    x *= 1 - backSoften * 0.18
    y *= 1 - backSoften * 0.12

    pos.setXYZ(i, x, y, z)
  }
  g.computeVertexNormals()
  return g
}

function radiusProfile(t, radii) {
  if (t < 0.18) {
    const k = t / 0.18
    return THREE.MathUtils.lerp(radii.snout, radii.peak, k * k)
  }
  if (t < 0.55) return radii.peak
  const k = (t - 0.55) / 0.45
  return THREE.MathUtils.lerp(radii.peak, radii.tail, k * k)
}

function useSkinMaterial(colors) {
  return useMemo(() => {
    const uniforms = {
      uTopColor: { value: new THREE.Color(colors.top) },
      uBellyColor: { value: new THREE.Color(colors.belly) },
      uAccentColor: { value: new THREE.Color(colors.accent) },
      uScaleTile: { value: new THREE.Vector2(80, 12) },
      uRimPower: { value: 2.4 },
    }
    const mat = new THREE.MeshStandardMaterial({
      color: '#ffffff',
      roughness: 0.32,
      metalness: 0.55,
      envMapIntensity: 1.4,
    })
    mat.onBeforeCompile = (shader) => {
      patchSnakeSkinShader(shader, uniforms)
      mat.userData.shader = shader
    }
    mat.customProgramCacheKey = () => 'snake-skin-v1'
    mat.userData.uniforms = uniforms
    return mat
  }, [colors.top, colors.belly, colors.accent])
}

function useKeyboard() {
  const keys = useRef({ w: false, a: false, s: false, d: false, shift: false })
  useEffect(() => {
    const set = (value) => (e) => {
      const k = e.key.toLowerCase()
      if (k === 'w' || k === 'arrowup') keys.current.w = value
      else if (k === 's' || k === 'arrowdown') keys.current.s = value
      else if (k === 'a' || k === 'arrowleft') keys.current.a = value
      else if (k === 'd' || k === 'arrowright') keys.current.d = value
      else if (k === 'shift') keys.current.shift = value
    }
    const down = set(true)
    const up = set(false)
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
    }
  }, [])
  return keys
}

export default function SnakeBody({
  segments = 24,
  spacing = 0.34,
  radii = { snout: 0.28, peak: 0.44, tail: 0.08 },
  slither = { wavelength: 3.2, amplitude: 0.28, frequency: 3.0 },
  colors = { top: '#1ca85b', belly: '#dff1d3', accent: '#3fd982' },
  speed = { walk: 4.2, sprint: 7.0 },
  startPosition = [0, 3, 0],
}) {
  const { camera } = useThree()
  const keys = useKeyboard()

  const headRef = useRef(null)
  const meshRef = useRef(null)
  const headMeshRef = useRef(null)
  const leftEyeRef = useRef(null)
  const rightEyeRef = useRef(null)
  const leftPupilRef = useRef(null)
  const rightPupilRef = useRef(null)

  const headingRef = useRef(new THREE.Vector3(0, 0, 1))
  const facingYawRef = useRef(0)
  const phaseRef = useRef(0)
  const cameraStateRef = useRef({ initialized: false })

  const spine = useMemo(
    () => new SnakeSpine({
      segments,
      spacing,
      origin: new THREE.Vector3(...startPosition),
    }),
    [segments, spacing, startPosition[0], startPosition[1], startPosition[2]],
  )

  const curvePoints = useMemo(
    () => Array.from({ length: segments }, () => new THREE.Vector3()),
    [segments],
  )
  const curve = useMemo(
    () => new THREE.CatmullRomCurve3(curvePoints, false, 'catmullrom', 0.5),
    [curvePoints],
  )
  const geometry = useMemo(
    () => new THREE.TubeGeometry(curve, TUBULAR, radii.peak, RADIAL, false),
    [curve, radii.peak],
  )
  const material = useSkinMaterial(colors)

  const headGeometry = useMemo(() => buildWormHeadGeometry(), [])
  const eyeWhiteGeometry = useMemo(() => new THREE.SphereGeometry(1, 14, 12), [])
  const eyePupilGeometry = useMemo(() => new THREE.SphereGeometry(1, 12, 10), [])
  const eyeWhiteMaterial = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.35 }),
    [],
  )
  const eyePupilMaterial = useMemo(
    () => new THREE.MeshStandardMaterial({ color: '#1b1f24', roughness: 0.25 }),
    [],
  )
  const eyeRefs = useMemo(
    () => ({
      leftEye: null,
      rightEye: null,
      leftPupil: null,
      rightPupil: null,
      leftCheek: null,
      rightCheek: null,
    }),
    [],
  )

  useFrame((state, rawDelta) => {
    const body = headRef.current
    if (!body) return

    const delta = Math.min(rawDelta, MAX_DELTA)
    const k = keys.current

    const { wish, hasInput } = readCameraRelativeInput(camera, k, facingYawRef.current)
    const targetSpeed = hasInput ? (k.shift ? speed.sprint : speed.walk) : 0

    if (hasInput) {
      const wishYaw = Math.atan2(wish.x, wish.z)
      facingYawRef.current = approachYaw(facingYawRef.current, wishYaw, FACING_RESPONSE, delta)
    }
    const facingVec = yawToVec(facingYawRef.current)
    headingRef.current.copy(facingVec)

    const currentPos = body.translation()
    const terrainY = sampleTerrainHeight(currentPos.x, currentPos.z) + radii.peak + 0.05
    body.setLinvel(
      {
        x: hasInput ? wish.x * targetSpeed : 0,
        y: (terrainY - currentPos.y) * 10,
        z: hasInput ? wish.z * targetSpeed : 0,
      },
      true,
    )

    const headPos = new THREE.Vector3(currentPos.x, currentPos.y, currentPos.z)
    spine.setHead(headPos)

    const speedNormalized = targetSpeed / speed.sprint
    const amp = slither.amplitude * THREE.MathUtils.clamp(0.35 + speedNormalized * 0.9, 0.35, 1.25)
    phaseRef.current += delta * slither.frequency * (0.5 + speedNormalized * 1.2)

    spine.step(delta)
    spine.applySlither({
      amplitude: amp,
      wavelength: slither.wavelength,
      phase: phaseRef.current,
      forward: facingVec,
    })

    updateTubeGeometry({
      geometry,
      curve,
      curvePoints,
      spine,
      radii,
      radiusProfile,
      tubular: TUBULAR,
      radial: RADIAL,
    })

    eyeRefs.leftEye = leftEyeRef.current
    eyeRefs.rightEye = rightEyeRef.current
    eyeRefs.leftPupil = leftPupilRef.current
    eyeRefs.rightPupil = rightPupilRef.current
    updateHeadAndEyes({ headMesh: headMeshRef.current, spine, radii, eyeRefs })

    playerPositionUniform.value.copy(headPos)
    playerRadiusUniform.value = Math.max(1.5, segments * spacing * 0.55)
    usePlayerStore.getState().position.copy(headPos)

    const shader = material.userData.shader
    if (shader?.uniforms?.uTime) shader.uniforms.uTime.value = state.clock.elapsedTime

    const cameraTarget = headPos.clone().add(new THREE.Vector3(0, CAMERA_CONFIG.targetUp, 0))
    updateFollowCamera({
      camera,
      cameraTarget,
      facingVec,
      config: CAMERA_CONFIG,
      state: cameraStateRef.current,
      delta,
      sampleGroundY: sampleTerrainHeight,
    })
  })

  return (
    <>
      <RigidBody
        ref={headRef}
        type="dynamic"
        colliders={false}
        enabledRotations={[false, false, false]}
        linearDamping={1.1}
        position={startPosition}
        mass={0.6}
      >
        <BallCollider args={[Math.max(radii.snout, 0.1)]} />
      </RigidBody>

      <mesh ref={meshRef} geometry={geometry} material={material} castShadow receiveShadow />
      <mesh
        ref={headMeshRef}
        geometry={headGeometry}
        material={material}
        castShadow
        receiveShadow
      />
      <mesh ref={leftEyeRef} geometry={eyeWhiteGeometry} material={eyeWhiteMaterial} castShadow />
      <mesh ref={rightEyeRef} geometry={eyeWhiteGeometry} material={eyeWhiteMaterial} castShadow />
      <mesh ref={leftPupilRef} geometry={eyePupilGeometry} material={eyePupilMaterial} />
      <mesh ref={rightPupilRef} geometry={eyePupilGeometry} material={eyePupilMaterial} />
    </>
  )
}
