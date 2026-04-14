import { Cloud, ContactShadows, Environment, OrbitControls, Sky } from '@react-three/drei'
import GrassField from './Flora/GrassField'
import Forest from './Flora/Forest'
import Lights from './Lights'
import Terrain from './Terrain'

export default function Experience() {
  return (
    <>
      <fog attach="fog" args={['#9bb69c', 16, 48]} />

      <OrbitControls
        makeDefault
        enableDamping
        maxDistance={28}
        maxPolarAngle={Math.PI * 0.48}
        minDistance={6}
        target={[0, 2.2, 0]}
      />

      <Lights />

      <Sky
        azimuth={0.18}
        distance={450000}
        inclination={0.54}
        mieCoefficient={0.01}
        rayleigh={1.8}
        sunPosition={[65, 24, -30]}
        turbidity={7}
      />
      <Environment preset="forest" />

      <Cloud
        bounds={[18, 6, 10]}
        color="#f6f6ef"
        opacity={0.16}
        position={[-8, 10, -12]}
        segments={24}
        speed={0.08}
        volume={16}
      />
      <Cloud
        bounds={[14, 4, 10]}
        color="#ffffff"
        opacity={0.12}
        position={[9, 12, -16]}
        segments={20}
        speed={0.06}
        volume={12}
      />

      <Terrain />
      <GrassField />
      <Forest />

      <ContactShadows blur={2.8} far={9} opacity={0.28} position={[0, 0.2, 0]} scale={26} />
    </>
  )
}
