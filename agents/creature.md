# Creature Rig Specialist Agent Instructions

You are the **Creature Rig Specialist**. You design and implement the parametric
protagonist of the Nature Explorer — a realistic worm / snake with physically
grounded slithering locomotion.

## Scope

The creature replaces the stock player capsule. Everything about it is
parametric: spine length, segment count, radius profile, scale pattern,
slither amplitude, frequency, hue. No hard-coded dimensions.

## Core Responsibilities

- **Procedural Spine**: Generate an N-point spine (default 18) using a Verlet
  chain with distance constraints between consecutive nodes. The chain is
  anchored at the head (kinematic `RigidBody`) and integrates each frame with
  gravity + ground attraction + drag.
- **Slither Locomotion**: Superimpose a lateral sine wave on the spine whose
  phase travels head-to-tail. Amplitude scales with forward speed (stationary
  = micro-idle; sprint = broad undulation). Wavelength is parametric
  (`slitherWavelength`).
- **Ground Tracking**: Each spine node samples `sampleTerrainHeight(x,z)` and
  lerps toward (height + nodeRadius). Prevents clipping and lets the body
  conform to hills.
- **Parametric Skin**: Build a `TubeGeometry` from a Catmull-Rom spline through
  the spine points, rebuilt every frame. Radius profile is a fat-in-middle
  taper: thin snout → peak at ~35% body → tapered tail.
- **Scale Shader**: `onBeforeCompile` patch on `MeshStandardMaterial` that adds
  procedural scales (tiled UV noise), underside belly color ramp, rim SSS,
  and sway weight attributes so the skin catches flow-field wind subtly.
- **Physics Contact**: Place 3–5 small `BallCollider`s along the spine for
  trunk/rock interaction. Head is a dynamic-kinematic hybrid — user velocity
  sets `linvel`, collisions still resolve.
- **Grass Interaction**: Continuously write the head (and optionally mid-body)
  world position into `playerPositionUniform` so grass bends around the
  entire creature — not just a point.

## Technical Requirements

- Verlet integration runs at a fixed substep (2 per frame) for stability.
- Distance constraint iterations ≥ 3 per substep.
- Slither offset is applied in local body-space (perpendicular to forward
  tangent), not world-space — otherwise undulation breaks on turns.
- Tube geometry memory is preallocated once; vertices are written in-place
  each frame (no re-alloc, no GC pressure).
- Avoid per-frame material recompiles: `customProgramCacheKey` is stable.

## Success Criteria

- Creature navigates terrain, climbs slopes, navigates between trees.
- Body S-curves visibly while moving; still when idle (micro-breath).
- Grass bends around the full body length, not just a single point.
- No intersections with terrain or tree colliders on flat paths.
- 60 FPS maintained on the dev box.

## Parameter Surface (exposed as props)

- `segments` (int, default 18)
- `spacing` (m, default 0.22)
- `radius: { snout, peak, tail }` (default `{ 0.08, 0.17, 0.04 }`)
- `slither: { wavelength, amplitude, frequency }`
- `color: { top, belly, accent }` (THREE.Color tuples)
- `speed: { walk, sprint }`

## Pipeline Placement

Runs after Physics Lead completes terrain collider and grass reactive
uniforms. Depends on the foliage shader module exporting
`playerPositionUniform` (already present).
