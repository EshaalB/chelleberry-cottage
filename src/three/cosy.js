// What makes a house look lived in: rugs, throws, cushions, prints, herbs hung up to dry, and small lamps with a glow round them.
import * as THREE from 'three'
import { V, rng, box, cyl, lathe, tube, sheet, pillow, folded, fbm, leaf } from './geo'
import { kit } from './fittings'
import { rug, book, plantPot, basket } from './set'
import { dish } from './dishes'
import { ROBE } from './bedroom'

const PI = Math.PI, C = '#d8c6a4', RUST = '#80604f', OCHRE = '#a98a5c', PLUM = '#6d5361'
/** A braided mat: one plait going round and round. */
function braided(K, x, z, r, cols) {
  const n = Math.round(r / 0.036)
  for (let i = 0; i < n; i++) K.add(new THREE.TorusGeometry(0.018 + i * 0.036, 0.0195, 5, 18 + i * 3).scale(1, 1, 0.5), 'rug', cols[Math.floor(i / 2.4) % cols.length], { p: [x, 0.011, z], r: [PI / 2, 0, i] })
}
const print = (K, p, r, w, h, paint) => K.at({ p, r }, () => { K.add(box(w + 0.05, h + 0.05, 0.02, { r: 0.004 }), 'wood', '#6b4a30').add(box(w, h, 0.004, { r: 0 }), 'paper', '#e6dbc3', { p: [0, 0, 0.011] }); paint(K, w, h) })
/** Pressed leaves behind glass: real leaves, only flat. */
const pressed = (seed, col) => (K, w, h) => { const r = rng(seed), n = 7; K.add(tube([[0, -h * 0.34, 0.015], [0.004, 0, 0.015], [-0.002, h * 0.32, 0.015]], 0.0012, { seg: 10, rs: 4 }), 'leaf', '#5a5a38'); for (let i = 0; i < n; i++) for (const s of [-1, 1]) K.add(leaf(w * 0.3 * (1 - i / 11), w * 0.1, { droop: 0, cup: 0, nu: 3, nv: 5 }), 'leaf', col, { p: [0, -h * 0.26 + i * h * 0.085, 0.016], r: [PI / 2 - 0.02, s * r(0.8, 1.1), 0] }) }
const hills = (cols) => (K, w, h) => cols.forEach((c, i) => K.add(sheet(24, 1, (u, v) => V((u - 0.5) * w * 0.86, -h * 0.43 + v * h * (0.62 - i * 0.15 + fbm(u * 2.2 + i * 7, i, 0, 3) * 0.16), 0.0135 + i * 0.0006), { lu: w, lv: h }), 'paper', c))


