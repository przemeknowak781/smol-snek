import { create } from 'zustand'
import * as THREE from 'three'

export const usePlayerStore = create((set) => ({
  position: new THREE.Vector3(0, 2, 0),
  velocity: new THREE.Vector3(),
  grounded: false,
  setPosition: (v) => set({ position: v }),
  setGrounded: (g) => set({ grounded: g }),
}))

export const playerPositionUniform = { value: new THREE.Vector3(0, -9999, 0) }
export const playerRadiusUniform = { value: 1.4 }
