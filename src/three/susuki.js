// Tall silver grass past the fence, and leaves coming down on the wind. Both are moved on the graphics chip by the same
// gusts that run over the lawn, so a wave crosses the grass and reaches them in turn. One draw call each.
import * as THREE from 'three'
import { rng } from './geo'
import { wx, GUST, DAYLIT } from './weather'

/** A clump: thin leaves that bow outward, and taller stems with a soft plume hanging to one side. 1 m tall before scaling. */
function clump(r) {
  const p = [], c = [], v = new THREE.Vector3(), green = new THREE.Color('#8b8a4c'), gold = new THREE.Color('#7d7a4c'), silver = new THREE.Color('#9b9280')
  const tri = (a, b, d, ...cols) => [a, b, d].forEach((q, i) => { p.push(...q); v.set(0, 0, 0); c.push(cols[i].r, cols[i].g, cols[i].b) })
  const blade = (a, len, out, w, tip) => { // a bent ribbon in three pieces
    const dx = Math.sin(a), dz = Math.cos(a), at = (t, side) => { const s = w * (1 - 0.85 * t); return [dx * out * t * t + dz * s * side, len * (t - 0.28 * t * t * out / len), dz * out * t * t - dx * s * side] }
    for (let i = 0; i < 3; i++) { const t = i / 3, u = (i + 1) / 3, lo = green.clone().lerp(tip, t), hi = green.clone().lerp(tip, u); tri(at(t, -1), at(t, 1), at(u, 1), lo, lo, hi); tri(at(t, -1), at(u, 1), at(u, -1), lo, hi, hi) }
    return at(1, 0)
  }
  for (let i = 0; i < 9; i++) blade(r(6.283), r(0.45, 0.72), r(0.18, 0.42), 0.012, gold)
  for (let i = 0; i < 4; i++) {
    const a = r(6.283), [x, y, z] = blade(a, r(0.82, 1), r(0.06, 0.16), 0.006, gold)
    for (let k = 0; k < 4; k++) { // the plume: four soft tails from the top of the stem
      const b = a + r(-0.9, 0.9), l = r(0.12, 0.22), ex = x + Math.sin(b) * l * 0.75, ez = z + Math.cos(b) * l * 0.75, ey = y - l * r(0.15, 0.55), w = 0.016
      const m = [(x + ex) / 2, (y + ey) / 2 + 0.05, (z + ez) / 2]
      tri([x, y, z], [m[0] + Math.cos(b) * w, m[1], m[2] - Math.sin(b) * w], [ex, ey, ez], gold, silver, silver)
      tri([x, y, z], [ex, ey, ez], [m[0] - Math.cos(b) * w, m[1], m[2] + Math.sin(b) * w], gold, silver, silver)
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3)) // lit like the ground it stands in, or each leaf has a black side
  return g
}

const HEAD = (s) => GUST + 'uniform vec3 uRoot;\n' + s
function material(key, move, u) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide })
  m.userData.alike = m.userData.sways = true
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u)
    s.vertexShader = HEAD(s.vertexShader).replace('#include <begin_vertex>', `#include <begin_vertex>\n${move}`)
    s.fragmentShader = 'uniform vec4 uDay;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + DAYLIT) // dims with the hour, or it glows at night
      .replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0'))
      // the sun comes through it
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
#if NUM_DIR_LIGHTS > 0
{ float toward = pow(max(0., dot(-geometryViewDir, directLight.direction)), 3.); reflectedLight.directDiffuse += directLight.color * diffuseColor.rgb * RECIPROCAL_PI * (${key === 'susuki' ? '.04 + .22' : '.15 + .8'} * toward); }
#endif`)
  }
  m.customProgramCacheKey = () => key
  return m
}