export function living(K) {
  braided(K, 3.3, 2.72, 0.95, [C, RUST, C, OCHRE, '#7d8468'])
  // on the sofa: it looks at the fire, so its back is toward the room
  K.at({ p: [5.68, 0, 3.5], r: [0, PI / 2, 0] }, () => {
    // a big knitted throw over the back, hanging down behind
    K.add(sheet(46, 70, (u, v) => {
      const t = v * 1.15 - 0.32, back = Math.max(0, t), top = 0.862, x = -0.25 + (u - 0.5) * (0.82 + back * 0.06) + Math.sin(v * 5) * 0.012, fold = Math.sin(u * 17 + v * 2) * 0.013 * Math.min(1, back * 4)
      return t < 0 ? V(x, top + t * 0.75 + fbm(u * 4, v * 5, 3, 2) * 0.012, -0.29 - t * 0.38) : V(x, top + 0.012 - Math.max(0, t - 0.11), -0.29 - Math.min(0.125, t * 1.15) - Math.abs(fold))
    }, { lu: 0.82, lv: 1.15 }), 'knit', '#c9a071')
  })
  // a lamp table by the end of the sofa
  K.add(cyl(0.2, 0.2, 0.024, 40), 'wood', '#9a6a42', { p: [5.82, 0.5, 2.26] }); for (let i = 0; i < 3; i++) K.add(cyl(0.013, 0.01, 0.5, 12), 'wood', '#8a5c38', { p: [5.82 + Math.cos(i * 2.1) * 0.12, 0.245, 2.26 + Math.sin(i * 2.1) * 0.12], r: [Math.sin(i * 2.1) * -0.12, 0, Math.cos(i * 2.1) * 0.12] })
  // the long wall over the desk and round the bench
  print(K, [2.42, 1.62, 5.392], [0, PI, 0], 0.27, 0.36, pressed(3, '#667a48')); print(K, [6.6, 1.66, 5.392], [0, PI, 0], 0.42, 0.3, hills(['#c9b08a', '#a98a62', '#74805f', '#4d5b49'])); print(K, [7.12, 1.5, 5.392], [0, PI, 0], 0.22, 0.29, pressed(8, '#8a7446'))
  print(K, [2.46, 1.72, 0.012], [0, 0, 0], 0.24, 0.32, pressed(5, '#7c8450')); print(K, [6.1, 1.6, 0.012], [0, 0, 0], 0.5, 0.36, hills(['#d9c19a', '#c08f63', '#8f6b51', '#5d5148'])); print(K, [6.73, 1.74, 0.012], [0, 0, 0], 0.22, 0.29, pressed(11, '#5e7350'))
}
/** The small things about the living room: every one of them can be picked up. */
export function sundries(M) {
  const put = (id, name, p, draw, { r = [0, 0, 0], ...rest } = {}) => { const g = kit(M, draw); g.position.set(...p); g.rotation.set(...r, 'YXZ'); g.userData.loose = { id, name, ...rest }; return g }
  const cushion = (id, name, p, c, mat, seed, ry) => put(id, name, p, (K) => K.add(pillow(0.38, 0.38, 0.14, { seed, wrinkle: 0.012 }), mat, c), { r: [1.2, ry, 0], soft: true, up: 'rustle', down: 'soft' })
  const cloth = (id, name, p, c, [w, d, t], seed, rest) => put(id, name, p, (K) => K.add(folded(w, d, t, seed, 3), 'knit', c), { soft: true, up: 'cloth', down: 'cloth', ...rest })
  const read = (id, name, p, o, ry) => put(id, name, p, (K) => book(K, [0, 0, 0], { flat: true, ...o }), { r: [0, ry, 0] })
  return [
    cushion('cushion-1', 'cushion', [5.72, 0.67, 3.5 + 0.54], RUST, 'linen', 131, PI / 2), cushion('cushion-2', 'cushion', [5.72, 0.67, 3.5 - 0.54], OCHRE, 'linen', 132, PI / 2), cushion('cushion-3', 'cushion', [4.3, 0.7, 0.17], RUST, 'knit', 137, 0),
    cloth('blanket-1', 'blanket', [-0.1, 0.44, ROBE.z + 0.2], '#a9774e', [0.36, 0.3, 0.1], 142), cloth('blanket-2', 'spare blanket', [-0.1, 0.44, ROBE.z - 0.2], '#75846f', [0.34, 0.3, 0.1], 143),
    put('pillow-4', 'spare pillow', [-0.12, 1.785, ROBE.z], (K) => K.add(pillow(0.62, 0.4, 0.14, { seed: 91, wrinkle: 0.01 }), 'linen', '#d8ccb4'), { r: [0, PI / 2, 0], soft: true, up: 'rustle', down: 'soft' }),
    ...[['sheet', 'folded sheet', '#d8ccb4'], ['towel-4', 'spare towel', '#75846f'], ['sheet-2', 'other sheet', '#c9bda6'], ['towel-5', 'spare towel', '#8b5648']].map(([id, name, c], i) => cloth(id, name, [-0.06, 0.183, ROBE.z + 0.297 - i * 0.198], c, [0.3, 0.17, 0.075], 100 + i, { drawer: 'robe-drawer' })),
    dress(put('glass-bed', 'glass', [0.15, 0.6135, 1.86], () => {}), dish(M, 'glass', '#fff'), { dish: 'glass', level: true }),
    read('book-1', 'blue book', [0.02, 0.2085, 1.68], { w: 0.15, h: 0.21, t: 0.03, c: '#3f4a52' }, 0.2), read('book-2', 'red book', [0.02, 0.239, 1.68], { w: 0.13, h: 0.19, t: 0.022, c: '#8b5a48' }, -0.15), read('book-3', 'green book', [6.68, 0.401, 3.7], { w: 0.2, h: 0.27, t: 0.026, c: '#5d6b5a' }, 0.5),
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
  ]
}
/** The picture on the lid of the jigsaw: hills, and a sun. */
function hillsOn(K) { K.add(new THREE.CircleGeometry(0.022, 24), 'paper', '#fbe2a6', { p: [0.05, 0.0624, -0.045], r: [-PI / 2, 0, 0] }); ['#7fb08c', '#5f9670', '#3f7a5c'].forEach((c, i) => K.add(sheet(24, 1, (u, v) => V((u - 0.5) * 0.25, 0.0625 + i * 0.0002, v ? 0.085 : -0.005 + i * 0.03 + Math.sin(u * 7 + i * 2) * 0.012), { lu: 0.25, lv: 0.1 }), 'paper', c)) }
const dress = (g, it, more) => { g.add(it); Object.assign(g.userData, it.userData, { loose: { ...g.userData.loose, ...more } }); return g }
export function hall(K) {
  print(K, [2.028, 1.62, 1.18], [0, -PI / 2, 0], 0.2, 0.27, pressed(21, '#6f7d4e')); print(K, [2.028, 1.55, 1.72], [0, -PI / 2, 0], 0.26, 0.2, hills(['#d2bd93', '#a77e58', '#5f6b54']))
  basket(K, [1.76, 0, 0.42], 0.17, 0.26); plantPot(K, [1.76, 0.05, 0.42], 0.13, 0.22, '#a06a4c'); bush(K, [1.76, 0.25, 0.42], 5, 0.42)
}
/** A leafy plant with long soft leaves. */
function bush(K, [x, y, z], seed, h) { const r = rng(seed); for (let i = 0; i < 17; i++) { const a = i * 2.4, l = h * r(0.65, 1.1); K.add(leaf(l, l * 0.16, { droop: r(0.35, 1.0), nu: 5, nv: 12 }), 'leaf', new THREE.Color('#4f6b3c').lerp(new THREE.Color('#8ba05c'), r(0.8)), { p: [x + Math.cos(a) * 0.02, y, z + Math.sin(a) * 0.02], r: [-r(0.75, 1.35), a, 0, 'YXZ'] }) } }
export function kitchen(K) {
  rug(K, 1.62, 1.12, 1.75, 0.66, [[0.05, RUST], [0.03, C], [0.05, RUST], [0.03, C], [0.09, OCHRE], [0.5, C], [0.09, OCHRE], [0.03, C], [0.05, RUST], [0.03, C], [0.05, RUST]], 0.02, 21)
  braided(K, 3.6, 3.5, 0.98, [C, '#7d8468', C, OCHRE])
  // herbs and lavender drying on a rail over the window
  K.add(cyl(0.008, 0.008, 1.5, 12), 'iron', '#3a3632', { p: [1.45, 2.4, 0.13], r: [0, 0, PI / 2] }); for (const x of [0.75, 2.15]) K.add(tube([[x, 2.4, 0.13], [x, 2.43, 0.06], [x, 2.44, 0]], 0.006, { seg: 10, rs: 8 }), 'iron', '#3a3632')
  const r = rng(33); ;[['#7d8b58', 0.92], ['#7c6b8c', 1.2], ['#92985e', 1.5], ['#a8584a', 1.78], ['#7d8b58', 2.0]].forEach(([c, x], q) => { K.add(cyl(0.013, 0.011, 0.03, 10), 'linen', '#c9b48c', { p: [x, 2.31, 0.13] }); for (let i = 0; i < 15; i++) { const a = r(6.28), s = r(0.02, 0.055), y = 2.38 - r(0.24, 0.33); K.add(tube([[x, 2.39, 0.13], [x + Math.cos(a) * 0.008, 2.3, 0.13 + Math.sin(a) * 0.006], [x + Math.cos(a) * s, y, 0.13 + Math.sin(a) * s * 0.7]], 0.0013, { seg: 6, rs: 4 }), 'leaf', '#7a7748'); for (let j = 0; j < 4; j++) K.add(leaf(q === 1 ? 0.022 : 0.045, q === 1 ? 0.012 : 0.02, { nu: 3, nv: 4 }), 'leaf', c, { p: [x + Math.cos(a) * s * (0.6 + j * 0.13), 2.3 + (y - 2.3) * (0.55 + j * 0.15), 0.13 + Math.sin(a) * s * 0.5], r: [r(1, 2.4), r(6.28), 0] }) } })
  // half curtain, so the window has a soft edge
  for (const s of [-1, 1]) K.add(sheet(90, 14, (u, v) => { const w = 0.3, x = 1.45 + s * (0.55 - u * w); return V(x, 2.14 - v * (0.5 + 0.03 * Math.sin(u * 9)), 0.05 + Math.sin(u * 20) * 0.009 * (0.5 + v * 0.6)) }, { lu: 0.5, lv: 0.5 }), 'linen', '#e4d6b8')
  print(K, [4.808, 1.62, 1.78], [0, -PI / 2, 0], 0.3, 0.4, pressed(41, '#6d7f4c')); print(K, [4.808, 1.55, 2.24], [0, -PI / 2, 0], 0.24, 0.32, pressed(44, '#9a6a4c'))
}
export function bath(K) {
  braided(K, 1.5, 1.42, 0.42, [C, '#8c9a86', C])
  print(K, [1.5, 1.72, 2.988], [0, PI, 0], 0.3, 0.38, pressed(61, '#62784f'))
}

