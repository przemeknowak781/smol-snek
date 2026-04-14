import * as THREE from 'three'

const windDirection = new THREE.Vector2(0.82, 0.38).normalize()

export function patchGrassShader(shader) {
  shader.uniforms.uWindDirection = { value: windDirection }

  shader.vertexShader = shader.vertexShader
    .replace(
      '#include <common>',
      `#include <common>
uniform float uTime;
uniform vec2 uWindDirection;
varying float vBladeMix;
`,
    )
    .replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
float rootMask = smoothstep(0.0, 1.0, uv.y);
vec4 instanceRoot = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
float gust = sin(uTime * 1.35 + dot(instanceRoot.xz, uWindDirection * 0.8));
float flutter = sin(uTime * 4.6 + position.y * 6.5 + instanceRoot.x * 0.4) * 0.08;
float bend = (gust * 0.22 + flutter) * rootMask * rootMask;
transformed.x += bend;
transformed.z += bend * 0.45;
transformed.y += abs(bend) * 0.05;
vBladeMix = rootMask;
`,
    )

  shader.fragmentShader = shader.fragmentShader
    .replace(
      '#include <common>',
      `#include <common>
varying float vBladeMix;
`,
    )
    .replace(
      '#include <color_fragment>',
      `#include <color_fragment>
diffuseColor.rgb = mix(diffuseColor.rgb * 0.76, diffuseColor.rgb * 1.15, vBladeMix);
`,
    )
}

export function patchLeafShader(shader) {
  shader.vertexShader = shader.vertexShader
    .replace(
      '#include <common>',
      `#include <common>
uniform float uTime;
varying float vLeafTip;
`,
    )
    .replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
float tipMask = smoothstep(0.0, 1.0, uv.y);
vec4 worldRoot = modelMatrix * vec4(0.0, 0.0, 0.0, 1.0);
float flutter = sin(uTime * 2.4 + worldRoot.x * 0.7 + worldRoot.z * 0.45 + position.y * 5.0);
transformed.x += flutter * 0.06 * tipMask;
transformed.z += flutter * 0.03 * tipMask;
vLeafTip = tipMask;
`,
    )

  shader.fragmentShader = shader.fragmentShader
    .replace(
      '#include <common>',
      `#include <common>
varying float vLeafTip;
`,
    )
    .replace(
      '#include <dithering_fragment>',
      `float backScatter = (1.0 - float(gl_FrontFacing)) * (0.18 + vLeafTip * 0.22);
diffuseColor.rgb += vec3(0.16, 0.22, 0.08) * backScatter;
#include <dithering_fragment>`,
    )
}
