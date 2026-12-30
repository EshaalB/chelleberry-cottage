// What makes a house look lived in: rugs, throws, cushions, prints, herbs hung up to dry, and the glow round a lamp.
import * as THREE from 'three'
import { V, rng, box, cyl, tube, sheet, pillow, folded, fbm, leaf, lathe } from './geo'
import { kit } from './fittings'
import { rug, book, plantPot, basket, trailing } from './set'
import { SWAP, ALONG, LOFT } from './plan'

const PI = Math.PI, C = '#d8c6a4', RUST = '#80604f', OCHRE = '#a98a5c', SAGE = '#7d8a6d'
/** A braided mat: one plait going round and round. */
function braided(K, x, z, r, cols) {
  const n = Math.round(r / 0.036)
  for (let i = 0; i < n; i++) K.add(new THREE.TorusGeometry(0.018 + i * 0.036, 0.0195, 5, 18 + i * 3).scale(1, 1, 0.5), 'rug', cols[Math.floor(i / 2.4) % cols.length], { p: [x, 0.011, z], r: [PI / 2, 0, i] })
}
const print = (K, p, r, w, h, paint) => K.at({ p, r }, () => { K.add(box(w + 0.05, h + 0.05, 0.02, { r: 0.004 }), 'wood', '#6b4a30').add(box(w, h, 0.004, { r: 0 }), 'paper', '#e6dbc3', { p: [0, 0, 0.011] }); paint(K, w, h) })
/** Pressed leaves behind glass: real leaves, only flat. */
const pressed = (seed, col) => (K, w, h) => { const r = rng(seed), n = 7; K.add(tube([[0, -h * 0.34, 0.015], [0.004, 0, 0.015], [-0.002, h * 0.32, 0.015]], 0.0012, { seg: 10, rs: 4 }), 'leaf', '#5a5a38'); for (let i = 0; i < n; i++) for (const s of [-1, 1]) K.add(leaf(w * 0.3 * (1 - i / 11), w * 0.1, { droop: 0, cup: 0, nu: 3, nv: 5 }).rotateX(-PI / 2), 'leaf', col, { p: [0, -h * 0.26 + i * h * 0.085, 0.016 + i * 0.0002], r: [0, 0, s * r(0.8, 1.1)] }); for (let i = 0; seed % 2 && i < 8; i++) K.add(leaf(w * 0.17, w * 0.09, { droop: 0, cup: 0, nu: 3, nv: 5 }).rotateX(-PI / 2), 'leaf', '#dd8f86', { p: [-0.002, h * 0.32, 0.0185], r: [0, 0, (i * PI) / 4] }); if (seed % 2) K.add(new THREE.CircleGeometry(w * 0.045, 16), 'paper', '#eec25a', { p: [-0.002, h * 0.32, 0.02] }) }
const hills = (cols) => (K, w, h) => cols.forEach((c, i) => K.add(sheet(24, 1, (u, v) => V((u - 0.5) * w * 0.86, -h * 0.43 + v * h * (0.62 - i * 0.15 + fbm(u * 2.2 + i * 7, i, 0, 3) * 0.16), 0.0135 + i * 0.0006), { lu: w, lv: h }), 'paper', c))


