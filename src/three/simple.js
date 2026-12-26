// Drawing without a graphics chip. There the processor does everything, so the two things that cost most are cut down:
// shapes lose the corners you can't see from a step away, and light is worked out at corners instead of at every pixel.
import * as THREE from 'three'
import { lite } from './materials'

/** Light from everywhere, set for each room before it is drawn: from above, and from below. */
export const around = { uAbove: { value: new THREE.Color(0.5, 0.5, 0.5) }, uBelow: { value: new THREE.Color(0.3, 0.28, 0.25) } }

const FRAGMENT = /* glsl */ `
uniform vec3 diffuse, emissive; uniform float opacity; varying vec3 vLit;
#include <common>
#include <color_pars_fragment>
#include <uv_pars_fragment>
#include <map_pars_fragment>
#include <alphatest_pars_fragment>
#include <fog_pars_fragment>
#ifdef LAWN
varying vec3 vTint; varying float vUp; uniform vec4 uDay; uniform float uSnow;
#endif
#ifdef PAINTED
varying vec3 vWp, vCalm; varying vec2 vPat; uniform sampler2D uBrush; uniform float uWear, uPat, uGrain; uniform vec3 uPatC, uLift; uniform vec4 uIn;
float odd(vec2 p){ return fract(sin(dot(p, vec2(12.99, 78.23))) * 437.5); }
#endif
void main() {
  #include <clipping_planes_fragment>
  vec4 diffuseColor = vec4(diffuse, opacity);
  #ifdef PAINTED
  diffuseColor.rgb *= uLift;
  if (uWear > .01) {
    #ifdef USE_MAP
    diffuseColor.rgb *= uGrain > .2 ? mix(vCalm, texture2D(map, vMapUv).rgb, uGrain) : vCalm;
    #endif
    // boards and bricks as lines, cloth as its pattern, and the corners of the room in shade: the same picture as everywhere else, with less arithmetic
    if (uPat > 4.5 && uPat < 7.5) { vec2 s = uPat > 6.5 ? vec2(.225, .075) : uPat > 5.5 ? vec2(1.7, .135) : vec2(99., .094), c = (uPat > 5.5 && uPat < 6.5 ? vPat.yx : vPat) / s; float row = floor(c.y); c.x += uPat > 6.5 ? mod(row, 2.) * .5 : odd(vec2(row, 1.7));
      vec2 e = (.5 - abs(fract(c) - .5)) * s; float f = length(fwidth(vPat)); diffuseColor.rgb *= (1. + (odd(vec2(floor(c.x), row)) - .5) * .14 * (1. - smoothstep(.04, .16, f))) * (1. - .45 * (1. - smoothstep(0., .002 + f, min(e.x, e.y))) * min(1., .005 / f)); }
    else if (uPat > .5 && uPat < 4.5) { vec2 q = vPat; float k = uPat < 1.5 ? step(.3, abs(fract(q.x / .09) - .5)) : uPat < 2.5 ? (step(.5, fract(q.x / .07)) + step(.5, fract(q.y / .07))) * .5 : step(length(fract(q / .075) - .5), .18); diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * uPatC, k); }
    vec3 dx = dFdx(vWp), dy = dFdy(vWp), n = abs(cross(dx, dy)); vec2 q = n.y > max(n.x, n.z) ? vWp.xz : n.x > n.z ? vWp.zy : vWp.xy, qx = n.y > max(n.x, n.z) ? dx.xz : n.x > n.z ? dx.zy : dx.xy, qy = n.y > max(n.x, n.z) ? dy.xz : n.x > n.z ? dy.zy : dy.xy; if (uPat > 5.5 && uPat < 6.5 || uPat > 7.5) { q = (uPat > 7.5 ? vPat : vPat.yx) * vec2(1., 5.); qx = dFdx(q); qy = dFdy(q); }
    vec3 b1 = textureGrad(uBrush, q / 1.5, qx / 1.5, qy / 1.5).rgb; float z = 1. - .8 * smoothstep(.3, .7, dot(diffuseColor.rgb, vec3(.3, .6, .1))); diffuseColor.rgb *= (1. + ((b1.r - .5) * .26 + (b1.g - .5) * .14) * z) * (1. + (b1.b + b1.r * .5 - .75) * z * vec3(.13, .03, -.13));
    vec3 d = vec3(min(vWp.x - uIn.x, uIn.z - vWp.x), vWp.y, min(vWp.z - uIn.y, uIn.w - vWp.z)); float a = min(d.x, d.z), b = max(d.x, d.z);
    float deep = min(b, max(a, d.y)) + (b1.r - .5) * .2; diffuseColor.rgb *= mix(vec3(.74, .7, .78), vec3(1.), smoothstep(-.15, .4, deep) * .5 + smoothstep(0., 1.3, deep) * .5);
  } else {
  #include <map_fragment>
  }
  #else
  #include <map_fragment>
  #endif
  #include <color_fragment>
  #ifdef LAWN
  diffuseColor.rgb = mix(vTint, vec3(.17, .31, .09) * dot(vTint, vec3(1.9)), .45) * (.62 + .6 * vUp) * uDay.rgb; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.4, .46, .57), uSnow * .92);
  #endif
  #include <alphatest_fragment>
  gl_FragColor = vec4(diffuseColor.rgb * vLit + emissive, diffuseColor.a);
  #include <fog_fragment>
}`
const LIGHT = /* glsl */ `
  { vec3 N = transformedNormal, P = mvPosition.xyz; { float l = length(N); N = l > 1e-6 && l < 1e6 ? N / l : normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz); } /* a corner with no direction of its own comes out black on some chips */ float up = (vec4(N, 0.) * viewMatrix).y;
  #ifdef DOUBLE_SIDED
    if (dot(N, P) > 0.) { N = -N; up = -up; }
  #endif
    vLit = mix(uBelow, uAbove, up * .5 + .5); IncidentLight L; vec3 sum = vec3(0.);
  #if NUM_POINT_LIGHTS > 0
    for (int i = 0; i < NUM_POINT_LIGHTS; i++) { if (dot(pointLights[i].color, vec3(1.)) < .004) continue; getPointLightInfo(pointLights[i], P, L); sum += L.color * max(0., dot(N, L.direction)); }
  #endif
  #if NUM_SPOT_LIGHTS > 0
    for (int i = 0; i < NUM_SPOT_LIGHTS; i++) { if (dot(spotLights[i].color, vec3(1.)) < .004) continue; getSpotLightInfo(spotLights[i], P, L); sum += L.color * max(0., dot(N, L.direction)); }
  #endif
  #if NUM_DIR_LIGHTS > 0
    for (int i = 0; i < NUM_DIR_LIGHTS; i++) { getDirectionalLightInfo(directionalLights[i], L); sum += L.color * max(0., dot(N, L.direction)); }
  #endif
    vLit += sum * RECIPROCAL_PI; if (!(vLit.x + vLit.y + vLit.z >= 0.)) vLit = uBelow; }
}`

