import { useEffect } from 'react'
import { useFrame } from '@react-three/fiber'

export function useAnimatedWindMaterial(materialRef, patchMaterial, cacheKey) {
  useEffect(() => {
    const material = materialRef.current

    if (!material) {
      return undefined
    }

    material.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = { value: 0 }
      patchMaterial(shader)
      material.userData.shader = shader
    }

    material.customProgramCacheKey = () => cacheKey
    material.needsUpdate = true

    return () => {
      if (material.userData.shader) {
        delete material.userData.shader
      }
    }
  }, [cacheKey, materialRef, patchMaterial])

  useFrame((state) => {
    const shader = materialRef.current?.userData?.shader

    if (shader?.uniforms?.uTime) {
      shader.uniforms.uTime.value = state.clock.elapsedTime
    }
  })
}
