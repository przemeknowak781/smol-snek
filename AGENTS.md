# Nature Explorer Agent Pipeline

Welcome to the agent pipeline for the **Nature Explorer 3D Project**. This project aims to build an ultra-realistic, interactive nature environment using Three.js and modern web technologies.

## Agent Architecture

To achieve the level of realism and complexity described in `init.md`, we use a specialized team of agents:

| Agent | Responsibility | Instruction Link |
| :--- | :--- | :--- |
| **Scene Architect** | Core engine setup, lighting, camera, and global scene management. | [architect.md](./agents/architect.md) |
| **Procedural Flora Master** | Parametric generation of trees, grass, and foliage, including wind animations. | [flora.md](./agents/flora.md) |
| **Material & Shader Tech** | Creating hyper-realistic PBR materials, custom shaders for bark/leaves, and textures. | [materials.md](./agents/materials.md) |
| **Physics & Interaction Lead** | Integration of the physics engine (Rapier), player movement, and interactivity. | [physics.md](./agents/physics.md) |
| **Optimization & Polish Expert** | Post-processing, performance optimization (LOD, instancing), and UX polish. | [polish.md](./agents/polish.md) |
| **Creature Rig Specialist** | Parametric worm/snake character with Verlet spine, slither locomotion, and scale shader. | [creature.md](./agents/creature.md) |
| **Landmark & Ground Detail Specialist** | 30+ parametric ground details (tufts, rocks, fungi, logs) scattered with terrain-aware rules, merged per type. | [landmark.md](./agents/landmark.md) |

## Pipeline Execution Flow

1. **Initialization**: The Scene Architect sets up the boilerplate (Vite + Three.js/R3F).
2. **Flora Development**: The Flora Master and Material Specialist work together to create the nature assets.
3. **World Integration**: The Scene Architect integrates these assets into the world.
4. **Dynamics**: The Physics Lead adds motion and interactivity.
5. **Finalization**: Optimization Specialist ensures 60 FPS and applies cinematic post-effects.

---

*Refer to the individual files in the `/agents` directory for detailed workflows and technical requirements for each sub-agent.*
