// Your own hands, arms and legs. Look down and you are there; reach for something and a hand goes to it; what you carry is held.
// Each hand is one skin over sixteen bones, so the fingers bend without seams and it is still a single thing to draw.
// Always dressed: a plain top and dark trousers, with whatever you took from the wardrobe over them. Off in Settings, under Controls.
import * as THREE from 'three'
import { V, fbm, rng, box, lathe, sheet, tube } from './geo'
import { kit } from './fittings'
import { CLOTHES, FEET } from './clothes'
import { COAT } from './hall'
import { Drape, PIVOT, bendAt, form, torso } from './drape'
import { Limb, skinned } from './rig'
import { near } from './hands'
import { point, ROOMS, toLocal } from './plan'
import { SEATS } from './layout'
import { grasp, lay } from './grip'
import { KNITS, SKINS } from '../services/options'
import { FLAT } from './materials'

const PI = Math.PI, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = (k) => k * k * (3 - 2 * k), glide = (v) => { const k = clamp(v); return k * k * k * (10 - 15 * k + 6 * k * k) }, damp = (a, b, l, dt) => b + (a - b) * Math.exp(-l * dt)
const BUILD = { man: [1.05, 1.05, 1.03], woman: [0.95, 0.9, 0.93], none: [1, 1, 1] } // hand length, how broad, feet
// knuckle, length, thickness, how far it points outwards. Palm down, fingers towards -z, thumb on the left: a right hand
const FINGERS = [[-0.0305, 0.001, -0.093, 0.071, 0.0086, 0.07], [-0.0098, 0.0035, -0.0975, 0.079, 0.0089, 0.015], [0.0115, 0.002, -0.0945, 0.073, 0.0084, -0.04], [0.0308, -0.0025, -0.086, 0.057, 0.0073, -0.11]]

