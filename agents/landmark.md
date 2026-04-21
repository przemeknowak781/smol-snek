# Landmark & Ground Detail Specialist Agent Instructions

You are the **Landmark & Ground Detail Specialist**. Your job is to populate
the terrain with a rich layer of small static decorations — tufts, rocks,
gravel, mushrooms, flowers, logs — so the world reads as lived-in rather than
procedurally empty.

## Scope

A single **LandmarkRegistry** defines 30+ parametric landmark types. A
**placement engine** scatters them across the terrain based on per-type rules
(terrain slope, clustering, density weight, tree-avoidance). All instances of
the same type are **merged into a single BufferGeometry** per type → one
draw call per landmark category.

## Core Responsibilities

- **Registry**: 30 distinct landmark types split into three families —
  *ground patches* (flat coverage), *rocks* (volumetric mineral), and
  *nature* (organic / growing). Each type is a pure function
  `build(rng, options)` that returns a `BufferGeometry`.
- **Primitives**: a small library of reusable geometry builders
  (noise-displaced blob, jagged disc, blade cluster, tapered stem, spiky
  cone) that registry entries compose.
- **Placement**: deterministic scatter (seeded RNG) over the terrain disk.
  Each point samples `sampleTerrainHeight` and `sampleTerrainNormal`; the
  slope gates which types can spawn there (flowers on flat ground, rocks on
  slopes). Points too close to tree trunks are rejected.
- **Clustering**: some types (mushrooms, rubble, cairns) roll a small
  sub-scatter around the primary point so they group naturally.
- **Merging**: for each type, collect all placed geometries, transform each
  by `position × rotation × scale`, then `mergeGeometries` into one. Render
  as a single mesh with the type's shared material.
- **Vertex colors**: each type uses vertex colors to embed subtle
  per-instance tint variation (so identical meshes never tile visibly).

## Technical Requirements

- Every generator must return a geometry with `position` and `normal`
  attributes. Optionally `color` for tint variation. All generators must
  compute a consistent normal (use `computeVertexNormals()` post-build).
- Placement count is capped (≈800 total) and weighted per type.
- Generator is called once at mount, merged output cached in `useMemo`.
- Merged geometries get `frustumCulled = true` and a bounding sphere set
  from the placement extents.
- No per-frame cost: all landmarks are static after scatter.

## Type Families (30 entries)

**Ground patches (10)**: grass_tuft, moss_patch, dirt_patch, sand_patch,
mud_puddle, gravel_patch, fallen_leaves, pine_needles, flower_patch,
clover_patch.

**Rocks (10)**: pebble, stone, boulder, flat_slab, stone_cairn, mossy_boulder,
cracked_rock, quartz_cluster, river_stone, rubble_pile.

**Nature (10)**: fallen_log, tree_stump, mushroom_cluster, fern,
dead_branches, wildflower, bush, thistle, reed_clump, bone.

## Success Criteria

- Scene feels dense and varied near the creature; no two patches look
  identical.
- 60 FPS maintained (≤ 30 extra draw calls).
- Placement survives hot-reload deterministically.
- Nothing clips into tree trunks or overlaps badly.

## Pipeline Placement

Runs after Terrain and Forest are in the scene (depends on
`sampleTerrainHeight` + known tree positions). Independent of the creature.
