// The way in: a deck built round a big tree, high on the side of the hill. A ladder goes up to a lookout in the crown,
// another down to a clearing. At the back the house stands level with the slope, which is where the garden is.
import * as THREE from 'three'
import { V, rng, box, cyl, lathe, tube, leaf, fbm, sheet, Kit, scatter } from './geo'
import { wall } from './shell'
import { lawn } from './grass'
import { rock, pebbles, strew } from './rock'
import { crowns } from './crown'
import { windy } from './weather'
import { DOORS, ROOMS, LEVELS, LADDERS, TRUNK } from './plan'

const PI = Math.PI, cx = 1.02, [X0, Z0, X1] = ROOMS.porch.size, UP = LEVELS[1], LOW = LEVELS[-1], W = '#8f7a5c', DARKW = '#6d5a43', ROPE = '#a8946c'
const TREES = [[-5.0, -3.6, 0.24, 8.2], [-5.7, -7.6, 0.3, 9], [-1.9, -9.6, 0.26, 8.4], [2.6, -9.2, 0.32, 9.4], [6.0, -5.4, 0.27, 8.6], [6.9, -8.8, 0.24, 8]]
const FAR = Array.from({ length: 30 }, (_, i) => {
  const r = rng(i + 70), a = PI * (0.02 + (i + 0.5) / 30 * 0.96), d = r(11.5, 21)
  return [cx + Math.cos(a) * d * 1.15, -2.2 - Math.sin(a) * d, r(0.2, 0.34), r(8, 12)]
})
/** The lie of the clearing: a little uneven, rising toward the house. */
export const floorAt = (x, z) => LOW.y + fbm(x * 0.3, z * 0.3, 8, 2) * 0.16
const path = (x, z) => Math.abs(z + 3.2 + Math.sin(x * 0.7) * 0.5) // worn from the ladder to the log

const rope = (K, a, b, sag = 0.05, r = 0.011) => K.add(tube([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - sag, (a[2] + b[2]) / 2], b], r, { seg: 14, rs: 7 }), 'linen', ROPE)
/** Posts with a handrail and two ropes, along a line. */
function rail(K, pts, y, h = 0.96) {
  const post = ([x, z]) => K.add(box(0.085, h + 0.06, 0.085, { r: 0.012, grain: 'y' }), 'wood', DARKW, { p: [x, y + h / 2, z] })
  pts.forEach(post)
  for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1], pts[i]], len = Math.hypot(b[0] - a[0], b[1] - a[1])
    if (b[2]) continue // a gap, where the ladder is
    K.add(box(len + 0.05, 0.045, 0.1, { r: 0.012 }), 'wood', W, { p: [(a[0] + b[0]) / 2, y + h + 0.04, (a[1] + b[1]) / 2], r: [0, -Math.atan2(b[1] - a[1], b[0] - a[0]), 0] })
    for (const q of [0.34, 0.65]) rope(K, [a[0], y + h * q, a[1]], [b[0], y + h * q, b[1]])
  }
}
function planks(K, [x0, z0, x1, z1], y, col) {
  const r = rng(Math.round(y * 10) + 5), n = Math.round((z1 - z0) / 0.142), w = (z1 - z0) / n
  for (let i = 0; i < n; i++) K.add(box(x1 - x0 + r(-0.02, 0.02), 0.036, w - 0.009, { r: 0.005, seg: 1 }), 'wood', new THREE.Color(col).multiplyScalar(r(0.8, 1.1)), { p: [(x0 + x1) / 2, y - 0.018, z0 + (i + 0.5) * w] })
}
/** A tree: a trunk that leans a little and flares at the foot, and a few limbs. Returns where the leaves go. */
function tree(K, [x, z, r0, h], seed, { y0 = floorAt(x, z) - 0.15, first = 0.55, limbs = 7, spread = 1.7, seg = 24, wob = 0.2 } = {}) {
  const r = rng(seed), tips = [], top = V(x + r(-0.5, 0.5), y0 + h, z + r(-0.5, 0.5)), at = (t) => V(x, y0, z).lerp(top, t).add(V((Math.sin(t * 5 + seed) - Math.sin(seed)) * wob, 0, (Math.cos(t * 4 + seed) - Math.cos(seed)) * wob))
  K.add(tube([0, 0.03, 0.1, 0.3, 0.55, 0.8, 1].map(at), r0, { seg, rs: 14, taper: (q) => (1 - q * 0.78) * (1 + 1.1 * Math.exp(-q * 22)) }), 'bark', '#fff')
  for (let i = 0; i < 5; i++) { const a = i * 1.257 + r(0.7), l = r0 * r(2, 3.1); K.add(tube([[x + Math.cos(a) * r0 * 0.5, y0 + r0 * 1.7, z + Math.sin(a) * r0 * 0.5], [x + Math.cos(a) * r0 * 1.25, y0 + r0 * 0.75, z + Math.sin(a) * r0 * 1.25], [x + Math.cos(a + 0.2) * l, y0 + 0.06, z + Math.sin(a + 0.2) * l]], r0 * 0.4, { seg: 8, rs: 7, taper: (q) => 1 - q * 0.8 }), 'bark', '#fff') } // roots
  for (let i = 0; i < limbs; i++) {
    const t = first + (0.97 - first) * ((i + 0.5) / limbs), a = i * 2.4 + r(0.6), len = spread * (1.1 - (t - first) / (1 - first) * 0.6) * r(0.8, 1.15), p = at(t), e = p.clone().add(V(Math.cos(a) * len, len * r(0.25, 0.55), Math.sin(a) * len))
    K.add(tube([p, p.clone().lerp(e, 0.5).add(V(0, -0.06, 0)), e], r0 * (1 - t * 0.78) * 0.55, { seg: 8, rs: 7, taper: (q) => 1 - q * 0.75 }), 'bark', '#fff')
    tips.push([e, 0.8 * spread / 1.7], [p.clone().lerp(e, 0.6).add(V(0, 0.15, 0)), 0.6 * spread / 1.7])
  }
  tips.push([top, 0.9 * spread / 1.7])
  return tips
}
const clumps = []

