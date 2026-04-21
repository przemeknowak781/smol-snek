import * as THREE from 'three'

export function patchTerrainShader(shader, uniforms) {
  shader.uniforms.uMossColor = uniforms.uMossColor
  shader.uniforms.uWetColor = uniforms.uWetColor
  shader.uniforms.uLichenColor = uniforms.uLichenColor
  shader.uniforms.uPebbleColor = uniforms.uPebbleColor

  shader.vertexShader = shader.vertexShader
    .replace(
      '#include <common>',
      `#include <common>
varying vec3 vTerrainWorld;
varying vec3 vTerrainNormalW;
`,
    )
    .replace(
      '#include <beginnormal_vertex>',
      `#include <beginnormal_vertex>
vTerrainNormalW = normalize(mat3(modelMatrix) * objectNormal);
`,
    )
    .replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
vTerrainWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;
`,
    )

  shader.fragmentShader = shader.fragmentShader
    .replace(
      '#include <common>',
      `#include <common>
varying vec3 vTerrainWorld;
varying vec3 vTerrainNormalW;
uniform vec3 uMossColor;
uniform vec3 uWetColor;
uniform vec3 uLichenColor;
uniform vec3 uPebbleColor;

float terrainHash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}
float terrainNoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  float a = terrainHash(i);
  float b = terrainHash(i + vec2(1.0, 0.0));
  float c = terrainHash(i + vec2(0.0, 1.0));
  float d = terrainHash(i + vec2(1.0, 1.0));
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(a, b, u.x) + (c - a) * u.y * (1.0 - u.x) + (d - b) * u.x * u.y;
}
float terrainFbm(vec2 p) {
  float v = 0.0;
  float a = 0.55;
  for (int i = 0; i < 4; i += 1) {
    v += a * terrainNoise(p);
    p *= 2.05;
    a *= 0.55;
  }
  return v;
}
`,
    )
    .replace(
      '#include <color_fragment>',
      `#include <color_fragment>
float upness = clamp(vTerrainNormalW.y, 0.0, 1.0);
float steepness = 1.0 - upness;

float mossN = terrainFbm(vTerrainWorld.xz * 0.55 + 7.0);
float mossMask = smoothstep(0.42, 0.72, mossN) * smoothstep(0.65, 0.95, upness);
diffuseColor.rgb = mix(diffuseColor.rgb, uMossColor, mossMask * 0.7);

float lichenN = terrainFbm(vTerrainWorld.xz * 1.2 + 31.0);
float lichenMask = smoothstep(0.6, 0.85, lichenN) * smoothstep(0.3, 0.7, steepness);
diffuseColor.rgb = mix(diffuseColor.rgb, uLichenColor, lichenMask * 0.55);

float wetN = terrainFbm(vTerrainWorld.xz * 0.18 + 13.0);
float lowness = smoothstep(0.4, -0.6, vTerrainWorld.y);
float wetMask = smoothstep(0.5, 0.78, wetN) * lowness;
diffuseColor.rgb = mix(diffuseColor.rgb, uWetColor, wetMask * 0.6);

float pebbleN = terrainFbm(vTerrainWorld.xz * 3.4);
float pebbleMask = smoothstep(0.7, 0.95, pebbleN) * smoothstep(0.15, 0.5, steepness);
diffuseColor.rgb = mix(diffuseColor.rgb, uPebbleColor, pebbleMask * 0.5);

float grain = terrainHash(floor(vTerrainWorld.xz * 28.0));
diffuseColor.rgb *= 0.88 + grain * 0.18;

float vignette = 1.0 - smoothstep(0.0, 0.6, length(vTerrainWorld.xz) * 0.0 + (1.0 - upness) * 0.5);
diffuseColor.rgb *= 0.85 + vignette * 0.15;
`,
    )
    .replace(
      '#include <roughnessmap_fragment>',
      `#include <roughnessmap_fragment>
float wetnessFinal = smoothstep(0.5, 0.78, terrainFbm(vTerrainWorld.xz * 0.18 + 13.0)) * smoothstep(0.4, -0.6, vTerrainWorld.y);
roughnessFactor = mix(roughnessFactor, 0.32, wetnessFinal * 0.7);
`,
    )
}

export const TERRAIN_UNIFORMS_DEFAULTS = {
  uMossColor: { value: new THREE.Color('#3a4f1e') },
  uWetColor: { value: new THREE.Color('#221a10') },
  uLichenColor: { value: new THREE.Color('#5d6b3e') },
  uPebbleColor: { value: new THREE.Color('#3a3530') },
}
