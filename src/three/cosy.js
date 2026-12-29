// What makes a house look lived in: rugs, throws, cushions, prints, herbs hung up to dry, and the glow round a lamp.
import * as THREE from 'three'
import { V, rng, box, cyl, tube, sheet, pillow, folded, fbm, leaf } from './geo'
import { kit } from './fittings'
import { rug, book, plantPot, basket, trailing } from './set'
import { SWAP, OUT } from './plan'
import { ROBE } from './bedroom'

const PI = Math.PI, C = '#d8c6a4', RUST = '#80604f', OCHRE = '#a98a5c', BRICK = '#a8604c', SAGE = '#7d8a6d'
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
  // the long wall over the desk and round the bench
  print(K, [1.22, 1.66, 5.392], [0, PI, 0], 0.42, 0.3, hills(['#c9b08a', '#a98a62', '#74805f', '#4d5b49']))
  print(K, [5.35, 1.72, 5.388], [0, PI, 0], 0.78, 0.5, hills(['#a9b6b4', '#8b9d92', '#6f8468', '#465a43']))
  braided(K, 3.75, 1.5, 0.74, [C, SAGE, C, '#b99a68']) // by the window seat
}
/** The small things about the living room: every one of them can be picked up. */
export function sundries(M) {
  const put = (id, name, p, draw, { r = [0, 0, 0], ...rest } = {}) => { const g = kit(M, draw); g.position.set(...p); g.rotation.set(...r, 'YXZ'); g.userData.loose = { id, name, ...rest }; return g }
  const cushion = (id, name, p, c, mat, seed, ry, rx = 1.2) => put(id, name, p, (K) => K.add(pillow(0.38, 0.38, 0.14, { seed, wrinkle: 0.012 }), mat, c), { r: [rx, ry, 0], soft: true, up: 'cloth', down: 'soft' })
  const cloth = (id, name, p, c, [w, d, t], seed, rest) => put(id, name, p, (K) => K.add(folded(w, d, t, seed, 3), 'knit', c), { soft: true, up: 'cloth', down: 'cloth', ...rest })
  const read = (id, name, p, o, ry) => put(id, name, p, (K) => book(K, [0, 0, 0], { flat: true, ...o }), { r: [0, ry, 0] })
  const ball = (id, x, z, a, b) => put(id, 'ball', [x, 0.038, z], (K) => { K.add(new THREE.SphereGeometry(0.037, 32, 22), 'enamel', a); K.add(new THREE.TorusGeometry(0.0366, 0.0035, 8, 48), 'enamel', b); K.add(new THREE.TorusGeometry(0.0366, 0.0035, 8, 48), 'enamel', b, { r: [0, PI / 2, 0] }) }, { soft: true, up: 'pick', down: 'pat' })
  return [
    ball('ball-1', 6.9, 1.0, '#d9643a', '#f6e7c8'), ball('ball-2', 7.12, 1.12, '#4f8f9c', '#f6e7c8'),
    cushion('cushion-1', 'cushion', [4.97, 0.67, 3.5 + 0.54], RUST, 'linen', 131, PI / 2), cushion('cushion-2', 'cushion', [4.97, 0.67, 3.5 - 0.54], OCHRE, 'linen', 132, PI / 2), cushion('cushion-3', 'cushion', [4.22, 0.57, OUT + 0.3], RUST, 'knit', 137, 0.35, 0),
    cloth('blanket-1', 'blanket', [-0.1, 0.44, ROBE.z + 0.2], '#a9774e', [0.36, 0.3, 0.1], 142), cloth('blanket-2', 'spare blanket', [-0.1, 0.44, ROBE.z - 0.2], '#75846f', [0.34, 0.3, 0.1], 143),
    put('pillow-4', 'spare pillow', [-0.12, 1.785, ROBE.z], (K) => K.add(pillow(0.62, 0.4, 0.14, { seed: 91, wrinkle: 0.01 }), 'linen', '#d8ccb4'), { r: [0, PI / 2, 0], soft: true, up: 'cloth', down: 'soft' }),
    ...[['sheet', 'folded sheet', '#d8ccb4'], ['towel-4', 'spare towel', '#75846f'], ['sheet-2', 'other sheet', '#c9bda6'], ['towel-5', 'spare towel', '#8b5648']].map(([id, name, c], i) => cloth(id, name, [-0.06, 0.183, ROBE.z + 0.297 - i * 0.198], c, [0.3, 0.17, 0.075], 100 + i, { drawer: 'robe-drawer' })),
    read('book-1', 'blue book', [0.02, 0.2085, 1.68], { w: 0.15, h: 0.21, t: 0.03, c: '#3f4a52' }, 0.2), read('book-2', 'red book', [0.02, 0.239, 1.68], { w: 0.13, h: 0.19, t: 0.022, c: '#8b5a48' }, -0.15), read('book-3', 'green book', [5.93, 0.401, 3.7], { w: 0.2, h: 0.27, t: 0.026, c: '#5d6b5a' }, 0.5),
    put('specs', 'reading glasses', [0.06, 0.4865, 1.8], (K) => { for (const s of [-1, 1]) { K.add(new THREE.TorusGeometry(0.021, 0.0018, 8, 28), 'soil', '#3a2a20', { p: [s * 0.026, 0.021, 0] }); K.add(cyl(0.0014, 0.0014, 0.09, 8), 'soil', '#3a2a20', { p: [s * 0.01, 0.024, -0.006 - (s + 1) * 0.002], r: [0, 0, PI / 2] }) } K.add(cyl(0.0014, 0.0014, 0.012, 8), 'soil', '#3a2a20', { p: [0, 0.026, 0], r: [0, 0, PI / 2] }) }, { r: [0, PI / 2 + 0.2, 0], drawer: 'bedside', thin: 0.05 }),
    // the sideboard: a jigsaw, candles, wool; in the drawer, the little things
    ...stored(put, cloth, read),
    put('handcream', 'hand cream', [0.05, 0.499, 1.64], (K) => { K.add(cyl(0.012, 0.014, 0.075, 18).scale(1, 1, 0.8), 'enamel', '#d9b7a4', { r: [0, 0, PI / 2] }); K.add(cyl(0.009, 0.009, 0.02, 16), 'enamel', '#f3eee0', { p: [0.046, 0, 0], r: [0, 0, PI / 2] }) }, { r: [0, 0.5, 0], drawer: 'bedside' }),
  ]
}
function stored(put, cloth, read) {
  const lo = 0.179, hi = 0.383, at = 5.2, candle = (id, x, y, r, h, c) => put(id, 'candle', [x, y, at], (K) => { K.add(cyl(r, r * 1.02, h, 28), 'enamel', c, { p: [0, h / 2, 0] }); K.add(cyl(0.0014, 0.0014, 0.012, 6), 'soil', '#3a2a20', { p: [0, h + 0.005, 0] }) }, { level: true })
  return [
    put('jigsaw', 'jigsaw', [7.76, lo, 5.18], (K) => { K.add(box(0.3, 0.06, 0.22, { r: 0.004 }), 'paper', '#f1e2c2', { p: [0, 0.03, 0] }); K.add(box(0.304, 0.034, 0.224, { r: 0.004 }), 'paper', '#5d8f9a', { p: [0, 0.044, 0] }); K.add(box(0.25, 0.001, 0.17, { r: 0 }), 'paper', '#a9d0d2', { p: [0, 0.0616, 0] }); hillsOn(K) }, { level: true }),
    cloth('blanket-3', 'soft blanket', [7.76, hi, 5.19], '#e7a58c', [0.34, 0.26, 0.09], 151), candle('pillar-1', 6.64, hi, 0.034, 0.11, '#f3e3c4'), candle('pillar-2', 6.73, hi, 0.028, 0.075, '#e6a98d'), candle('pillar-3', 6.83, hi, 0.031, 0.14, '#a9c3a4'),
    ...[['wool-1', 6.66, '#d9795d'], ['wool-2', 6.77, '#e8bd62'], ['wool-3', 6.88, '#6fa39a']].map(([id, x, c], i) => put(id, 'ball of wool', [x, lo + 0.046, 5.2 - (i % 2) * 0.05], (K) => { K.add(new THREE.SphereGeometry(0.044, 26, 18), 'knit', c); for (let k = 0; k < 7; k++) K.add(new THREE.TorusGeometry(0.0445, 0.0022, 6, 40), 'knit', new THREE.Color(c).multiplyScalar(0.92 + (k % 3) * 0.07), { r: [k * 0.7, k * 1.3, 0] }) }, { soft: true, up: 'cloth', down: 'pat' })),
    read('book-4', 'book of birds', [7.36, 0.186, 5.18], { w: 0.2, h: 0.26, t: 0.028, c: '#c9785a' }, 0.08), read('book-5', 'book of tides', [7.35, 0.215, 5.18], { w: 0.17, h: 0.23, t: 0.024, c: '#4f8387' }, -0.1), read('book-6', 'cookery book', [7.12, 0.186, 5.18], { w: 0.17, h: 0.22, t: 0.03, c: '#d9ad55' }, -0.12),
    put('postcards', 'bundle of postcards', [7.14, 0.427, 5.14], (K) => { for (let i = 0; i < 7; i++) K.add(box(0.14, 0.0016, 0.095, { r: 0 }), 'paper', ['#f3e8d2', '#e6d2b0'][i % 2], { p: [Math.sin(i * 3) * 0.002, 0.001 + i * 0.0018, Math.cos(i * 5) * 0.002], r: [0, Math.sin(i * 7) * 0.03, 0] }); K.add(box(0.13, 0.001, 0.085, { r: 0 }), 'paper', '#8fbcc0', { p: [0, 0.0135, 0] }); K.add(box(0.006, 0.0165, 0.099, { r: 0.001 }), 'rug', '#cf6f57', { p: [0, 0.0075, 0] }) }, { level: true, drawer: 'side-drawer' }),
    put('tin', 'tin of buttons', [7.34, 0.427, 5.14], (K) => { K.add(cyl(0.05, 0.05, 0.045, 36), 'enamel', '#d98a6d', { p: [0, 0.0225, 0] }); K.add(cyl(0.052, 0.052, 0.014, 36), 'enamel', '#f2dfba', { p: [0, 0.048, 0] }); for (let i = 0; i < 8; i++) K.add(cyl(0.006, 0.006, 0.002, 14), 'enamel', ['#cf6f57', '#5e8f8c', '#e8bd62'][i % 3], { p: [Math.cos(i * 0.785) * 0.034, 0.056, Math.sin(i * 0.785) * 0.034] }) }, { level: true, drawer: 'side-drawer' }),
  ].map((g) => { g.position.x -= SWAP; return g }) // the sideboard stood at the other end once
}
/** The picture on the lid of the jigsaw: hills, and a sun. */
function hillsOn(K) { K.add(new THREE.CircleGeometry(0.022, 24), 'paper', '#fbe2a6', { p: [0.05, 0.0624, -0.045], r: [-PI / 2, 0, 0] }); ['#7fb08c', '#5f9670', '#3f7a5c'].forEach((c, i) => K.add(sheet(24, 1, (u, v) => V((u - 0.5) * 0.25, 0.0625 + i * 0.0002, v ? 0.085 : -0.005 + i * 0.03 + Math.sin(u * 7 + i * 2) * 0.012), { lu: 0.25, lv: 0.1 }), 'paper', c)) }
export function hall(K) {
  print(K, [2.028, 1.62, 1.18], [0, -PI / 2, 0], 0.2, 0.27, pressed(21, '#6f7d4e'))
  basket(K, [1.76, 0, 0.42], 0.17, 0.26); plantPot(K, [1.76, 0.05, 0.42], 0.13, 0.22, '#a06a4c'); bush(K, [1.76, 0.25, 0.42], 5, 0.42)
}
/** A leafy plant with long soft leaves. */
function bush(K, [x, y, z], seed, h) { const r = rng(seed); for (let i = 0; i < 17; i++) { const a = i * 2.4, l = h * r(0.65, 1.1); K.add(leaf(l, l * 0.16, { droop: r(0.35, 1.0), nu: 5, nv: 12 }), 'leaf', new THREE.Color('#4f6b3c').lerp(new THREE.Color('#8ba05c'), r(0.8)), { p: [x + Math.cos(a) * 0.02, y, z + Math.sin(a) * 0.02], r: [-r(0.75, 1.35), a, 0, 'YXZ'] }) } }
/** What is stuck to the fridge: a list, a recipe, two small paintings, and the magnets that hold them. x, y on the door, z out of it.
 *  The sheets are 8 mm thick: any thinner and the door shows through them from across the room. */