function lighten(m) {
  if (m.userData.plain) { m.fragmentShader = m.userData.plain; m.userData.plain = null; m.needsUpdate = true; return }
  // the cheapest way to read a picture that still doesn't shimmer
  if (m.map && m.map.anisotropy > 1) { m.map.anisotropy = 1; m.map.needsUpdate = true }
  if (m.userData.simple || !m.isMeshStandardMaterial || ['water', 'pond', 'running'].includes(m.customProgramCacheKey())) return
  const was = m.onBeforeCompile, key = m.customProgramCacheKey(); m.userData.simple = true
  m.onBeforeCompile = (s, r) => {
    was.call(m, s, r); Object.assign(s.uniforms, around); const painted = lite.flat && s.uniforms.uWear
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n#include <lights_pars_begin>\nvarying vec3 vLit; uniform vec3 uAbove, uBelow;' + (painted ? '\nvarying vec3 vCalm;\n#ifdef USE_MAP\nuniform sampler2D map;\n#endif' : '')).replace(/\}\s*$/, (painted ? '\n#ifdef USE_MAP\nvCalm = textureLod(map, vMapUv, 10.).rgb;\n#endif\n' : '') + LIGHT)
    s.fragmentShader = (painted ? '#define PAINTED\n' : '') + (key.startsWith('lawn') ? '#define LAWN\n' : '') + FRAGMENT
  }
  m.customProgramCacheKey = () => `simple-${key}`; m.needsUpdate = true
}

