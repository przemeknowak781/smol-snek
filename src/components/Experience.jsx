import { Cloud, Environment, Sky } from '@react-three/drei'
import { Physics } from '@react-three/rapier'
import GrassField from './Flora/GrassField'
import Forest from './Flora/Forest'
import Lights from './Lights'
import Terrain from './Terrain'
import SnakeBody from '../creature/SnakeBody'
import LandmarkScatter from '../landmarks/LandmarkScatter'
import { FOREST_TREE_XZ } from './Flora/Forest'
import PostFX from './PostFX'

export default function Experience() {
  return (
    <>
      <fog attach="fog" args={['#9bb69c', 18, 52]} />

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
        opacity={0.14}
        position={[-8, 11, -12]}
        segments={12}
        speed={0.06}
        volume={8}
      />
      <Cloud
        bounds={[14, 4, 10]}
        color="#ffffff"
        opacity={0.1}
        position={[9, 13, -16]}
        segments={10}
        speed={0.04}
        volume={6}
      />

      <Physics gravity={[0, -16, 0]}>
        <Terrain />
        <Forest />
        <SnakeBody />
      </Physics>

      <GrassField />
      <LandmarkScatter treePositions={FOREST_TREE_XZ} />

      <PostFX />
    </>
  )
}
