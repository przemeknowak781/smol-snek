import { getWindNoiseTexture } from '../utils/windNoiseTexture'

export function patchSnakeSkinShader(shader, uniforms) {
  shader.uniforms.uTime = shader.uniforms.uTime ?? { value: 0 }
  shader.uniforms.uWindNoise = { value: getWindNoiseTexture() }
  shader.uniforms.uTopColor = uniforms.uTopColor
  shader.uniforms.uBellyColor = uniforms.uBellyColor
  shader.uniforms.uAccentColor = uniforms.uAccentColor
  shader.uniforms.uScaleTile = uniforms.uScaleTile
  shader.uniforms.uRimPower = uniforms.uRimPower

  shader.vertexShader = shader.vertexShader
    .replace(
      '#include <common>',
      `#include <common>
uniform float uTime;
uniform sampler2D uWindNoise;
varying vec3 vBodyNormal;
varying vec3 vBodyPosition;
varying vec2 vBodyUV;
`,
    )
    .replace(
      '#include <beginnormal_vertex>',
      `#include <beginnormal_vertex>
vBodyNormal = normalize((modelMatrix * vec4(objectNormal, 0.0)).xyz);
`,
    )
    .replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
vec4 worldPos = modelMatrix * vec4(transformed, 1.0);
vBodyPosition = worldPos.xyz;
vBodyUV = uv;
`,
    )

  shader.fragmentShader = shader.fragmentShader
    .replace(
      '#include <common>',
      `#include <common>
uniform vec3 uTopColor;
uniform vec3 uBellyColor;
uniform vec3 uAccentColor;
uniform vec2 uScaleTile;
uniform float uRimPower;
varying vec3 vBodyNormal;
varying vec3 vBodyPosition;
varying vec2 vBodyUV;

float hashFn(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

float scalePattern(vec2 uv) {
  vec2 tiled = uv * uScaleTile;
  vec2 cell = floor(tiled);
  vec2 frc = fract(tiled);
  float row = mod(cell.y, 2.0);
  frc.x = fract(frc.x + row * 0.5);
  vec2 centered = frc - 0.5;
  float edge = smoothstep(0.55, 0.25, length(centered * vec2(1.0, 1.5)));
  float variance = hashFn(cell) * 0.2 + 0.8;
  return edge * variance;
}
`,
    )
    .replace(
      '#include <color_fragment>',
      `#include <color_fragment>
float belly = smoothstep(-0.25, 0.45, -vBodyNormal.y);
vec3 base = mix(uTopColor, uBellyColor, belly);

float scales = scalePattern(vBodyUV);
base = mix(base * 0.92, base * 1.06, scales);

float dots = sin(vBodyUV.x * 26.0) * 0.5 + 0.5;
float dotsY = sin(vBodyUV.y * 18.0) * 0.5 + 0.5;
dots = smoothstep(0.88, 0.99, dots * dotsY);
base = mix(base, uAccentColor, dots * 0.55 * (1.0 - belly));

diffuseColor.rgb = base;
`,
    )
    .replace(
      '#include <dithering_fragment>',
      `vec3 viewDir = normalize(cameraPosition - vBodyPosition);
float rim = 1.0 - max(dot(viewDir, vBodyNormal), 0.0);
rim = pow(rim, uRimPower);
diffuseColor.rgb += uAccentColor * rim * 0.28;

float sss = pow(max(dot(vBodyNormal, normalize(vec3(0.4, 0.7, 0.2))), 0.0), 2.0);
diffuseColor.rgb += uTopColor * sss * 0.08;
#include <dithering_fragment>`,
    )
}