const SWAY = `{ vec3 foot = instanceMatrix[3].xyz; vec2 at = foot.xz + uRoot.xz; float gust = gustAt(at), h = max(position.y, 0.);
  float tall = length(instanceMatrix[1].xyz), lean = uWind.z * (.1 + .75 * gust) * h * h;
  vec2 push = uWind.xy * lean + uWind.yx * sin(uGust.z * 1.7 + at.x * 2.1 + at.y * 1.3 + h * 3.) * .035 * h * min(1., uWind.z);
  // the instance is turned: give the push in its own frame, so every clump bows the same way
  transformed.x += dot(push, normalize(instanceMatrix[0].xz)); transformed.z += dot(push, normalize(instanceMatrix[2].xz)); transformed.y -= length(push) * .35 * h; }`

/** spots: [x, y, z, height, turn] in the garden's own frame. */
export function susuki(spots, root) {
  const geo = clump(rng(33)), m = new THREE.InstancedMesh(geo, material('susuki', SWAY, { uWind: wx.uWind, uGust: wx.uGust, uDay: wx.uDay, uRoot: { value: new THREE.Vector3(root[0], 0, root[1]) } }), spots.length), o = new THREE.Object3D()
  spots.forEach(([x, y, z, h, a], i) => { o.position.set(x, y, z); o.rotation.set(0, a, 0); o.scale.set(h * 0.85, h, h * 0.85); o.updateMatrix(); m.setMatrixAt(i, o.matrix) })
  m.name = 'susuki'; m.raycast = () => {}; m.userData.air = true
  return m
}

const FALL = `{ vec3 s = instanceMatrix[3].xyz; float n = s.x * 13.1 + s.z * 7.7, gone = uGust.x * .55 + uGust.z * .05;
  // down a few metres and round again; along with the wind, and round again at the far side
  float fall = mod(s.y - uGust.z * (.09 + .05 * fract(n)), uBox.w);
  vec2 xz = uArea.xy + mod(s.xz + uWind.xy * gone + vec2(sin(uGust.z * .8 + n), cos(uGust.z * .6 + n * 1.7)) * .35 - uArea.xy, uArea.zw);
  float a = uGust.z * (1.5 + fract(n * 3.)) + n, b = a * .7;
  vec3 q = position; q = vec3(q.x, q.y * cos(a) - q.z * sin(a), q.y * sin(a) + q.z * cos(a)); q = vec3(q.x * cos(b) + q.z * sin(b), q.y, -q.x * sin(b) + q.z * cos(b));
  transformed = q * (1. - uSnow) + vec3(xz.x, fall, xz.y) - s; }`

/** area: x, z, width, depth in the garden's own frame. */
export function leafFall(count, [x0, z0, w, d], root) {
  const geo = new THREE.BufferGeometry(), pts = [0, 0, -0.035, 0.018, 0.004, 0, 0, 0, 0.035, -0.018, 0.004, 0], col = []
  const c = new THREE.Color('#d7a04a'); for (let i = 0; i < 4; i++) col.push(c.r, c.g, c.b)
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); geo.setIndex([0, 1, 2, 0, 2, 3])
  const u = { uWind: wx.uWind, uGust: wx.uGust, uDay: wx.uDay, uSnow: wx.uSnow, uRoot: { value: new THREE.Vector3(root[0], 0, root[1]) }, uArea: { value: new THREE.Vector4(x0, z0, w, d) }, uBox: { value: new THREE.Vector4(0, 0, 0, 4) } }
  const mat = material('leaf-fall', FALL, u), before = mat.onBeforeCompile
  mat.onBeforeCompile = (s, r) => { before(s, r); s.vertexShader = 'uniform vec4 uArea, uBox; uniform float uSnow;\n' + s.vertexShader }
  const m = new THREE.InstancedMesh(geo, mat, count), r = rng(12), o = new THREE.Object3D(), tones = ['#ffffff', '#ffc4a0', '#e8e0a0', '#d98a6a']
  for (let i = 0; i < count; i++) { o.position.set(x0 + r(w), r(4), z0 + r(d)); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, new THREE.Color(tones[i % tones.length])) }
  m.name = 'leaf-fall'; m.raycast = () => {}; m.frustumCulled = false; m.userData.air = true
  return m
}