export function pinned(K, id, W) {
  const dot = (x, y, c, s = 1) => K.add(new THREE.SphereGeometry(0.013 * s, 14, 10), 'enamel', c, { p: [x, y, 0.01], s: [1, 1, 0.5] })
  const note = (x, y, w, h, tilt, c, lines, m) => { K.at({ p: [x, y, 0.008], r: [0, 0, tilt] }, () => { K.add(box(w, h, 0.008, { r: 0 }), 'paper', c, { p: [0, 0, -0.0035] }); for (let i = 0; i < lines; i++) K.add(box(w * (i % 3 === 2 ? 0.45 : 0.74), 0.0035, 0.001, { r: 0 }), 'paper', '#8a7058', { p: [i % 3 === 2 ? -w * 0.145 : 0, h * 0.3 - i * h * 0.105, 0.001] }) }); dot(x, y + h * 0.42, m) }
  const art = (x, y, w, h, tilt, paint, m) => { K.at({ p: [x, y, 0.008], r: [0, 0, tilt] }, () => { K.add(box(w, h, 0.008, { r: 0 }), 'paper', '#fff3dc', { p: [0, 0, -0.0035] }); K.at({ s: [1, 1, 0.3] }, () => paint(K, w, h)) }); dot(x, y + h * 0.44, m) }
  if (id === 'fridge') {
    note(W * 0.36, 1.47, 0.15, 0.21, 0.07, '#fff6e2', 6, '#c8452f'); note(W * 0.72, 1.36, 0.1, 0.1, -0.09, '#f2c85a', 3, '#5f7a3a')
    art(W * 0.74, 1.55, 0.15, 0.11, -0.04, hills(['#e9a873', '#8f9a55', '#5c6b3c']), '#3f7f86'); art(W * 0.62, 0.98, 0.12, 0.16, 0.05, pressed(11, '#66803f'), '#d8903a')
  } else {
    note(W * 0.42, 1.3, 0.12, 0.17, -0.05, '#f7e3c4', 5, '#3f7f86'); art(W * 0.4, 1.05, 0.13, 0.1, 0.06, hills(['#7fb3b0', '#d9b26a', '#6f8445']), '#c8452f')
    for (const [x, y, m, s] of [[0.24, 1.55, '#e8b04e', 1.5], [0.44, 1.6, '#c8452f', 1.4], [0.62, 1.53, '#7f8c4b', 1.3], [0.34, 1.49, '#e58f6a', 1.2]]) dot(W * x, y, m, s)
  }
}
/** A shelf high over the fridge, with what the kitchen grows and what it stores. */
function highShelf(K) {
  K.at({ r: [0, PI / 2, 0] }, () => {
    const y = 2.08, a = -3.1, b = -1.74; K.add(box(b - a, 0.032, 0.27, { r: 0.005 }), 'wood', '@wood', { p: [(a + b) / 2, y - 0.016, 0.137] })
    for (const x of [a + 0.14, b - 0.1]) K.add(tube([[x, y - 0.2, 0.02], [x, y - 0.17, 0.05], [x, y - 0.06, 0.17], [x, y - 0.034, 0.22]], 0.01, { seg: 14, rs: 8 }), 'wood', '@wood*0.8')
    for (const [x, s, c, n] of [[-2.78, 0.072, '#f1e4c8', 3], [-2.55, 0.066, '#c9683f', 8]]) { plantPot(K, [x, y, 0.14], s, s * 1.7, c); spikes(K, [x, y + s * 1.45, 0.14], n) }
    plantPot(K, [-1.95, y, 0.14], 0.085, 0.13, '#3f7f86'); trailing(K, [-1.95, y + 0.12, 0.15], 5, 9, 0.5); spikes(K, [-1.95, y + 0.1, 0.14], 21, 0.13)
    for (const [x, h, c] of [[-2.36, 0.15, '#d99a4e'], [-2.25, 0.12, '#a8452f'], [-2.95, 0.17, '#8b5a34']]) { K.add(cyl(0.042, 0.042, h, 20), 'ceramic', c, { p: [x, y + h / 2, 0.13] }); K.add(cyl(0.036, 0.038, 0.022, 18), 'cork', '#c9975a', { p: [x, y + h + 0.01, 0.13] }) }
  })
}
const spikes = (K, [x, y, z], seed, h = 0.19) => { const r = rng(seed); for (let i = 0; i < 15; i++) { const a = i * 2.4, l = h * r(0.7, 1.15); K.add(leaf(l, 0.026, { droop: r(0.1, 0.6), nu: 3, nv: 7 }), 'leaf', new THREE.Color('#49652f').lerp(new THREE.Color('#93a653'), r(0.9)), { p: [x + Math.cos(a) * 0.015, y, z + Math.sin(a) * 0.015], r: [-r(0.85, 1.45), a, 0, 'YXZ'] }) } }
/** Copper and wood on a rail over the toaster. */
function hooks(K) {
  K.at({ p: [0, 1.46, 0], r: [0, PI / 2, 0] }, () => {
    K.add(cyl(0.006, 0.006, 0.4, 10), 'brass', '#a98652', { p: [-1.86, 0, 0.055], r: [0, 0, PI / 2] }); for (const x of [-2.03, -1.69]) K.add(cyl(0.005, 0.005, 0.05, 8), 'brass', '#a98652', { p: [x, 0, 0.03], r: [PI / 2, 0, 0] })
    const stem = (x, c, m) => K.add(tube([[x, 0.012, 0.055], [x, -0.02, 0.066], [x, -0.17, 0.062]], 0.0055, { seg: 14, rs: 7 }), m, c)
    stem(-1.98, '#b97c45', 'wood'); K.add(new THREE.SphereGeometry(0.03, 16, 10), 'wood', '#b97c45', { p: [-1.98, -0.19, 0.062], s: [0.8, 1.25, 0.25] })
    stem(-1.89, '#c8703f', 'brass'); K.add(new THREE.SphereGeometry(0.036, 18, 10, 0, PI * 2, PI / 2, PI / 2), 'brass', '#c8703f', { p: [-1.89, -0.165, 0.07] })
    stem(-1.77, '#c8703f', 'brass'); K.add(cyl(0.062, 0.055, 0.03, 28), 'brass', '#c8703f', { p: [-1.77, -0.22, 0.058], r: [PI / 2, 0, 0] })
  })
}
export function kitchen(K) {
  rug(K, 1.62, 1.12, 1.75, 0.66, [[0.05, SAGE], [0.03, C], [0.05, SAGE], [0.03, C], [0.09, C], [0.5, SAGE], [0.09, C], [0.03, C], [0.05, SAGE], [0.03, C], [0.05, SAGE]], 0.02, 21)
  braided(K, 3.6, 3.5, 0.98, [C, '#b99a68', C, '#8a977a'])
  // herbs and lavender drying on a rail over the window
  K.add(cyl(0.008, 0.008, 1.5, 12), 'iron', '#3a3632', { p: [1.45, 2.4, 0.13], r: [0, 0, PI / 2] }); for (const x of [0.75, 2.15]) K.add(tube([[x, 2.4, 0.13], [x, 2.43, 0.06], [x, 2.44, 0]], 0.006, { seg: 10, rs: 8 }), 'iron', '#3a3632')
  const r = rng(33); ;[['#7d8b58', 0.92], ['#7c6b8c', 1.2], ['#92985e', 1.5], ['#a8584a', 1.78], ['#7d8b58', 2.0]].forEach(([c, x], q) => { K.add(cyl(0.013, 0.011, 0.03, 10), 'linen', '#c9b48c', { p: [x, 2.31, 0.13] }); for (let i = 0; i < 15; i++) { const a = r(6.28), s = r(0.02, 0.055), y = 2.38 - r(0.24, 0.33); K.add(tube([[x, 2.39, 0.13], [x + Math.cos(a) * 0.008, 2.3, 0.13 + Math.sin(a) * 0.006], [x + Math.cos(a) * s, y, 0.13 + Math.sin(a) * s * 0.7]], 0.0013, { seg: 6, rs: 4 }), 'leaf', '#7a7748'); for (let j = 0; j < 4; j++) K.add(leaf(q === 1 ? 0.022 : 0.045, q === 1 ? 0.012 : 0.02, { nu: 3, nv: 4 }), 'leaf', c, { p: [x + Math.cos(a) * s * (0.6 + j * 0.13), 2.3 + (y - 2.3) * (0.55 + j * 0.15), 0.13 + Math.sin(a) * s * 0.5], r: [r(1, 2.4), r(6.28), 0] }) } })
  highShelf(K); hooks(K)
  // an olive blind, drawn half up in three soft folds
  K.add(sheet(10, 60, (u, v) => { const f = Math.abs(Math.sin(v * PI * 3)); return V(0.87 + u * 1.16, 2.17 - v * 0.34, 0.045 + f * 0.022 + v * 0.012) }, { lu: 1.1, lv: 0.4 }), 'linen', '#d8caa8').add(box(1.16, 0.02, 0.014, { r: 0.004 }), 'wood', '@wood', { p: [1.45, 1.83, 0.058] })
  print(K, [4.808, 1.58, 1.64], [0, -PI / 2, 0], 0.3, 0.4, pressed(41, '#6d7f4c'))
  ;[[4.05, 42, '#71804f'], [3.6, 43, '#8a7a4a'], [3.15, 44, '#5f7452']].forEach(([x, s, c]) => print(K, [x, 1.62, 4.788], [0, PI, 0], 0.27, 0.36, pressed(s, c))) // over the table, from what grows in the garden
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
/** Little lights on a wire, hanging between points. */
export function string(spans, { n = 13, sag = 0.16, size = 0.0075 } = {}) {
  const g = new THREE.Group(), at = [], wire = []
  for (const [a, b] of spans) { const pts = []; for (let i = 0; i <= 20; i++) { const t = i / 20; pts.push(V(...a).lerp(V(...b), t).add(V(0, -sag * 4 * t * (1 - t), 0))) } const c = new THREE.CatmullRomCurve3(pts); wire.push(c); for (let i = 0; i < n; i++) at.push(c.getPoint((i + 0.5) / n)) }
  for (const c of wire) { const w = new THREE.Mesh(new THREE.TubeGeometry(c, 40, 0.0016, 4), new THREE.MeshBasicMaterial({ color: '#1d1813' })); w.raycast = () => {}; g.add(w) }
  const im = new THREE.InstancedMesh(new THREE.SphereGeometry(size, 10, 8).scale(1, 1.45, 1), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.6, 0.27).multiplyScalar(5.5) }), at.length), m = new THREE.Matrix4()
  at.forEach((p, i) => im.setMatrixAt(i, m.makeTranslation(p.x, p.y - size * 2, p.z))); im.name = 'bulb'; im.raycast = () => {}; g.add(im); return g
}
