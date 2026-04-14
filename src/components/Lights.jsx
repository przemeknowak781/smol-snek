import { useRef } from 'react'

export default function Lights() {
  const dirLight = useRef()

  return (
    <>
      <ambientLight color="#dce7c6" intensity={0.45} />
      <hemisphereLight args={['#d6ead5', '#33411f', 0.5]} />
      <directionalLight
        ref={dirLight}
        castShadow
        color="#fff0c4"
        intensity={2.2}
        position={[12, 15, -6]}
        shadow-bias={-0.00012}
        shadow-camera-bottom={-18}
        shadow-camera-far={45}
        shadow-camera-left={-18}
        shadow-camera-right={18}
        shadow-camera-top={18}
        shadow-mapSize={[2048, 2048]}
      />
    </>
  )
}