function handGeometry() {
  const pos = [], col = [], si = [], sw = [], ix = [], along = []; let part = -1; const bones = [{ p: [0, 0, 0], up: -1 }], r = rng(9), mark = (sa = 0) => along.push(part, sa) // how far along a finger, and top or underside: where the creases go
  const ring = (c, x, y, rx, ry, w, tone, n = 14, sq = 1) => { const b = pos.length / 3; for (let i = 0; i < n; i++) { const a = (i / n) * PI * 2, ca = Math.cos(a), sa = Math.sin(a), k = (Math.abs(ca) ** (2 * sq) + Math.abs(sa) ** (2 * sq)) ** (-1 / (2 * sq)); const P = c.clone().addScaledVector(x, ca * k * rx).addScaledVector(y, sa * k * ry); pos.push(P.x, P.y, P.z); const t = tone(sa, ca); col.push(...t); mark(sa); si.push(w[0], w[1] ?? 0, 0, 0); sw.push(1 - (w[2] ?? 0), w[2] ?? 0, 0, 0) } return b }
  const join = (a, b, n) => { for (let i = 0; i < n; i++) { const j = (i + 1) % n; ix.push(a + i, b + i, a + j, a + j, b + i, b + j) } }, cap = (a, n, P, w, t, flip) => { const m = pos.length / 3; pos.push(P.x, P.y, P.z); col.push(...t); mark(); si.push(w[0], w[1] ?? 0, 0, 0); sw.push(1 - (w[2] ?? 0), w[2] ?? 0, 0, 0); for (let i = 0; i < n; i++) flip ? ix.push(a + i, a + ((i + 1) % n), m) : ix.push(a + ((i + 1) % n), a + i, m) }
  const X = V(1, 0, 0), Y = V(0, 1, 0), skin = (red = 0, lift = 0) => (s) => { const under = clamp(-s * 1.4), k = 1 + lift + under * 0.1 + r(-0.012, 0.012); return [k, k * (1 - red - under * 0.025), k * (1 - red * 1.15 - under * 0.04)] }
  // the forearm, the wrist and the palm, as one skin
  { const N = 48, L = [[0.46, 0, 0.05, 0.043, 0], [0.4, 0, 0.0495, 0.0425, 0], [0.32, 0, 0.0475, 0.04, 0], [0.24, 0, 0.043, 0.0355, 0], [0.16, 0, 0.0365, 0.029, 0], [0.11, 0, 0.0325, 0.0255, 0], [0.085, 0, 0.031, 0.024, 0], [0.05, 0, 0.0285, 0.0215, 0], [0.018, 0, 0.0268, 0.0188, 0], [0, 0.0005, 0.0278, 0.0182, 0.01], [-0.018, 0.001, 0.0335, 0.0178, 0.02], [-0.038, 0.001, 0.0392, 0.0165, 0.01], [-0.058, 0.0015, 0.0415, 0.0148, 0.01], [-0.076, 0.0015, 0.0412, 0.0128, 0.03], [-0.089, 0.0005, 0.0395, 0.0108, 0.07], [-0.0965, -0.0005, 0.035, 0.0082, 0.07], [-0.1005, -0.0015, 0.027, 0.005, 0.05]]
    let was = null; for (const [z, y, rx, ry, red] of L) { const b = ring(V(0, y - (z < -0.02 && z > -0.08 ? 0.0012 : 0), z), X, Y, rx, ry, z > 0.03 ? [16] : z > 0.01 ? [0, 16, 0.6] : [0], skin(red), N, 1.18); if (was !== null) join(was, b, N); else cap(b, N, V(0, 0, z), [16], [0.9, 0.85, 0.8], false); was = b } cap(was, N, V(0, -0.0015, -0.102), [0], [1, 0.95, 0.94], true)
    // knuckles, the cords running back from them, and the pad at the root of the thumb
    for (let i = 0; i < pos.length; i += 3) {
      const x = pos[i], y = pos[i + 1], z = pos[i + 2]; if (z > 0.01) continue
      if (y > 0.004) for (const [fx, , fz] of FINGERS) { const cx = fx * (0.45 + 0.55 * clamp(z / fz)), a = Math.exp(-(((x - cx) / 0.0052) ** 2)); pos[i + 1] += a * (0.0011 * clamp(-z * 40) + 0.0028 * Math.exp(-(((z - fz - 0.003) / 0.0085) ** 2))) - 0.0006 * clamp(-z * 30) }
      else if (y < -0.004) { pos[i + 1] -= 0.0042 * Math.exp(-(((x + 0.021) / 0.013) ** 2) - ((z + 0.038) / 0.022) ** 2) + 0.0026 * Math.exp(-(((x - 0.026) / 0.012) ** 2) - ((z + 0.045) / 0.028) ** 2) - 0.0018 * Math.exp(-(((x - 0.002) / 0.014) ** 2) - ((z + 0.055) / 0.018) ** 2) }
    } }
  const digit = (p, len, R, side, thumb) => {
    const d = thumb ? V(-0.66, -0.2, -0.72).normalize() : V(-side, -0.03, -1).normalize(), up = thumb ? V(-0.5, 0.85, 0.12) : Y.clone(), x = V().crossVectors(d, up).normalize(); up.crossVectors(x, d).normalize()
    const parts = thumb ? [0.46, 0.3, 0.24] : [0.44, 0.3, 0.26], b0 = bones.length, at = [0, parts[0], parts[0] + parts[1], 1], N = 18, st = 28; let was = null
    for (let i = 0; i < 3; i++) bones.push({ p: p.clone().addScaledVector(d, at[i] * len), up: i ? bones.length - 1 : 0, x: x.clone() })
    for (let i = 0; i <= st; i++) {
      const t = i / st, k = t * 1.0, j = t < at[1] ? 0 : t < at[2] ? 1 : 2, near = [1, 2].map((q) => Math.abs(t - at[q])), jn = Math.min(...near), bump = Math.exp(-((jn / 0.055) ** 2)), tip = t > 0.84 ? Math.sqrt(Math.max(0, 1 - ((t - 0.84) / 0.16) ** 2)) : 1, base = Math.exp(-((t / 0.12) ** 2))
      part = t; const pad = Math.exp(-(((t - 0.22) / 0.1) ** 2)) + Math.exp(-(((t - 0.59) / 0.07) ** 2)) + 1.3 * Math.exp(-(((t - 0.87) / 0.07) ** 2)) // soft between the joints, narrow at them
      const w = R * (1.08 - 0.26 * t + bump * 0.03 + pad * 0.035 + base * (thumb ? 0.55 : 0.3)) * tip, h = R * (1.0 - 0.26 * t + bump * 0.02 + pad * 0.09 + base * (thumb ? 0.25 : 0.26)) * tip, blend = (q) => clamp((t - at[q] + 0.05) / 0.1)
      const [a, b, m] = i === 0 ? [0, b0, 0.5] : j === 0 && t < at[1] - 0.05 ? [b0, b0, 0] : t < at[1] + 0.05 ? [b0, b0 + 1, blend(1)] : t < at[2] - 0.05 ? [b0 + 1, b0 + 1, 0] : t < at[2] + 0.05 ? [b0 + 1, b0 + 2, blend(2)] : [b0 + 2, b0 + 2, 0]
      const c = p.clone().addScaledVector(d, k * len - 0.004).addScaledVector(up, -0.0006 * t - R * pad * 0.055 * tip), q = ring(c, x, up, Math.max(0.0006, w), Math.max(0.0006, h), [a, b, m], skin(bump * 0.06 + (t > 0.8 ? 0.05 : 0), 0), N, 1.05); if (was !== null) join(was, q, N); was = q
    }
    cap(was, N, p.clone().addScaledVector(d, len - 0.0038), [b0 + 2], [1, 0.93, 0.92], true)
    // the nail: a small plate set into the top of the last joint
    const nb = pos.length / 3, nu = 7, nv = 6; for (let i = 0; i <= nv; i++) for (let u = 0; u <= nu; u++) { const a = (u / nu - 0.5) * 1.9, t = 0.835 + (i / nv) * 0.15, e = i / nv, edge = Math.min(u, nu - u, i) === 0, rr = R * (i > nv - 2 ? 0.7 : 0.785) * (i === nv ? 0.88 : 1), P = p.clone().addScaledVector(d, t * len - 0.004).addScaledVector(x, Math.sin(a) * rr * 0.95).addScaledVector(up, Math.cos(a) * rr * 1.04 - (edge ? 0.0008 : 0) + 0.0002); pos.push(P.x, P.y, P.z); const c = e > 0.86 ? [1.28, 1.24, 1.18] : [1.12, 1.0, 0.98]; col.push(...c); along.push(-3, 0); si.push(b0 + 2, 0, 0, 0); sw.push(1, 0, 0, 0) }
    for (let i = 0; i < nv; i++) for (let u = 0; u < nu; u++) { const a = nb + i * (nu + 1) + u, b = a + nu + 1; ix.push(a, a + 1, b, a + 1, b + 1, b) }
  }
  for (const [x, y, z, l, R, s] of FINGERS) digit(V(x, y, z), l, R, s)
  digit(V(-0.0225, -0.0065, -0.03), 0.076, 0.0106, 0, true)
  bones.push({ p: V(0, 0, 0), up: 0 }) // 16: the stump of the forearm, which follows the arm and not the hand, so a bent wrist has no gap
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('along', new THREE.Float32BufferAttribute(along, 2)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); g.setIndex(ix); g.computeVertexNormals()
  // for grip.js: the joints of each digit, where it ends, how thick it is
  const joints = [...FINGERS.map(([, , , l, R]) => [l, R]), [0.076, 0.0106]].map(([l, R], f) => { const b = bones.slice(1 + f * 3, 4 + f * 3), d = b[1].p.clone().sub(b[0].p).normalize(); return { p: b.map((o) => o.p), tip: b[0].p.clone().addScaledVector(d, l - 0.006), x: b[0].x, R } })
  return { g, bones, joints }
}
let made = null
/** One hand. curl(fingers 0..1, thumb 0..1, point) bends it; the wrist is its origin. */
function hand(skin, right) {
  made ??= handGeometry(); const bones = made.bones.map((b) => { const o = new THREE.Bone(); o.userData = b; return o })
  bones.forEach((o, i) => { const b = o.userData, u = b.up >= 0 ? made.bones[b.up].p : null; if (i) { o.position.copy(b.p); if (b.up > 0) o.position.sub(u); bones[b.up].add(o) } })
  const m = new THREE.SkinnedMesh(made.g, skin), g = new THREE.Group(); m.add(bones[0]); m.bind(new THREE.Skeleton(bones)); m.boundingSphere = new THREE.Sphere(V(0, 0, 0.12), 0.42); m.receiveShadow = true; m.scale.x = right ? 1 : -1; g.add(m)
  if (skin.userData.line) { const o = new THREE.SkinnedMesh(made.g, skin.userData.line); o.bind(m.skeleton, m.bindMatrix); o.boundingSphere = m.boundingSphere; o.scale.x = m.scale.x; g.add(o) } // the hair-thin line round everything you can touch
  const now = new Array(15).fill(0), to = new Array(15).fill(0), via = new Array(15).fill(0); let done = 1e9
  // under a sleeve the forearm draws in, so no skin shows through the cloth
  g.userData.wrist = (q, bare, long) => { bones[16].quaternion.set(q.x, right ? q.y : -q.y, right ? q.z : -q.z, q.w); bare ? bones[16].scale.set(1, 1, long) : bones[16].scale.set(0.68, 0.68, 0.17) }
  // angles: how far each of the fifteen joints is bent
  g.userData.pose = (angles, dt = 1, l = 14) => {
    // each starts gently and stops gently, the forefinger first and the little finger last
    let sum = 0; for (let i = 0; i < 15; i++) { const f = Math.floor(i / 3), k = 1 - Math.exp(-l * 1.9 * (f === 4 ? 1 : 1.12 - f * 0.12) * dt); via[i] += (angles[i] - via[i]) * k; now[i] += (via[i] - now[i]) * k; sum += now[i] * (i + 1) } if (Math.abs(sum - done) < 1e-4) return; done = sum
    for (let i = 0; i < 15; i++) bones[1 + i].quaternion.setFromAxisAngle(made.bones[1 + i].x, -now[i])
  }
  g.userData.curl = (f, t = f, one = 0, dt = 1, l = 11) => {
    for (let i = 0; i < 4; i++) { const c = i === 0 ? f * (1 - one) + 0.04 * one : f * (0.76 + i * 0.13); for (let j = 0; j < 3; j++) to[i * 3 + j] = c * [1.05, 1.45, 0.9][j] }
    for (let j = 0; j < 3; j++) to[12 + j] = t * [0.35, 0.75, 0.8][j]; g.userData.pose(to, dt, l)
  }
  g.userData.curl(0.3); return g
}
/** Cloth round a limb: a tube with folds, from a to b along -z. */
function tubeOf(len, r0, r1, { seed = 1, n = 30, m = 22, fold = 0.05, flat = 1, bend = 0 } = {}) {
  const p = [], uv = [], ix = []
  for (let i = 0; i <= m; i++) for (let j = 0; j <= n; j++) { const t = i / m, a = (j / n) * PI * 2, R = (r0 + (r1 - r0) * t) * (1 + fbm(Math.cos(a) * 1.3 + seed, t * len * 16, Math.sin(a) * 1.3, 3) * fold * 2 + Math.sin(t * len * 74 + Math.sin(a + seed) * 1.6) * fold * 0.28); p.push(Math.cos(a) * R, Math.sin(a) * R * flat - bend * Math.sin(t * PI), -t * len); uv.push(a * r0 * 4, t * len * 4) }
  for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) { const a = i * (n + 1) + j, b = a + n + 1; ix.push(a, a + 1, b, a + 1, b + 1, b) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals()
  const N = g.attributes.normal; for (let i = 0; i <= m; i++) { const a = i * (n + 1), b = a + n; const x = N.getX(a) + N.getX(b), y = N.getY(a) + N.getY(b), z = N.getZ(a) + N.getZ(b), l = Math.hypot(x, y, z) || 1; N.setXYZ(a, x / l, y / l, z / l); N.setXYZ(b, x / l, y / l, z / l) }
  return g
}
/** Skin, wet or dry. */
function skinOf() {
  const m = new THREE.MeshStandardMaterial({ color: SKINS[2], vertexColors: true, roughness: 0.6, envMapIntensity: 0.8 })
  // painted: a few drawn creases where a hand has them, and the same calm light as everything else
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 along; varying vec2 vK; varying vec3 vS;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvS = position; vK = along;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec2 vK; varying vec3 vS; float crease = 1., uPat = 0.;
      float pen(float d, float w){ float f = fwidth(d) * .8; return (1. - smoothstep(w - f * .4, w + f, abs(d))) * min(1., w * 1.6 / f); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      { float under = (1. - smoothstep(-.35, .05, vK.y)), top = smoothstep(.45, .8, vK.y), k = 0.; vec3 p = vS;
        if (vK.x >= 0.) { float a = vK.x - .44, b = vK.x - .74; k = under * max(max(pen(a, .007), pen(b, .006)), pen(vK.x - .075, .007) * .8); k = max(k, top * .5 * max(max(pen(a, .005), pen(abs(a) - .036, .004)), pen(b, .004))); }
        else if (vK.x > -2. && p.y < .002 && p.z < .02) {
          float x = clamp((.036 - p.x) / .052, 0., 1.), on = step(.0, x) * step(x, .97);
          k = pen(p.z + .062 + .021 * pow(x, 1.7), .0006) * on;                                  // heart
          float y = clamp((p.x + .034) / .058, 0., 1.); k = max(k, pen(p.z + .06 - .019 * y * y, .0006) * step(-.034, p.x) * (1. - smoothstep(.018, .026, p.x))); // head
          float r = length((p.xz - vec2(-.036, -.03)) * vec2(1., .92)); k = max(k, pen(r - .031, .0006) * step(-.034, p.x) * step(p.z, .0)); // round the thumb
          k = max(k, .7 * max(pen(p.z - .006, .0005), pen(p.z - .011, .0005))); k *= .85; }
        diffuseColor.rgb *= mix(vec3(1.), vec3(.66, .47, .42), k * .75); }`)
      .replace('#include <lights_physical_pars_fragment>', (q) => q + FLAT.light).replace('#include <lights_fragment_maps>', FLAT.env).replace('#include <lights_fragment_end>', (q) => q + FLAT.soft)
  }
  m.customProgramCacheKey = () => 'skin-flat'
  const line = (m.userData.line = new THREE.MeshBasicMaterial({ color: '#3a201a', side: THREE.BackSide })); line.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normalize(normal) * .00055;') }; line.customProgramCacheKey = () => 'skin-line'
  return m
}
/** Five small rises at the end of a foot. */
function toes(g, s) { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i), x = p.getX(i), y = p.getY(i), k = clamp((-z - 0.165) * 30); if (k > 0 && y > 0.012) p.setY(i, y - k * 0.0035 * (0.5 - 0.5 * Math.cos(((x + s * 0.006) / 0.0155) * PI * 2 + PI))) } }
const TH = 0.45, SH = 0.42 // thigh, shin
/** An elbow or a knee goes round the line of the limb, k of the way from where it was to where it should be: cutting across, it would flip over halfway. */
function swing(was, to, axis, k) {
  const a = V().copy(was).addScaledVector(axis, -was.dot(axis)); if (a.lengthSq() < 1e-6) return to; a.normalize()
  return to.copy(a).applyAxisAngle(axis, Math.atan2(V().crossVectors(a, to).dot(axis), a.dot(to)) * k)
}
const UP = 0.3, LOW = 0.45, ARM = 0.93, GIVE = 0.11 // upper arm, forearm, and the furthest a hand gets from the shoulder with both of them stretched
const TROUSER = '#363b42', SOCK = '#8f877a', PLAIN = '#cdc3b1'
/** What is never drawn: where clothes would be, there are only squares of one plain colour, with nothing behind them. */
const TILE = { uMid: { value: new THREE.Vector2() }, uPx: { value: 20 } }
function mosaic() {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, envMapIntensity: 0.8 })
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, TILE); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vQ;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvQ = position.xy;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vQ; uniform vec2 uMid; uniform float uPx;').replace('#include <color_fragment>', `#include <color_fragment>
      { vec2 b = floor((gl_FragCoord.xy - uMid) / uPx), c = (b + .5) * uPx + uMid - gl_FragCoord.xy, q = vQ + dFdx(vQ) * c.x + dFdy(vQ) * c.y; if (dot(q, q) > .7) discard;
        float h = fract(sin(dot(b, vec2(12.9898, 78.233))) * 43758.5453); diffuseColor.rgb *= .74 + .34 * h; }`)
  }
  m.customProgramCacheKey = () => 'mosaic'; return m
}
const dim = (c, k) => '#' + new THREE.Color(c).multiplyScalar(k).getHexString()

/** An upper arm for each side, bare: 1 long, from the shoulder along -z, round over the shoulder. */
const uppers = (M, mat, c) => [0, 1].map(() => kit(M, (K) => K.add(lathe([[0, -0.2], [0.03, -0.18], [0.049, -0.12], [0.06, -0.03], [0.063, 0.08], [0.061, 0.3], [0.0575, 0.6], [0.057, 1]], { seg: 28, smooth: 40 }).rotateX(-PI / 2).scale(1, 0.92, 1), mat, c)))
export class Body {
  constructor(world) { this.w = world; this.damp = 0; this.g = null; this.sat = V(); this.reach = { k: 0, to: V(0, 0, 0), t: 0 }; this.k = { up: 0 }; this.a = V(); this.b = V(); this.c = V(); this.d = V(); this.q = new THREE.Quaternion(); this.m = new THREE.Matrix4(); this.pos = [V(), V()]; this.fits = new WeakMap(); this.act = null; this.foam = 0; this.gel = 0; this.rot = [new THREE.Quaternion(), new THREE.Quaternion()] }
  /** A hand goes out to this, touches it, and comes back. knock: with the knuckles, three times. */
  touch(p, knock = false) { Object.assign(this.reach, { t: 0, knock, on: true }).to.set(...p) }
  /** Every piece of you. */
  all() { if (!this.g && !this.#make()) return []; this.#dress(false); const l = []; this.g.traverse((m) => m.isMesh && l.push(m)); return l }
  #make() {
    const M = this.w.wear; if (!M) return false
    this.M = M; this.g = new THREE.Group(); this.g.userData.air = true; this.g.name = 'you'
    this.skin = skinOf(); this.flesh = new THREE.MeshStandardMaterial({ color: SKINS[2], roughness: 0.6, envMapIntensity: 0.8 })
    this.arms = [1, -1].map((s) => { const g = new THREE.Group(), h = hand(this.skin, s > 0), sleeve = new THREE.Group(); g.add(h, sleeve); g.userData = { h, sleeve, suds: this.#suds(sleeve, h) }; this.g.add(g); return g })
    this.blob = kit(M, (K) => K.add(new THREE.SphereGeometry(0.013, 20, 14).scale(1.3, 0.55, 1), 'liquid', '#dfe6d6', { p: [0, -0.021, -0.058] })); this.arms[1].add(this.blob)
    this.legs = [1, -1].map((s) => {
      const thigh = new THREE.Group(), shin = new THREE.Group(), leg = new Limb(M, 'linen', TROUSER, { name: s > 0 ? 'right-leg' : 'left-leg', a: TH, b: SH, seed: s + 5, prof: [[-0.03, 0.08], [0, 0.083], [0.16, 0.078], [0.34, 0.069], [TH, 0.0665], [0.58, 0.066], [0.72, 0.061], [0.84, 0.0575], [0.872, 0.059]] })
      const foot = new THREE.Group(), sock = kit(M, (K) => { // a knitted sock: heel, instep, toes; and its cuff up inside the trouser leg
        const p = [], ix = [], uv = [], n = 24, L = [[0.052, 0.03, 0.012, 0.012], [0.05, 0.036, 0.026, 0.03], [0.036, 0.044, 0.034, 0.044], [0.008, 0.048, 0.036, 0.049], [-0.03, 0.046, 0.037, 0.045], [-0.07, 0.038, 0.041, 0.037], [-0.115, 0.031, 0.0455, 0.03], [-0.155, 0.025, 0.0462, 0.0235], [-0.175, 0.0225, 0.0435, 0.0205], [-0.19, 0.021, 0.0365, 0.018], [-0.203, 0.02, 0.025, 0.0135], [-0.209, 0.019, 0.008, 0.005]]
        L.forEach(([z, y, rx, ry], i) => { for (let j = 0; j <= n; j++) { const a = (j / n) * PI * 2; p.push(Math.cos(a) * rx + (z < -0.1 ? -s * (z + 0.1) * -0.09 : 0), Math.max(0.002, y + Math.sin(a) * ry), z); uv.push(j / n, z * 4) } if (i) for (let j = 0; j < n; j++) { const a = (i - 1) * (n + 1) + j, b = a + n + 1; ix.push(a, a + 1, b, a + 1, b + 1, b) } })
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); toes(g, s); g.computeVertexNormals(); K.add(g, 'knit', SOCK); K.add(tube([[-0.036, 0.034, -0.166], [-0.02, 0.046, -0.172], [0, 0.0485, -0.174], [0.02, 0.046, -0.172], [0.036, 0.034, -0.166]].map(([x, y, z]) => [x + s * -0.006, y, z]), 0.0011, { seg: 20, rs: 6 }), 'knit', '#7d7568')
        K.add(lathe([[0.036, 0.03], [0.037, 0.075], [0.04, 0.13]], { seg: 26 }), 'knit', SOCK, { p: [0, 0, 0.012] })
      })
      const calf = new THREE.Group(); calf.add(new THREE.Mesh(lathe([[0, -0.05], [0.036, -0.036], [0.052, -0.01], [0.054, 0.02], [0.05, 0.07], [0.0535, 0.13], [0.052, 0.19], [0.044, 0.27], [0.036, 0.34], [0.034, 0.39], [0.037, SH]], { seg: 28, smooth: 60 }).rotateX(-PI / 2), this.flesh)) // a bare shin, from the knee
      const heap = kit(M, (K) => { for (const [y, r, q] of [[0.035, 0.066, 0.03], [0.07, 0.071, 0.028], [0.105, 0.064, 0.026], [0.135, 0.056, 0.02]]) K.add(new THREE.TorusGeometry(r, q, 14, 40).rotateX(PI / 2).scale(1, 0.75, 1), 'linen', TROUSER, { p: [Math.sin(y * 60) * 0.006, y, 0.02], r: [Math.sin(y * 90) * 0.12, 0, Math.cos(y * 70) * 0.1] }) }) // trousers, let down round the ankle
      const cloth = []; sock.traverse((o) => o.isMesh && cloth.push([o, o.material])); foot.add(sock); this.g.add(thigh, shin, foot, calf, heap, leg.mesh); return { s, leg, thigh, shin, foot, sock, calf, heap, cloth, shoes: {}, at: V(), knee: V(), hip: V() }
    })
    const tiles = mosaic(), quad = new THREE.PlaneGeometry(2.4, 2.4), vp = new THREE.Vector4(), mid = V(), size = V(); this.tiles = Array.from({ length: 13 }, () => { // they face whoever is looking
      const q = new THREE.Mesh(quad, tiles); q.frustumCulled = false; this.g.add(q)
      q.onBeforeRender = (r, s, c) => { r.getCurrentViewport(vp); mid.copy(this.tiles[0].position).project(c); TILE.uMid.value.set(vp.x + (mid.x + 1) / 2 * vp.z, vp.y + (mid.y + 1) / 2 * vp.w); TILE.uPx.value = Math.max(4, vp.w / 26); tiles.uniformsNeedUpdate = true; q.matrixWorld.compose(q.position, c.quaternion, size.setScalar(q.userData.r)) }; return q
    }); this.tiles.material = tiles
    this.trunk = new THREE.Group(); this.g.add(this.trunk); this.hem = kit(M, (K) => K.add(tubeOf(0.24, 0.158, 0.15, { seed: 3, fold: 0.03, flat: 0.66 }), 'linen', TROUSER)); this.trunk.add(this.hem)
    this.g.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.userData.moves = true } }); this.dressed = null; return true
  }
  /** For out of doors: a felt clog with a thick sole. */
  #clog(M, s, c = '#5b6157') {
    return kit(M, (K) => {
      const n = 28, ring = (L, mat, c, cut) => { const p = [], uv = [], ix = []; L.forEach(([z, w, h, y = 0], i) => { for (let j = 0; j <= n; j++) { const a = (j / n) * PI * 2, x = Math.cos(a), q = Math.sin(a); p.push(x * w - (z < -0.08 ? s * (z + 0.08) * -0.09 : 0), Math.max(y, y + h * 0.42 + q * h * (q < 0 ? 0.42 : 0.58)), z); uv.push(j / n, z * 5) } if (i) for (let j = 0; j < n; j++) { const a = (i - 1) * (n + 1) + j, b = a + n + 1; if (!cut?.(L[i][0], ((j + 0.5) / n) * PI * 2)) ix.push(a, a + 1, b, a + 1, b + 1, b) } }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); K.add(g, mat, c) }
      ring([[0.068, 0.002, 0.018], [0.062, 0.026, 0.02], [0.04, 0.04, 0.02], [0, 0.043, 0.02], [-0.06, 0.047, 0.02], [-0.13, 0.054, 0.02], [-0.18, 0.05, 0.022], [-0.212, 0.036, 0.022], [-0.226, 0.002, 0.018]], 'soil', '#2e2a26')
      ring([[0.066, 0.004, 0.02, 0.014], [0.06, 0.027, 0.05, 0.014], [0.042, 0.041, 0.066, 0.014], [0, 0.0435, 0.07, 0.014], [-0.045, 0.0455, 0.078, 0.014], [-0.075, 0.0475, 0.077, 0.014], [-0.115, 0.0515, 0.066, 0.014], [-0.16, 0.0515, 0.052, 0.014], [-0.195, 0.042, 0.042, 0.014], [-0.215, 0.026, 0.03, 0.014], [-0.224, 0.003, 0.014, 0.018]], 'linen', c, (z, a) => z > -0.05 && Math.sin(a) > 0.5)
    })
  }
  /** Lather on a forearm and the back of a hand; how many of the bubbles there are is how soapy you are. */
  #suds(sleeve, h) {
    const r = rng(12), x = new THREE.Matrix4(), make = (n, at) => { const m = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), new THREE.MeshStandardMaterial({ color: '#f3f6f4', roughness: 0.32 }), n); for (let i = 0; i < n; i++) { const [px, py, pz] = at(i, n), s = r(0.0035, 0.0105); m.setMatrixAt(i, x.makeScale(s, s * 0.75, s).setPosition(px, py, pz)) } m.userData.moves = true; m.frustumCulled = false; m.count = 0; return m }
    const arm = make(110, () => { const a = r(-0.5, 3.6), z = 0.07 + Math.sqrt(r()) * 0.24 + r(-0.01, 0.01), q = 0.031 + z * 0.03; return [Math.cos(a) * q, Math.sin(a) * q * 0.86, z] }), back = make(46, () => [r(-0.034, 0.034), 0.0155 + r(0, 0.003), r(-0.085, 0)]); sleeve.add(arm); h.add(back); return [arm, back]
  }
  /** Sleeves and front, in what you are wearing. */
  #dress(bare) {
    const l = this.w.laundry, i = l.worn, knit = (KNITS[this.w.opt.knit] ?? KNITS.honey)[1], key = bare ? 'bare' : `${i}:${l.coat}:${knit}`; if (this.dressed === key) return; this.dressed = key
    // in layers, as you would put them on: a plain top, then what came off the rail, then a cardigan over a shirt or the coat over anything. Each shows a little past the next
    const [, c, mat] = i === null ? [0, PLAIN, 'linen'] : CLOTHES[i], jumper = mat === 'knit', over = l.coat ? COAT : jumper ? null : ['cardigan', knit, 'knit'], [, oc, om] = over ?? [0, c, mat], thick = om === 'knit', clear = (g) => { for (const c of [...g.children]) if (!c.isInstancedMesh) { c.traverse((o) => o.geometry?.dispose()); c.removeFromParent() } }
    if (bare) { this.bust?.forEach((q) => q.traverse((o) => o.isMesh && (o.material = this.flesh))); return this.arms.forEach((a) => { const s = a.userData.sleeve; clear(s); near(a, this.w) }) }
    this.arms.forEach((a, n) => { const s = a.userData.sleeve; clear(s); s.add(kit(this.M, (K) => { 
      if (over) K.at({ p: [0, 0, 0.112] }, () => K.add(tubeOf(0.036, 0.0505, 0.049, { seed: 4, m: 6, fold: 0.012, flat: 0.88 }), om, oc)); else K.at({ p: [0, 0, 0.044] }, () => K.add(tubeOf(0.036, 0.0365, 0.0385, { seed: 5, m: 5, fold: 0.006, flat: 0.86 }), 'linen', PLAIN)) /* turned back; and a shirt cuff showing under a jumper */; if (over) K.at({ p: [0, 0, 0.1] }, () => K.add(tubeOf(0.05, 0.0405, 0.0385, { seed: 8, m: 5, fold: 0.03, flat: 0.87 }), mat, c)); K.at({ p: [0, 0, 0.062] }, () => K.add(tubeOf(0.046, jumper ? 0.0375 : 0.041, jumper ? 0.0355 : 0.0405, { seed: 8, m: 5, fold: jumper ? 0.012 : 0.006, flat: 0.86 }), mat, `${c}`)) })) })
    for (const q of this.sleeves ?? []) q.dispose() // one piece each, from the shoulder to the wrist
    { const e = LOW - (over ? 0.074 : 0.046), r = thick ? 0.063 : 0.059; this.sleeves = [1, -1].map((s, n) => new Limb(this.M, om, oc, { name: s > 0 ? 'right-arm' : 'left-arm', a: UP, b: LOW, seed: n * 3 + 2, flat: 0.9, fold: thick ? 0.03 : 0.045, prof: [[-0.062, 0.004], [-0.055, 0.03], [-0.036, 0.05], [-0.008, 0.061], [0.03, 0.0645], [0.1, 0.063], [0.2, 0.06], [UP, r], [UP + 0.1, r - 0.003], [UP + e * 0.7, thick ? 0.05 : 0.049], [UP + e, thick ? 0.0445 : 0.043]] })); this.g.add(...this.sleeves.map((q) => q.mesh)) }
    if (this.front) { this.front.traverse(o => o.geometry?.dispose()); this.front.removeFromParent() }
    this.front = kit(this.M, (K) => { K.add(torso(), mat, c); if (jumper) K.add(new THREE.TorusGeometry(0.064, 0.0065, 8, 36), mat, dim(c, 0.86), { p: [0, 0, 0.046] }); else for (const d of [0.05, 0.12, 0.19, 0.26, 0.33, 0.4]) K.add(new THREE.CylinderGeometry(0.0055, 0.0055, 0.003, 14), 'wood', '#8a6a48', { p: [0, form(d)[1] + 0.0015, -d] }); if (!jumper) for (const s of [-1, 1]) K.add(sheet(30, 10, (u, v) => { const a = Math.PI / 2 + s * (0.07 + u * 3.1), p = Math.exp(-u * 9), R = 0.063 + Math.sin(v * 2.2) * 0.02 + p * v * 0.012; return V(Math.cos(a) * R, Math.sin(a) * R * 1.03, 0.043 + Math.sin(Math.min(1, v * 3) * 1.57) * 0.006 - v * (0.03 + p * 0.032) - p * 0.012) }, { lu: 0.2, lv: 0.03 }), mat, dim(c, 0.94)) }); { const all = []; this.front.traverse((m) => m.isMesh && all.push(m)); this.front = new THREE.Group(); this.spine = all.map((m) => { const q = skinned(m, ['chest', 'hips'], [0, 0], (x, y, z) => [[0, 1 - bendAt(-z)], [1, bendAt(-z)]]); this.front.add(q); return q.skeleton.bones }) } this.trunk.add(this.front) // the waist turns under the chest
    for (const q of this.drapes ?? []) { q.g.removeFromParent(); q.g.geometry.dispose() }
    this.drapes = [new Drape(this.M[mat], c, { cloth: mat, from: 0.38, to: jumper ? 0.57 : 0.63, off: 0.008, folds: 6 }), ...(jumper ? [new Drape(this.M.linen, PLAIN, { from: 0.45, to: 0.612, off: 0.002, folds: 6 })] : []), ...(over ? [new Drape(this.M[om], oc, { cloth: l.coat ? 'painted' : om, from: -0.036, to: l.coat ? 0.92 : 0.74, off: 0.018, gap: l.coat ? 0.7 : 0.85, folds: 8, thick: 0.006, trim: dim(oc, 0.72) })] : [])]; this.trunk.add(...this.drapes.map((q) => q.g))
    this.bust?.forEach(q => { q.traverse(o => o.geometry?.dispose()); q.removeFromParent() }); this.g.add(...(this.bust = uppers(this.M, om, oc)))
    this.g.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.userData.moves = true } }); for (const a of [...this.arms, ...this.bust, ...this.sleeves.map((q) => q.mesh)]) near(a, this.w); this.tucked = null
  }
  /** Points a limb made along -z from a to b. */
  #along(o, a, b, up) { o.position.copy(a); this.m.lookAt(a, b, up); o.quaternion.setFromRotationMatrix(this.m) }
  step(dt) {
    const w = this.w, dip = w.dipping, seat = w.seat ?? (dip === null ? null : SEATS.tub), bath = seat?.room === 'bath', bare = ((bath && seat.eye[0] < 2.6) || w.inShower) && w.laundry.worn === null, on = w.opt.body !== false && !w.free && !w.shot && !w.doll.out && w.rooms[w.eyeRoom]?.scene
    this.close = ['perch', 'cradle', 'stroke', 'tease'].includes(this.act?.kind) // round a small animal: there the fur has to cover what is behind it
    if (this.act) this.act.t += dt; this.foam = Math.max(0, this.foam - (w.inShower && w.on_.shower && !this.act ? dt / 7 : w.place === 'bath' ? 0 : dt / 5)); if (this.foam > 0.01 && w.inShower && w.on_.shower) w.wake()
    if (!on) { if (this.g) this.g.visible = false; this.seen = false; return }
    if (!this.g && !this.#make()) return
    this.#dress(bare); for (const a of this.arms) a.userData.suds.forEach((q, i) => { q.count = Math.round([110, 46][i] * this.foam) }); this.blob.visible = this.gel > 0.02; this.blob.scale.set(1, 1, 1).multiplyScalar(0.3 + 0.7 * this.gel); if ((w.inShower && w.on_.shower) || bath || w.wet) this.damp = 1; else this.damp = Math.max(0, this.damp - dt / 150); this.skin.roughness = bare ? 0.34 : 0.6 - 0.32 * this.damp; const sc = w.rooms[w.eyeRoom].scene; if (this.g.parent !== sc) sc.add(this.g); this.g.visible = true
    this.skin.color.set(SKINS[w.opt.skin ?? 2]); this.flesh.color.copy(this.skin.color); this.tiles.material.color.copy(this.skin.color); const loo = seat === SEATS.toilet; this.skin.userData.line?.color.copy(this.skin.color).multiplyScalar(0.34)
    if (this.built !== w.opt.build) { // a man's hands are a little longer and broader, a woman's slimmer; the clothes are as loose on both
      const [H, wide, foot] = BUILD[(this.built = w.opt.build)] ?? BUILD.none; for (const a of this.arms) { a.userData.h.scale.set(H * wide, H * wide, H); a.userData.wide = 0.5 + wide * 0.5 } for (const l of this.legs) l.foot.scale.setScalar(foot); this.trunk.scale.set(0.35 + 0.65 * H * wide, 1, 1); this.fits = new WeakMap()
    }
    const m = w.me, cam = w.cam, eye = cam.position
    this.pace = w.blend ? Math.min(1, 0.06 + (w.blend.t * 3.2) ** 2) : Math.min(1, (this.pace ?? 1) + dt * 4) // a limb sets off gently: nothing starts at full speed, nor goes over to it at once
    const bed = seat ? seat === SEATS.bed : w.onBed, B = bed && seat ? w.bedding : 1, down = ease(clamp((B - 0.36) / 0.36)), back = ease(clamp((B - 0.6) / 0.4)), yaw = this.#face(seat ? this.#facing(seat, down) : m.yaw, dt), f = this.c.set(Math.sin(yaw), 0, Math.cos(yaw)).clone(), r = V(-Math.cos(yaw), 0, Math.sin(yaw))
    // sitting down and getting up, your hands and feet come along with you, and round with you; from there they find their place
    { const was = (this.eye0 ??= eye.clone()), dy = yaw - (this.yaw0 ?? yaw), turn = Math.atan2(Math.sin(dy), Math.cos(dy)); this.yaw0 = yaw; if (w.blend && this.seen && was.distanceTo(eye) < 0.3) for (const p of [...this.pos, ...this.legs.map((l) => l.at)]) p.sub(was).applyAxisAngle(this.b.set(0, 1, 0), turn).add(eye); was.copy(eye) }
    const floor = seat ? point(seat.room, [seat.eye[0], seat.foot ?? 0, seat.eye[2]]).y : (w.foot ?? 0), lying = seat && bed, pond = seat === SEATS.pond
    // the trunk hangs a little behind your eyes, so looking down you see past it
    const neck = V(eye.x, eye.y - (w.bob ?? 0) * 0.6, eye.z).addScaledVector(f, -0.13 - clamp(-m.pitch) * 0.05), hip = neck.clone().addScaledVector(f, seat ? -0.02 : -0.05); hip.y = Math.max(neck.y - (seat ? 0.66 : w.low ? 0.6 : 0.68), floor + (seat?.cross ? 0.1 : 0.2)); if (seat?.top !== undefined) hip.y = Math.max(hip.y, point(seat.room, [0, seat.top, 0]).y + 0.085) // your legs lie on the seat; they used to run through it
    if (lying) hip.lerp(neck.clone().addScaledVector(f, 0.56), back).setY(point(seat.room, [0, 0.67, 0]).y)
    { const off = hip.clone().sub(neck); if (w.blend && this.seen) hip.copy(neck).add(this.sat.lerp(off, 1 - Math.exp(-9 * this.pace * dt))); else this.sat.copy(off) } // your hips come up off the chair, they are not suddenly above it
    const legs = (!lying || back < 0.5 || w.isOn('covers')) && (pond || !w.wet) && !w.kneel; this.trunk.visible = !bare; if (this.tucked !== lying) near(this.trunk, w, !(this.tucked = lying)); for (const l of this.legs) { l.foot.visible = legs; l.leg.mesh.visible = legs && !bare && !loo; l.calf.visible = legs && (bare || loo); l.heap.visible = legs && loo; for (const [o, m] of l.cloth) o.material = bare ? this.flesh : m } this.hem.visible = !loo
    const top = neck.clone(); if (lying) top.addScaledVector(f, 0.07 * back); top.y -= 0.2; this.trunk.position.copy(top); this.m.lookAt(top, hip, lying ? f.clone().lerp(V(0, 1, 0), back).normalize() : f); this.trunk.quaternion.setFromRotationMatrix(this.m); this.hem.position.z = -0.43
    if (this.trunk.visible) { const ph = (w.stride / 1.36) * PI * 2, go = seat ? 0 : clamp(w.vel / 1.2), out = ROOMS[w.eyeRoom]?.out, turn = Math.atan2(Math.sin(yaw - (this.hipYaw ?? yaw)), Math.cos(yaw - (this.hipYaw ?? yaw))); this.hipYaw = yaw - clamp(turn, -0.5, 0.5) * Math.exp(-7 * dt)
      // the hips turn with the leg that goes forward and come round a moment after the chest; the chest rises as you breathe
      const hips = this.q.setFromEuler(new THREE.Euler(0, Math.sin(ph) * 0.045 * go, Math.sin(ph) * 0.1 * go - clamp(turn, -0.5, 0.5) * 0.7)).clone(), breath = w.calm ? 0 : Math.sin(performance.now() / 1000 * 1.5) * 0.0022
      for (const [chest, hip] of this.spine) { chest.position.y = breath; hip.quaternion.copy(hips); hip.position.copy(PIVOT).negate().applyQuaternion(hips).add(PIVOT) } this.hem.quaternion.copy(hips); this.hem.position.set(0, 0, -0.43).sub(PIVOT).applyQuaternion(hips).add(PIVOT)
      this.trunk.updateMatrixWorld(); const inv = this.m.copy(this.trunk.matrixWorld).invert(), thighs = legs && this.legs[0].at.lengthSq() ? this.legs.map((l) => [l.hip.clone().applyMatrix4(inv), l.knee.clone().applyMatrix4(inv)]) : null
      for (const q of this.drapes) q.lay(q.swing.step(dt, { vel: seat ? 0 : w.vel, yaw, ph, out }), go, ph, seat, hips, thighs) }
    if (legs) {
      const go = clamp(w.vel / 1.2), ph = (w.stride / 1.36) * PI * 2, run = clamp((w.vel - 1.6) / 1.4), side = w.side0 ?? 0
      for (const l of this.legs) {
        const h = l.hip.copy(hip).addScaledVector(r, l.s * 0.085); if (lying || seat?.along) { this.#recline(l, h, f, r, lying ? down : dip === null ? ease(clamp(w.blend?.t ?? 1)) : ease(clamp((dip - 0.72) / 0.28)), dt, dip); continue }
        if (l.flat) { l.flat = false; l.at.addScaledVector(f, 0.045); l.at.y -= 0.075 } // from here on it is the sole that is kept, not the ankle
        const a = ph + (l.s > 0 ? 0 : PI), sw = Math.sin(a), lift = Math.max(0, Math.cos(a)), to = this.a.copy(hip).addScaledVector(r, l.s * (0.095 + (seat ? 0.02 : 0)))
        if (seat?.cross) { to.copy(hip).addScaledVector(f, l.s > 0 ? 0.4 : 0.27).addScaledVector(r, -l.s * 0.1); to.y = hip.y - 0.045 } // legs crossed
        else if (seat) { to.addScaledVector(f, 0.5); to.y = floor + 0.02 }
        else {
          // a foot that is down stays where it is while you pass over it; only the other one travels. Standing, a foot moves when you have turned too far from it.
          const v = Math.hypot(w.vx ?? 0, w.vz ?? 0), way = v > 0.15 ? this.c.set(w.vx / v, 0, w.vz / v) : this.c.copy(f), air = w.up > 0 || w.onBed || w.perched, under = (x, z) => clamp(w.ground0(x, z) - w.ground0(w.me.x, w.me.z), -0.22, 0.22), walk = v > 0.25 && go > 0.12
          const home = to.addScaledVector(f, walk ? 0.17 : 0.25 + (l.s > 0 ? 0.03 : -0.02)); if (walk) home.addScaledVector(way, 0.3 * go)
          let up = 0; const set = (p) => { (l.set ??= V()).copy(p); l.set.y = under(p.x, p.z); this.w.prints.add(p.x, floor + l.set.y, p.z, yaw, l.s) }
          if (air || !l.set || l.set.distanceTo(home) > 1.6 + 1) { if (air) l.set = null; else set(home) }
          else if (walk) { l.turn = 0; const down = Math.cos(a) <= 0; if (down && !l.down) set(home); if (!down) { if (l.down !== false) (l.from ??= V()).copy(l.set); const k = ease((sw + 1) / 2); home.lerpVectors(l.from ?? l.set, home, k); up = lift * (0.055 + run * 0.09); home.y = (l.from?.y ?? 0) * (1 - k) } else home.copy(l.set); l.down = down }
          else { l.down = undefined; const o = this.legs[l.s > 0 ? (this.legs[0] === l ? 1 : 0) : (this.legs[0] === l ? 1 : 0)]; if (!l.turn && !o.turn && Math.hypot(l.set.x - home.x, l.set.z - home.z) > 0.13) { l.turn = 1e-4; (l.from ??= V()).copy(l.set) }
            if (l.turn) { l.turn = Math.min(1, l.turn + dt / 0.26); const k = ease(l.turn); up = Math.sin(l.turn * PI) * 0.045; if (l.turn >= 1) { l.turn = 0; set(home) } else home.lerpVectors(l.from, home, k) } else home.copy(l.set) }
          to.y = floor + (air || !l.set ? 0 : under(to.x, to.z)) + (w.up > 0 ? w.up * 0.86 : 0) + (w.rise ?? 0) * 0.9 + up
        }
        if (!seat && !w.onBed && !w.perched) { const free = (k) => w.house.free(hip.x + (to.x - hip.x) * k, hip.z + (to.z - hip.z) * k, false, 0.05); let k = 1; while (k > 0.2 && !free(k + 0.45 * (k > 0.9))) k -= 0.1; to.x = hip.x + (to.x - hip.x) * k; to.z = hip.z + (to.z - hip.z) * k }
        l.at.lerp(to, this.seen && w.blend ? 1 - Math.exp(-9 * this.pace * dt) : l.at.lengthSq() && l.at.distanceTo(to) < 1 ? 1 - Math.exp(-30 * dt) : 1)
        const ank = this.b.copy(l.at).addScaledVector(f, -0.045); ank.y += 0.075
        const d = this.d.subVectors(ank, h), far = d.length(), D = Math.min(far, TH + SH - 0.004); if (D < far) { ank.addScaledVector(d, D / far - 1); l.at.addScaledVector(d, D / far - 1) } const x = clamp((TH * TH - SH * SH + D * D) / (2 * D), 0, TH), y = Math.sqrt(Math.max(0, TH * TH - x * x)); d.normalize()
        const bend = f.clone().multiplyScalar(seat?.cross ? 0.35 : 1).addScaledVector(r, l.s * (seat?.cross ? 1 : 0.1)); bend.addScaledVector(d, -bend.dot(d)).normalize(); if (this.seen && l.pole) swing(l.pole, bend, d, 1 - Math.exp(-(w.blend ? 9 * this.pace : 18) * dt)); (l.pole ??= V()).copy(bend) // the knee swings round, it does not turn up on the other side
        l.knee.copy(h).addScaledVector(d, x).addScaledVector(bend, y)
        this.#along(l.thigh, h, l.knee, f); const e = l.knee.clone().lerp(h, 0.02); this.#along(l.shin, e, ank, f); l.leg.pose(h, l.knee, ank, bend, dt, { out: ROOMS[w.eyeRoom]?.out })
        { const f = FEET[w.laundry.feet], c = pond ? null : f?.c ?? (ROOMS[w.place]?.out ? '#5b6157' : null); if (c && !bare && !l.shoes[c]) { const g = (l.shoes[c] = this.#clog(this.M, l.s, c)); g.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.userData.moves = true } }); l.foot.add(g) } for (const [k, g] of Object.entries(l.shoes)) g.visible = k === c && !bare && !loo }
        l.foot.position.copy(l.at).addScaledVector(f, -0.045 + 0.012); if (seat?.cross) { l.foot.position.copy(ank); l.foot.rotation.set(0.1, yaw + PI + l.s * 1.25, l.s * 0.9, 'YXZ') } else l.foot.rotation.set(w.up > 0 ? -0.5 : (-lift * 0.45 + Math.max(0, -sw) * 0.3) * go, yaw + PI + l.s * -0.12, 0, 'YXZ')
      }
    }
    if (bare || loo) for (const l of this.legs) { l.calf.position.copy(l.shin.position); l.calf.quaternion.copy(l.shin.quaternion); l.heap.position.copy(l.foot.position); l.heap.rotation.y = yaw + PI }
    this.seen = true; this.#cover(bare, loo, neck, hip); this.#hands(dt, neck, f, r, seat, bare, legs)
  }
  /** The squares over whatever has nothing on: all of you down to the knee in the bath and the shower, your lap on the lavatory. */
  #cover(bare, loo, neck, hip) {
    let n = 0; const put = (p, r) => { const q = this.tiles[n++]; q.position.copy(p); q.userData.r = r; q.visible = true }
    if (bare || loo) { put(hip, 0.2); if (bare) for (const [k, r] of [[0.3, 0.17], [0.5, 0.19], [0.75, 0.19]]) put(neck.clone().lerp(hip, k), r); for (const l of this.legs) for (const [k, r] of [[0.25, 0.13], [0.5, 0.12], [0.75, 0.105], [0.94, 0.09]]) put(l.hip.clone().lerp(l.knee, k), r) }
    for (; n < this.tiles.length; n++) this.tiles[n].visible = false
  }
  /** Lying down with the blanket off: legs out along the bed, knees a little up, toes to the ceiling. */
  /** Over the side of the bath: where an ankle is, t of the way in. The near leg goes first, the other after it, and then both slide out along the bottom. */
  #over(l, h, f, r, t) {
    const n = l.s < 0 ? 0 : 1, floor = point('bath', [1.25 - n * 0.03, 0.08, 1.08 + n * 0.2]), into = point('bath', [1.3 - n * 0.03, 0.27, 0.47 + n * 0.19]), here = this.a.copy(h).addScaledVector(r, l.s * 0.1).addScaledVector(f, 0.05).setY(floor.y)
    const near = ease(clamp(t / 0.2)), u = clamp((t - (n ? 0.47 : 0.23)) / 0.25), at = here.lerp(floor, near), up = Math.sin(near * PI) * 0.05
    return at.lerp(into, ease(clamp((u - 0.25) / 0.6))).setY(at.y + up + 0.6 * Math.sin(u * PI) ** 0.6)
  }
  #recline(l, h, f, r, k = 1, dt = 0.016, dip = null) { // k: 0 sat on the edge with both feet on the floor, 1 with your legs up on the bed
    if (!l.flat) { l.flat = true; l.at.addScaledVector(f, -0.045); l.at.y += 0.075 }
    const ank = this.b.copy(h).addScaledVector(f, 0.42 + 0.39 * k).addScaledVector(r, l.s * 0.035); ank.y = h.y - 0.03 - (h.y - 0.11) * (1 - k) ** 1.5 + Math.sin(k * PI) * 0.06; if (dip !== null && k < 1) ank.lerp(this.#over(l, h, f, r, dip), 1 - k); const soft = this.seen && l.pole, e = 1 - Math.exp(-(dip !== null && this.w.blend ? 24 : this.w.blend ? 9 * this.pace : 18) * dt); if (soft) ank.copy(l.at.lerp(ank, e))
    const d = this.d.subVectors(ank, h), far = d.length(), D = clamp(far, 0.05, TH + SH - 0.004), x = clamp((TH * TH - SH * SH + D * D) / (2 * D), 0, TH); if (D < far) ank.addScaledVector(d, D / far - 1); d.normalize(); l.at.copy(ank)
    const bend = dip === null ? V(0, 1, 0) : V(0, k, 0).addScaledVector(f, 1 - k); bend.addScaledVector(d, -bend.dot(d)).normalize(); if (soft) swing(l.pole, bend, d, e); (l.pole ??= V()).copy(bend)
    l.knee.copy(h).addScaledVector(d, x).addScaledVector(bend, Math.sqrt(Math.max(0, TH * TH - x * x))); this.#along(l.thigh, h, l.knee, V(0, 1, 0)); this.#along(l.shin, l.knee.clone().lerp(h, 0.02), ank, V(0, 1, 0)); l.leg.pose(h, l.knee, ank, V(0, 1, 0).addScaledVector(f, 0.4).normalize(), dt)
    l.foot.position.copy(ank).addScaledVector(f, 0.012 + 0.063 * k); l.foot.position.y -= 0.075 * (1 - k); l.foot.rotation.set(1.35 * k, Math.atan2(f.x, f.z) + PI + l.s * -0.2, 0, 'YXZ'); for (const g of Object.values(l.shoes)) g.visible = false; l.foot.position.y += 0.005
  }
  /** Sitting down, your lap stays where the chair is while you look about. */
  #facing(s, down) { const a = point(s.room, s.eye), b = point(s.room, s === SEATS.bed ? [s.eye[0] + Math.sin((down + (s.k ?? 0)) * PI / 2), 0, s.eye[2] + Math.cos((down + (s.k ?? 0)) * PI / 2)] : s.lap ?? s.look); return Math.atan2(b.x - a.x, b.z - a.z) }
  /** Sitting down and getting up, you turn round with your eyes, not all at once. */
  #face(to, dt) { const d = to - (this.yaw ?? to); return (this.yaw = this.w.blend && this.seen ? this.yaw + clamp(Math.atan2(Math.sin(d), Math.cos(d)) * (1 - Math.exp(-7 * this.pace * dt)), -5 * dt, 5 * dt) : to) }
  /** The end of your pointing finger, where a bird can sit. */
  perchAt() { const w = this.w; return this.g?.visible && this.act?.kind === 'perch' ? this.arms[0].localToWorld(V(-0.03, 0.0135, -0.135)) : w.cam.localToWorld(V(-0.03, -0.1, -0.52)) }
  /** Rubbing your hair, your arms, your shoulders; a palm held out: where a hand is in the middle of that. Everything as you see it. */
  #doing(n, s, C, D, elbow) {
    if (this.act.kind === 'stroke') return n ? null : this.#stroke()
    const { kind, t } = this.act, sponge = this.w.hands.held
    if (kind === 'perch' && n && this.act.rub > 0) { this.act.rub -= this.w.dt ?? 0.016; const o = this.w.birds.all.find((q) => q.hand)?.m, k = o?.s.size ?? 1, h = (o ? o.head.getWorldPosition(V()) : this.perchAt()).add(V(0, 0.026 * k, 0)).addScaledVector(D(-1, 0, 0), 0.02 * k), d = D(0.86, 0.12, -0.42), p = D(0.2, -0.75, -0.5); return [h.addScaledVector(d, -0.172 + Math.sin(t * 9) * 0.004).addScaledVector(D(0, 1, 0), Math.cos(t * 9) * 0.004), d, p, 0.5, 0.35, 0.8] }
    if (kind === 'perch') return n ? null : [C(0.1, -0.19 + Math.sin(t * 1.6) * 0.003, -0.4), D(-0.72, 0.12, -0.66), D(0, -1, -0.12), 0.72, 0.5, 1]
    if (kind === 'stretch') { // on the mat: where your hands are, k of the way into it
      const { pose, k } = this.act, L = this.level, from = this.restAt(s), m = (to, d, p, curl = 0.12) => [from.lerp(to, k), L(-s * 0.1, -0.1, 1, 1).lerp(d, k).normalize(), V(0, -1, 0).lerp(p, k).normalize(), curl, 0.15, 0]
      if (pose === 'up') { const at = m(L(s * 0.15, 0.36, 0.34), L(-s * 0.12, 1, 0.12, 1), L(-s, 0, 0.25, 1)); at[0].addScaledVector(L(1, 0, 0, 1), s * Math.sin(k * PI) * 0.3); return at }
      if (pose === 'fold') return m(L(s * 0.15, -0.585, 0.4), L(-s * 0.12, -0.06, 1, 1), V(0, -1, 0), 0.05)
      if (pose === 'still') return m(from.clone().add(V(0, 0.012, 0)), L(-s * 0.1, -0.1, 1, 1), V(0, -1, 0), 0.2)
      const w = pose === 'left' ? -1 : 1; return s === w ? m(L(w * 0.34, -0.72, -0.02), L(w * 0.5, -0.1, 0.85, 1), V(0, -1, 0)) : m(this.restAt(w).add(V(0, 0.02, 0)).add(L(-w * 0.05, 0, 0.02, 1).multiplyScalar(0.05)), L(w * 0.75, -0.1, 0.65, 1), V(0, -1, 0))
    }
    if (kind === 'hang') { const A = this.act, L = this.level, e = ease(clamp(t / 0.6)) * (1 - ease(clamp((t - (A.end ?? 1e9)) / 0.5))), d = L(0, 0.72, 0.6, 1), p = L(0, -0.5, 0.86, 1); return [this.restAt(s).lerp(A.bar[n].clone().addScaledVector(d, -0.084).addScaledVector(p, -0.03), e), d, p, 0.9 * e, 0.8, 0] }
    if (kind === 'skip') { const a = (this.w.yard.turn ?? 0) , L = this.level; return [L(s * 0.33, -0.56 + Math.cos(a) * 0.02, 0.24 - Math.sin(a) * 0.025).add(V(0, -(this.w.rise ?? 0) * 0.4, 0)), L(s * 0.55, -0.12, 0.8, 1), L(-s * 0.5, -0.75, 0.2, 1), 0.88, 0.8, 0] }
    if (kind === 'curl') { // off the rack, up to the shoulder and slowly down, one and then the other, and back again
      const A = this.act, L = this.level, q = A.rack[n ? 1 : 0], end = A.sec - 0.7, e = ease(clamp((t - 0.75) / 0.6)) * (1 - ease(clamp((t - end + 0.75) / 0.7))), u = ((t - 1.4) / 2 + (n ? 0.5 : 0)) % 1, k = t < 1.4 || t > end - 0.75 ? 0 : u < 0.5 ? Math.sin(u * PI * 2) ** 0.8 : 0
      const d0 = L(0, -0.45, 0.9, 1), p0 = L(0, -0.9, -0.4, 1), d1 = L(-s * 0.1, 0.9 * k - 0.2, 1 - k * 0.95, 1), p1 = L(0, 1 - k, -k - 0.1, 1), d = d0.lerp(d1, e).normalize(), p = p0.lerp(p1, e).normalize(), at = q.clone().addScaledVector(d, -0.078).addScaledVector(p, -0.03)
      return [at.lerp(L(s * (0.25 - k * 0.04), -0.6 + k * 0.36, 0.32 + Math.sin(k * PI) * 0.09), e), d, p, 0.88, 0.8, 0]
    }
    if (kind === 'change') {
      const lift = Math.sin(PI * clamp(t / 0.72))
      const open = ease(clamp((t - 0.5) / 0.32))
      return [C(s * (0.105 + open * 0.11), -0.52 + lift * 0.58, -0.3 + lift * 0.07),
        D(-s * 0.3, 0.52 + lift * 0.33, -0.65), D(-s * 0.65, -0.3, 0.85), 0.72 - open * 0.55, 0.6, 0]
    }
    if (kind === 'blanket') { // both hands take the hem and draw it up over you
      const L = this.level, e = glide((t - 0.55) / 1.25), on = glide(t / 0.5), off = 1 - glide((t - 2.1) / 0.5); return [this.restAt(s).lerp(L(s * 0.17, -0.2 - 0.05 * e, 0.62 - 0.36 * e), on * off), L(-s * 0.2, 0.1, 1, 1), V(0, -1, 0), 0.2 + 0.62 * glide((t - 0.35) / 0.25) * off, 0.65 * on * off, 0]
    }
    if (kind === 'sluice') { // the lather comes off: palms from your hair, down your face and neck, and away
      const u = (t % 1.5) / 1.5, e = ease(clamp(u / 0.72)), away_ = Math.sin(clamp((u - 0.72) / 0.28) * PI); return [C(s * (0.1 - 0.035 * e), 0.09 - 0.36 * e, -0.21 - 0.05 * e - 0.07 * away_), D(-s * (0.3 + 0.2 * e), 0.9 - 0.5 * e, -0.1), D(-s * 0.3, 0.05, 1), 0.2, 0.2, 0]
    }
    if (kind === 'palm') return n ? [C(-0.1, -0.2, -0.4), D(0.72, 0.06, -0.55), D(0.05, 1, 0.12), 0.24, 0.2, 0] : null
    if (kind === 'hair') { const p = t * 6.4 + n * 2.1; return [C(s * (0.132 + Math.sin(p) * 0.017), 0.062 + Math.cos(p) * 0.02, -0.235 + Math.sin(p * 0.5) * 0.014), D(-s * (0.42 + Math.sin(p) * 0.12), 0.86, 0.2), D(-s * 0.45, 0.05, 0.9), 0.42 + Math.sin(p * 1.0) * 0.17, 0.3, 0] }
    if (kind === 'rinse' || kind === 'face') { // under the tap, one hand over the other; or a cupful, up to your face
      const phase = kind === 'rinse' ? ease(clamp((t - 2.45) / 0.55)) : 0
      const B = this.act.to, u = (t % 1.8) / 1.8, e = kind === 'rinse' ? 0 : u < 0.36 ? 0 : u < 0.52 ? ease((u - 0.36) / 0.16) : u < 0.84 ? 1 : 1 - ease((u - 0.84) / 0.16), rub = kind === 'rinse' ? Math.sin(t * 7.5 + n * PI) * 0.032 : Math.sin(t * 13) * 0.013 * e, rubZ = kind === 'rinse' ? Math.cos(t * 7.5 + n * PI) * 0.02 : 0, rubY = kind === 'rinse' ? Math.sin(t * 3.8 + n * PI) * 0.016 : 0
      const cup = kind === 'rinse' ? [B.clone().addScaledVector(D(1, 0, 0), s * (0.048 + rub)).add(V(0, (n ? -0.014 : 0.014) + rubY, 0)).addScaledVector(D(0, 0, 1), 0.12 * (1 - phase) + rubZ * (1 - phase * 0.65)), D(-s * (0.72 - phase * 0.35), -0.12, -0.7), V(0, n ? 1 : -1 + phase * 2, phase * 0.35), 0.32 + rub * 3.5, 0.3] : [B.clone().addScaledVector(D(1, 0, 0), s * 0.052).add(V(0, -0.03, 0)).addScaledVector(D(0, 0, 1), 0.1), D(-s * 0.22, -0.1, -1), V(-s * 0.45, 1, 0).normalize(), 0.34, 0.3]
      const up = [C(s * 0.06, -0.145 + rub, -0.2), D(-s * 0.14, 0.96, -0.12), D(-s * 0.2, 0.1, 1)]
      return [this.reachable(n, cup[0].lerp(up[0], e), 0.72), cup[1].lerp(up[1], e).normalize(), cup[2].lerp(up[2], e).normalize(), cup[3] * (1 - e * 0.5), cup[4], 0]
    }
    if (kind === 'teeth') { if (n || !this.act.prop) return null; const q = this.act.prop, d = D(-0.28, 0.78, -0.5), p = D(-0.62, 0.05, 0.75); return [q.localToWorld(V(0, 0, 0.055)).addScaledVector(d, -0.085).addScaledVector(p, -0.024), d, p, 0.86, 0.75, 0] }
    if (kind === 'dry') { const c = this.#towelAt(t), low = c.low, w = 0.15 - low * 0.085; return [C(c.x + s * (w + (low ? Math.sin(t * 9 + n * PI) * 0.03 : 0)), c.y - 0.05, c.z + (n ? 0.012 : -0.004)), D(-s * (0.12 + low * 0.7), 0.8 - low * 0.55, -0.25 - low * 0.4), low ? D(0, n ? 0.9 : -0.9, -0.2) : D(-s * 0.25, 0.05, 1), 0.3, 0.25, 0] }
    if (kind === 'comb') { if (n) return null; const p = (t * 0.95) % 1, e = p < 0.72 ? ease(p / 0.72) : 1 - ease((p - 0.72) / 0.28), side = Math.floor(t * 0.95) % 3; return [C(0.17 - side * 0.035, 0.05 - e * 0.2, -0.2 - (p > 0.72 ? 0.03 : 0)), D(-0.5, 0.75, -0.2), D(-0.75, -0.1, 0.6), 0.8, 0.7, 0] }
    if (kind === 'plaster') return n ? [C(-0.05, -0.17, -0.36), D(0.78, 0.1, -0.55), D(0, -1, 0.1), 0.15, 0.2, 0] : [C(0.09 - Math.sin(t * 5) * 0.012, -0.135, -0.36), D(-0.8, -0.3, -0.4), D(-0.1, -0.9, 0.2), 0.4, 0.4, 1]
    // a small animal across your front: one arm under it, the other hand on its back
    if (kind === 'cradle') {
      const p = this.w.pets.arms, R = this.level; if (!p?.m) return null
      if (!n && this.act.rub > 0) { const u = 0.06 + (0.5 + 0.5 * Math.sin(t * 2.6)) * 0.6, [at, out, ahead] = [V(), V(), V()]; this.w.pets.back(p, u, at, out, ahead); const d = R(-0.7, 0, 0.5, 1).addScaledVector(out, 0); d.addScaledVector(out, -d.dot(out)).normalize(); this.act.p = p; this.act.u = u; return this.#rest(0, p, at.addScaledVector(out, 0.03).addScaledVector(d, -0.07), d, out.negate(), 0.55) }
      this.act.u = -1; const b = this.w.pets.balls(p), c = n ? b[7] : b[b.length - 1], k = V(c[0], c[1], c[2]) // the left hand flat under the chest, the right one round behind
      return n ? this.#rest(1, p, k.add(R(-0.075, -0.075, -0.015, 0).sub(this.w.cam.position)), R(0.93, 0.08, 0.3, 1), V(0, 1, 0), 0.5) : this.#rest(0, p, k.add(R(0.085, -0.055, -0.045, 0).sub(this.w.cam.position)), R(-0.8, -0.05, 0.62, 1), R(-0.42, 0.88, 0.2, 1), 0.7)
    }
    if (kind === 'slice') { if (n || !this.act.at.lengthSq()) return null; const P = this.act.at.clone().addScaledVector(D(0.4, -0.75, 0.6), 0.115); return [P, D(-0.35, 0.3, -0.9), D(-0.1, 0.95, 0.2), 0.32, 0.25, 0] } // carried on the fingers, from below
    if (kind === 'paper') { // off the roll, folded across the other hand, down out of sight, and over the edge
      const A = this.act, L = this.level, front = L(0.11, -0.3, 0.36); if (n) return t > 1.2 && t < 3.1 ? [L(-0.13, -0.33, 0.27), L(0.62, 0.02, 0.75, 1), V(0, 1, 0), 0.12, 0.1, 0] : null
      if (t < 1.7) { // take the end of it, draw it off towards you, and a short tug across the holder
        const e = ease(clamp((t - 0.7) / 0.75)), at = A.to.clone().add(V(0, -0.1, 0)), d = this.d.subVectors(at, this.w.cam.position).setY(0).normalize().clone(), tug = t > 1.48 ? Math.sin(clamp((t - 1.48) / 0.22) * PI) * 0.035 : 0
        return [this.reachable(0, at.addScaledVector(d, -0.15).add(V(0, 0.035, 0)), 0.9).lerp(front, e).add(V(0, -tug, 0)), d.lerp(L(-0.35, -0.12, 0.9, 1), e).normalize(), V(0, -1, 0), 0.3 + 0.32 * clamp((t - 0.45) * 5), 0.75 * clamp((t - 0.45) * 5), 0]
      }
      if (t < 3.1) { const f = ((t - 1.7) / 0.7) % 1, a = Math.sin(f * PI); return [L(0.12 - 0.1 * ease(f) + 0.02, -0.29 + a * 0.05, 0.33 - 0.02 * f), L(-0.75, -0.18, 0.55, 1), L(0.1, -1, 0.1, 1), 0.5, 0.6, 0] } // over, and over again
      if (t < 4.9) return [L(0.2, -0.72, -0.04 + Math.sin(t * 9) * 0.015), L(-0.3, -0.9, -0.2, 1), L(-1, 0, 0, 1), 0.5, 0.5, 0]
      { const open = clamp((t - 5.35) * 7), at = A.bowl ? this.reachable(0, A.bowl.clone().add(V(0, 0.42, 0)).addScaledVector(L(0, 0, 1, 1), -0.08), 0.86) : L(0.18, -0.68, -0.02); return [at, A.bowl ? L(-0.1, -0.35, 0.85, 1) : L(-0.3, -0.9, -0.2, 1), V(0, -1, 0), 0.62 - 0.55 * open, 0.6 - 0.5 * open, 0] }
    }
    if (kind === 'tease') return n ? null : [C(0.17 - (this.act.whip ?? 0) * 0.08, -0.2 + Math.sin(t * 2) * 0.006, -0.4), D(-0.12, 0.1, -1), D(-0.95, -0.25, 0), 0.92, 0.85, 0]
    // one arm held out, the other hand going up and down it; then the other way about; then shoulders
    const turn = sponge ? 0 : Math.floor(t / 1.5) % 3; if (turn === 2) { const p = t * 5 + n * 1.6; return [C(-s * (0.02 + Math.sin(p) * 0.02), -0.15 + n * 0.035 + Math.cos(p) * 0.022, -0.25 - n * 0.045), D(-s * 0.9, 0.42, 0.12), D(-s * 0.1, -0.25, 1), 0.3, 0.2, 0] }
    const still = turn === 0 ? 1 : 0, S = still ? -1 : 1, wrist = C(-S * 0.03, -0.105, -0.46); if (n === still) return [wrist, D(-S * 0.86, 0.16, -0.4), D(-S * 0.1, -0.9, 0.35), 0.2, 0.2, 0]
    const u = 0.03 + (0.5 + 0.5 * Math.sin(t * 5.2)) * 0.24, at = wrist.clone().lerp(elbow(S), u).addScaledVector(D(0, 1, 0.2), 0.053), d = D(S * 0.62, -0.12, -0.72); return [at.addScaledVector(d, -0.07), d, D(-S * 0.05, -1, -0.15), 0.42, 0.35, 0]
  }
  /** Breaststroke, arm s of it: reach, sweep round, in under your chest. Not going anywhere, a slow figure of eight. */
  #swim(s) {
    const w = this.w, L = this.level, q = w.stroke ?? 0, a = q * PI * 2, K = [[0, 0.06, -0.25, 0.6], [0.28, 0.07, -0.25, 0.62], [0.52, 0.42, -0.31, 0.34], [0.7, 0.24, -0.36, 0.2], [0.82, 0.07, -0.3, 0.28], [1, 0.06, -0.25, 0.6]]
    const i = Math.max(0, K.findIndex((k) => k[0] > q) - 1), [A, B] = [K[i], K[i + 1]], e = ease((q - A[0]) / (B[0] - A[0])), at = L(s * (A[1] + (B[1] - A[1]) * e), A[2] + (B[2] - A[2]) * e, A[3] + (B[3] - A[3]) * e), out = clamp(Math.sin((q - 0.28) * 5.4)) * (q > 0.28 ? 1 : 0)
    const still = L(s * (0.33 + Math.sin(a) * 0.07), -0.3 + Math.sin(a * 2) * 0.015, 0.36), go = w.afloat ?? 0
    return [still.lerp(at, go), L(s * (0.1 + out * 0.5), -0.08, 1 - out * 0.35, 1), L(s * out * 0.35, -1, -out * 0.9 * go, 1), 0.1, 0.1, 0]
  }
  /** The paper itself: a strip between the roll and your fingers, folded small on your palm, and let go. */
  #tissue(f, r) {
    const A = this.act, t = A?.t ?? 0, on = A?.kind === 'paper' && t > 0.55 && t < 5.95 && !(t > 3.25 && t < 4.9) && (A.bowl || t < 5); if (!on) { if (this.strip0) this.strip0.visible = false; return }
    if (!this.strip0) { const m = (this.strip0 = new THREE.Mesh(new THREE.PlaneGeometry(1, 1, 4, 14), new THREE.MeshStandardMaterial({ color: '#cfc9bd', roughness: 1, envMapIntensity: 0.6, side: THREE.DoubleSide }))); m.frustumCulled = false; m.userData.moves = true; near(m, this.w); this.g.add(m) }
    const tip = (n, z) => this.arms[n].localToWorld(V(n ? 0 : -0.008, n ? -0.024 : -0.036, z)), m = this.strip0, P = m.geometry.attributes.position, end = tip(0, -0.115), lay = (a, b, sag, wide = 0.05) => { for (let j = 0, i = 0; j <= 14; j++) for (let k = 0; k <= 4; k++, i++) { const u = j / 14, s = Math.sin(u * PI) * sag; P.setXYZ(i, a.x + (b.x - a.x) * u + r.x * (k / 2 - 1) * wide, a.y + (b.y - a.y) * u + s + Math.sin(k * 1.6 + u * 5) * 0.002, a.z + (b.z - a.z) * u + r.z * (k / 2 - 1) * wide) } }
    m.visible = true
    if (t < 1.58) { const from = A.to.clone().addScaledVector(this.w.cam.position.clone().sub(A.to).setY(0).normalize(), 0.052); lay(from, t < 0.7 ? from.clone().add(V(0, -0.1, 0)) : end, -0.1 * clamp((t - 0.7) * 3) * (1 - clamp((t - 1.2) * 3)) - 0.01) }
    else if (t < 1.85) lay(end.clone().add(V(0, -0.24 + (t - 1.58) * 0.3, 0)).addScaledVector(f, 0.05), end, 0)
    else if (t < 3.1) { const k = (t - 1.7) / 0.7, i = Math.floor(k), u = k - i, len = [0.24, 0.125][i] ?? 0.07, c = tip(1, -0.075).add(V(0, 0.004, 0)), a = c.clone().addScaledVector(f, -len / 2), b = c.clone().addScaledVector(f, len / 2); b.lerp(a, ease(u) * 0.48); lay(a, b, Math.sin(u * PI) * 0.045 + 0.003) } // the far half comes back over the near one
    else { const k = clamp((t - 5.4) / 0.5), c = t < 5.4 ? end.clone() : (A.from ??= end.clone()).clone().lerp(A.bowl, k * k); c.x += Math.sin(k * 9) * 0.02 * k; lay(c.clone().addScaledVector(f, -0.035), c.clone().addScaledVector(f, 0.035).add(V(0, Math.sin(k * 12) * 0.015, 0)), 0.006, 0.045) }
    P.needsUpdate = true; m.geometry.computeVertexNormals()
  }
  /** The towel, as you see it: up to your face, a rub, down again and round your hands. */
  #towelAt(t) { const h = this.act.hands, up = h ? 0 : ease(clamp(t / 0.5)) * (1 - ease(clamp((t - 1.9) / 0.45))), low = h ? 1 : ease(clamp((t - 1.9) / 0.45)), end = ease(clamp((t - (h ? 2 : 3.6)) / 0.4)), rise = h ? ease(clamp(t / 0.4)) : 1; return { x: Math.sin(t * 11) * 0.014 * up + Math.sin(t * 9) * 0.018 * low * rise, y: -0.5 + 0.47 * up + (0.29 * low * rise) - end * 0.3 + Math.sin(t * 7) * 0.012 * up + Math.sin(t * 6) * 0.01 * low * rise, z: -0.36 + 0.175 * up, low } }
  /** Along a pet's back: down on its head, along to the tail with the fingers lying over the far side, then up and round to begin again. */
  #stroke() {
    const A = this.act, mine = A.hand !== undefined && performance.now() - this.w.lookedAt < 1200, itch = A.t < A.scratch, q = (A.t / 1.9) % 1, down = mine || itch || q < 0.66, e = ease(down ? q / 0.66 : (q - 0.66) / 0.34), u = (A.u0 = (A.u0 ?? 0.03) + ((itch ? 0.02 : mine ? A.hand : down ? 0.03 + e * 0.9 : 0.93 - e * 0.9) - (A.u0 ?? 0.03)) * (itch || mine ? 0.16 : 0.5)), up = itch || mine ? 0 : down ? 0.02 * Math.exp(-q * 22) : Math.sin(e * PI) * 0.055, at = (this.sa ??= V()), out = (this.so ??= V()), ahead = (this.sd ??= V())
    this.w.pets.back(A.p, u, at, out, ahead); A.u = down ? u : -1
    const d = at.clone().sub(this.w.cam.position).setY(0).normalize().multiplyScalar(0.9).addScaledVector(ahead, 0.42); d.addScaledVector(out, -d.dot(out)).normalize().addScaledVector(out, up * 3).normalize()
    const o = this.#rest(0, A.p, at.clone().addScaledVector(out, 0.021).addScaledVector(d, -0.066), d, out.clone().negate(), down ? 0.55 : 0.2); o[0].addScaledVector(out, up)
    for (let i = 0; i < 4; i++) { const w = itch ? Math.max(0, Math.sin(A.t * 17 - i * 0.9)) * -0.2 : Math.sin(A.t * 3.4 - i * 0.7) * -0.03 - 0.03; o[6][i * 3] += w; o[6][i * 3 + 1] += w } return o // fingers that move only ever lift off
  }
  /** A hand laid on an animal: wrist, fingers, palm; it comes to rest on the fur, and every finger with it. */
  #rest(n, p, P, d, palm, cap) {
    const z = d.clone().normalize().negate(), y = palm.clone().negate(); y.addScaledVector(z, -y.dot(z)).normalize(); const H = this.m.makeBasis(V().crossVectors(y, z), y, z).setPosition(P), now = performance.now(), c = (this.layC ??= [])[n]
    let fit = c && now - c.at < 45 && c.p === p ? c.fit : null
    if (!fit) { fit = lay(this.w.pets.balls(p), H, n === 1, made.joints, { cap, size: this.arms[n].userData.h.scale }); this.layC[n] = { at: now, p, fit } }
    return [P.addScaledVector(y, fit.push), d, palm, 0, 0, 0, fit.angles]
  }
  /** Where the stick sits in your fist. */
  stickAt() { return this.g?.visible && this.act?.kind === 'tease' ? this.arms[0].localToWorld(V(0.002, -0.028, -0.078)) : null }
  /** Where the sponge goes while you wash with it. */
  /** How far what you hold is moved from where you carry it, as you see it: up to your nose, nearer to read, by your ear to shake, in against you. The hand goes with it as it holds it. */
  nudge(out) {
    const A = this.act, to = A && { read: [-0.09, 0.09, 0.05, 0.5, 3.4], smell: [-0.12, 0.14, 0.13, 0.55, 2.4], shake: [0, 0.07, 0, 0.25, 1.3], hug: [-0.1, 0.09, 0.16, 0.6, 2.6] }[A.kind]; if (!to) return null
    const e = ease(clamp(Math.min(A.t, to[4] - A.t) / to[3])); out.set(to[0], to[1], to[2]).multiplyScalar(e); if (A.kind === 'shake') { out.x += Math.sin(A.t * 26) * 0.02 * e; out.y += Math.sin(A.t * 52) * 0.005 * e } else if (A.kind === 'hug') out.y += Math.sin(A.t * 2.4) * 0.008 * e; return out
  }
  spongeAt(out) { const p = ['body', 'comb'].includes(this.act?.kind) && this.#wash; return p ? out.copy(p) : null }
  #wash = null
  /** Lays a hand on what you carry and closes it; the answer is kept, so afterwards hand and thing move as one. */
  #hold(n, it, P, dir, palm, put, o = {}) {
    const g = it.g, hold = this.w.hands.held, k = hold?.it === it ? hold.k : 1, list = this.fits.get(it) ?? this.fits.set(it, []).get(it), key = `${(it.hold ?? 0).toFixed(2)}${it.tip ? 1 : 0}${it.open ? 1 : 0}${it.in?.length ?? 0}`, was = list[n]
    if (was?.key === key && was.angles) {
      this.m.compose(was.p, was.q, V(1, 1, 1)).premultiply(g.matrixWorld); const z = V().setFromMatrixColumn(this.m, 2), y = V().setFromMatrixColumn(this.m, 1)
      const at = V().setFromMatrixPosition(this.m)
      return put(n, k < 1 ? this.reachable(n, at, 0.84) : at, z.negate(), y.negate(), 0, 0, 0, k < 1 ? 26 : 70, was.angles, clamp(k * 3))
    }
    if (was?.key === key && ++was.n > 0 && !hold?.over && Math.abs(hold?.sweep ?? 0) < 0.01) {
      const z = dir.clone().normalize().negate(), y = palm.clone().negate(); y.addScaledVector(z, -y.dot(z)).normalize(); const H = new THREE.Matrix4().makeBasis(V().crossVectors(y, z), y, z).setPosition(P), fit = grasp(g, H, n === 1, made.joints, { ...o, size: this.arms[n].userData.h.scale })
      H.setPosition(P.clone().addScaledVector(y, fit.push)).premultiply(new THREE.Matrix4().copy(g.matrixWorld).invert()); was.p = V(); was.q = new THREE.Quaternion(); H.decompose(was.p, was.q, V()); was.angles = fit.angles
    } else if (was?.key !== key) list[n] = { key, n: 0 }
    if (k < 1) P = this.reachable(n, P, 0.84)
    put(n, P, dir, palm, k < 0.3 ? 0.08 : o.curl ?? 0.4, k < 0.3 ? 0.05 : 0.3, 0, k < 1 ? 15 : 60)
  }
  #hands(dt, neck, f, r, seat, bare, legs) {
    const w = this.w, cam = w.cam, eye = cam.position, hands = w.hands, held = hands.held?.it ?? (hands.busy && hands.lifted?.g.parent && hands.lifted.g.getWorldPosition(this.a).distanceTo(neck) < 1.3 ? hands.lifted : null), R = this.reach, calm = w.calm, [Hr, Hl] = this.arms
    R.t += dt; if (R.t > (R.knock ? 1.5 : 0.8)) R.on = false // out fast and smooth, slow into the touch, a small press, and home without hurry
    const go = !R.on ? 0 : R.knock ? glide(R.t / 0.4) * (1 - glide((R.t - 1.0) / 0.5)) : (glide(R.t / 0.3) + Math.sin(clamp((R.t - 0.26) / 0.14) * PI) * 0.03) * (1 - glide((R.t - 0.38) / 0.42)), C = (x, y, z) => cam.localToWorld(V(x, y, z)), sway = calm ? 0 : Math.sin((w.stride / 1.36) * PI * 2) * clamp(w.vel / 1.4), idle = calm ? 0 : Math.sin(performance.now() / 900) * 0.002
    // by your sides
    const rest = (s) => { if (lying) { const p = neck.clone().addScaledVector(r, s * 0.29).addScaledVector(f, 0.5); p.y = point('living', [0, 0.655, 0]).y + (w.isOn('covers') ? 0 : 0.03); return p } if (seat && legs) { const l = this.legs.find((q) => q.s === s); return l.knee.clone().lerp(l.hip, seat.cross ? 0.12 : 0.36).addScaledVector(r, -s * (seat.cross ? 0 : 0.01)).add(V(0, 0.098 + idle, 0)) } const p = neck.clone().addScaledVector(r, s * 0.235).addScaledVector(f, (seat ? 0.36 : 0.13) - s * sway * 0.2); p.y -= (seat ? 0.56 : 0.82) - Math.abs(sway) * 0.03 + idle; return p }, dRest = (s) => (lying ? f.clone().addScaledVector(r, -s * 0.15) : seat ? f.clone().addScaledVector(r, -s * (seat.cross ? -0.25 : 0.12)).add(V(0, seat.cross ? -0.35 : -0.04, 0)) : V(0, -1, 0).addScaledVector(f, 0.32 - s * sway * 0.5)).normalize()
    const D = (x, y, z) => V(x, y, z).applyQuaternion(cam.quaternion).normalize(), elbow = (s) => { const el = neck.clone().addScaledVector(r, s * 0.27).addScaledVector(f, 0.02); el.y -= 0.42; return el }
    const shoulder = (n) => V((n ? -0.162 : 0.162) * this.trunk.scale.x, 0, -0.047).applyQuaternion(this.trunk.quaternion).add(this.trunk.position), lying = seat === SEATS.bed
    this.reachable = (n, P, far = 0.62, here) => { const s = shoulder(n), d = P.clone().sub(s), l = d.length(); return l > far ? (here ? P : V()).copy(s).addScaledVector(d, far / l) : P } // an arm is only so long
    const put = (n, P, dir, palm, curl, thumb, one, l = 16, angles = null, shut = 1) => { if (!held) l = (w.blend ? Math.min(l, 14) : l) * this.pace; // wrist, the way the fingers point, the way the palm faces
      const a = this.arms[n]; this.pos[n].lerp(P, this.pos[n].distanceTo(P) > 1.6 ? 1 : 1 - Math.exp(-l * dt)); this.reachable(n, this.pos[n], ARM - 0.01, true); const z = dir.clone().normalize().negate(), y = palm.clone().negate(); y.addScaledVector(z, -y.dot(z)).normalize(); const x = V().crossVectors(y, z); this.q.setFromRotationMatrix(this.m.makeBasis(x, y, z)); this.rot[n].slerp(this.q, 1 - Math.exp(-l * dt)); a.position.copy(this.pos[n]); a.quaternion.copy(this.rot[n]); if (angles) a.userData.h.userData.pose(shut < 1 ? angles.map((q) => q * shut) : angles, dt, 18); else a.userData.h.userData.curl(curl, thumb, one, dt); a.visible = true
      // shoulder, elbow, wrist: two bones that always meet. Reaching far, both give a little; the elbow bends down, out and back
      const s = n ? -1 : 1, wd = a.userData.wide ?? 1, sh = shoulder(n), way = this.pos[n].clone().sub(sh); let D = Math.max(0.05, way.length()); way.divideScalar(D); const give = clamp(D - (UP + LOW - 0.03), 0, GIVE); sh.addScaledVector(way, give); D -= give // the shoulder goes with a long reach before anything else does
      const k = clamp(D / (UP + LOW - 0.012), 1, ARM / (UP + LOW)), u = UP * k, q = LOW * k
      const at = clamp((u * u - q * q + D * D) / (2 * D), -u, u), pole = r.clone().multiplyScalar(s * (lying ? 0.4 : 0.07)).addScaledVector(f, lying ? 0 : -0.14); pole.y -= lying ? 0.05 : 0.18; pole.addScaledVector(way, -pole.dot(way)).normalize(); if (this.seen && a.pole) { const was = V().addScaledVector(r, a.pole.x).addScaledVector(f, a.pole.z); was.y += a.pole.y; swing(was, pole, way, 1 - Math.exp(-(w.blend ? 7 * this.pace : 16) * dt)) } (a.pole ??= V()).set(pole.dot(r), pole.y, pole.dot(f)) // the elbow swings round, it never flips; kept as you see it, so turning doesn't count
      const el = sh.clone().addScaledVector(way, at).addScaledVector(pole, Math.sqrt(Math.max(0, u * u - at * at))), up_ = this.bust?.[n], back = el.clone().sub(this.pos[n]), long = back.length() / 0.45, sl = a.userData.sleeve; back.normalize(); sl.scale.set(wd, wd, long)
      this.sleeves?.[n] && (this.sleeves[n].mesh.visible = !bare); if (!bare && this.sleeves) this.sleeves[n].pose(sh, el, this.pos[n], pole, dt, { up: y, wide: wd, out: ROOMS[w.eyeRoom]?.out }); if (up_) { up_.visible = bare; this.#along(up_, sh, el, f); up_.scale.set(wd, wd, sh.distanceTo(el)) }
      this.m.lookAt(back, V(0, 0, 0), y); sl.quaternion.setFromRotationMatrix(this.m).premultiply(this.q.copy(a.quaternion).invert()); a.userData.h.userData.wrist(sl.quaternion, bare, long)
    }
    this.put = put; this.elbowAt = elbow; this.restAt = rest
    this.level = (x, y, z, way) => { const v = r.clone().multiplyScalar(x).addScaledVector(f, z); v.y += y; return way ? v.normalize() : v.add(eye) }
    if (this.act !== this.did) { this.did = this.act; this.since = 0 } this.since = (this.since ?? 1) + dt; const soft = 0.2 + 0.8 * ease(clamp(this.since / 0.3)) // hands set off gently for whatever comes next, and gently back again
    const quick = (held || go > 0.02 ? 40 : 12) * soft, free = (n) => { const s = n ? -1 : 1, act = this.act ? this.#doing(n, s, C, D, elbow) : w.swimming ? this.#swim(s) : null; if (act?.length > 6) return put(n, this.reachable(n, act[0], 0.86), act[1], act[2], 0, 0, 0, 5 + 25 * ease(clamp(this.act.t / 0.9)), act[6]); if (act) return put(n, ...act, ['cradle', 'tease', 'hang', 'skip'].includes(this.act?.kind) ? 45 : 15 * soft); put(n, rest(s), dRest(s), lying || seat ? V(0, -1, 0) : r.clone().multiplyScalar(-s), lying || seat ? 0.2 : 0.36, 0.25, 0, quick) }
    { const A = this.act, on = A?.kind === 'dry'; if (on) {
      const c = this.#towelAt(A.t), col = A.colour ?? '#f3e7d2'; if (this.cloth?.col !== col) { this.cloth?.removeFromParent(); this.cloth = kit(this.M, (K) => K.add(sheet(30, 24, (u, v) => V((u - 0.5) * 0.4, (v - 0.5) * 0.3 - Math.cos((u - 0.5) * 3) * 0.02, Math.sin(u * 14) * 0.007 + Math.sin(u * 5 + v * 3) * 0.011 + ((u - 0.5) ** 2) * 0.22), { lu: 0.4, lv: 0.3 }), 'rug', col)); this.cloth.col = col; this.cloth.traverse((m) => { if (m.isMesh) { m.castShadow = false; m.userData.moves = true; m.frustumCulled = false } }); near(this.cloth, w); this.g.add(this.cloth) }
      this.cloth.position.copy(C(c.x, c.y, c.z - 0.012)); this.cloth.quaternion.copy(cam.quaternion).multiply(this.q.setFromAxisAngle(V(1, 0, 0), -c.low * 0.9)); this.cloth.scale.set(1 - c.low * 0.45, 1 - c.low * 0.3, 1 + c.low)
    } if (this.cloth) this.cloth.visible = on }
    this.#tissue(f, r); 
    if (this.arms[1].userData.h) { const on = Boolean(this.plaster); if (on && !this.strip) { const g = (this.strip = kit(this.M, (K) => { K.add(box(0.018, 0.0016, 0.052, { r: 0.0007 }), 'linen', '#e8b98e', { p: [0, 0.0195, -0.045], r: [0.02, 0.5, 0] }); K.add(box(0.0185, 0.002, 0.018, { r: 0.0007 }), 'linen', '#f3d3b0', { p: [0, 0.0197, -0.045], r: [0.02, 0.5, 0] }) })); this.arms[1].userData.h.add(g); near(g, w) } if (this.strip) this.strip.visible = on }
    this.#wash = null; if (this.act?.kind === 'comb' && hands.held) { const q = this.#doing(0, 1, C, D, elbow); const side = V().crossVectors(q[1], q[2]).normalize(); this.#wash = q[0].clone().addScaledVector(q[1], 0.08).addScaledVector(q[2], 0.03); { this.#wash.addScaledVector(side, 0.045); this.toolQ = (this.toolQ ?? new THREE.Quaternion()).setFromRotationMatrix(this.m.makeBasis(V().crossVectors(q[2], side), q[2], side)) } }
    if (this.act?.kind === 'body' && hands.held) { const q = this.#doing(0, 1, C, D, elbow); this.#wash = q[0].clone().addScaledVector(q[1], 0.07).addScaledVector(D(0, -1, 0), 0.022) }
    // the hand shower by the lavatory
    const head = !held && w.place === 'bath' && w.isOn('shattaf') && w.shattaf, spray = head && head.getWorldPosition(V()); if (spray && Math.hypot(w.me.x - w.parts.shattaf.home.x, w.me.z - w.parts.shattaf.home.z) > 1.7) w.toggle('shattaf', false) // you have walked off with nothing in your hand: it goes back on its hook
    else if (spray) {
      const S = w.parts.shattaf, L = this.level, sitting = seat === SEATS.toilet, at = sitting ? L(0.30, -0.30, 0.40) : L(0.24, -0.28 + clamp(-w.me.pitch) * 0.05, 0.42), to = V(); let bowl = sitting, cup = null
      if (sitting) to.copy(S.bowl(at, true)); else { // where you look: in the bowl, into a bucket, or on the floor
        const g = cam.getWorldDirection(V()), hit = (y) => eye.clone().addScaledVector(g, g.y < -0.05 ? Math.min(2.2, (y - eye.y) / g.y) : 1.6), rim = hit(0.33); cup = hands.under(rim.x, rim.z, 0.1); bowl = !cup && S.bowl(rim)
        if (cup) cup.g.getWorldPosition(to).setY(cup.g.getWorldPosition(V()).y + cup.tall * 0.4); else if (bowl) to.copy(S.bowl(rim, true)); else { to.copy(hit(0.01)); const [x, z] = toLocal('bath', to.x, to.z), q = point('bath', [clamp(x, 0.05, 3.75), to.y, clamp(z, 0.05, 2.95)]); to.x = q.x; to.z = q.z }
      }
      const z = to.clone().sub(at).normalize().addScaledVector(f, 0.35).normalize(), y = V(0, 1, 0).addScaledVector(z, -z.y).normalize(); S.hold(at, this.q.setFromRotationMatrix(this.m.makeBasis(V().crossVectors(y, z), y, z)).clone(), to, bowl); head.updateWorldMatrix(true, true)
      if (w.isOn('shattaf-spray')) { if (cup) hands.catch(cup, dt / 6); if (!bowl && (this.wetT = (this.wetT ?? 0) + dt) > 0.07) { this.wetT = 0; const [x, z] = toLocal('bath', to.x, to.z); w.tub.suds.userData.burst([x, to.y + 0.02, z], 4, '#e6f1f1', 0.35) } w.wake() }
      const ax = V(0, 1, 0).applyQuaternion(head.getWorldQuaternion(new THREE.Quaternion())), e = head.localToWorld(V(0, -0.02, 0)), d = f.clone().addScaledVector(r, -0.35).addScaledVector(ax, 0.1), pal = r.clone().multiplyScalar(-1).addScaledVector(f, -0.2).normalize(); d.addScaledVector(ax, -d.dot(ax) * 0.8).normalize()
      put(0, e.addScaledVector(d, -0.075).addScaledVector(pal, -0.026), d, pal, 0.86, 0.75, 0, 26); return free(1)
    }
    if (this.pad) this.pad.visible = false
    if (held) {
      if (hands.busy && hands.washing === held) {
        const mid = held.g.localToWorld(held.c.clone()), R = Math.min(held.r, 0.11), t = performance.now() / 1000 * 5.2
        for (const n of [1, 0]) {
          const s = n ? -1 : 1, at = n ? mid.clone().addScaledVector(r, -R - 0.012).add(V(0, -0.012, 0)) : mid.clone().addScaledVector(r, 0.012 + Math.cos(t) * R * 0.42).addScaledVector(f, Math.sin(t) * R * 0.42).add(V(0, held.tall * 0.5 + 0.034, 0))
          const arm = at.clone().sub(shoulder(n)).normalize(), d = arm.clone().setY(arm.y * (n ? 0.55 : 0.35)).addScaledVector(r, -s * (n ? 0.45 : 0.3)).normalize(), pal = n ? r.clone().multiplyScalar(0.8).add(V(0, 0.6, 0)) : V(0, -1, 0).addScaledVector(r, -0.12)
          put(n, at.addScaledVector(d, n ? -0.075 : -0.085), d, pal.normalize(), n ? 0.42 : 0.26, n ? 0.25 : 0.2, 0, 30)
        }
        this.#sponge(); return
      }
      if (this.#wash) { put(0, ...this.#doing(0, 1, C, D, elbow), 40); return free(1) }
      const g = held.g; g.updateWorldMatrix(true, true); const flatly = !held.aim, box = held.c, up = flatly ? V(0, 1, 0) : V(0, 1, 0).applyQuaternion(cam.quaternion), right = flatly ? V(-Math.cos(w.me.yaw), 0, Math.sin(w.me.yaw)) : V(1, 0, 0).applyQuaternion(cam.quaternion), fwd = flatly ? V(Math.sin(w.me.yaw), 0, Math.cos(w.me.yaw)) : V(0, 0, -1).applyQuaternion(cam.quaternion), mid = g.localToWorld(V(box.x, box.y, box.z)), rad = held.r, tall = held.tall
      if (held.tool === 'broom' || held.tool === 'mop' || tall > 0.75) { // both hands on the shaft, one above the other
        const ax = V(0, 1, 0).applyQuaternion(g.getWorldQuaternion(new THREE.Quaternion())), at = (k) => g.localToWorld(V(0, held.low + tall * k, 0)); let k = 0.62; for (let i = 0; i < 9; i++) { const y = at(0.5 + i * 0.05).y; if (y < cam.position.y - 0.32) k = 0.5 + i * 0.05 }
        for (const [n, q] of [[0, k + 0.02], [1, k - 0.24]]) { const s = n ? -1 : 1, p = at(q), pal = right.clone().multiplyScalar(-s), d = fwd.clone().addScaledVector(ax, 0.15).normalize(); put(n, p.addScaledVector(d, -0.082).addScaledVector(pal, -0.028), d, pal, 0.86, 0.8, 0, 60) }
        return this.#fork()
      }
      if (held.id === 'hose') { const d = fwd.clone().multiplyScalar(0.5).addScaledVector(right, -0.72).addScaledVector(up, 0.3).normalize(), pal = up.clone().multiplyScalar(0.8).addScaledVector(right, -0.55).addScaledVector(fwd, -0.1); pal.addScaledVector(d, -pal.dot(d)).normalize(); put(0, g.localToWorld(V(0, 0, -0.045)).addScaledVector(d, -0.078).addScaledVector(pal, -0.034), d, pal, 0.84, 0.75, 0, 60); return free(1) }
      const grip = this.#handle(held)
      if (grip) { const e = g.localToWorld(grip[0].clone()), ax = e.clone().sub(g.localToWorld(grip[1].clone())).normalize(), d = ax.clone().negate().addScaledVector(up, 0.02).normalize(), pal = V(0, 1, 0).applyQuaternion(g.getWorldQuaternion(new THREE.Quaternion())).multiplyScalar(-1).addScaledVector(right, -0.9).normalize(); this.#hold(0, held, e.addScaledVector(d, -0.055).addScaledVector(pal, -0.021), d, pal, put, { cap: 0.95, curl: 0.8 }); if (!this.#fork()) free(1); return }
      const cloth = held.soft, flat = held.dish === 'plate' || /plate|board|tray|saucer/.test(held.name), big = rad > 0.115 || (cloth && held.list), side = !flat && !big && !cloth && ((tall > rad * 2.1 && tall > 0.075) || held.dish === 'mug' || held.dish === 'glass') && rad < 0.062
      if (side) { // round it from the right
        const Y = V(0, 1, 0).applyQuaternion(g.getWorldQuaternion(new THREE.Quaternion())), top = Math.abs(Y.y) > 0.35 ? Y.multiplyScalar(Math.sign(Y.y)) : up, d = fwd.clone().addScaledVector(right, -0.42).addScaledVector(top, 0.12).normalize(), pal = right.clone().multiplyScalar(-1).addScaledVector(fwd, -0.25).normalize()
        this.#hold(0, held, mid.clone().addScaledVector(pal, -rad - 0.02).addScaledVector(d, -0.066).addScaledVector(top, -tall * 0.06), d, pal, put, { cap: 0.8, curl: clamp(0.74 - rad * 5.5, 0.3, 0.75) }); free(1)
      } else { // on the palm, from under and a little to the right
        const low = this.#lowest(held), wide = Math.min(rad, 0.1), d = fwd.clone().addScaledVector(right, -0.55).setY(0.06).normalize(), pal = V(0, 1, 0), k = big ? 0.75 : 0.25
        const bot = mid.clone(); bot.y = low; const wrist = (s) => { const D = fwd.clone().addScaledVector(right, -0.5 * s).setY(0.05).normalize(); return [bot.clone().addScaledVector(right, s * (big ? rad * 0.62 : wide * 0.3)).addScaledVector(D, -(0.062 + (flat || big ? 0.012 : 0))).add(V(0, -0.019, 0)), D] }
        const [p0, D0] = wrist(1), curl = flat || big ? 0.12 : clamp(0.62 - rad * 6, 0.16, 0.5); if (flat && !big) { // by the rim: fingers spread underneath, the thumb over the edge
          const e = right.clone().multiplyScalar(-0.9).addScaledVector(fwd, 0.5).normalize(); this.#hold(0, held, bot.clone().addScaledVector(e, -(rad + 0.036)).add(V(0, -0.006, 0)), e, pal, put, { cap: 0.2, curl: 0.12 }); if (!this.#fork()) free(1); return
        }
        this.#hold(0, held, p0, D0, pal, put, { cap: big ? 0.3 : 0.6, curl })
        if (big) { const [p1, D1] = wrist(-1); this.#hold(1, held, p1, D1, pal, put, { cap: 0.3, curl }) } else if (!this.#fork()) free(1)
        return
      }
      return this.#fork()
    }
    // empty: one goes out to what you use
    if (go > 0.02 && !this.act) {
      if (R.knock) { // a loose fist, swung from the wrist: the knuckles meet the wood three times
        const hit = [0, 0.2, 0.4].reduce((m, t) => Math.max(m, Math.exp(-(((R.t - 0.42 - t) / 0.05) ** 2))), 0), on = R.to.clone().sub(neck).setY(0).normalize(), P = R.to.clone().addScaledVector(on, -0.125 - 0.05 * (1 - hit)); P.y += 0.01 - 0.035 * hit
        const d = on.clone().multiplyScalar(0.45 + 0.4 * hit).add(V(0, 0.95 - 0.75 * hit, 0)).normalize(), from = rest(1)
        put(0, from.lerp(P, go), dRest(1).lerp(d, go).normalize(), r.clone().multiplyScalar(-1).lerp(on.clone().multiplyScalar(0.8).add(V(0, -0.35, 0)), go).normalize(), 0.36 + 0.56 * go, 0.3 + 0.45 * go, 0, 60); return free(1)
      }
      const from = rest(1), to = R.to.clone(), sh = neck.clone().addScaledVector(r, 0.17); sh.y -= 0.22; const d = to.clone().sub(sh), L = d.length(); d.normalize(); to.copy(sh).addScaledVector(d, Math.min(L - 0.16, 0.7)); const mid = from.clone().lerp(to, go); mid.y += Math.sin(go * PI) * 0.03
      put(0, mid, dRest(1).lerp(d, Math.min(1, go * 1.6)), r.clone().multiplyScalar(-1).lerp(V(0, -1, 0), 0.75 * go), 0.36 - 0.22 * Math.sin(Math.min(1, go) * PI) + 0.3 * go, 0.3, clamp(go), 40) // the hand opens on its way and closes as it arrives
    } else free(0)
    free(1)
  }
  /** The washing-up sponge, under the fingers of your right hand. */
  #sponge() {
    if (!this.pad) { this.pad = kit(this.M, (K) => K.add(box(0.075, 0.024, 0.055, { r: 0.007, seg: 3 }), 'knit', '#f0c750', { p: [0, -0.03, -0.075] }).add(box(0.075, 0.007, 0.055, { r: 0.003 }), 'knit', '#6f9a5e', { p: [0, -0.044, -0.075] })); this.arms[0].userData.h.add(this.pad); near(this.pad, this.w); this.pad.traverse((m) => { m.userData.moves = true; m.castShadow = false }) }
    this.pad.visible = true
  }
  /** Where a pan or a spoon is held: well down whatever sticks out of it. [there, the middle] or nothing. */
  #handle(it) {
    if (it.grip !== undefined) return it.grip; it.grip = null
    if (!/pan|spoon|skillet|can$|trowel|brush/.test(`${it.id.replace(/-\d+$/, '')} ${it.name}`) || /panel|empty|tin|can\b.*of/.test(it.name)) return null
    const inv = new THREE.Matrix4().copy(it.g.matrixWorld).invert(), m = new THREE.Matrix4(), v = V(), far = V(); let L = 0; const pts = []
    it.g.traverse((o) => { if (!o.isMesh || !o.visible) return; const p = o.geometry.attributes.position; m.multiplyMatrices(inv, o.matrixWorld); for (let i = 0; i < p.count; i += 7) { v.fromBufferAttribute(p, i).applyMatrix4(m); pts.push(v.x, v.y, v.z) } })
    const n = pts.length / 3, c = V(); for (let i = 0; i < n; i++) c.add(v.set(pts[i * 3], pts[i * 3 + 1], pts[i * 3 + 2])); c.divideScalar(n)
    for (let i = 0; i < n; i++) { const l = Math.hypot(pts[i * 3] - c.x, pts[i * 3 + 2] - c.z); if (l > L) { L = l; far.set(pts[i * 3], 0, pts[i * 3 + 2]) } }
    // along its length, and how wide it is at either end: the narrow end is the handle
    const u = V(far.x - c.x, 0, far.z - c.z).normalize(), P = []; let lo = Infinity, hi = -Infinity; for (let i = 0; i < n; i++) { const x = pts[i * 3] - c.x, z = pts[i * 3 + 2] - c.z, q = x * u.x + z * u.z; P.push([q, Math.abs(x * u.z - z * u.x), pts[i * 3 + 1]]); lo = Math.min(lo, q); hi = Math.max(hi, q) }
    const len = hi - lo, wide = (a, b) => P.reduce((m, [q, w]) => (q >= a && q <= b ? Math.max(m, w) : m), 0), A = wide(lo + len * 0.08, lo + len * 0.35), B = wide(hi - len * 0.35, hi - len * 0.08); if (len < 0.16 || Math.max(A, B) < Math.min(A, B) * 1.5) return null
    const s = B < A ? 1 : -1, at = (k) => { const q = s > 0 ? lo + len * k : hi - len * k, near = P.filter((p) => Math.abs(p[0] - q) < len * 0.04); return V(c.x + u.x * q, near.length ? near.reduce((t, p) => t + p[2], 0) / near.length : c.y, c.z + u.z * q) }
    return (it.grip = [at(0.82), at(0.66)])
  }
  #lowest(it) { const b = (this.box ??= new THREE.Box3()), v = this.d; let y = Infinity; const c = it.c, h = it.tall / 2, k = it.r * 0.72; for (const a of [-1, 1]) for (const e of [-1, 1]) for (const i of [-1, 1]) { v.set(c.x + a * k, c.y + e * h, c.z + i * k); it.g.localToWorld(v); y = Math.min(y, v.y) } return y }
  /** The other hand, on the handle of a fork or a spoon. */
  #fork() {
    const t = this.w.hands.utensil; if (!t?.parent) return false
    t.updateWorldMatrix(true, false); const g = t.localToWorld(V(0, 0.115, 0)), d = t.localToWorld(V(0, 0, 0)).sub(g).normalize(), right = V(1, 0, 0).applyQuaternion(this.w.cam.quaternion)
    // the arm comes from your own side, whichever way the fork turns: only the fingers follow that
    const dir = g.clone().sub(this.elbowAt(-1)).normalize().addScaledVector(d, 0.35).normalize(), pal = right.clone().multiplyScalar(0.8).add(V(0, -0.6, 0)).normalize(), P = g.clone().addScaledVector(dir, -0.085).addScaledVector(pal, -0.02)
    this.put(1, P, dir, pal, 0.72, 0.62, 0, 60); return true
  }
}