export function porch(K) {
  const w = DOORS.front.w, h = DOORS.front.h; clumps.length = 0
  // the front of the house: boards with a batten over every joint, faces the wood (−z)
  K.at({ p: [cx + 7, 0, 0], r: [0, PI, 0] }, () => {
    wall(K, 14, 3.4, [{ x0: 7 - w / 2, x1: 7 + w / 2, y0: 0, y1: h }], { boards: false, mat: 'wood', col: '#fff1da' })
    for (let x = 0.2; x < 14; x += 0.36) if (Math.abs(x - 7) > w / 2 + 0.16) K.add(box(0.045, 3.4, 0.02, { r: 0.004, grain: 'y', seg: 1 }), 'wood', '#efe0c4', { p: [x, 1.7, 0.01] }); else K.add(box(0.045, 3.4 - h - 0.2, 0.02, { r: 0.004, grain: 'y', seg: 1 }), 'wood', '#efe0c4', { p: [x, (3.4 + h + 0.2) / 2, 0.01] })
    for (const s of [-1, 1]) K.add(box(0.1, h + 0.06, 0.09, { r: 0.008 }), 'painted', '#d6ccb8', { p: [7 + s * (w / 2 + 0.05), (h + 0.06) / 2, 0.02] })
    K.add(box(w + 0.34, 0.14, 0.12, { r: 0.01 }), 'painted', '#d6ccb8', { p: [7, h + 0.13, 0.04] })
    K.add(box(1.7, 0.04, 0.72, { r: 0.008 }), 'wood', '#6b5e4c', { p: [7, 2.62, 0.32], r: [0.3, 0, 0] })
    for (const s of [-1, 1]) K.add(tube([[7 + s * 0.72, 2.14, 0.03], [7 + s * 0.72, 2.3, 0.18], [7 + s * 0.72, 2.48, 0.52]], 0.022, { seg: 14, rs: 8 }), 'wood', '#6d5a46')
    K.add(cyl(0.035, 0.035, 0.012, 24), 'iron', '#25211f', { p: [6.18, 1.95, 0.012], r: [PI / 2, 0, 0] })
    K.add(tube([[6.18, 1.95, 0.01], [6.18, 1.99, 0.09], [6.18, 1.96, 0.16]], 0.007, { seg: 14, rs: 8 }), 'iron', '#25211f')
    K.add(lathe([[0, 0.02], [0.03, 0.01], [0.085, -0.05], [0.083, -0.052], [0, 0]], { seg: 32 }), 'iron', '#25211f', { p: [6.18, 1.95, 0.16] })
  })
  // the roof, and the stone the house stands on where the hill falls away
  {
    const p = new THREE.PlaneGeometry(14.6, 4.4), u = p.attributes.uv
    for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 9.6, u.getY(i) * 4.4)
    K.add(p, 'brick', '#b07a68', { p: [cx, 4.4, 1.3], r: [0.86, PI, 0] })
  }
  K.add(box(14.6, 0.12, 0.1, { r: 0.02 }), 'painted', '#5b574f', { p: [cx, 3.32, -0.2] })
  K.add(box(14, 2.95, 0.15, { r: 0.01 }), 'brick', '#a59c90', { p: [cx, -1.474, 0.08] })
  // the deck and what holds it up
  planks(K, [X0 - 0.06, Z0 - 0.06, X1 + 0.06, 0], 0, W)
  for (const z of [Z0 + 0.1, Z0 / 2, -0.2]) K.add(box(X1 - X0 + 0.1, 0.16, 0.07, { r: 0.01 }), 'wood', DARKW, { p: [(X0 + X1) / 2, -0.12, z] })
  for (const x of [X0 + 0.1, (X0 + X1) / 2, X1 - 0.1]) {
    const z = Z0 + 0.1, y = floorAt(x, z) - 0.1
    K.add(cyl(0.075, 0.085, -0.2 - y, 14), 'bark', '#c9b9a0', { p: [x, (y - 0.2) / 2, z] })
    K.add(tube([[x, -1.0, z], [x, -0.2, z + 0.75]], 0.035, { seg: 2, rs: 8 }), 'wood', DARKW)
  }
  const g = LADDERS.down
  rail(K, [[X0, -0.12], [X0, g.z + 0.32], [X0, g.z - 0.32, 1], [X0, Z0], [X0 + 1.5, Z0], [X0 + 3.05, Z0], [X0 + 4.6, Z0], [X1, Z0], [X1, Z0 / 2], [X1, -0.12]], 0)
  K.add(box(0.74, 0.016, 0.44, { r: 0.006 }), 'rug', '#8a6f4c', { p: [cx, 0.008, -0.36] })
  // the big tree goes up through both floors
  clumps.push(...tree(K, [TRUNK.x, TRUNK.z, TRUNK.r * 1.15, 9.6], 5, { first: 0.72, limbs: 10, spread: 2.6, seg: 40, wob: 0.06 }).map(([p, s]) => [p, s * 0.86, 1, 0]))
  // the lookout
  const [a0, b0, a1, b1] = UP.size, y = UP.y
  planks(K, UP.size, y, '#9a8464')
  for (const z of [b0 + 0.16, b1 - 0.16]) K.add(box(a1 - a0, 0.13, 0.07, { r: 0.01 }), 'wood', DARKW, { p: [(a0 + a1) / 2, y - 0.1, z] })
  for (const [px, pz] of UP.posts) K.add(box(0.1, y - 0.03, 0.1, { r: 0.014, grain: 'y' }), 'wood', DARKW, { p: [px, (y - 0.03) / 2, pz] })
  const u = LADDERS.up
  rail(K, [[a0 + 0.04, u.z - 0.32], [a0 + 0.04, b0 + 0.04], [(a0 + a1) / 2, b0 + 0.04], [a1 - 0.04, b0 + 0.04], [a1 - 0.04, (b0 + b1) / 2], [a1 - 0.04, b1 - 0.04], [(a0 + a1) / 2, b1 - 0.04], [a0 + 0.04, b1 - 0.04], [a0 + 0.04, u.z + 0.32]], y)
  K.at({ p: [a1 - 0.33, y, (b0 + b1) / 2] }, () => {
    for (const x of [-0.12, 0.01, 0.14]) K.add(box(0.115, 0.03, 1.5, { r: 0.006, grain: 'z' }), 'wood', '#a68d69', { p: [x, 0.42, 0] })
    for (const s of [-1, 1]) K.add(box(0.36, 0.4, 0.06, { r: 0.008, grain: 'y' }), 'wood', DARKW, { p: [0.01, 0.205, s * 0.6] })
  })
  // the clearing
  K.add(sheet(110, 70, (p, q) => {
    const x = -44 + p * 90, z = -44 + q * 44.2, d = Math.max(0, Math.hypot(x - cx, z) - 13)
    return V(x, floorAt(x, z) - 0.012 + d * d * 0.006, z)
  }, { lu: 64, lv: 31 }), 'turf', '#f4ffc0')
  TREES.forEach((t, i) => clumps.push(...tree(K, t, i + 20).map(([p, s]) => [p, s * 0.95, 1, i + 1])))
  FAR.forEach((t, i) => {
    const d = Math.max(0, Math.hypot(t[0] - cx, t[1]) - 13), y0 = floorAt(t[0], t[1]) - 0.2 + d * d * 0.006
    clumps.push(...tree(K, t, i + 40, { y0, limbs: 4, spread: 2.1, seg: 8, first: 0.4 }).map(([p, s]) => [p, s * 1.45, 0, i]))
  })
  // a fallen trunk to sit on
  K.at({ p: [LOW.log[0], floorAt(...LOW.log), LOW.log[1]], r: [0, LOW.log[2], 0] }, () => {
    K.add(tube([[-1.05, 0.2, 0], [0, 0.23, 0.03], [1.05, 0.2, 0]], 0.21, { seg: 20, rs: 20, taper: (q) => 1.06 - q * 0.14 }), 'bark', '#d8c8b0')
    for (const s of [-1, 1]) K.add(new THREE.CircleGeometry(s < 0 ? 0.221 : 0.19, 24), 'wood', '#c2a478', { p: [s * 1.051, 0.2, 0], r: [0, s * PI / 2, 0] })
  })
  const r = rng(3)
  // stones lie in families: a big one the ground has half swallowed, and what broke off it
  for (let i = 0; i < 11; i++) {
    const x = r(-6, 7), z = r(-9.5, -0.6), S = r(0.16, 0.34); if (path(x, z) < 0.75) continue
    for (let j = 0, n = 2 + Math.floor(r(4)); j < n; j++) {
      const s = j ? S * r(0.2, 0.55) : S, a = r(6.28), q = j ? S * r(1, 1.7) : 0, X = x + Math.cos(a) * q, Z = z + Math.sin(a) * q; if (path(X, Z) < 0.45) continue
      K.add(rock(i * 9 + j + 300, { size: [s, s * r(0.55, 0.85), s * r(0.7, 1)], n: j ? 8 : 16, moss: r(0.5, 1), lichen: 0.9, sunk: 0 }), 'stone', '#ebe7dd', { p: [X, floorAt(X, Z) + s * 0.12, Z], r: [r(-0.2, 0.2), r(6.28), r(-0.2, 0.2)] })
    }
  }
  for (const [x, s] of [[0.12, 1.5], [1.95, 1.3]]) {
    K.add(new THREE.CircleGeometry(0.105 * s, 28), 'soil', '#33261d', { p: [x, 0.172 * s, -0.24], r: [-PI / 2, 0, 0] })
    for (let i = 0; i < 90; i++) {
      const a = r(6.28), q = Math.sqrt(r()) * 0.15 * s
      K.add(leaf(r(0.07, 0.12), r(0.04, 0.06), { nu: 2, nv: 4, droop: 0.4 }), 'leaf', new THREE.Color('#3f5a33').lerp(new THREE.Color('#7a9150'), r()), { p: [x + Math.cos(a) * q, 0.2 * s + r(0.04, 0.34) * (1 - q * 1.6), -0.24 + Math.sin(a) * q], r: [r(-1, 0.6), r(6.28), 0] })
    }
  }
}
/** A ladder as a thing of its own, so it can be picked out when you look at it. */
export function ladder(M, { x, z, y0, y1 }) {
  const K = new Kit(M), h = y1 - y0
  for (const s of [-1, 1]) K.add(cyl(0.028, 0.032, h + 0.92, 12), 'wood', '#9a8260', { p: [x, y0 + (h + 0.92) / 2, z + s * 0.23] })
  for (let y = y0 + 0.24; y < y1 + 0.05; y += 0.27) {
    K.add(cyl(0.019, 0.019, 0.47, 10), 'wood', '#b09872', { p: [x, y, z], r: [PI / 2, 0, 0] })
    for (const s of [-1, 1]) K.add(cyl(0.036, 0.036, 0.045, 12), 'linen', ROPE, { p: [x, y, z + s * 0.23] })
  }
  return K.build()
}
/** Everything that moves in the wind: the crowns, the ferns, and the grass of the clearing. */
export function woods(M, tier) {
  const g = new THREE.Group(), low = new THREE.Group(), r = rng(12), k = [0.35, 0.65, 1][tier], leafM = windy(M.leaf, 'leaf')
  const inst = (geo, list, cast, into) => { const m = scatter(geo, leafM, list, cast && tier > 0); m.computeBoundingSphere(); m.userData.air = true; into.add(m) }
  const mix = (a, b, t) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), t).getHexString()
  const grit = strew(rng(31), 700 * k, (q) => { const x = q(-5, 6), z = -3.2 - Math.sin(x * 0.7) * 0.5 + (q() + q() - 1) * 0.8; return [x, floorAt(x, z), z, 0.006 + 0.026 * q() ** 3] })
  pebbles().forEach((geo, i) => { const m = scatter(geo, M.stone, grit[i], false); m.computeBoundingSphere(); m.userData.air = true; low.add(m) })
  // round clumps at the ends of the limbs, each its own green: the nearest trees thick and full, the ones behind paler and looser
  const greens = [['#4b8a3c', '#a3cc58'], ['#569441', '#b6d25c'], ['#3f7f46', '#8cc25c'], ['#659a40', '#cbd262']], round = (list) => list.map(([p, s, close, i]) => { const [a, b] = greens[i % 4]; return [[p.x, p.y, p.z], [s * r(1.15, 1.45), s * r(0.8, 1), s * r(1.15, 1.45)], close ? a : mix(a, '#8fb59a', 0.3), close ? b : mix(b, '#c4dcae', 0.3)] })
  const bush = []; for (let i = 0; i < 46; i++) { const a = PI * (0.03 + 0.94 * ((i + 0.5) / 46)) + r(-0.05, 0.05), d = r(9.5, 22), x = cx + Math.cos(a) * d * 1.15, z = -2.2 - Math.sin(a) * d, D = Math.max(0, Math.hypot(x - cx, z) - 13), s = r(0.6, 1.25); if (path(x, z) < 1.2 || (Math.abs(x) < 7 && z > -10.2)) continue; bush.push([[x, floorAt(x, z) + D * D * 0.006 + s * 0.42, z], [s * 1.25, s * 0.72, s], mix('#4b8a4a', '#8fb59a', D / 22), mix('#a9ce66', '#c4dcae', D / 22)]) }
  low.add(crowns(bush, { size: 0.85, thick: 1.3, tier, seed: 23, bend: 1, swing: 0.4 }))
  g.add(crowns(round(clumps.filter((c) => c[2])), { size: 0.78, thick: 1.5, tier, cast: tier > 0, seed: 21 }), crowns(round(clumps.filter((c) => !c[2])), { size: 1.7, thick: 1.25, tier, seed: 22, bend: 1, swing: 2 }))
  // ferns: a ring of arching fronds
  const fern = [], root = ROOMS.porch.p
  for (let i = 0; i < 90; i++) {
    const x = r(-10, 11), z = r(-14, -0.5)
    if (path(x, z) < 0.75 || Math.hypot(x - LOW.log[0], z - LOW.log[1]) < 1.4) continue
    const s = r(0.8, 1.5), n = Math.round(9 + 4 * k)
    for (let j = 0; j < n; j++) fern.push([[x, floorAt(x, z), z], [-0.95 + r(-0.25, 0.25), (j / n) * 6.283 + r(0.4), 0], s, mix('#3d6428', '#7f9a3c', r())])
  }
  inst(leaf(0.52, 0.11, { nu: 2, nv: 7, droop: 1.1 }), fern, false, low)
  const grass = lawn({ rect: [-13, -17.1, 14, -0.6], tier, root, y: LOW.y, land: (x, z) => {
    const wild = fbm(x * 0.5, z * 0.5, 21, 3), t = Math.min(1, Math.max(0, (path(x, z) + wild * 0.2 - 0.28) / 0.5)), edge = Math.min(1, Math.max(0, (Math.hypot(x - 0.8, z + 4.5) - 3.4) / 3))
    const under = x > X0 - 0.2 && x < X1 + 0.3 && z > Z0 - 0.2 ? 0.45 : 1 // little grows in the shade of the deck
    const rim = Math.min(1, Math.max(0, Math.min(x + 13, 14 - x, z + 17) / 5 * (0.7 + wild * 1.6))) // it thins out toward the trees, along a ragged edge that stays where it is
    return [t * under * rim * (0.3 + 0.55 * Math.max(edge, wild * 0.9 + 0.1)), floorAt(x, z) - LOW.y, Math.min(1, Math.max(0, wild + 0.3))]
  } })
  low.add(grass); g.add(low); g.userData = { low, grass: grass.userData }
  return g
}
