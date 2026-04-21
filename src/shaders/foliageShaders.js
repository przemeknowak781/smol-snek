import * as THREE from 'three'
import { getWindNoiseTexture } from '../utils/windNoiseTexture'
import { playerPositionUniform, playerRadiusUniform } from '../store/usePlayerStore'

const windDirection = new THREE.Vector2(0.82, 0.38).normalize()

export function patchGrassShader(shader) {
  shader.uniforms.uTime = shader.uniforms.uTime ?? { value: 0 }
  shader.uniforms.uWindDirection = { value: windDirection }
  shader.uniforms.uWindNoise = { value: getWindNoiseTexture() }
  shader.uniforms.uPlayerPosition = playerPositionUniform
  shader.uniforms.uInteractionRadius = playerRadiusUniform

  shader.vertexShader = shader.vertexShader
    .replace(
      '#include <common>',
      `#include <common>
uniform float uTime;
uniform vec2 uWindDirection;
uniform sampler2D uWindNoise;
uniform vec3 uPlayerPosition;
uniform float uInteractionRadius;
varying float vBladeMix;
varying float vTrample;
`,
    )
    .replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
float rootMask = smoothstep(0.0, 1.0, uv.y);

vec4 instanceRoot = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
vec4 worldRoot = modelMatrix * instanceRoot;

vec2 windUV = worldRoot.xz * 0.025 + uWindDirection * uTime * 0.035;
vec3 windSample = texture2D(uWindNoise, windUV).rgb;
vec2 windVec = windSample.xy * 2.0 - 1.0;
float windStrength = smoothstep(0.25, 0.95, windSample.b);

float gust = sin(uTime * 1.15 + dot(worldRoot.xz, uWindDirection * 0.6)) * 0.5 + 0.5;
float flutter = sin(uTime * 5.2 + position.y * 7.0 + worldRoot.x * 0.4) * 0.08;

vec2 bendDir = normalize(windVec + uWindDirection * 0.6);
float bendAmt = (windStrength * 0.55 + gust * 0.25 + flutter) * rootMask * rootMask;

transformed.x += bendDir.x * bendAmt * 0.45;
transformed.z += bendDir.y * bendAmt * 0.45;
transformed.y -= abs(bendAmt) * 0.08;

vec3 instanceWorld = worldRoot.xyz;
vec2 toPlayer = instanceWorld.xz - uPlayerPosition.xz;
float distPlayer = length(toPlayer);
float trample = 1.0 - smoothstep(0.0, uInteractionRadius, distPlayer);
trample *= smoothstep(1.6, 0.3, abs(instanceWorld.y - uPlayerPosition.y));
vec2 pushDir = distPlayer > 0.001 ? normalize(toPlayer) : vec2(1.0, 0.0);
float trampleAmt = trample * rootMask * rootMask;
transformed.x += pushDir.x * trampleAmt * 0.55;
transformed.z += pushDir.y * trampleAmt * 0.55;
transformed.y -= trampleAmt * 0.7;

vBladeMix = rootMask;
vTrample = trample;
`,
    )

  shader.fragmentShader = shader.fragmentShader
    .replace(
      '#include <common>',
      `#include <common>
varying float vBladeMix;
varying float vTrample;
`,
    )
    .replace(
      '#include <color_fragment>',
      `#include <color_fragment>
diffuseColor.rgb = mix(diffuseColor.rgb * 0.72, diffuseColor.rgb * 1.22, vBladeMix);
diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * 0.55, vTrample * 0.4);
`,
    )
}

export function patchLeafShader(shader) {
  shader.uniforms.uTime = shader.uniforms.uTime ?? { value: 0 }
  shader.uniforms.uWindNoise = { value: getWindNoiseTexture() }
  shader.uniforms.uWindDirection = { value: windDirection }

  shader.vertexShader = shader.vertexShader
    .replace(
      '#include <common>',
      `#include <common>
uniform float uTime;
uniform sampler2D uWindNoise;
uniform vec2 uWindDirection;
varying float vLeafTip;
`,
    )
    .replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
float tipMask = smoothstep(0.0, 1.0, uv.y);
vec4 worldRoot = modelMatrix * vec4(0.0, 0.0, 0.0, 1.0);

vec2 windUV = worldRoot.xz * 0.04 + uWindDirection * uTime * 0.03;
vec3 windSample = texture2D(uWindNoise, windUV).rgb;
vec2 windVec = windSample.xy * 2.0 - 1.0;
float windStrength = smoothstep(0.2, 0.9, windSample.b);

float flutter = sin(uTime * 2.8 + worldRoot.x * 0.5 + worldRoot.z * 0.35 + position.y * 5.0);
float highFreq = sin(uTime * 7.5 + position.x * 8.0 + position.z * 6.0) * 0.4;

float bendAmt = (windStrength * 0.5 + flutter * 0.4 + highFreq) * tipMask;
transformed.x += windVec.x * bendAmt * 0.12;
transformed.z += windVec.y * bendAmt * 0.09;
transformed.y -= abs(bendAmt) * 0.04;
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

export function patchBarkShader(shader) {
  shader.uniforms.uTime = shader.uniforms.uTime ?? { value: 0 }
  shader.uniforms.uWindNoise = { value: getWindNoiseTexture() }
  shader.uniforms.uWindDirection = { value: windDirection }

  shader.vertexShader = shader.vertexShader
    .replace(
      '#include <common>',
      `#include <common>
uniform float uTime;
uniform sampler2D uWindNoise;
uniform vec2 uWindDirection;
attribute float aSwayWeight;
`,
    )
    .replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
vec4 worldRoot = modelMatrix * vec4(0.0, 0.0, 0.0, 1.0);
vec2 windUV = worldRoot.xz * 0.02 + uWindDirection * uTime * 0.02;
vec3 windSample = texture2D(uWindNoise, windUV).rgb;
vec2 windVec = windSample.xy * 2.0 - 1.0;
float windStrength = smoothstep(0.15, 0.9, windSample.b);
float sway = sin(uTime * 0.65 + worldRoot.x * 0.3 + worldRoot.z * 0.2) * 0.5 + 0.5;
float amount = (windStrength * 0.55 + sway * 0.35) * aSwayWeight;
transformed.x += windVec.x * amount * 0.6;
transformed.z += windVec.y * amount * 0.45;
`,
    )
}