export function living(K) {
  // over the sideboard, and a mat
  print(K, [1.22, 1.66, 5.392], [0, PI, 0], 0.42, 0.3, hills(['#c9b08a', '#a98a62', '#74805f', '#4d5b49']))
  braided(K, 3.75, 1.35, 0.72, [C, SAGE, C, '#b99a68']) // by the window seat
}
/** The small things about the living room: every one of them can be picked up. */
export function sundries(M) {
  const put = (id, name, p, draw, { r = [0, 0, 0], ...rest } = {}) => { const g = kit(M, draw); g.position.set(...p); g.rotation.set(...r, 'YXZ'); g.userData.loose = { id, name, ...rest }; return g }
  const cushion = (id, name, p, c, mat, seed, ry, rx = 1.2) => put(id, name, p, (K) => K.add(pillow(0.38, 0.38, 0.14, { seed, wrinkle: 0.012 }), mat, c), { r: [rx, ry, 0], soft: true, up: 'cloth', down: 'soft' })
  const cloth = (id, name, p, c, [w, d, t], seed, rest) => put(id, name, p, (K) => K.add(folded(w, d, t, seed, 3), 'knit', c), { soft: true, up: 'cloth', down: 'cloth', ...rest })
  const read = (id, name, p, o, ry) => put(id, name, p, (K) => book(K, [0, 0, 0], { flat: true, ...o }), { r: [0, ry, 0] })
  const ball = (id, x, z, a, b) => put(id, 'ball', [x, 0.038, z], (K) => { K.add(new THREE.SphereGeometry(0.037, 32, 22), 'enamel', a); K.add(new THREE.TorusGeometry(0.0366, 0.0035, 8, 48), 'enamel', b); K.add(new THREE.TorusGeometry(0.0366, 0.0035, 8, 48), 'enamel', b, { r: [0, PI / 2, 0] }) }, { soft: true, up: 'pick', down: 'pat' })
  return [
    ball('ball-1', 5.3, 1.25, '#d9643a', '#f6e7c8'), ball('ball-2', 5.5, 1.35, '#4f8f9c', '#f6e7c8'),
    cushion('cushion-1', 'cushion', [4.97, 0.67, 3.5 + 0.54], RUST, 'linen', 131, PI / 2), cushion('cushion-2', 'cushion', [4.97, 0.67, 3.5 - 0.54], OCHRE, 'linen', 132, PI / 2), 
    read('book-1', 'blue book', [0.02, LOFT.top + 0.2085, 1.68], { w: 0.15, h: 0.21, t: 0.03, c: '#3f4a52' }, 0.2), read('book-2', 'red book', [0.02, LOFT.top + 0.239, 1.68], { w: 0.13, h: 0.19, t: 0.022, c: '#8b5a48' }, -0.15), read('book-3', 'green book', [6.1, 0.401, 3.77], { w: 0.2, h: 0.27, t: 0.026, c: '#5d6b5a' }, 0),
    put('specs', 'reading glasses', [0.06, LOFT.top + 0.4865, 1.8], (K) => { for (const s of [-1, 1]) { K.add(new THREE.TorusGeometry(0.021, 0.0018, 8, 28), 'soil', '#3a2a20', { p: [s * 0.026, 0.021, 0] }); K.add(cyl(0.0014, 0.0014, 0.09, 8), 'soil', '#3a2a20', { p: [s * 0.01, 0.024, -0.006 - (s + 1) * 0.002], r: [0, 0, PI / 2] }) } K.add(cyl(0.0014, 0.0014, 0.012, 8), 'soil', '#3a2a20', { p: [0, 0.026, 0], r: [0, 0, PI / 2] }) }, { r: [0, PI / 2 + 0.2, 0], drawer: 'bedside', thin: 0.05 }),
    // the window seat's three drawers: wool, a soft blanket, a small cushion
    ...[['wool-1', 3.17, '#d9795d'], ['wool-2', 3.27, '#e8bd62'], ['wool-3', 3.35, '#6fa39a']].map(([id, x, c], i) => put(id, 'ball of wool', [x, 0.177, 0.38 - (i % 2) * 0.1], (K) => { K.add(new THREE.SphereGeometry(0.044, 26, 18), 'knit', c); for (let k = 0; k < 7; k++) K.add(new THREE.TorusGeometry(0.0445, 0.0022, 6, 40), 'knit', new THREE.Color(c).multiplyScalar(0.92 + (k % 3) * 0.07), { r: [k * 0.7, k * 1.3, 0] }) }, { soft: true, up: 'cloth', down: 'pat', drawer: 'nook-1' })),
    cloth('blanket-3', 'soft blanket', [3.75, 0.134, 0.33], '#e7a58c', [0.34, 0.26, 0.09], 151, { drawer: 'nook-2', r: [0, PI, 0] }),
    put('cushion-3', 'cushion', [4.25, 0.205, 0.32], (K) => K.add(pillow(0.38, 0.38, 0.14, { seed: 137, wrinkle: 0.012 }), 'knit', RUST), { soft: true, up: 'cloth', down: 'soft', drawer: 'nook-3' }),
    // the sideboard: a jigsaw, candles; in the drawer, the little things
    ...stored(put, cloth, read),
    put('handcream', 'hand cream', [0.05, LOFT.top + 0.499, 1.64], (K) => { K.add(cyl(0.012, 0.014, 0.075, 18).scale(1, 1, 0.8), 'enamel', '#d9b7a4', { r: [0, 0, PI / 2] }); K.add(cyl(0.009, 0.009, 0.02, 16), 'enamel', '#f3eee0', { p: [0.046, 0, 0], r: [0, 0, PI / 2] }) }, { r: [0, 0.5, 0], drawer: 'bedside' }),
  ]
}
function stored(put, cloth, read) {
  const lo = 0.179, hi = 0.383, at = 5.2, candle = (id, x, y, r, h, c) => put(id, 'candle', [x, y, at], (K) => { K.add(cyl(r, r * 1.02, h, 28), 'enamel', c, { p: [0, h / 2, 0] }); K.add(cyl(0.0014, 0.0014, 0.012, 6), 'soil', '#3a2a20', { p: [0, h + 0.005, 0] }) }, { level: true })
  return [
    put('jigsaw', 'jigsaw', [7.76, lo, 5.18], (K) => { K.add(box(0.3, 0.06, 0.22, { r: 0.004 }), 'paper', '#f1e2c2', { p: [0, 0.03, 0] }); K.add(box(0.304, 0.034, 0.224, { r: 0.004 }), 'paper', '#5d8f9a', { p: [0, 0.044, 0] }); K.add(box(0.25, 0.001, 0.17, { r: 0 }), 'paper', '#a9d0d2', { p: [0, 0.0616, 0] }); hillsOn(K) }, { level: true }),
    candle('pillar-1', 6.64, hi, 0.034, 0.11, '#f3e3c4'), candle('pillar-2', 6.73, hi, 0.028, 0.075, '#e6a98d'), candle('pillar-3', 6.83, hi, 0.031, 0.14, '#a9c3a4'),
    read('book-4', 'book of birds', [7.36, 0.186, 5.18], { w: 0.2, h: 0.26, t: 0.028, c: '#c9785a' }, 0.08), read('book-5', 'book of tides', [7.35, 0.215, 5.18], { w: 0.17, h: 0.23, t: 0.024, c: '#4f8387' }, -0.1), read('book-6', 'cookery book', [7.12, 0.186, 5.18], { w: 0.17, h: 0.22, t: 0.03, c: '#d9ad55' }, -0.12),
    put('postcards', 'bundle of postcards', [7.14, 0.427, 5.14], (K) => { for (let i = 0; i < 7; i++) K.add(box(0.14, 0.0016, 0.095, { r: 0 }), 'paper', ['#f3e8d2', '#e6d2b0'][i % 2], { p: [Math.sin(i * 3) * 0.002, 0.001 + i * 0.0018, Math.cos(i * 5) * 0.002], r: [0, Math.sin(i * 7) * 0.03, 0] }); K.add(box(0.13, 0.001, 0.085, { r: 0 }), 'paper', '#8fbcc0', { p: [0, 0.0135, 0] }); K.add(box(0.006, 0.0165, 0.099, { r: 0.001 }), 'rug', '#cf6f57', { p: [0, 0.0075, 0] }) }, { level: true, drawer: 'side-drawer' }),
    put('tin', 'tin of buttons', [7.34, 0.427, 5.14], (K) => { K.add(cyl(0.05, 0.05, 0.045, 36), 'enamel', '#d98a6d', { p: [0, 0.0225, 0] }); K.add(cyl(0.052, 0.052, 0.014, 36), 'enamel', '#f2dfba', { p: [0, 0.048, 0] }); for (let i = 0; i < 8; i++) K.add(cyl(0.006, 0.006, 0.002, 14), 'enamel', ['#cf6f57', '#5e8f8c', '#e8bd62'][i % 3], { p: [Math.cos(i * 0.785) * 0.034, 0.056, Math.sin(i * 0.785) * 0.034] }) }, { level: true, drawer: 'side-drawer' }),
  ].map((g) => { g.position.x -= SWAP; return g }).concat(shelved(put)) // the sideboard stood at the other end once
}
/** What stands on the bookcase shelves among the books, all of it yours to take down. The shelves are at the heights in set.js. */
function shelved(put) {
  const at = 5.22, wicker = (id, x, col) => put(id, 'wicker box', [x, 0.121, at], (K) => { K.add(box(0.4, 0.22, 0.23, { r: 0.02 }), 'wicker', col, { p: [0, 0.11, 0] }) })
  return [
    wicker('basket-1', 5.58, '#fff'), wicker('basket-2', 5.12, '#e6d9c6'),
    put('sill-can', 'little watering can', [5.38, 0.521, at], (K) => {
      K.add(cyl(0.05, 0.056, 0.1, 32), 'enamel', '#8fb0a4', { p: [0, 0.05, 0] })
      K.add(tube([[0.045, 0.03, 0], [0.085, 0.07, 0], [0.115, 0.115, 0]], 0.009, { seg: 12, rs: 8 }), 'enamel', '#8fb0a4')
      K.add(tube([[-0.045, 0.09, 0], [-0.085, 0.085, 0], [-0.082, 0.04, 0], [-0.05, 0.025, 0]], 0.007, { seg: 16, rs: 8 }), 'enamel', '#6f9186')
    }, { level: true }),
    put('sketchpad', 'sketch pad and pencil', [5.04, 0.521, at], (K) => { K.add(box(0.17, 0.022, 0.21, { r: 0.002 }), 'paper', '#f1e6cf', { p: [0, 0.011, 0] }); K.add(box(0.172, 0.004, 0.212, { r: 0 }), 'paper', '#9a7a58', { p: [0, 0.024, 0] }); K.add(cyl(0.0042, 0.0042, 0.16, 8), 'enamel', '#d9a441', { p: [0.04, 0.031, 0], r: [PI / 2, 0, 0.3] }) }),
    put('shelf-jar', 'stoneware jar', [5.3, 0.921, at], (K) => { K.add(lathe([[0, 0], [0.045, 0], [0.066, 0.04], [0.068, 0.09], [0.045, 0.14], [0.038, 0.155], [0.044, 0.165], [0.036, 0.165], [0.03, 0.15], [0, 0.15]], { smooth: 40, wobble: 0.02 }), 'ceramic', '#a79d88') }, { level: true }),
    put('treats', 'jar of pet treats', [5.05, 0.921, at], (K) => { K.add(cyl(0.052, 0.052, 0.11, 32), 'ceramic', '#e4d6bd', { p: [0, 0.055, 0] }); K.add(cyl(0.056, 0.056, 0.02, 32), 'wood', '#9a6b48', { p: [0, 0.12, 0] }); for (const s of [-1, 0, 1]) K.add(new THREE.SphereGeometry(0.008, 10, 8), 'enamel', '#8a5a30', { p: [s * 0.017, 0.06, -0.052] }) }, { level: true }),
    put('shelf-plant', 'trailing plant', [5.02, 1.681, 5.23], (K) => { plantPot(K, [0, 0, 0], 0.055, 0.09, '#8c8577'); trailing(K, [0, 0.08, -0.01], 9, 9, 0.2) }, { level: true }),
  ]
}
/** The picture on the lid of the jigsaw: hills, and a sun. */
function hillsOn(K) { K.add(new THREE.CircleGeometry(0.022, 24), 'paper', '#fbe2a6', { p: [0.05, 0.0624, -0.045], r: [-PI / 2, 0, 0] }); ['#7fb08c', '#5f9670', '#3f7a5c'].forEach((c, i) => K.add(sheet(24, 1, (u, v) => V((u - 0.5) * 0.25, 0.0625 + i * 0.0002, v ? 0.085 : -0.005 + i * 0.03 + Math.sin(u * 7 + i * 2) * 0.012), { lu: 0.25, lv: 0.1 }), 'paper', c)) }
export function hall(K) { // one long oval braided rug down the middle, in the lounge's own colours
  K.at({ p: [1.15, 0, 3.0], s: [1, 1, 2] }, () => braided(K, 0, 0, 0.58, [C, '#b99a68', C, '#8a977a']))
}
/** A leafy plant with long soft leaves. */
function bush(K, [x, y, z], seed, h) { const r = rng(seed); for (let i = 0; i < 17; i++) { const a = i * 2.4, l = h * r(0.65, 1.1); K.add(leaf(l, l * 0.16, { droop: r(0.35, 1.0), nu: 5, nv: 12 }), 'leaf', new THREE.Color('#4f6b3c').lerp(new THREE.Color('#8ba05c'), r(0.8)), { p: [x + Math.cos(a) * 0.02, y, z + Math.sin(a) * 0.02], r: [-r(0.75, 1.35), a, 0, 'YXZ'] }) } }
export function kitchen(K) {
  rug(K, 1.62 + ALONG, 1.12, 1.75, 0.66, [[0.05, SAGE], [0.03, C], [0.05, SAGE], [0.03, C], [0.09, C], [0.5, SAGE], [0.09, C], [0.03, C], [0.05, SAGE], [0.03, C], [0.05, SAGE]], 0.02, 21)
  K.at({ p: [3.9, 0, 3.85], s: [1.36, 1, 1] }, () => braided(K, 0, 0, 1.0, [C, '#b99a68', C, '#8a977a']))
  // herbs and lavender drying on a rail over the window
  const SX = 1.45 + ALONG; K.add(cyl(0.008, 0.008, 1.5, 12), 'iron', '#3a3632', { p: [SX, 2.4, 0.13], r: [0, 0, PI / 2] }); for (const x of [SX - 0.7, SX + 0.7]) K.add(tube([[x, 2.4, 0.13], [x, 2.43, 0.06], [x, 2.44, 0]], 0.006, { seg: 10, rs: 8 }), 'iron', '#3a3632')
  const r = rng(33); ;[['#7d8b58', 0.92], ['#7c6b8c', 1.2], ['#92985e', 1.5], ['#a8584a', 1.78], ['#7d8b58', 2.0]].forEach(([c, x0], q) => { const x = x0 + ALONG; K.add(cyl(0.013, 0.011, 0.03, 10), 'linen', '#c9b48c', { p: [x, 2.31, 0.13] }); for (let i = 0; i < 15; i++) { const a = r(6.28), s = r(0.02, 0.055), y = 2.38 - r(0.24, 0.33); K.add(tube([[x, 2.39, 0.13], [x + Math.cos(a) * 0.008, 2.3, 0.13 + Math.sin(a) * 0.006], [x + Math.cos(a) * s, y, 0.13 + Math.sin(a) * s * 0.7]], 0.0013, { seg: 6, rs: 4 }), 'leaf', '#7a7748'); for (let j = 0; j < 4; j++) K.add(leaf(q === 1 ? 0.022 : 0.045, q === 1 ? 0.012 : 0.02, { nu: 3, nv: 4 }), 'leaf', c, { p: [x + Math.cos(a) * s * (0.6 + j * 0.13), 2.3 + (y - 2.3) * (0.55 + j * 0.15), 0.13 + Math.sin(a) * s * 0.5], r: [r(1, 2.4), r(6.28), 0] }) } })
}
/** The glow you see round a lamp in a dim room. It follows the switch, because the house dims everything called `bulb`. */
let soft = null
export function halo(size = 0.9, k = 1) {
  soft ??= (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), q = g.createRadialGradient(64, 64, 0, 64, 64, 64); for (let i = 0; i <= 10; i++) { const t = i / 10; q.addColorStop(t, `rgba(255,255,255,${((1 - t) ** 3.2).toFixed(4)})`) } g.fillStyle = q; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c) })()
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft, color: new THREE.Color(0.32, 0.165, 0.068).multiplyScalar(k), blending: THREE.AdditiveBlending, depthWrite: false, fog: false }))
  s.scale.setScalar(size); s.name = 'bulb'; s.userData.own = true; s.renderOrder = 6; s.raycast = () => {}; return s
}
/** A lantern standing in the grass, and the light it throws on the ground. */
export function pathLight(M, k = 1) {
  const g = kit(M, (K) => { for (const y of [0.012, 0.2]) K.add(box(0.1, 0.018, 0.1, { r: 0.005 }), 'iron', '#2e2b28', { p: [0, y, 0] }); for (const a of [-1, 1]) for (const b of [-1, 1]) K.add(box(0.008, 0.18, 0.008, { r: 0.001 }), 'iron', '#2e2b28', { p: [a * 0.042, 0.105, b * 0.042] }); K.add(new THREE.ConeGeometry(0.075, 0.05, 4).rotateY(PI / 4), 'iron', '#2e2b28', { p: [0, 0.232, 0] }); K.add(cyl(0.021, 0.021, 0.07, 16), 'wax', '#e8d6ae', { p: [0, 0.056, 0] }) })
  const f = new THREE.Mesh(new THREE.SphereGeometry(0.009, 10, 8).scale(1, 2, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.62, 0.28).multiplyScalar(7) })); f.name = 'bulb'; f.position.y = 0.11
  const h = halo(1.05, 1.1 * k); h.position.y = 0.12; const pool = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 1.9).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: soft, color: new THREE.Color(0.2, 0.105, 0.04), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, fog: false })); pool.name = 'bulb'; pool.userData.own = true; pool.position.y = 0.07; pool.raycast = () => {}
  g.add(f, h, pool); return g
}
// A bulb a few dots wide sparkles as you walk, most of all at low sharpness, where nothing smooths edges. So it is a flat round
// glow that faces you, with no edge to flicker and never narrower than a set angle, however far off.
const soften = (size) => (s) => {
  s.vertexShader = 'varying vec2 vDot;\n' + s.vertexShader.replace('#include <project_vertex>', `vec4 mvPosition = modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
    vDot = position.xy; mvPosition.xy += position.xy * max(${(size * 1.7).toFixed(4)}, -mvPosition.z * 0.0085); gl_Position = projectionMatrix * mvPosition;`)
  s.fragmentShader = 'varying vec2 vDot;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.a *= smoothstep(1.0, 0.25, length(vDot));')
}
/** Little lights on a wire, hanging between points. */
export function string(spans, { n = 13, sag = 0.16, size = 0.012 } = {}) {
  const g = new THREE.Group(), at = [], wire = []
  for (const [a, b] of spans) { const pts = []; for (let i = 0; i <= 20; i++) { const t = i / 20; pts.push(V(...a).lerp(V(...b), t).add(V(0, -sag * 4 * t * (1 - t), 0))) } const c = new THREE.CatmullRomCurve3(pts); wire.push(c); for (let i = 0; i < n; i++) at.push(c.getPoint((i + 0.5) / n)) }
  for (const c of wire) { const w = new THREE.Mesh(new THREE.TubeGeometry(c, 40, 0.007, 5), new THREE.MeshBasicMaterial({ color: '#4a3c2e', depthWrite: false, transparent: true, opacity: 0.22 })); w.raycast = () => {}; w.renderOrder = 4; g.add(w) } // wide and faint flickers less than thin and dark; no depth, or the outline pass traces it and the trace crawls
  const dot = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.6, 0.27).multiplyScalar(1.35), depthWrite: false, transparent: true }); dot.onBeforeCompile = soften(size); dot.customProgramCacheKey = () => `bulb ${size}` // dim enough not to bloom
  const im = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2), dot, at.length), m = new THREE.Matrix4(); im.frustumCulled = false // its shape is made on the card, so its box is not to be trusted
  at.forEach((p, i) => im.setMatrixAt(i, m.makeTranslation(p.x, p.y - size * 2, p.z))); im.name = 'bulb'; im.raycast = () => {}; im.renderOrder = 5; g.add(im); return g
}
