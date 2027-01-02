import { susuki, leafFall } from './susuki'
import * as THREE from 'three'
import { lite } from './materials'
import { V, rng, box, cyl, lathe, tube, sheet, leaf, fbm, noise, xf, merge, tint, Kit, scatter, pillow } from './geo'
import { kit } from './fittings'
import { wall, FRAME } from './shell'
import { firs } from './fir'
import { valley, height } from './land'
import { time, canvasTex } from './fx'
import { water, caustic } from './water'
import { crowns } from './crown'
import { wx, windy, SKY } from './weather'
import { lawn as grassland } from './grass'
import { rock, pebbles, strew } from './rock'
import { ROOMS, WINDOWS, DOORS, BOULDERS, POSTS, PORCH, SWING, toLocal, toWorld } from './plan'
import { gym, GYM } from './yard'

export const GARDEN = { x0: -6, x1: 14.6, z1: 19, pond: [10.7, 3.5, 2.4, 2.1], bench: [10.7, 7.0], beds: [[-1.9, 4.2], [-1.9, 6.1], [-1.9, 8.0], [-4.3, 4.2], [-4.3, 6.1], [-4.3, 8.0]], tree: [-4.5, 17.2], mango: [-4.1, 13.8] }
/** How high the soil lies in a raised bed. Whatever stands in it asks here, so nothing hangs over a dip. */
export const soilAt = (x, z, [bx, bz]) => { const a = (x - bx + 0.8) / 1.6, v = (z - bz) / 0.85 + 0.5; return 0.235 + fbm(a * 8, v * 6, bz, 3) * 0.05 + Math.abs(noise(a * 34, v * 19, bz)) * 0.018 }
const hill = (x, z) => fbm(x * 0.25, z * 0.25, 3, 2) * 0.1 * Math.min(1, Math.max(0, (z - 2.4) / 1.5))
/** The pond's outline: how far the bank stands out at each angle round it. One for your feet, the water, the stone and the grass. 1 at the fall. */
const wob = (a) => 1 + 0.07 * Math.sin(2 * a) + 0.055 * Math.sin(3 * a) + 0.03 * Math.sin(5 * a)
/** How far out from the middle of the pond, 1 at the water's edge. */
export const pondQ = (x, z) => { const u = (x - GARDEN.pond[0]) / GARDEN.pond[2], v = (z - GARDEN.pond[1]) / GARDEN.pond[3]; return Math.hypot(u, v) / wob(Math.atan2(v, u)) }
/** The point at angle a, q of the way out. */
export const pondAt = (a, q) => { const k = q * wob(a); return [GARDEN.pond[0] + Math.cos(a) * GARDEN.pond[2] * k, GARDEN.pond[1] + Math.sin(a) * GARDEN.pond[3] * k] }
const inPond = (x, z, k = 1) => pondQ(x, z) < k
/** A round thing laid flat, pulled out to the pond's outline. */
const shaped = (g) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const k = wob(Math.atan2(p.getZ(i), p.getX(i))); p.setXYZ(i, p.getX(i) * k, p.getY(i), p.getZ(i) * k) } g.computeBoundingSphere(); return g }
/** The lie of the land. Under the pond it drops away, out of sight below the stone. */
export const ground = (x, z) => hill(x, z) - (inPond(x, z, 1.02) ? 1.9 : 0)
/** The water's surface; the ledge you can sit on; the bottom; and where your feet hang while you swim, with your chin just clear. */
export const POND = { top: -0.055, ledge: -0.46, floor: -1.7, swim: -1.41 }
/** Snow freezes the pond over: you walk on it, and things come to lie on it. */
export const ICE = { on: false }
/** What is under your feet: grass, the ice, the ledge in the pond, or nothing but water. */
export const footing = (x, z) => { const q = pondQ(x, z); return ICE.on && q < 0.98 ? POND.top + 0.004 : q < 0.72 ? POND.swim : q < 0.89 ? POND.ledge : q < 0.98 ? POND.ledge + (q - 0.89) / 0.09 * (-0.1 - POND.ledge) : hill(x, z) }
export const wetAt = (x, z) => !ICE.on && inPond(x, z, 0.98)
/** Where there is something to brush through: tall grass, flowers, the hedge, the tomatoes. */
export const thick = (x, z) => x < -4.75 || x > GARDEN.x1 - 1.25 || z > GARDEN.z1 - 1.4 || (inPond(x, z, 1.36) && !inPond(x, z, 1.12) && z > GARDEN.pond[1] - 0.4) || (z > 5.5 && z < 6.7 && x > -3 && x < -0.8)
export const tips = (mango) => (mango ? HIGH : TIPS).map(([p]) => p)
/** The stepping stones: [number, z, x, how big]. */
const STEPS = Array.from({ length: 26 }, (_, i) => { const q = rng(i + 5), z = 2.7 + i * 0.6 + q(-0.04, 0.04); return [i, z, 0.3 + Math.sin(z * 0.55) * 0.55 + q(-0.06, 0.06), q(0.84, 1.12)] })
export const pathX = (z) => 0.3 + Math.sin(z * 0.55) * 0.55
/** The stepping stones from the end of the porch to the pond. */
const SPUR = [[5.95, 1.45], [6.6, 1.9], [7.2, 2.4], [7.7, 3.0]]
/** The rocks of the fall, measured from the middle of the pond: x, y, z, half sizes, and whether it is a flat one. */
const FENCES = [[-5.55, 3.2, -1.0, 3.2], [-5.55, 3.2, -5.55, 9.0], [-5.55, 9.0, -1.0, 9.0], /* the field */ [5, 13.8, 6.4, 13.8], [7.6, 13.8, 13.6, 13.8], [13.6, 13.8, 13.6, 17.6], [5, 17.6, 13.6, 17.6], [5, 13.8, 5, 17.6]]
const BASIN = [[1.1, 0.035], [1.04, 0.03], [1.0, -0.08], [0.97, -0.2], [0.93, -0.34], [0.89, -0.45], [0.77, -0.47], [0.72, -0.56], [0.62, -1.05], [0.48, -1.5], [0.3, -1.68], [0, -1.705]]
const FALL = [[3.05, 0.1, 0, 0.55, 0.45, 0.65], [2.8, 0.05, -0.85, 0.42, 0.3, 0.4], [2.8, 0.05, 0.85, 0.44, 0.34, 0.4], [3.0, 0.55, -0.42, 0.4, 0.32, 0.42], [3.0, 0.52, 0.45, 0.38, 0.3, 0.42], [3.3, 0.6, 0, 0.42, 0.4, 0.55], [3.1, 0.84, -0.52, 0.26, 0.24, 0.3], [3.1, 0.79, 0.52, 0.3, 0.22, 0.3], [2.7, 0.86, 0, 0.45, 0.1, 0.42, 1]]
/** Water off the lip and the white where it lands. Lit like anything else, so it is dim at night. */
export function waterfall() {
  const [px, pz] = GARDEN.pond, top = 0.95, x0 = px + 2.32, g = new THREE.Group()
  const falling = (foam) => {
    const m = new THREE.MeshStandardMaterial({ color: '#dcedee', roughness: 0.25, transparent: true, depthWrite: false, side: THREE.DoubleSide })
    m.onBeforeCompile = (s) => {
      s.uniforms.uTime = time; s.uniforms.uIce = wx.uIce
      s.vertexShader = 'varying vec2 vF;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvF = uv;')
      s.fragmentShader = 'uniform float uTime, uIce; varying vec2 vF;\nfloat fh(vec2 p){ return fract(sin(dot(p, vec2(12.9, 78.2))) * 4375.5); }\nfloat fn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(fh(i), fh(i + vec2(1, 0)), f.x), mix(fh(i + vec2(0, 1)), fh(i + 1.), f.x), f.y); }\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + (foam
        ? 'float d = length(vF - .5) * 2.; float n = fn(vF * 14. + vec2(sin(uTime * (1. - uIce) * 2.), uTime * (1. - uIce) * 1.7)); diffuseColor.a = smoothstep(1., .15, d) * smoothstep(.35, .85, n) * .9 * (1. - uIce);'
        : 'float n = fn(vec2(vF.x * 22., vF.y * 3. - uTime * (1. - uIce) * 3.2)) * .65 + fn(vec2(vF.x * 47., vF.y * 7. - uTime * (1. - uIce) * 4.6)) * .35; float edge = smoothstep(0., .12, vF.x) * smoothstep(1., .88, vF.x); diffuseColor.a = mix(.28 + .68 * smoothstep(.42, .75, n), .9, uIce) * edge; float icicle = fn(vec2(vF.x * 34., vF.y * 1.5)); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.5, .7, .86) * (.55 + .75 * icicle), uIce); diffuseColor.a *= 1. - uIce * step(.45 + .5 * (1. - vF.y), fn(vec2(vF.x * 19., 3.)));'))
    }
    m.customProgramCacheKey = () => 'fall' + foam
    return m
  }
  // three streams off the one lip, each its own width and throw
  for (const [off, wide, out, spread] of [[-0.15, 0.17, 0.27, 0.5], [0.04, 0.22, 0.34, 0.3], [0.19, 0.09, 0.2, 0.7]]) {
    const s = sheet(8, 24, (u, v) => V(x0 - out * v, top - (top - POND.top) * v * v, pz + off + (u - 0.5) * wide * (1 + spread * v) + Math.sin(v * 9 + off * 40) * 0.012 * v))
    const uv = s.attributes.uv; let U = 0, V1 = 0; for (let i = 0; i < uv.count; i++) { U = Math.max(U, uv.getX(i)); V1 = Math.max(V1, uv.getY(i)) }
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / U * wide * 2 + off, uv.getY(i) / V1 + off) // from its own corners: the lower levels cut the sheet into fewer
    g.add(new THREE.Mesh(s, falling(false)))
  }
  { const n = lite.on ? 36 : 90, m = new THREE.MeshStandardMaterial({ color: '#e8f4f5', roughness: 0.15, transparent: true, opacity: 0.8, depthWrite: false })
    m.onBeforeCompile = (s) => {
      s.uniforms.uTime = time; s.uniforms.uIce = wx.uIce
      s.vertexShader = 'uniform float uTime, uIce;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        float id = float(gl_InstanceID), h1 = fract(sin(id * 12.9898) * 43758.5453), h2 = fract(sin(id * 78.233) * 43758.5453), h3 = fract(sin(id * 39.425) * 43758.5453);
        float life = .34 + h3 * .3, t = mod(uTime + h1 * 7., life), ang = h2 * 6.2832, out_ = .15 + h1 * .5, up = 4.9 * life; // back in the water as its time ends
        transformed *= (.5 + h3) * (1. - step(.01, uIce)); transformed += vec3(cos(ang) * out_ * t, up * t - 4.9 * t * t, sin(ang) * out_ * t + (h2 - .5) * .35);`)
    }
    m.customProgramCacheKey = () => 'drops'
    const drops = new THREE.InstancedMesh(new THREE.SphereGeometry(0.009, 5, 4), m, n), one = new THREE.Matrix4(); for (let i = 0; i < n; i++) drops.setMatrixAt(i, one)
    drops.position.set(x0 - 0.3, POND.top, pz); drops.frustumCulled = false; g.add(drops) }
  const foam = new THREE.Mesh(new THREE.CircleGeometry(0.5, 32).rotateX(-Math.PI / 2), falling(true)); foam.position.set(x0 - 0.33, POND.top + 0.012, pz); foam.scale.set(0.8, 1, 1.15); g.add(foam)
  g.traverse((o) => { if (o.isMesh) o.userData.moves = true })
  return g
}

/** A slatted bench, facing +z, its middle at the origin. */
function slatBench(K, c = '#8f7d62') {
  for (let i = 0; i < 4; i++) K.add(box(1.3, 0.024, 0.085, { r: 0.006 }), 'wood', c, { p: [0, 0.43, -0.16 + i * 0.1] })
  for (let i = 0; i < 3; i++) K.add(box(1.3, 0.085, 0.022, { r: 0.006 }), 'wood', c, { p: [0, 0.58 + i * 0.115, -0.25 - i * 0.018], r: [-0.14, 0, 0] })
  for (const s of [-1, 1]) {
    K.add(box(0.05, 0.43, 0.05, { r: 0.006 }), 'wood', c, { p: [s * 0.58, 0.215, 0.13] })
    K.add(box(0.05, 0.9, 0.05, { r: 0.006 }), 'wood', c, { p: [s * 0.58, 0.45, -0.235], r: [-0.1, 0, 0] })
    K.add(box(0.06, 0.028, 0.46, { r: 0.008 }), 'wood', c, { p: [s * 0.58, 0.64, -0.03] })
    K.add(box(0.045, 0.2, 0.045, { r: 0.006 }), 'wood', c, { p: [s * 0.58, 0.54, 0.15] })
  }
}
/** The swing on the porch, hanging from its beam: a slatted bench with a cushion, on four ropes. */
export function swing(M) {
  const g = kit(M, (K) => {
    const y = SWING.seat - SWING.y, c = '#a87c50', r = rng(12)
    for (let i = 0; i < 5; i++) K.add(box(1.34, 0.024, 0.082, { r: 0.006 }), 'wood', new THREE.Color(c).multiplyScalar(r(0.88, 1.08)), { p: [0, y - 0.075, -0.19 + i * 0.094] })
    for (const x of [-0.58, 0.58]) K.add(box(0.05, 0.05, 0.5, { r: 0.008 }), 'wood', '#8d6b47', { p: [x, y - 0.11, 0] }).add(box(0.045, 0.5, 0.04, { r: 0.008, grain: 'y' }), 'wood', '#8d6b47', { p: [x, y + 0.17, -0.27], r: [-0.16, 0, 0] }).add(box(0.055, 0.028, 0.44, { r: 0.01 }), 'wood', c, { p: [x * 1.09, y + 0.17, -0.03] }).add(box(0.04, 0.24, 0.04, { r: 0.006, grain: 'y' }), 'wood', '#8d6b47', { p: [x * 1.09, y + 0.04, 0.16] })
    for (let i = 0; i < 4; i++) K.add(box(1.3, 0.075, 0.02, { r: 0.006 }), 'wood', new THREE.Color(c).multiplyScalar(r(0.88, 1.08)), { p: [0, y + 0.08 + i * 0.1, -0.235 - i * 0.016], r: [-0.16, 0, 0] })
    K.add(pillow(1.14, 0.44, 0.09), 'linen', '#c9b48c', { p: [0, y - 0.045, 0.0] })
    K.add(pillow(0.4, 0.4, 0.13), 'knit', '#94392d', { p: [0.36, y + 0.2, -0.13], r: [1.3, 0.05, 0.05] })
    for (const s of [-1, 1]) for (const z of [-0.24, 0.22]) K.add(tube([[s * 0.63, y - 0.1, z], [s * 0.63, y + 0.5, z * 0.72], [s * 0.63, 0, 0]], 0.0105, { seg: 30, rs: 8 }), 'linen', '#b7a27a').add(new THREE.SphereGeometry(0.022, 12, 9), 'linen', '#a8946c', { p: [s * 0.63, y - 0.12, z] })
    for (const s of [-1, 1]) K.add(new THREE.TorusGeometry(0.03, 0.007, 8, 24), 'iron', '#3a3d40', { p: [s * 0.63, 0.02, 0], r: [0, Math.PI / 2, 0] })
  })
  g.position.set(SWING.x, SWING.y, SWING.z); g.traverse((m) => (m.userData.moves = true)); return g
}
/** The bathroom from outside, where it stands out behind the house: what the back windows see beside them. It ends behind the living room's wall: on the same plane the two flickered through each other in the big window. */
function annex(K) {
  const [px, pz] = ROOMS.garden.p, x0 = -7.52 - px, x1 = -0.8 - px, z0 = -4.16 - pz, z1 = -0.17 - pz, w = x1 - x0, d = z1 - z0, m = (x0 + x1) / 2
  K.add(box(w, 3.2, d, { r: 0.01 }), 'pine', '#c2997a', { p: [m, 1.2, (z0 + z1) / 2] }).add(box(w + 0.1, 1.2, d + 0.1, { r: 0.02 }), 'drystone', '#fff', { p: [m, -0.3, (z0 + z1) / 2] })
  K.add(box(w + 0.5, 0.1, d + 0.5, { r: 0.02 }), 'slab', '#59616b', { p: [m, 2.98, (z0 + z1) / 2], r: [-0.13, 0, 0] })
}
/** The frame of the big window, seen from outside. From indoors the room has its own, so this one is left out of that picture. */
export function sash(M) {
  const { x0: a, x1: b, y0: c, y1: d } = WINDOWS.back, m = (a + b) / 2
  return kit(M, (K) => { for (const [x, y, w, h] of [...[a + 0.025, m, b - 0.025].map((x) => [x, (c + d) / 2, 0.05, d - c]), ...[c + 0.025, d - 0.025].map((y) => [m, y, b - a, 0.052])]) K.add(box(w, h, 0.055, { r: 0.005 }), 'wood', FRAME, { p: [x, y, -0.05] }) })
}
/** The end wall of the attic, clad in slate, with a long window and a round one, under a steep roof of its own. */
function gable(K) {
  const R = 3.7, B = 0.16, y0 = 3.3, H = 3.6, a = Math.atan2(H, R), len = Math.hypot(H, R) + 0.35, s = new THREE.Shape([[-R - B, y0], [R + B, y0], [0, y0 + H + B]].map(([x, y]) => new THREE.Vector2(x, y))), win = [-1.15, 3.95, 1.15, 4.8]
  s.holes.push(new THREE.Path([[win[0], win[1]], [win[0], win[3]], [win[2], win[3]], [win[2], win[1]]].map(([x, y]) => new THREE.Vector2(x, y)))); s.holes.push(new THREE.Path().absarc(0, 5.6, 0.25, 0, 6.283, true))
  K.add(new THREE.ShapeGeometry(s, 28), 'slate', '#dcd0d8', { p: [0, 0, 0.14] })
  K.add(box(2.3, 0.85, 0.02, { r: 0 }), 'glaze', '#4d5b60', { p: [0, 4.375, 0.04] }).add(cyl(0.25, 0.25, 0.02, 28), 'glaze', '#4d5b60', { p: [0, 5.6, 0.05], r: [Math.PI / 2, 0, 0] })
  for (const x of [-1.15, -0.575, 0, 0.575, 1.15]) K.add(box(0.07, 0.95, 0.11, { r: 0.006, grain: 'y' }), 'wood', FRAME, { p: [x, 4.375, 0.13] })
  for (const y of [3.94, 4.81]) K.add(box(2.44, 0.08, 0.14, { r: 0.006 }), 'wood', FRAME, { p: [0, y, 0.14] })
  K.add(new THREE.TorusGeometry(0.27, 0.035, 10, 40), 'painted', '#dcd8cc', { p: [0, 5.6, 0.15] })
  for (const e of [-1, 1]) K.at({ p: [e * (R - Math.cos(a) * (len / 2 - 0.35)), y0 + Math.sin(a) * (len / 2 - 0.35), 0], r: [0, 0, -e * a] }, () => {
    const g = new THREE.PlaneGeometry(len, 5.2), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getY(i) * 5.2, u.getX(i) * len)
    K.add(g, 'brick', '#59616b', { p: [0, 0.15, -1.95], r: [-Math.PI / 2, 0, 0] }); K.add(box(len, 0.03, 0.55, { r: 0 }), 'pine', '#ab8a6c', { p: [0, 0.1, 0.38] })
    K.add(box(len + 0.04, 0.24, 0.05, { r: 0.006 }), 'wood', FRAME, { p: [0, 0.05, 0.66] })
  })
}
/** A roof of ribbed sheet on timber posts, over the porch, with a railing between the outer ones. The pines have dropped needles all along its edge. */
function veranda(K) {
  const X = (PORCH.x1 - PORCH.x0) / 2 + 0.08, M = (PORCH.x0 + PORCH.x1) / 2, z0 = 0.04, z1 = 2.68, y = (z) => 3.04 - (z / z1) * 0.42, r = rng(91), sl = Math.atan2(0.42, z1), L = Math.hypot(0.42, z1)
  K.add(sheet(440, 1, (u, v) => { const x = M + (u - 0.5) * 2 * X, z = z0 + v * (z1 - z0); return V(x, y(z) + 0.05 + Math.sin(x * 78) * 0.011, z) }, { lu: 9, lv: 2.7 }), 'iron', '#7d8076')
  const g = new THREE.PlaneGeometry(2 * X, L), u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getY(i) * L, u.getX(i) * 2 * X)
  K.add(g, 'pine', '#caa384', { p: [M, y(z1 / 2) + 0.03, z1 / 2], r: [Math.PI / 2 + sl, 0, 0] })
  for (const x of [-5.55, -4.8, -4, -3.2, -2.325, -1.45, -0.72, 0.72, 1.45, 2.54, 3.62, 4.55, 5.48]) K.add(box(0.07, 0.11, L - 0.1, { r: 0.006, grain: 'z' }), 'wood', FRAME, { p: [x, y(z1 / 2) - 0.03, z1 / 2], r: [sl, 0, 0] })
  K.add(box(2 * X, 0.15, 0.1, { r: 0.008 }), 'wood', FRAME, { p: [M, y(2.2) - 0.15, 2.2] }); K.add(box(2 * X + 0.04, 0.17, 0.035, { r: 0.005 }), 'wood', '#a87240', { p: [M, y(z1) + 0.0, z1 + 0.01] })
  for (const x of POSTS) {
    K.add(box(0.13, 2.48, 0.13, { r: 0.01, grain: 'y' }), 'wood', FRAME, { p: [x, 1.24, 2.2] }).add(box(0.2, 0.09, 0.2, { r: 0.012 }), 'slab', '#a9a69c', { p: [x, 0.05, 2.2] })
    for (const s of [-1, 1]) if (Math.abs(x + s * 0.4 - M) < X) K.add(box(0.06, 0.5, 0.06, { r: 0.006, grain: 'y' }), 'wood', FRAME, { p: [x + s * 0.19, 2.25, 2.2], r: [0, 0, -s * 0.8] })
  }
  K.add(box(2.9, 0.13, 0.1, { r: 0.008 }), 'wood', FRAME, { p: [0, y(SWING.z) - 0.12, SWING.z] }) // what the swing hangs from
  for (const [a, b] of [[-5.55, -3.5], [1.45, 3.5], [3.5, 5.5]]) { const w = b - a, n = Math.round(w / 0.13), at = (a + b) / 2
    K.add(box(w, 0.045, 0.1, { r: 0.012 }), 'wood', '#b98a5a', { p: [at, 0.92, 2.2] }).add(box(w, 0.05, 0.05, { r: 0.006 }), 'wood', '#a87c50', { p: [at, 0.14, 2.2] })
    for (let i = 1; i < n; i++) K.add(box(0.034, 0.74, 0.026, { r: 0.005, seg: 1, grain: 'y' }), 'wood', '#a87c50', { p: [a + (w * i) / n, 0.53, 2.2] }) }
  for (let i = 0; i < 90; i++) { const x = M + r(-X, X), l = r(0.05, 0.14); K.add(tube([[x, y(z1) + 0.1, z1 - 0.05], [x + r(-0.03, 0.03), y(z1) + 0.095, z1 + 0.04], [x + r(-0.05, 0.05), y(z1) + 0.09 - l, z1 + 0.05]], 0.0016, { seg: 5, rs: 3 }), 'wood', i % 3 ? '#a5713f' : '#7c5634') }
}
/** An open tool shed: two shelves and a bay for the broom. */
function shed(K) {
  const wood = '#8b7a60', x = 5.25, z0 = 2.75, z1 = 3.95, m = (z0 + z1) / 2
  K.add(box(0.64, 0.05, z1 - z0, { r: 0.006 }), 'wood', '#7d684c', { p: [x, 0.035, m] })
  K.add(box(0.03, 1.75, z1 - z0, { r: 0.004, grain: 'y' }), 'wood', wood, { p: [x + 0.31, 0.9, m] })
  for (const z of [z0 + 0.015, z1 - 0.015]) K.add(box(0.62, 1.75, 0.03, { r: 0.004, grain: 'y' }), 'wood', wood, { p: [x, 0.9, z] })
  K.add(box(0.6, 1.7, 0.024, { r: 0.004, grain: 'y' }), 'wood', wood, { p: [x, 0.9, 3.64] })
  for (const y of [0.64, 1.15]) K.add(box(0.56, 0.028, 0.86, { r: 0.004 }), 'wood', '#9a8262', { p: [x + 0.01, y, 3.2] })
  K.add(box(0.86, 0.05, z1 - z0 + 0.2, { r: 0.008 }), 'slab', '#6d6a66', { p: [x - 0.04, 1.84, m], r: [0, 0, 0.14] })
}
/** Pushes a wall's painted stones out of it and its joints back in, by how light the painting is at each point, so the relief matches what you see. */
export const wallArt = {} // the painting on the wall, handed over by whoever makes the materials
function raise(g, map, deep) {
  const img = map?.image; if (!img?.width || typeof document === 'undefined') return g
  const n = 128, c = document.createElement('canvas'); c.width = c.height = n
  const x = c.getContext('2d', { willReadFrequently: true }); x.filter = 'blur(1px)'; x.drawImage(img, 0, 0, n, n)
  const d = x.getImageData(0, 0, n, n).data, at = (u, v) => { const i = Math.min(n - 1, Math.floor((u - Math.floor(u)) * n)), j = Math.min(n - 1, Math.floor((1 - (v - Math.floor(v))) * n)), k = (j * n + i) * 4; return (d[k] + d[k + 1] + d[k + 2]) / 765 }
  let mean = 0; for (let i = 0; i < d.length; i += 4) mean += (d[i] + d[i + 1] + d[i + 2]) / 765; mean /= n * n
  g.computeVertexNormals(); const p = g.attributes.position, m = g.attributes.normal, uv = g.attributes.uv
  for (let i = 0; i < p.count; i++) { const h = Math.max(-1, Math.min(1, (at(uv.getX(i) * map.repeat.x, uv.getY(i) * map.repeat.y) - mean) * 3.5)) * deep; p.setXYZ(i, p.getX(i) + m.getX(i) * h, p.getY(i) + m.getY(i) * h, p.getZ(i) + m.getZ(i) * h) }
  g.computeVertexNormals(); return g
}
/** The hill on the east side, held up by a wall laid without mortar, with a green railing along the top. */
function* terrace(K) {
  const { x1, z1 } = GARDEN, r = rng(47), H = 1.95, GREEN = '#35705e', face = (v, z) => x1 - 0.1 + v * 0.24 + fbm(z * 0.7, v * 1.3, 4, 3) * 0.12
  K.add(raise(sheet(320, 56, (u, v) => { const z = z1 + 0.1 - u * (z1 + 0.2); return V(face(v, z), -0.1 + v * (H + 0.1), z) }, { lu: z1, lv: H }), wallArt.map, 0.055), 'drystone', '#fff')
  for (let z = 0.1; z < z1; z += r(0.34, 0.5)) { K.add(rock(Math.round(z * 40) + 600, { size: [r(0.2, 0.26), r(0.06, 0.1), r(0.22, 0.3)], flat: true, n: 9, moss: r(0.3, 0.9), lichen: 0.6, sunk: -0.4 }), 'stone', '#c9c7bf', { p: [face(1, z) + 0.1, H - 0.01, z], r: [r(-0.05, 0.05), r(-0.3, 0.3), r(-0.05, 0.05)] }); yield }
  const X = x1 + 0.36, bar = (w, h, d, y, z, X1 = X) => K.add(box(w, h, d, { r: 0.004, seg: 1 }), 'iron', GREEN, { p: [X1, y, z] })
  for (const y of [H + 0.2, H + 0.98]) bar(0.04, 0.04, z1, y, z1 / 2)
  for (let z = 0.1; z <= z1; z += 1.6) bar(0.06, 1.05, 0.06, H + 0.5, z)
  for (let z = 0.23; z < z1; z += 0.135) bar(0.016, 0.76, 0.016, H + 0.59, z)
}
/** It stops for breath after every stone (yield), so the picture never freezes while it is made. */
export function* gardenSet(K) {
  const { x0, x1, z1, pond, bench, beds, tree } = GARDEN, r = rng(31)
  // low post-and-rail: round the farm, and the field kept for animals. Low enough to see over.
  for (const [ax, az, bx, bz] of FENCES) {
    const L = Math.hypot(bx - ax, bz - az), n = Math.ceil(L / 1.1), ry = -Math.atan2(bz - az, bx - ax)
    for (let i = 0; i <= n; i++) K.add(box(0.07, 0.62, 0.07, { r: 0.01, grain: 'y' }), 'wood', '#7d684c', { p: [ax + (bx - ax) * i / n, 0.31, az + (bz - az) * i / n] })
    for (const y of [0.27, 0.5]) K.add(box(L, 0.055, 0.03, { r: 0.006 }), 'wood', '#9a8262', { p: [(ax + bx) / 2, y, (az + bz) / 2], r: [0, ry, 0] })
  }
  // the post the hose hangs on, by the beds
  K.add(box(0.09, 1.1, 0.09, { r: 0.012, grain: 'y' }), 'wood', '#8b7a60', { p: [-0.6, 0.55, 5.06] })
  const W = x1 - x0
  // boulders the ground has half swallowed, where the garden runs out into the wood
  for (const [i, [x, z, s]] of BOULDERS.entries()) { K.add(rock(i + 400, { size: [s, s * 0.72, s * 0.8], n: 18, moss: 0.9, lichen: 0.8, sunk: 0.1 }), 'stone', '#efe9dc', { p: [x, hill(x, z) + s * 0.2, z], r: [0.1, i * 2.1, -0.08] }); yield }
  K.add(sheet(90, 90, (u, v) => {
    const x = x0 - 1 + u * (W + 2), z = v * (z1 + 1); if (!inPond(x, z, 1.1)) return V(x, ground(x, z) - 0.012, z)
    // round the pond it goes down behind the pool's lining: the ground used to be the wall, and showed as jagged strips
    const [px, pz] = GARDEN.pond, d = pondQ(x, z), k = d > 0.8 ? 1.1 / d : 1
    return V(px + (x - px) * k, hill(x, z) - (d > 0.8 ? 0.012 : 1.9), pz + (z - pz) * k) /* up to the rim: dropped there, it showed as a trench */
  }, { lu: W + 2, lv: z1 + 1 }), 'turf', lite.on ? '#66713f' : '#59673a')
  { const [px, pz, rx, rz] = GARDEN.pond, wall = shaped(new THREE.CylinderGeometry(1, 1, 1.9, 72, 1, true)).scale(rx * 1.05, 1, rz * 1.05); wall.index.array.reverse(); wall.computeVertexNormals() // the pool's lining, seen from inside
    K.add(wall, 'slab', '#6b7568', { p: [px, -0.99, pz] }) }
  // the porch floor: boards laid along the house, butted where two meet
  { const { x0: a, x1: b, z1: d } = PORCH, n = 17, w = d / n; for (let i = 0; i < n; i++) { const m = a + (b - a) * (i % 2 ? 0.36 : 0.61); for (const [p, q] of [[a, m], [m, b]]) K.add(box(q - p - 0.006, 0.03, w - 0.008, { r: 0.004, seg: 1 }), 'wood', new THREE.Color('#b58a5c').multiplyScalar(r(0.84, 1.08)), { p: [(p + q) / 2, -0.001, (i + 0.5) * w] }) }
    K.add(box(b - a + 0.04, 0.16, 0.04, { r: 0.006 }), 'wood', '#8d6b47', { p: [(a + b) / 2, -0.07, d + 0.02] }); for (const x of [a, b]) K.add(box(0.04, 0.16, d, { r: 0.006 }), 'wood', '#8d6b47', { p: [x, -0.07, d / 2] }) }
  K.add(box(0.78, 0.018, 0.46, { r: 0.006 }), 'rug', '#8a6f4c', { p: [-2.5, 0.023, 0.42] })
  // a mat in the corner where the bar and the weights are, rolled out towards the pond
  K.at({ p: [10.45, 0.032, 9.45] }, () => { K.add(box(0.66, 0.012, 1.7, { r: 0.005 }), 'linen', '#d98a5a', { p: [0, 0.006, 0] }); for (const s of [-1, 1]) K.add(box(0.6, 0.0015, 0.014, { r: 0.0005 }), 'linen', '#fbe9cf', { p: [0, 0.0125, s * 0.79] }) })
  // stepping stones, each let into a strip of trodden earth
  K.add(sheet(26, 500, (a, b) => { const z = 2.46 + b * 15.5, s = a * 2 - 1, x = pathX(z) + s * 0.44, e = Math.abs(s) + noise(x * 6, z * 6, 3) * 0.4 + noise(x * 17, z * 17, 5) * 0.15; return V(x, ground(x, z) + 0.004 - Math.max(0, e - 0.45) * 0.05 + fbm(x * 13, z * 13, 1, 3) * 0.016, z) }, { lu: 0.88, lv: 15.6 }), 'stone', '#5f5038')
  for (const [i, z, x, s] of STEPS) { K.add(rock(i + 11, { size: [0.27 * s, 0.07, 0.23 * s], flat: true, n: 17, moss: 0.62, lichen: 0.55, sunk: -0.55 }), 'stone', '#fff', { p: [x, ground(x, z) - 0.014, z], r: [r(-0.025, 0.025), r(6.28), r(-0.025, 0.025)] }); yield }
  for (const [i, [x, z]] of SPUR.entries()) { K.add(rock(i + 61, { size: [0.3, 0.07, 0.25], flat: true, n: 17, moss: 0.62, lichen: 0.55, sunk: -0.55 }), 'stone', '#fff', { p: [x, ground(x, z) - 0.014, z], r: [0, i * 2.3, 0] }); yield }
  // and stones that were dug out on the way, left lying beside it
  for (let i = 0; i < 62; i++) {
    const z = 2.7 + (i + r(0.8)) * 0.245, side = r() < 0.5 ? -1 : 1, x = pathX(z) + side * r(0.42, 0.6), s = r() < 0.3 ? r(0.11, 0.17) : r(0.045, 0.09)
    K.add(rock(i + 100, { size: [s, s * r(0.6, 0.85), s * r(0.7, 1)], n: s > 0.1 ? 12 : 7, moss: r(0.25, 0.85), sunk: 0 }), 'stone', '#fff', { p: [x, ground(x, z) + s * 0.16, z], r: [r(-0.2, 0.2), r(6.28), r(-0.2, 0.2)] }); yield
  }
  // the back of the house: grey render over a slate foot, with the door you came out of
  K.at({ p: [-6.5, 0, 0] }, () => wall(K, 13, 3.4, [{ x0: 3.54, x1: 4.46, y0: 0, y1: 2.08 }, /* the door */ { x0: 8.02, x1: 9.08, y0: 1.14, y1: 2.12 }, { ...WINDOWS.back, x0: WINDOWS.back.x0 + 6.5, x1: WINDOWS.back.x1 + 6.5 }], { col: '#e8ccd6', bmat: 'slate', bcol: '#dcd0d8', trimCol: '#8d8b84', tall: 0.9 }))
  yield
  for (const x of [-3.01, -1.99]) K.add(box(0.1, 2.16, 0.1, { r: 0.008 }), 'wood', FRAME, { p: [x, 1.08, 0.02] })
  K.add(box(1.14, 0.11, 0.14, { r: 0.008 }), 'wood', FRAME, { p: [-2.5, 2.14, 0.03] })
  for (const [x, w, y] of [[2.05, 1.24, WINDOWS.kitchen.y0]]) K.add(box(w, 0.08, 0.16, { r: 0.008 }), 'slab', '#fff', { p: [x, y - 0.04, 0.06] }).add(box(w, 0.1, 0.06, { r: 0.006 }), 'wood', FRAME, { p: [x, 2.17, 0.03] })
  { const { x0: a, x1: b, y0: c, y1: d } = WINDOWS.back, m = (a + b) / 2, w = b - a
    K.add(box(w + 0.18, 0.08, 0.16, { r: 0.008 }), 'slab', '#fff', { p: [m, c - 0.04, 0.06] }); K.add(box(w + 0.18, 0.1, 0.06, { r: 0.006 }), 'wood', FRAME, { p: [m, d + 0.05, 0.03] }) }
  K.add(box(13, 0.12, 0.3, { r: 0.02 }), 'painted', '#5b574f', { p: [0, 3.42, 0.12] })
  // boundary fence on two sides, silvered by weather; on the third the hill is held back by a wall
  // board on board: every other one stands proud on the rails, so each has an edge to catch the sun and a shadow to throw; posts with caps between
  let side = 0; const GREYS = ['#8f877a', '#a08a6c', '#7d7667', '#978d7c'], pale = (x, z, ry) => { const d = (side++ % 2 ? 0.017 : -0.017), h = 1.7 + r(-0.03, 0.03); K.add(box(0.165, h, 0.022, { r: 0.004, grain: 'y', seg: 1 }), 'wood', new THREE.Color(GREYS[Math.floor(r(4))]).multiplyScalar(r(0.78, 1.08)), { p: [x + (ry ? d : 0), h / 2, z + (ry ? 0 : d)], r: [r(-0.01, 0.01), ry, r(-0.012, 0.012)] }) }
  const rail = (x, z, l, ry) => { for (const y of [0.36, 1.36]) K.add(box(l, 0.09, 0.045, { r: 0.006 }), 'wood', '#84796a', { p: [x, y, z], r: [0, ry, 0] }) }, stake = (x, z) => K.add(box(0.11, 1.84, 0.11, { r: 0.008, grain: 'y' }), 'wood', '#80735f', { p: [x, 0.92, z] }).add(box(0.15, 0.035, 0.15, { r: 0.01 }), 'wood', '#988a76', { p: [x, 1.855, z] })
  rail((x0 + x1) / 2, z1 - 0.05, W, 0); rail(x0 + 0.05, z1 / 2, z1, Math.PI / 2); for (let x = x0 + 0.06; x < x1; x += 1.95) stake(x, z1 - 0.075); for (let z = 1.9; z < z1 - 0.5; z += 1.95) stake(x0 + 0.075, z)
  for (let x = x0; x <= x1; x += 0.15) { pale(x, z1, 0); yield }
  for (let z = 0.1; z < z1; z += 0.15) { pale(x0, z, Math.PI / 2); yield }
  // the house ends at 6.5: beyond it the fence closes the garden from the meadow behind
  rail((6.5 + x1) / 2, 0.05, x1 - 6.5, 0); for (let x = 6.55; x < x1; x += 1.95) stake(x, 0.08); for (let x = 6.55; x <= x1; x += 0.15) { pale(x, 0, 0); yield }
  for (const _ of terrace(K)) yield
  // raised beds
  for (const [bx, bz] of beds) {
    yield
    for (const s of [-1, 1]) {
      K.add(box(1.7, 0.28, 0.05, { r: 0.006 }), 'wood', '#94805f', { p: [bx, 0.14, bz + s * 0.45] })
      K.add(box(0.05, 0.28, 0.85, { r: 0.006 }), 'wood', '#94805f', { p: [bx + s * 0.825, 0.14, bz] })
    }
    K.add(sheet(64, 34, (a, v) => V(bx - 0.8 + a * 1.6, soilAt(bx - 0.8 + a * 1.6, bz + (v - 0.5) * 0.85, [bx, bz]), bz + (v - 0.5) * 0.85)), 'soil' + (beds.findIndex((b) => b[0] === bx && b[1] === bz) || ''), '#7d5f45')
    // turned earth is lumps of all sizes
    for (let i = 0; i < 150; i++) {
      const s = 0.005 + 0.016 * Math.pow(r(), 3), x = bx + r(-0.78, 0.78), z = bz + r(-0.4, 0.4)
      K.add(new THREE.IcosahedronGeometry(s, s > 0.013 ? 1 : 0), 'soil' + (beds.findIndex((b) => b[0] === bx && b[1] === bz) || ''), new THREE.Color('#7d5f45').multiplyScalar(r(0.75, 1.2)), { p: [x, soilAt(x, z, [bx, bz]) + s * 0.2, z], r: [r(6), r(6), 0], s: [1, 0.7, r(0.7, 1.2)] })
    }
  }
  yield
  // the roof you live under: slate in courses, a gutter, a downpipe and a chimney
  {
    const p = new THREE.PlaneGeometry(13.4, 4.6), u = p.attributes.uv
    for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 9, u.getY(i) * 4.6)
    K.add(p, 'brick', '#59616b', { p: [0, 4.42, -1.62], r: [-0.98, 0, 0] })
  }
  K.add(box(13.4, 0.09, 0.14, { r: 0.03 }), 'slab', '#6a6f76', { p: [0, 5.72, -3.52] })
  K.add(sheet(2, 12, (a, v) => { const q = Math.PI * (1 + v); return V((a - 0.5) * 13.3, 3.14 + Math.sin(q) * 0.06, 0.35 + Math.cos(q) * 0.06) }), 'iron', '#4b4f50')
  K.add(sheet(2, 12, (a, v) => { const q = Math.PI * (2 - v); return V((a - 0.5) * 13.3, 3.14 + Math.sin(q) * 0.055, 0.35 + Math.cos(q) * 0.055) }), 'iron', '#3b3f40')
  K.add(tube([[-5.3, 3.09, 0.35], [-5.3, 2.98, 0.32], [-5.3, 2.84, 0.09], [-5.3, 2.68, 0.06], [-5.3, 0.2, 0.06], [-5.3, 0.09, 0.16]], 0.034, { seg: 60, rs: 14 }), 'iron', '#4b4f50')
  for (const y of [0.7, 1.6, 2.5]) K.add(box(0.1, 0.03, 0.08, { r: 0.004 }), 'iron', '#4b4f50', { p: [-5.3, y, 0.035] })
  K.add(box(0.7, 1.5, 0.55, { r: 0.006 }), 'brick', '#c6bdb0', { p: [3.6, 5.6, -2.5] })
  K.add(box(0.8, 0.09, 0.65, { r: 0.012 }), 'slab', '#8a857b', { p: [3.6, 6.38, -2.5] })
  for (const s of [-1, 1]) K.add(lathe([[0.085, 0], [0.075, 0.24], [0.09, 0.27], [0.09, 0.3], [0.07, 0.3], [0.066, 0]], { seg: 24 }), 'plaster', '#a8674a', { p: [3.6 + s * 0.16, 6.42, -2.5] })
  yield
  // bench
  K.at({ p: [bench[0], 0, bench[1]], r: [0, Math.PI, 0] }, () => slatBench(K)) // facing the water
  yield
  // the pool: a smooth lined basin with a ledge to step down on to and sit on, and a flat stone edge. Nothing in it or round it to land on
  { const P = BASIN, ring = (v, u) => { const t = v * (P.length - 1), i = Math.min(P.length - 2, Math.floor(t)), f = t - i, q = P[i][0] + (P[i + 1][0] - P[i][0]) * f, [x, z] = pondAt(u * Math.PI * 2 /* this way round, or the floor faces down and cannot be seen */, q); return V(x, P[i][1] + (P[i + 1][1] - P[i][1]) * f, z) }
    K.add(sheet(96, 44, (u, v) => ring(v, u), { lu: 11, lv: 3.4 }), 'plaster', '#b9d6cf')
    K.add(sheet(96, 2, (u, v) => { const [x, z] = pondAt(u * Math.PI * 2, 1.14 - v * 0.17); return V(x, hill(x, z) + 0.035 - (v > 0.99 ? 0.09 : 0), z) }, { lu: 14, lv: 0.4 }), 'slab', '#cfc6b2') // its inner lip turns down into the water
  }
  for (let i = 0; i < 6616; i++) r() // the rocks and weeds that were here drew this many: everything planted after them stays where it was
  // the fall: rocks heaped on the far side of the pond, with a flat one jutting out for the water to run off
  for (const [i, [x, y, z, sx, sy, sz, flat]] of FALL.entries()) { K.add(rock(i + 520, { size: [sx, sy, sz], flat: Boolean(flat), n: flat ? 14 : 18, moss: 0.75, lichen: 0.6, sunk: flat ? -0.4 : 0.1 }), 'stone', i % 2 ? '#bab6a9' : '#a5a298' /* wet */, { p: [pond[0] + x, y, pond[1] + z], r: [0.05, i * 1.7 * (flat ? 0 : 1), -0.04] }); yield }
  // apple tree
  const limb = (a, b, r0, r1, d, to = TIPS) => {
    K.add(tube([a, a.clone().lerp(b, 0.5).add(V(r(-0.09, 0.09), r(-0.03, 0.07), r(-0.09, 0.09))), b], r0, { seg: 12, rs: 10, taper: (q) => 1 - q * (1 - r1 / r0) }), 'bark', '#fff')
    to.push([b, d])
  }
  // a trunk grows out of the ground: it spreads into ribs, the ribs run out as roots, and moss climbs the side away from the sun
  const trunk = (foot, top, r0, r1, seed) => {
    const N = 5, turn = seed * 1.3, rib = (a) => Math.max(0, Math.cos((a - turn) * N / 2)) ** 2 * 0.62 + 0.3, green = new THREE.Color(1.15, 1.75, 0.55), dirt = new THREE.Color('#c0ae94'), c = new THREE.Color()
    const dress = (g) => { const p = g.attributes.position, n = g.attributes.normal, a = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i) - foot.y, z = p.getZ(i), m = step(0.5, 0.75, fbm(x * 5, y * 4, z * 5 + seed, 3) + 0.5 + 0.34 * Math.exp(-y / 0.3) - 0.22 * n.getZ(i) - 0.12 + n.getY(i) * 0.2); c.set('#fff').lerp(dirt, Math.exp(-Math.max(0, y) / 0.05) * 0.7).lerp(green, m * 0.8).toArray(a, i * 3) } g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.userData.shaded = true; return g }
    const g = tube([foot.clone().add(V(0, -0.1, 0)), foot.clone().lerp(top, 0.5).add(V(0.04, 0, 0.03)), top], r0, { seg: 34, rs: 30, taper: (q) => 1 - q * (1 - r1 / r0) }), p = g.attributes.position
    for (let i = 0; i < p.count; i++) { const x = p.getX(i) - foot.x, y = p.getY(i) - foot.y, z = p.getZ(i) - foot.z, k = 1 + Math.exp(-Math.max(0, y) / 0.15) * rib(Math.atan2(z, x)); p.setXYZ(i, foot.x + x * k, p.getY(i), foot.z + z * k) }
    g.computeVertexNormals(); K.add(dress(g), 'bark', '#fff')
    K.add(new THREE.SphereGeometry(r1 * 1.01, 18, 12), 'bark', '#fff', { p: [top.x, top.y - r1 * 0.05, top.z] }) // a knot where it forks: the tube is open there, and the branches leave a hole you can see into
    for (let i = 0; i < N; i++) { const a = turn + (i / N) * 6.283, L = r0 * r(3.4, 5), b = a + r(-0.35, 0.35), at = (d, up, w = a) => { const x = foot.x + Math.cos(w) * d, z = foot.z + Math.sin(w) * d; return V(x, hill(x, z) + up, z) }
      K.add(dress(tube([at(r0 * 0.8, r0 * 0.5), at(r0 * 1.7, r0 * 0.12), at((r0 * 1.7 + L) / 2, 0.004, (a + b) / 2), at(L, -r0 * 0.35, b)], r0 * 0.36, { seg: 16, rs: 9, taper: (q) => 1 - q * 0.72 })), 'bark', '#fff') }
  }
  const base = V(tree[0], hill(...tree), tree[1]), fork = base.clone().add(V(0.06, 1.25, 0.03))
  trunk(base, fork, 0.145, 0.1, 1); TIPS.length = 0
  limb(fork, fork.clone().add(V(-0.08, 1.5, 0.1)), 0.07, 0.024, 1); limb(fork, fork.clone().add(V(0.2, 0.95, -0.12)), 0.05, 0.02, 1)
  // a leader up the middle so the crown comes out round
  const lead = fork.clone().add(V(-0.08, 1.5, 0.1))
  for (let i = 0; i < 11; i++) {
    const a = i * 2.4, q = r(0.45, 1), w = 0.75 * Math.sin(Math.PI * Math.min(1, 1.35 - q)) + 0.18
    limb(fork.clone().lerp(lead, q), fork.clone().lerp(lead, q).add(V(Math.cos(a) * w, r(0.15, 0.42), Math.sin(a) * w)), 0.02, 0.007, 0)
  }
  for (let i = 0; i < 6; i++) {
    const a = i * 1.05 + r(0.4), e = fork.clone().add(V(Math.cos(a) * r(0.6, 0.95), r(0.55, 1.05), Math.sin(a) * r(0.6, 0.95)))
    limb(fork, e, 0.062, 0.028, 1)
    for (let j = 0; j < 4; j++) {
      const b = a + r(-1, 1)
      limb(fork.clone().lerp(e, r(0.5, 1)), e.clone().add(V(Math.cos(b) * r(0.2, 0.55), r(-0.05, 0.5), Math.sin(b) * r(0.2, 0.55))), 0.022, 0.007, 0)
    }
  }
  yield
  { // the mango tree: a thick short trunk and a wide low crown, its outer branches bowed down by the fruit
    const [tx, tz] = GARDEN.mango, foot = V(tx, hill(tx, tz), tz), top = foot.clone().add(V(-0.05, 1.45, -0.04)); HIGH.length = 0
    trunk(foot, top, 0.2, 0.15, 2); limb(top, top.clone().add(V(0.05, 1.35, 0.05)), 0.12, 0.03, 1, HIGH)
    for (let i = 0; i < 8; i++) {
      const a = i * 0.785 + r(0.3), e = top.clone().add(V(Math.cos(a) * r(0.75, 0.95), r(0.75, 1.1), Math.sin(a) * r(0.75, 0.95))); limb(top.clone().add(V(0, r(-0.15, 0.1), 0)), e, 0.085, 0.034, 1, [])
      for (let j = 0; j < 3; j++) { const b = a + (j - 1) * 0.5; limb(top.clone().lerp(e, 0.8 + j * 0.08), e.clone().add(V(Math.cos(b) * r(0.4, 0.62), j === 1 ? r(0.25, 0.5) : r(-0.42, -0.15), Math.sin(b) * r(0.4, 0.62))), 0.028, 0.009, 0, HIGH) }
    }
  }
  // twigs: from the end of every branch out into its leaves, or the crown looks hung on bare poles
  for (const [list, R] of [[TIPS, 0.42], [HIGH, 0.46]]) for (const [p] of list) for (let i = 0; i < 5; i++) { const a = i * 2.4 + r(0.8), up = r(-0.25, 0.7), l = R * r(0.7, 1.05), q = V(Math.cos(a) * l, up * l, Math.sin(a) * l); K.add(tube([p, p.clone().addScaledVector(q, 0.5).add(V(r(-0.04, 0.04), r(0.05), r(-0.04, 0.04))), p.clone().add(q)], 0.0065, { seg: 5, rs: 5, taper: (t) => 1 - t * 0.7 }), 'bark', '#d8cdb8') }
  yield
  gym(K); yield
  K.at({ p: [-0.1, 0, 16.25], r: [0, Math.PI, 0] }, () => shed(K)) // on the lawn past the washing line, its back to the west edge
}
const TIPS = [], HIGH = [], step = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t) }
/** The lawn at a point: how tall, the height of the ground, how sunny a green. Long in drifts and where nobody walks, worn by the path. */
function turf(x, z) {
  const { beds, pond } = GARDEN, path = Math.abs(x - pathX(z)), wild = fbm(x * 0.55, z * 0.55, 7, 3), edge = Math.min(1, Math.max(0, Math.max(-4.4 - x, x - GARDEN.x1 + 1.6, z - GARDEN.z1 + 1.8, 0) * 0.8 + wild * 0.75 + 0.1))
  const off = (d, soft = 0.09) => step(0, soft, d) // grows up from nothing over a hand's width
  let k = off(Math.max(z - PORCH.z1 - 0.08, x - PORCH.x1 - 0.06, PORCH.x0 - 0.06 - x)) * off((pondQ(x, z) - 1.13) * 1.8, 0.12) * (z < GARDEN.z1 - 1.6 ? 0.12 + 0.88 * step(0.2, 0.75, path + wild * 0.12) : 1) * (z < GARDEN.z1 - 1.6 ? step(0.13, 0.26, path + wild * 0.08) : 1)
  k *= off(Math.min(...SPUR.map(([a, b]) => Math.hypot(x - a, z - b))) - 0.3, 0.14)
  for (const [a, b] of beds) k *= off(Math.max(Math.abs(x - a) - 0.87, Math.abs(z - b) - 0.49), 0.07)
  k *= off(Math.max(GYM.x0 - x, x - GYM.x1, GYM.z0 - z, z - GYM.z1), 0.12) * off(Math.max(x + 5.0, -5.7 - x, 12.25 - z, z - 13.55), 0.08) // nor through the shed's floor
  const shade = Math.min(Math.hypot(x - GARDEN.tree[0], z - GARDEN.tree[1]), Math.hypot(x - GARDEN.mango[0], z - GARDEN.mango[1])), under = 1 - step(0.4, 2.1, shade + wild * 0.8), c = clover(x, z)
  k *= off(shade - 0.3, 0.2)
  const worn = Math.max(...TREAD.map(([ax, az, bx, bz]) => { const dx = bx - ax, dz = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); return 1 - step(0.12, 0.62, Math.hypot(x - ax - dx * t, z - az - dz * t) + wild * 0.35) }))
  // against a fence, a stone or the paving it is longer and thicker, where no foot and no mower gets to
  const rim = Math.max(...FENCES.map(([ax, az, bx, bz]) => 1 - step(0.06, 0.34, Math.hypot(x - Math.min(Math.max(ax, bx), Math.max(Math.min(ax, bx), x)), z - Math.min(Math.max(az, bz), Math.max(Math.min(az, bz), z))) + wild * 0.2)), ...BOULDERS.map(([a, b, s]) => 1 - step(s * 0.9, s * 0.9 + 0.35, Math.hypot(x - a, z - b))), 1 - step(1.17, 1.32, pondQ(x, z) + wild * 0.1), 1 - step(0.02, 0.3, Math.max(GYM.x0 - x, x - GYM.x1, GYM.z0 - z, z - GYM.z1) + wild * 0.2))
  k *= 1 + 0.55 * rim
  // how tall, how high the ground is, how sunny a green, and how thick it stands: thin in the shade of a tree, where feet have worn it, and where clover has moved in
  return [k * (0.25 + edge * 0.7) * (1 - 0.4 * worn) * (1 - 0.35 * under) * (1 - 0.3 * c), hill(x, z), Math.min(1, Math.max(0, wild + 0.38)), rim + (1 - rim) * (1 - 0.3 * step(0.05, 0.3, fbm(x * 1.1, z * 1.1, 31, 2))) * (1 - 0.6 * worn) * (1 - 0.5 * under) * (1 - 0.45 * c)]
}
/** Where clover has moved into the lawn: 0 … 1. */
const clover = (x, z) => step(0.08, 0.2, fbm(x * 0.42 + 9, z * 0.42, 17, 2))
/** Where feet go most, off the stones: to the training corner, and on to the gate of the field. */
const TREAD = [[2.4, 9.3, 9.8, 9.7], [2.4, 12.2, 7, 14.2]]

/** The wood beyond the fence: tall firs in clumps down both sides and round the back, and a dip straight ahead where the mountains look in. */
function wood() {
  const r = rng(64), l = []
  for (let i = 0; i < 72; i++) {
    const side = i % 3, c = Math.floor(r(6)) * 3.2, z = side < 2 ? 1 + c + r(3) : r(GARDEN.z1 + 4, GARDEN.z1 + 13), x = side < 2 ? (side ? GARDEN.x1 + r(3, 11) : -r(7.6, 15)) : r(-15, 24), dip = side === 2 && Math.abs(x + 2) < 7.5
    l.push([x, -0.4, z, dip ? r(1.4, 2.8) : r(6, 12), r(6.28), r()])
  }
  return l
}
/** And behind the house: a few pines standing about in the meadow, clear of the way to the mountains. */
function behind() {
  const r = rng(91), [px, pz] = ROOMS.garden.p
  return [[-13.5, -13], [-15.5, -17], [-11.8, -20], [-17, -11], [3.6, -13], [5.8, -16.5], [4.4, -21], [7.6, -11.5], [1.9, -24], [-9.4, -25]].map(([x, z]) => [x, height(x + px, z + pz) - 0.2, z, r(6, 11), r(6.28), r(0.6)])
}
/** Silver grass in drifts along the foot of the fence, at the far end and down the sunny side. Walked through, like the lawn. */
function drifts(tier) {
  const r = rng(57), l = [], { x0, x1, z1, tree, mango, bench, pond } = GARDEN, k = [0.45, 0.7, 1][tier]
  const clear = (x, z) => [tree, mango, bench].every(([a, b]) => Math.hypot(x - a, z - b) > 1.3) && Math.hypot(x - pond[0], z - pond[1]) > pond[2] + 0.8 && Math.abs(x - pathX(z)) > 0.9
  const strip = (ax, bx, az, bz, n) => { for (let i = 0; i < n * k; i++) { const cx = r(ax, bx), cz = r(az, bz); for (let j = 0; j < 4; j++) { const x = cx + r(-0.3, 0.3), z = cz + r(-0.25, 0.25); if (x > x0 + 0.15 && x < x1 - 0.15 && z < z1 - 0.12 && clear(x, z)) l.push([x, ground(x, z) - 0.03, z, r(0.7, 1.25), r(6.28)]) } } }
  strip(x0 + 0.4, x1 - 0.4, z1 - 0.65, z1 - 0.3, 34); strip(x1 - 0.65, x1 - 0.3, 8.5, z1 - 1, 18)
  return l
}
/** A few maples turned gold and russet just over the far fence, clear of the way to the mountains. */
function maples(M, tier) {
  const r = rng(71), g = new THREE.Group(), [px, pz] = ROOMS.garden.p, { z1 } = GARDEN, clumps = []
  for (const [x, far, c] of [[-5.2, 1.6, 0], [-9, 3, 1], [7.5, 2, 1], [11.5, 1.4, 0], [16, 3.2, 1]].slice(0, tier ? 5 : 3)) {
    const z = z1 + far, y = height(x + px, z + pz), top = y + r(3.9, 4.6), [a, b] = [['#6e2f17', '#a9551f'], ['#755016', '#ae8128']][c]
    for (let i = 0; i < 24; i++) clumps.push([[x + r(-1.5, 1.5), top + r(-2.1, 1), z + r(-0.9, 0.9)], [r(0.45, 0.8), r(0.35, 0.6), r(0.45, 0.8)], a, b]) // spread down as well as out, or each is a ball on a stick
    const wood = new THREE.MeshLambertMaterial({ color: '#8a6a52', emissive: '#2a1d14' }), limb = (from, to, r0, r1) => { const d = to.clone().sub(from), m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, d.length(), 8), wood); m.position.copy(from).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); m.userData.air = true; g.add(m) }
    const fork = new THREE.Vector3(x, y + (top - y) * 0.45, z); limb(new THREE.Vector3(x, y, z), fork, 0.2, 0.13)
    for (const [dx, dz] of [[-0.9, 0.1], [0.8, -0.2], [0.05, 0.5]]) limb(fork, new THREE.Vector3(x + dx, top + r(-0.5, 0.2), z + dz), 0.11, 0.03)
  }
  return g.add(crowns(clumps, { size: 0.42, thick: 1.3, tier, seed: 72, own: true }))
}
/** Thousands of small leaves and blades, one draw call each. */
export function foliage(M, tier) {
  const g = new THREE.Group(), r = rng(8), { x0, x1, z1, beds } = GARDEN, k = [0.3, 0.55, 1][tier]
  const o = new THREE.Object3D()
  const inst = (geo, mat, list, cast = true) => { const m = scatter(geo, mat, list, cast && tier > 1); g.add(m); return m }
  const mix = (a, b, t) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString()
  const grass = grassland({ rect: [x0, 0, x1, z1], land: turf, tier, root: ROOMS.garden.p }); g.add(grass)
  // the meadow behind the house, which only its own windows look at
  const back = grassland({ rect: [-15, -20, 5, -5.7], land: (x, z) => { const y = height(x + ROOMS.garden.p[0], z + ROOMS.garden.p[1]) + 0.7, wild = fbm(x * 0.4, z * 0.4, 7, 3); return [(0.45 + wild * 0.8) * step(0.1, 0.9, Math.max(x + 0.35, -10.6 - x, -8.9 - z)), y, Math.min(1, Math.max(0, wild + 0.45))] }, tier, root: ROOMS.garden.p, y: -0.7 }); g.add(back)
  g.userData.lawns = [grass.userData, back.userData]; g.add(maples(M, tier), susuki(drifts(tier), ROOMS.garden.p), leafFall([30, 60, 90][tier], [x0, 2.5, x1 - x0, z1 - 2.5], ROOMS.garden.p)); g.add(Object.assign(firs(M, behind(), tier === 2 ? 3 : tier, false), { name: 'behind' })); { const w = wood(), pine = (t) => t[3] > 5 && t[5] < 0.72; g.add(Object.assign(new THREE.Group().add(firs(M, w.filter((t) => !pine(t)), tier), firs(M, w.filter(pine).map(([x, y, z, h, a, t]) => [x, y, z, h * 1.25, a, t]), tier, true)), { name: 'wood' })) }
  const A = new Kit(M); gable(A); veranda(A); annex(A); g.add(Object.assign(A.build(), { name: 'eaves' })) // whatever would hide the garden from above is taken away together
  // gravel trodden into the path, thinning out into the grass, and washed up along the pond and the paving
  const loose = strew(rng(77), 4400 * k, (q) => {
    const w = q()
    if (w < 0.82) { const z = q(2.35, 17.9), x = pathX(z) + (q() + q() - 1) * 0.5; return STEPS.some((s) => Math.hypot(x - s[2], z - s[1]) < 0.235 * s[3]) ? null : [x, ground(x, z), z, 0.006 + 0.026 * q() ** 2.2] }
    if (w < 0.93) { const a = q(6.283), e = q(1.13, 1.28), [x, z] = pondAt(a, e); return [x, hill(x, z), z, q(0.007, 0.028)] }
    const x = q(PORCH.x0, PORCH.x1), z = 2.47 + q() ** 2 * 0.16; return [x, ground(x, z), z, q(0.005, 0.018)]
  })
  pebbles().forEach((geo, i) => inst(geo, M.stone, loose[i], false))
  const leafM = windy(M.leaf, 'leaf')
  // daisies in the lawn
  const daisy = merge([...Array.from({ length: 9 }, (_, i) => xf(tint(leaf(0.0105, 0.0045, { nu: 1, nv: 2, droop: 0.2 }), '#f3efe4'), { r: [-0.1, i * 0.698, 0] })), tint(new THREE.SphereGeometry(0.0034, 6, 4).scale(1, 0.6, 1), '#e2a516')]), lawn = []
  for (let i = 0; i < 2600 * k; i++) {
    const x = r(x0 + 0.4, x1 - 0.4), z = r(2.7, z1 - 0.6), [H] = turf(x, z); if (H < 0.12 || clover(x, z) + r(0.9) < 0.75) continue // where the clover is, and a few that have strayed
    if (inPond(x, z, 1.17) || (x > GYM.x0 && x < GYM.x1 && z > GYM.z0 && z < GYM.z1) || Math.abs(x - pathX(z)) < 0.3 || beds.some(([a, b]) => Math.abs(x - a) < 0.95 && Math.abs(z - b) < 0.57)) continue
    lawn.push([[x, ground(x, z) + H * r(0.26, 0.4), z], [r(-0.3, 0.3), r(6), r(-0.3, 0.3)], r(1, 1.5), '#fff'])
  }
  {
    const m = new THREE.InstancedMesh(daisy, M.leaf, lawn.length)
    lawn.forEach(([p, ro, sc], i) => { o.position.set(...p); o.rotation.set(...ro); o.scale.setScalar(sc); o.updateMatrix(); m.setMatrixAt(i, o.matrix) })
    m.receiveShadow = true
    g.add(m)
  }
  { // clover, three round leaves to a stalk, just under the tips of the grass; and what the two trees have dropped
    const tre = merge([0, 1, 2].map((i) => xf(leaf(0.021, 0.022, { nu: 1, nv: 3, droop: 0.35, cup: 0.3, prof: (t) => Math.sin(Math.PI * Math.min(1, t * 0.8 + 0.06)) }), { r: [-0.12, i * 2.094, 0] }))), low = [], fell = []
    for (let i = 0; i < 34000 * k; i++) { const x = r(x0 + 0.3, x1 - 0.3), z = r(2.6, z1 - 0.5); if (clover(x, z) < 0.5 || inPond(x, z, 1.17)) continue; const [H] = turf(x, z); if (H < 0.08) continue; low.push([[x, ground(x, z) + H * r(0.16, 0.34), z], [r(-0.3, 0.3), r(6.28), r(-0.3, 0.3)], r(1, 2), mix('#5f8044', '#97b465', r())]) }
    for (let i = 0; i < 520 * k; i++) { const [tx, tz] = i % 2 ? GARDEN.tree : GARDEN.mango, a = r(6.283), d = 0.32 + 2.1 * Math.sqrt(r()) * r(0.4, 1), x = tx + Math.cos(a) * d, z = tz + Math.sin(a) * d; if (x < x0 + 0.1 || z > z1 - 0.1) continue; fell.push([[x, ground(x, z) + 0.012 + turf(x, z)[0] * r(0.3), z], [r(-0.4, 0.4), r(6.28), r(-0.4, 0.4)], r(0.8, 1.4), ['#b98a45', '#a8663a', '#7d8a48', '#c9a85a', '#8a5a36'][i % 5]]) }
    inst(tre, leafM, low, false); inst(leaf(0.06, 0.03, { nu: 2, nv: 3, droop: 0.5, cup: 0.5 }), M.leaf, fell, false)
  }
  // no hedges or climbers: the fence and the stone wall are meant to be seen
  const apple = []
  TIPS.forEach(([p]) => apple.push([[p.x, p.y + 0.05, p.z], [0.5 + r(0.12), 0.38 + r(0.1), 0.5 + r(0.12)], '#506a3e', '#838f58']))
  const mango = HIGH.map(([p]) => [[p.x, p.y + 0.08, p.z], [0.5 + r(0.12), 0.34 + r(0.08), 0.5 + r(0.12)], '#44603c', '#788654'])
  g.add(crowns(apple, { size: 0.31, thick: 1.4, tier, cast: tier > 0, seed: 32 }), crowns(mango, { size: 0.35, thick: 1.35, tier, cast: tier > 0, seed: 34 }))
  const strap = leaf(0.24, 0.02, { nu: 2, nv: 6, droop: 0.9 }), tops = []
  // tall grasses by the pond
  for (let i = 0; i < 520 * k; i++) {
    const a = r(-1.3, 1.3), q = r(1.34, 1.52), [x, z] = pondAt(-a, q)
    tops.push([[x, 0, z], [-1.1 + r(-0.3, 0.3), r(6.28), 0], r(1.6, 2.8), mix('#4f6a3a', '#8c9a56', r())])
  }
  // none of them may reach in over the water: under it they stood round you like a tent
  const blade = strap.attributes.position, tip = new THREE.Vector3()
  inst(strap, leafM, tops.filter(([p, ro, s]) => {
    o.position.set(...p); o.rotation.set(...ro); o.scale.setScalar(s); o.updateMatrix()
    for (let i = 0; i < blade.count; i++) { tip.fromBufferAttribute(blade, i).applyMatrix4(o.matrix); if (inPond(tip.x, tip.z, 1.04)) return false }
    return true
  }))
  // flowers: planted as bushes, not single stalks. A mound of leaves, and over it several heads of two rings of petals round a yellow eye
  const ring = (n, l, w, lift, turn) => Array.from({ length: n }, (_, i) => xf(leaf(l, w, { nu: 2, nv: 3, droop: 0.25, cup: 0.45 }), { r: [-lift, turn + i * 6.283 / n, 0] }))
  const pet = merge([...ring(7, 0.032, 0.022, 0.28, 0), ...ring(5, 0.022, 0.016, 0.7, 0.45)]), eye = new THREE.SphereGeometry(0.008, 7, 5).scale(1, 0.6, 1).translate(0, 0.008, 0)
  const bloom = [], heart = [], stem = [], mound = []
  const drift = (n, cx, cz, rx, rz, cols, h) => {
    for (let i = 0; i < n * (0.5 + k * 0.5) / 5; i++) {
      const bx = cx + r(-rx, rx), bz = cz + r(-rz, rz), col = cols[Math.floor(r(cols.length))]
      for (let j = 0; j < 7; j++) {
        const x = bx + r(-0.11, 0.11), z = bz + r(-0.11, 0.11), y = ground(x, z), H = h * r(0.55, 1.05), tilt = [(z - bz) * 2.2, r(6.28), -(x - bx) * 2.2], size = r(0.85, 1.35)
        bloom.push([[x, y + H, z], tilt, size, col]); heart.push([[x, y + H, z], tilt, size, '#d9a32c'])
        stem.push([[x, y, z], [r(-0.06, 0.06), 0, r(-0.06, 0.06)], [1, H / 0.3, 1], '#557238'])
      }
      for (let j = 0; j < 16; j++) { const x = bx + r(-0.15, 0.15), z = bz + r(-0.15, 0.15); mound.push([[x, ground(x, z) + r(0.02, h * 0.55), z], [r(-0.7, 0.1), r(6.28), r(-0.3, 0.3)], r(1.4, 2.6), mix('#46682f', '#6f8c45', r())]) }
    }
  }
  drift(120, -5.1, 5.2, 0.45, 2.3, ['#c9b9d6', '#9d86b4', '#e6dcec'], 0.5)
  drift(110, 13.6, 12.6, 0.35, 2.0, ['#d98f6a', '#d9a0a6', '#c9604a'], 0.42)
  drift(120, -5.35, 14.0, 0.3, 2.6, ['#e9e2d2', '#d8a9a0', '#c9b9d6'], 0.42); drift(60, -5.25, 13.2, 0.25, 1.6, ['#c9b9d6', '#e9e2d2'], 0.4)
  drift(90, 0, GARDEN.z1 - 0.9, 4.6, 0.3, ['#e9e2d2', '#d8a9a0', '#9d86b4'], 0.45)
  drift(46, -1.0, 11.6, 0.4, 0.35, ['#e9e2d2', '#c9b9d6'], 0.36)
  inst(pet, leafM, bloom, false); inst(eye, leafM, heart, false); inst(cyl(0.0032, 0.0045, 0.3, 5).translate(0, 0.15, 0), leafM, stem, false); inst(leaf(0.05, 0.024, { nu: 2, nv: 3, droop: 0.45, cup: 0.4 }), leafM, mound, false)
  return g
}

/** The watering can, with its spout along +x and its handle where you would hold it. */
const CAN = [-5.34, 0.064, 13.27]
export function can(body) {
  const g = new THREE.Group(); body.rotation.y = Math.PI / 2; body.scale.setScalar(1.25); g.add(body); g.position.set(...CAN); g.rotation.y = Math.PI / 2
  // water leaving the rose: a handful of drops that fall for real
  const n = 60, m = new THREE.InstancedMesh(new THREE.SphereGeometry(0.0042, 6, 5).scale(0.7, 2.6, 0.7), new THREE.MeshStandardMaterial({ color: '#cfdde0', roughness: 0.05, transparent: true, opacity: 0.6, envMapIntensity: 2 }), n), a = Array.from({ length: n }, () => ({ p: V(0, -9, 0), v: V(0, 0, 0), on: false })), x = new THREE.Matrix4(), from = V(0, 0, 0)
  m.frustumCulled = false; m.visible = false
  g.userData = { drops: m, fall(dt, pour, floor) {
    let live = false; g.localToWorld(from.set(0.35, 0.18, 0)); m.parent.worldToLocal(from)
    for (const d of a) {
      if (!d.on && pour && Math.random() < dt * 9) {
        d.on = true
        d.p.copy(from).add(V((Math.random() - 0.5) * 0.05, 0, (Math.random() - 0.5) * 0.05))
        d.v.set((Math.random() - 0.5) * 0.5, -0.4, (Math.random() - 0.5) * 0.5).add(g.userData.aim)
      }
      if (d.on) { live = true; d.v.y -= 9.8 * dt; d.p.addScaledVector(d.v, dt); if (d.p.y < floor) { d.on = false; d.p.y = -9 } }
    }
    a.forEach((d, i) => m.setMatrixAt(i, x.makeTranslation(d.p.x, d.p.y, d.p.z))); m.instanceMatrix.needsUpdate = true; m.visible = live
  }, aim: V(0, 0, 0) }
  return g
}

/** What stands behind each window and the door's glass while the room there is still being built: curtains, drawn. Otherwise you would look through an empty house at the hills. */
const worldWindow = (k) => { const w = WINDOWS[k], [a, b] = [w.x0, w.x1].map((x) => toLocal('garden', ...toWorld('kitchen', x, 0))[0]); return { x0: Math.min(a, b), x1: Math.max(a, b), y0: w.y0, y1: w.y1 } }
export function panes() {
  const map = canvasTex(256, 272, (q) => {
    q.fillStyle = '#5d5146'; q.fillRect(0, 0, 256, 272); q.fillStyle = '#74685a'; q.fillRect(0, 0, 256, 60)
    for (let x = 0; x < 256; x += 2) { const k = Math.sin(x * 0.23) * 0.5 + Math.sin(x * 0.61) * 0.2; q.fillStyle = `hsl(36 34% ${72 + k * 9}%)`; q.fillRect(x, 0, 2, 272) }
  }), mat = new THREE.MeshStandardMaterial({ map, roughness: 0.9 }), D = DOORS.back, [dx] = toLocal('garden', D.mid[0], D.mid[1])
  return [['living', WINDOWS.back], ['kitchen', worldWindow('kitchen')], ['hall', { x0: dx - D.w / 2, x1: dx + D.w / 2, y0: 0.02, y1: D.h }]].map(([room, { x0, x1, y0, y1 }]) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, y1 - y0), mat); m.position.set((x0 + x1) / 2, (y0 + y1) / 2, -0.11); m.userData = { room, moves: true, air: true }; return m
  })
}
export function pondWater() {
  const p = GARDEN.pond, w = new THREE.Mesh(shaped(new THREE.CircleGeometry(1, 96).rotateX(-Math.PI / 2)), water('#7fb8ab', 0.16, 1.2, true, { deep: '#154a46' })), dance = caustic(1, 0.4, 2.4, true)
  shaped(dance.geometry); dance.position.y = POND.floor - POND.top + 0.03;
  w.material.userData.u.uHit.value.set(...toWorld('garden', p[0] + 2.0, p[1])) // where the fall lands, for its rings
  dance.scale.setScalar(0.72); w.add(dance); w.userData.dance = dance
  w.scale.set(p[2] * 1.03, 1, p[3] * 1.03); w.position.set(p[0], POND.top, p[1])
  return w
}
export function lilies(M) {
  const K = new Kit(M), r = rng(4), p = GARDEN.pond
  for (let i = 0; i < 9; i++) {
    const a = 0.7 + i * 0.22 + r(0.14), q = r(0.78, 0.92), s = r(0.06, 0.11), [x, z] = pondAt(a, q)
    K.add(new THREE.CircleGeometry(s, 28, 0.25, 5.9), 'leaf', i % 2 ? '#5f7a41' : '#4f6b3a', { p: [x, POND.top + 0.006 + i * 0.0006, z], r: [-Math.PI / 2, 0, r(6)] })
  }
  return K.build()
}
/** Bulbs on a cable from the house to the tree. */
export function cable() {
  const g = new THREE.Group(), a = V(1.45, 2.42, 2.34), b = V(5.5, 2.42, 2.34), n = 17, at = (t) => a.clone().lerp(b, t).add(V(0, -0.34 * 4 * t * (1 - t), 0))
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 24 }, (_, i) => at(i / 23))), 80, 0.004, 5), new THREE.MeshStandardMaterial({ color: '#1d1a17', roughness: 0.8 })))
  const im = new THREE.InstancedMesh(new THREE.SphereGeometry(0.021, 14, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.62, 0.3).multiplyScalar(6) }), n), m = new THREE.Matrix4()
  for (let i = 0; i < n; i++) { const p = at((i + 0.5) / n); im.setMatrixAt(i, m.makeTranslation(p.x, p.y - 0.03, p.z)) }
  im.name = 'bulb'; g.add(im)
  return g
}

/** Sky dome, falling rain, and fireflies after dark. */
export function weather() {
  const g = new THREE.Group()
  const sky = new THREE.Mesh(new THREE.SphereGeometry(430, 32, 20), new THREE.ShaderMaterial({
    side: THREE.BackSide, fog: false, // it writes depth, or the shading pass takes the sky for a hole
    uniforms: { uSnow: wx.uSnow, uTall: wx.uTall, uTime: time, uTop: { value: new THREE.Color() }, uLow: { value: new THREE.Color() }, uStars: { value: 0 }, uCloud: { value: 1 }, uSun: { value: new THREE.Vector3(-0.5, 0.62, 0.6) }, uSunC: { value: new THREE.Color() } },
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: /* glsl */ `varying vec3 vD; uniform float uTime; ${SKY}
      void main(){ vec3 c = skyAt(normalize(vD));
        gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }))
  sky.position.set(0, -1, 5)
  const N = 1400, geo = new THREE.InstancedBufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, 0.5, 1, 0, -0.5, 1, 0], 3)); geo.setIndex([0, 1, 2, 0, 2, 3])
  const a = new Float32Array(N * 4); for (let i = 0; i < a.length; i++) a[i] = Math.random()
  geo.setAttribute('s', new THREE.InstancedBufferAttribute(a, 4)); geo.instanceCount = N
  const rain = new THREE.Mesh(geo, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uTime: time, uWind: wx.uWind, uSnow: { value: 0 }, uA: { value: 1 }, uC: { value: new THREE.Vector3() } },
    vertexShader: /* glsl */ `attribute vec4 s; uniform float uTime, uSnow; uniform vec3 uC, uWind; varying float vA; varying vec2 vQ;
      void main(){ vec3 p = vec3(mod(s.x * 14. - uC.x + 7., 14.) - 7. + uC.x, 0., mod(s.z * 14. - uC.z + 7., 14.) - 7. + uC.z); p.y = uC.y + 6. - mod(uTime * mix(6.5 + s.w * 2., .55 + s.w * .5, uSnow) + s.y * 6.4, 6.4); vQ = position.xy - vec2(0., .5);
        if (uSnow > .5) p.xz += vec2(sin(uTime * (.5 + s.w * .5) + s.x * 40.), cos(uTime * (.4 + s.x * .5) + s.z * 40.)) * .22;
        vec3 lean = vec3(-uWind.x, 0., -uWind.y) * uWind.z * .3; p += lean * (p.y - 1.5);
        vec4 v = modelViewMatrix * vec4(p, 1.); vec3 along = mat3(modelViewMatrix) * normalize(vec3(0., 1., 0.) + lean); if (uSnow > .5) v.xy += vQ * (.022 + .03 * s.w * s.w); else { v.xyz += along * position.y * .19; v.xy += normalize(vec2(along.y, -along.x) + 1e-4) * position.x * .0035; } vA = smoothstep(.4, 1.6, -v.z) * (1. - smoothstep(4., 9., -v.z)); gl_Position = projectionMatrix * v; }`,
    fragmentShader: 'uniform float uA, uSnow; varying float vA; varying vec2 vQ; void main(){ gl_FragColor = uSnow > .5 ? vec4(vec3(.95, .97, 1.), .9 * uA * vA * (1. - smoothstep(.28, .5, length(vQ)))) : vec4(vec3(.62, .7, .8), .3 * uA * vA); }' }))
  rain.frustumCulled = false; rain.renderOrder = 8
  const F = 34, fg = new THREE.BufferGeometry(), fp = new Float32Array(F * 3)
  for (let i = 0; i < F; i++) fp.set([-5 + Math.random() * 10, 0.3 + Math.random() * 1.4, 3 + Math.random() * 8], i * 3)
  fg.setAttribute('position', new THREE.BufferAttribute(fp, 3))
  const flies = new THREE.Points(fg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: time, uPx: { value: 900 } },
    vertexShader: 'uniform float uTime, uPx; varying float vL; void main(){ vec3 p = position; float k = dot(position, vec3(7.1, 3.3, 1.9)); p += vec3(sin(uTime * .4 + k), sin(uTime * .7 + k * 2.) * .4, cos(uTime * .33 + k)) * .5; vL = pow(max(0., sin(uTime * .9 + k * 3.)), 3.); vec4 v = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; gl_PointSize = uPx * .02 / -v.z; }',
    fragmentShader: 'varying float vL; void main(){ float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(vec3(.75, 1., .25) * vL * ((1. - smoothstep(0., .3, d)) * 5. + (1. - smoothstep(0., 1., d)) * .35), 1.); }' }))
  flies.frustumCulled = false
  // pollen in the morning sun: a small cloud of it that goes where you go, brightest toward the light
  const pn = 70, pp = new Float32Array(pn * 3), pr = rng(91); for (let i = 0; i < pn; i++) { pp[i * 3] = pr(-4, 4); pp[i * 3 + 1] = pr(-1.3, 1.5); pp[i * 3 + 2] = pr(-4, 4) }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.BufferAttribute(pp, 3))
  const pollen = new THREE.Points(pg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uTime: time, uPx: { value: 900 }, uC: { value: new THREE.Vector3() } },
    vertexShader: `uniform float uTime, uPx; uniform vec3 uC; varying float vA; void main(){ float id = float(gl_VertexID), big = step(.88, fract(id * .618));
      vec3 p = position + vec3(uTime * .05 + sin(uTime * .31 + id) * .16, sin(uTime * .23 + id * 1.7) * .12, cos(uTime * .27 + id * .6) * .16);
      p.x = uC.x + mod(p.x - uC.x + 4., 8.) - 4.; p.z = uC.z + mod(p.z - uC.z + 4., 8.) - 4.; p.y += uC.y;
      vec4 v = modelViewMatrix * vec4(p, 1.); float d = -v.z; vec3 sun = normalize((viewMatrix * vec4(-11., 10.5, 9., 0.)).xyz);
      float to = pow(max(0., dot(normalize(v.xyz), sun)) , 2.); vA = (.16 + .84 * to) * (.65 + .35 * sin(uTime * .9 + id * 2.3)) * (1. - smoothstep(3., 4.4, d)) * smoothstep(.35, .9, d) * mix(1., .3, big);
      gl_Position = projectionMatrix * v; gl_PointSize = clamp(uPx * mix(.0035, .015, big) / d, 1.5, 26.); }`,
    fragmentShader: `varying float vA; void main(){ float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(vec3(1.5, 1.12, .62) * vA * (1. - smoothstep(.2, 1., d)) * .8, 1.); }` }))
  pollen.frustumCulled = false; pollen.visible = false
  g.add(sky, valley(sky.material.uniforms, ROOMS.garden.p), rain, flies, pollen)
  g.userData = { sky, rain, flies, pollen }
  return g
}
