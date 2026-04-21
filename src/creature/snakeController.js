import * as THREE from 'three'

const UP = new THREE.Vector3(0, 1, 0)
const INPUT_DEADZONE = 0.05
const TWO_PI = Math.PI * 2

export function readCameraRelativeInput(camera, keys, fallbackYaw) {
  const camForward = new THREE.Vector3()
  camera.getWorldDirection(camForward)
  camForward.y = 0
  if (camForward.lengthSq() < 1e-4) {
    camForward.set(Math.sin(fallbackYaw), 0, Math.cos(fallbackYaw))
  } else {
    camForward.normalize()
  }
  const camRight = new THREE.Vector3().crossVectors(camForward, UP).normalize()

  const wish = new THREE.Vector3()
  if (keys.w) wish.add(camForward)
  if (keys.s) wish.sub(camForward)
  if (keys.d) wish.add(camRight)
  if (keys.a) wish.sub(camRight)

  const inputMag = wish.length()
  const hasInput = inputMag > INPUT_DEADZONE
  if (hasInput) wish.divideScalar(inputMag)

  return { wish, hasInput, camForward, camRight }
}

export function approachYaw(current, target, response, delta) {
  const diff = ((target - current) % TWO_PI + TWO_PI + Math.PI) % TWO_PI - Math.PI
  return current + diff * (1 - Math.pow(response, delta))
}

export function yawToVec(yaw) {
  return new THREE.Vector3(Math.sin(yaw), 0, Math.cos(yaw))
}

export function updateTubeGeometry({
  geometry, curve, curvePoints, spine, radii, radiusProfile, tubular, radial,
}) {
  spine.getSplinePoints(curvePoints)
  curve.updateArcLengths?.()

  const position = geometry.attributes.position
  const frames = curve.computeFrenetFrames(tubular, false)

  for (let i = 0; i <= tubular; i += 1) {
    const t = i / tubular
    const p = curve.getPointAt(t)
    const r = radiusProfile(t, radii)
    const normalVec = frames.normals[i]
    const binormalVec = frames.binormals[i]

    for (let j = 0; j <= radial; j += 1) {
      const v = j / radial
      const angle = v * Math.PI * 2
      const sinA = Math.sin(angle)
      const cosA = -Math.cos(angle)
      const nx = cosA * normalVec.x + sinA * binormalVec.x
      const ny = cosA * normalVec.y + sinA * binormalVec.y
      const nz = cosA * normalVec.z + sinA * binormalVec.z

      const idx = i * (radial + 1) + j
      position.setXYZ(idx, p.x + nx * r, p.y + ny * r, p.z + nz * r)
    }
  }

  position.needsUpdate = true
  geometry.computeVertexNormals()
  geometry.computeBoundingSphere()
}

const tmpVec = new THREE.Vector3()
const tmpRight = new THREE.Vector3()
const tmpLocalUp = new THREE.Vector3()
const tmpForward = new THREE.Vector3()
const tmpBase = new THREE.Vector3()
const tmpEyeOffset = new THREE.Vector3()

export function updateHeadAndEyes({ headMesh, spine, radii, eyeRefs }) {
  if (!headMesh) return
  const headPos = spine.nodes[0].position
  const back = spine.nodes[2].position

  tmpForward.set(
    headPos.x - back.x,
    (headPos.y - back.y) * 0.25,
    headPos.z - back.z,
  )
  if (tmpForward.lengthSq() < 1e-6) tmpForward.set(0, 0, 1)
  tmpForward.normalize()

  headMesh.position.copy(headPos)
  headMesh.lookAt(
    headPos.x + tmpForward.x,
    headPos.y + tmpForward.y,
    headPos.z + tmpForward.z,
  )
  const headR = radii.snout
  headMesh.scale.set(headR * 1.55, headR * 1.35, headR * 1.8)

  tmpRight.crossVectors(tmpForward, UP).normalize()
  tmpLocalUp.crossVectors(tmpRight, tmpForward).normalize()

  const eyeR = headR * 0.38
  const pupilR = eyeR * 0.6
  const eyeForward = headR * 0.9
  const eyeSide = headR * 0.75
  const eyeUp = headR * 0.55

  const place = (sideSign, eye, pupil, cheek) => {
    if (!eye) return
    tmpBase
      .copy(tmpForward).multiplyScalar(eyeForward)
      .addScaledVector(tmpRight, eyeSide * sideSign)
      .addScaledVector(tmpLocalUp, eyeUp)
      .add(headPos)
    eye.position.copy(tmpBase)
    eye.scale.setScalar(eyeR)

    tmpEyeOffset.copy(tmpForward).multiplyScalar(eyeR * 0.55)
    pupil.position.copy(tmpBase).add(tmpEyeOffset)
    pupil.scale.setScalar(pupilR)

    if (cheek) {
      tmpBase
        .copy(tmpForward).multiplyScalar(headR * 0.7)
        .addScaledVector(tmpRight, headR * 1.25 * sideSign)
        .addScaledVector(tmpLocalUp, -headR * 0.15)
        .add(headPos)
      cheek.position.copy(tmpBase)
      cheek.scale.setScalar(headR * 0.55)
    }
  }
  place(1, eyeRefs.leftEye, eyeRefs.leftPupil, eyeRefs.leftCheek)
  place(-1, eyeRefs.rightEye, eyeRefs.rightPupil, eyeRefs.rightCheek)
}

const tmpDesired = new THREE.Vector3()

export function updateFollowCamera({
  camera, cameraTarget, facingVec, config, state, delta, sampleGroundY,
}) {
  tmpDesired
    .copy(cameraTarget)
    .addScaledVector(facingVec, -config.back)
    .add(tmpVec.set(0, config.up, 0))

  if (sampleGroundY) {
    const groundY = sampleGroundY(tmpDesired.x, tmpDesired.z) + config.minAboveGround
    if (tmpDesired.y < groundY) tmpDesired.y = groundY
  }

  if (!state.initialized) {
    camera.position.copy(tmpDesired)
    state.initialized = true
  } else {
    camera.position.lerp(tmpDesired, 1 - Math.pow(config.response, delta))
  }
  camera.lookAt(cameraTarget)
}