const made = new WeakMap(), size = new THREE.Vector3(), ENOUGH = 1200 // corners are folded in bigger steps until a shape has about this many triangles
/** The same shape with every corner nearer than `cell` to its neighbour folded into it. Hard edges stay hard. */
function fewer(g, big) {
  if (made.has(g)) return made.get(g)
  let out, s = 0; g.boundingSphere ?? g.computeBoundingSphere()
  const r = g.boundingSphere.radius, from = Math.min(0.022 / big, Math.max(0.003 / big, r * 0.075)), most = Math.max(from, Math.min(0.045 / big, r * 0.16)) // `big`: how much the model is enlarged where it stands
  for (s = from; ; s *= 1.4) { const next = fold(g, s); out?.dispose(); out = next; if (out.index.count < ENOUGH * 3 || s * 1.4 > most) break }
  made.set(g, out); return out
}
function fold(g, s) {
  const p = g.attributes.position, n = g.attributes.normal, col = g.attributes.color, ix = g.index, c = ix ? ix.count : p.count
  const at = new Map(), remap = new Int32Array(p.count).fill(-1), pick = [], sum = [], idx = []
  const corner = (i) => {
    if (remap[i] >= 0) return remap[i]
    const x = n.getX(i), y = n.getY(i), z = n.getZ(i), a = Math.abs(x), b = Math.abs(y), d = Math.abs(z), side = a > b && a > d ? (x > 0 ? 0 : 1) : b > d ? (y > 0 ? 2 : 3) : z > 0 ? 4 : 5
    const k = (((Math.round(p.getX(i) / s) + 4096) * 8192 + Math.round(p.getY(i) / s) + 4096) * 8192 + Math.round(p.getZ(i) / s) + 4096) * 6 + side + (col ? `/${Math.round(col.getX(i) * 9)}.${Math.round(col.getY(i) * 9)}.${Math.round(col.getZ(i) * 9)}` : '') // a stripe keeps its edge
    let q = at.get(k); if (q === undefined) { q = pick.length; at.set(k, q); pick.push(i); sum.push([0, 0, 0, 0]) }
    const t = sum[q]; t[0] += p.getX(i); t[1] += p.getY(i); t[2] += p.getZ(i); t[3]++; return (remap[i] = q)
  }
  for (let i = 0; i < c; i += 3) { const [a, b, d] = [0, 1, 2].map((j) => corner(ix ? ix.getX(i + j) : i + j)); if (a !== b && b !== d && a !== d) idx.push(a, b, d) }
  const out = new THREE.BufferGeometry()
  for (const [k, a] of Object.entries(g.attributes)) {
    const w = a.itemSize, v = new Float32Array(pick.length * w)
    pick.forEach((i, q) => { for (let j = 0; j < w; j++) v[q * w + j] = k === 'position' ? sum[q][j] / sum[q][3] : a.getComponent(i, j) })
    out.setAttribute(k, new THREE.BufferAttribute(v, w))
  }
  out.setIndex(idx); return out
}

/** A third of the leaves, each half as big again, taken evenly so that no tree goes bare. */
function thin(m) {
  const n = Math.round(m.count * 0.34), at = new THREE.Matrix4(), bigger = new THREE.Vector3(1.55, 1.55, 1.55), c = new THREE.Color()
  for (let i = 0; i < n; i++) { const j = Math.floor(i / 0.34); m.getMatrixAt(j, at); m.setMatrixAt(i, at.scale(bigger)); if (m.instanceColor) { m.getColorAt(j, c); m.setColorAt(i, c) } }
  m.count = n; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true
}
/** Makes everything in a room cheap to draw. Things that change their own shape are left as they are (userData.whole). */
export function simply(root) {
  root.traverse((m) => {
    if (!m.isMesh) return
    for (const q of [m.material].flat()) lighten(q)
    const g = m.geometry, t = (g.index ? g.index.count : g.attributes.position?.count ?? 0) / 3
    if (m.isInstancedMesh && m.count > 400 && !m.geometry.attributes.aOut) thin(m)
    if (t < 60 || m.userData.whole || g.isInstancedBufferGeometry || g.groups.length || g.attributes.position.usage === THREE.DynamicDrawUsage || !g.attributes.normal) return
    m.geometry = fewer(g, m.getWorldScale(size).x)
  })
}
