import { Canvas } from '@react-three/fiber'
import { Suspense } from 'react'
import { Loader } from '@react-three/drei'
import Experience from './components/Experience'

function App() {
  return (
    <>
      <Canvas
        dpr={[1, 1.5]}
        shadows
        gl={{ antialias: false, powerPreference: 'high-performance' }}
        camera={{
          position: [8, 4.8, 10],
          fov: 48,
          near: 0.1,
          far: 200,
        }}
      >
        <color attach="background" args={['#b8c8b2']} />
        <Suspense fallback={null}>
          <Experience />
        </Suspense>
      </Canvas>
      <Loader />
      
      <div className="overlay">
        <div className="header">
          <h1 className="title">Nature Explorer</h1>
          <div className="controls-hint">
            Drag to orbit<br />
            Scroll to zoom
          </div>
        </div>
        <div className="status-panel">
          WASD &middot; wąż skręca płynnie &middot; Shift sprint
        </div>
      </div>
    </>
  )
}

export default App
