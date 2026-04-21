import { useEffect, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { usePlayerStore } from '../store/usePlayerStore'

export default function Lights() {
  const dirLight = useRef()
  const target = useRef()

  useEffect(() => {
    if (dirLight.current && target.current) {
      dirLight.current.target = target.current
    }
  }, [])

  useFrame(() => {
    const player = usePlayerStore.getState().position
    if (target.current) {
      target.current.position.copy(player)
      target.current.updateMatrixWorld()
    }
    if (dirLight.current) {
      dirLight.current.position.set(player.x + 14, 18, player.z - 8)
    }
  })

  return (
    <>
      <ambientLight color="#dce7c6" intensity={0.4} />
      <hemisphereLight args={['#d6ead5', '#33411f', 0.55]} />
      <directionalLight
        ref={dirLight}
        castShadow
        color="#fff0c4"
        intensity={2.8}
        position={[14, 18, -8]}
        shadow-bias={-0.00018}
        shadow-camera-bottom={-8}
        shadow-camera-far={42}
        shadow-camera-left={-8}
        shadow-camera-near={0.5}
        shadow-camera-right={8}
        shadow-camera-top={8}
        shadow-mapSize={[1536, 1536]}
        shadow-normalBias={0.04}
      />
      <object3D ref={target} />
    </>
  )
}
