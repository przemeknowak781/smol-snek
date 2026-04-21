import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import {
  EffectComposer,
  N8AO,
  ToneMapping,
  Vignette,
  SMAA,
  DepthOfField,
} from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'
import { usePlayerStore } from '../store/usePlayerStore'

function DynamicDoF() {
  const targetRef = useMemo(() => new THREE.Vector3(0, 1.5, 0), [])
  const smoothed = useRef(new THREE.Vector3(0, 1.5, 0))

  useFrame((_, delta) => {
    const player = usePlayerStore.getState().position
    smoothed.current.lerp(
      new THREE.Vector3(player.x, player.y + 0.9, player.z),
      1 - Math.pow(0.002, delta),
    )
    targetRef.copy(smoothed.current)
  })

  return (
    <DepthOfField
      target={targetRef}
      worldFocusDistance={0}
      worldFocusRange={3.5}
      bokehScale={2.2}
      resolutionScale={0.5}
    />
  )
}

export default function PostFX() {
  return (
    <EffectComposer multisampling={0} enableNormalPass={false}>
      <N8AO aoRadius={0.75} distanceFalloff={1.1} intensity={2.4} quality="performance" />
      <DynamicDoF />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      <Vignette darkness={0.5} offset={0.35} />
      <SMAA />
    </EffectComposer>
  )
}