/** The glow you see round a lamp in a dim room. It follows the switch, because the house dims everything called `bulb`. */
let soft = null
export function halo(size = 0.9, k = 1) {
  soft ??= (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), q = g.createRadialGradient(64, 64, 0, 64, 64, 64); for (let i = 0; i <= 10; i++) { const t = i / 10; q.addColorStop(t, `rgba(255,255,255,${((1 - t) ** 3.2).toFixed(4)})`) } g.fillStyle = q; g.fillRect(0, 0, 128, 128); return new THREE.CanvasTexture(c) })()
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: soft, color: new THREE.Color(0.32, 0.165, 0.068).multiplyScalar(k), blending: THREE.AdditiveBlending, depthWrite: false, fog: false }))
  s.scale.setScalar(size); s.name = 'bulb'; s.userData.own = true; s.renderOrder = 6; s.raycast = () => {}; return s
}
export function tableLamp(M, shade) { const g = kit(M, (K) => { K.add(lathe([[0, 0], [0.055, 0], [0.058, 0.01], [0.03, 0.02], [0.036, 0.05], [0.05, 0.09], [0.042, 0.14], [0.014, 0.17], [0.009, 0.2], [0, 0.2]], { seg: 32 }), 'ceramic', '#8a5a40') }), s = shade(M, 0.065, 0.11, 0.14); s.position.y = 0.25; g.add(s); return g }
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
