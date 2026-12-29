// Furniture you can buy, stand anywhere it fits, and give back for what it cost. Its middle is at the origin and it faces +z.
// size: the floor it takes. tall: its top. seat: how high you sit, and how far forward. where: the rooms it is made for.
import * as THREE from 'three'
import { V, box, cyl, lathe, pillow, round, sheet, tube, leaf, rng, Kit } from './geo'
import { carcass } from './fittings'
import { runner } from './set'

const kit = (fn) => (M) => { const K = new Kit(M); fn(K); return K.build() }
const IN = ['living', 'hall', 'kitchen', 'bath'], OUT = ['garden'], W = '@wood', TAU = Math.PI * 2
const legs = (K, x, z, h, c = `${W}*0.8`, r = 0.018) => { for (const a of [-1, 1]) for (const b of [-1, 1]) K.add(cyl(r, r * 0.72, h, 14), 'wood', c, { p: [a * x, h / 2, b * z], r: [b * 0.05, 0, -a * 0.05] }) }
const books = (K, x0, x1, y, z, seed) => { const r = rng(seed), C = ['#a5574a', '#7a8f6a', '#c9a35a', '#5f7f95', '#d9c7a4', '#8f6a55']; let x = x0; while (x < x1 - 0.05) { const w = r(0.018, 0.04), h = r(0.17, 0.235), d = r(0.13, 0.17); K.add(box(w, h, d, { r: 0.003 }), 'paper', C[Math.floor(r() * 6)], { p: [x + w / 2, y + h / 2, z] }); x += w + 0.002 } }

export const SHOP = {
  armchair: { name: 'Armchair', on: 'floor', price: 120, size: [0.86, 0.86], tall: 0.92, where: IN, seat: { top: 0.47, z: 0.16 }, build: kit((K) => {
    const C = '@sofa', w = 0.84; legs(K, 0.33, 0.31, 0.14, `${W}*0.6`, 0.022)
    K.add(box(w, 0.2, 0.78, { r: 0.035, seg: 3 }), 'linen', C, { p: [0, 0.23, 0] }).add(box(w - 0.06, 0.58, 0.13, { r: 0.05, seg: 4 }), 'linen', C, { p: [0, 0.62, -0.33], r: [-0.1, 0, 0] })
    for (const s of [-1, 1]) K.add(box(0.15, 0.4, 0.78, { r: 0.05, seg: 4 }), 'linen', C, { p: [s * (w / 2 - 0.075), 0.42, 0.01] })
    K.add(pillow(0.58, 0.62, 0.18, { seed: 71, wrinkle: 0.01 }), 'linen', `${C}*1.04`, { p: [0, 0.405, 0.06] }).add(pillow(0.54, 0.46, 0.17, { seed: 72, wrinkle: 0.012 }), 'linen', `${C}*1.02`, { p: [0, 0.67, -0.19], r: [1.3, 0, 0] })
  }) },
  pouf: { name: 'Knitted pouf', on: 'floor', price: 40, size: [0.52, 0.52], tall: 0.4, where: IN, seat: { top: 0.39 }, build: kit((K) => { K.add(lathe([[0, 0], [0.19, 0], [0.245, 0.07], [0.258, 0.2], [0.245, 0.32], [0.19, 0.385], [0, 0.4]], { seg: 48, smooth: 40, wobble: 0.004 }), 'knit', '@throw') }) },
  stool: { name: 'Wooden stool', on: 'floor', price: 35, size: [0.4, 0.4], tall: 0.46, where: [...IN, ...OUT], seat: { top: 0.46 }, build: kit((K) => { legs(K, 0.12, 0.12, 0.43); K.add(round([[0, 0], [0.17, 0], [0.18, 0.01], [0.175, 0.034], [0, 0.03]], 40), 'wood', W, { p: [0, 0.426, 0] }); for (const a of [0, Math.PI / 2]) K.add(cyl(0.009, 0.009, 0.26, 10), 'wood', `${W}*0.8`, { p: [0, 0.17 + a * 0.03, 0], r: [Math.PI / 2, 0, a] }) }) },
  bench: { name: 'Long bench', on: 'floor', price: 70, size: [1.14, 0.38], tall: 0.46, where: [...IN, ...OUT], seat: { top: 0.46 }, build: kit((K) => { legs(K, 0.46, 0.12, 0.43, `${W}*0.8`, 0.024); K.add(box(1.12, 0.04, 0.36, { r: 0.012, seg: 3 }), 'wood', W, { p: [0, 0.44, 0] }).add(box(0.9, 0.03, 0.03, { r: 0.006 }), 'wood', `${W}*0.8`, { p: [0, 0.2, 0] }) }) },
  'side-table': { name: 'Side table', on: 'floor', price: 40, size: [0.46, 0.46], tall: 0.52, where: IN, build: kit((K) => { K.add(round([[0, 0], [0.215, 0], [0.225, 0.008], [0.22, 0.026], [0, 0.026]], 48), 'wood', W, { p: [0, 0.494, 0] }); for (let i = 0; i < 3; i++) { const a = (i * TAU) / 3; K.add(cyl(0.015, 0.011, 0.5, 14), 'wood', `${W}*0.8`, { p: [Math.cos(a) * 0.14, 0.25, Math.sin(a) * 0.14], r: [Math.sin(a) * -0.12, 0, Math.cos(a) * 0.12] }) } }) },
  'coffee-table': { name: 'Coffee table', on: 'floor', price: 75, size: [0.96, 0.56], tall: 0.42, where: IN, build: kit((K) => { legs(K, 0.41, 0.21, 0.39, `${W}*0.8`, 0.022); K.add(box(0.94, 0.032, 0.54, { r: 0.012, seg: 3 }), 'wood', W, { p: [0, 0.404, 0] }).add(box(0.8, 0.018, 0.4, { r: 0.006 }), 'wood', `${W}*0.86`, { p: [0, 0.15, 0] }) }) },
  console: { name: 'Narrow table', on: 'floor', price: 65, size: [1.0, 0.34], tall: 0.78, where: IN, build: kit((K) => { legs(K, 0.43, 0.11, 0.75, `${W}*0.8`, 0.02); K.add(box(0.98, 0.03, 0.32, { r: 0.01, seg: 3 }), 'wood', W, { p: [0, 0.765, 0] }).add(box(0.86, 0.08, 0.24, { r: 0.004 }), 'wood', `${W}*0.86`, { p: [0, 0.705, 0] }) }) },
  bookcase: { name: 'Low bookcase', on: 'floor', price: 110, size: [0.92, 0.32], tall: 0.92, where: IN, build: kit((K) => {
    K.at({ p: [0, 0.05, -0.15] }, () => carcass(K, 0.9, 0.85, 0.3, `${W}*0.86`, [0.29, 0.57], { mat: 'wood' })); K.add(box(0.92, 0.024, 0.32, { r: 0.008 }), 'wood', W, { p: [0, 0.91, 0] }).add(box(0.84, 0.05, 0.24, { r: 0 }), 'wood', `${W}*0.6`, { p: [0, 0.025, 0] })
    books(K, -0.41, 0.3, 0.075, -0.02, 5); books(K, -0.41, 0.02, 0.36, -0.02, 8); books(K, -0.1, 0.4, 0.64, -0.02, 12)
  }) },
  'rug-round': { name: 'Round rug', on: 'floor', price: 60, size: [1.6, 1.6], tall: 0.02, flat: true, where: IN, build: kit((K) => { for (const [a, b, c] of [[0, 0.24, '#8b5648'], [0.24, 0.36, '#e6d6b8'], [0.36, 0.58, '#75846f'], [0.58, 0.66, '#e6d6b8'], [0.66, 0.8, '#8b5648']]) K.add(sheet(64, 4, (u, v) => { const q = a + (b - a) * v, t = -u * TAU; return V(Math.cos(t) * q, 0.004 + 0.012 * Math.min(1, (0.8 - q) * 14), Math.sin(t) * q) }, { lu: 2, lv: 0.3 }), 'rug', c) }) },
  'rug-long': { name: 'Long rug', on: 'floor', price: 70, size: [1.02, 3.0], tall: 0.02, flat: true, where: IN, build: kit((K) => runner(K)) },
  deckchair: { name: 'Deckchair', on: 'floor', price: 55, size: [0.64, 1.04], tall: 0.95, where: OUT, seat: { top: 0.4, z: 0.04 }, build: kit((K) => {
    for (const s of [-1, 1]) K.add(box(0.035, 0.04, 1.24, { r: 0.008, grain: 'z' }), 'wood', '#c99c6a', { p: [s * 0.29, 0.5, -0.04], r: [0.72, 0, 0] }).add(box(0.03, 0.04, 0.98, { r: 0.008, grain: 'z' }), 'wood', '#b98c5c', { p: [s * 0.25, 0.27, 0.02], r: [-0.5, 0, 0] })
    for (const [y, z] of [[0.89, -0.49], [0.1, 0.42]]) K.add(cyl(0.017, 0.017, 0.6, 12), 'wood', '#c99c6a', { p: [0, y, z], r: [0, 0, Math.PI / 2] })
    for (let i = 0; i < 5; i++) K.add(sheet(4, 30, (u, v) => V((i - 2.5 + u) * 0.104, 0.88 - v * 0.6 - Math.sin(v * Math.PI) * 0.17 + (v > 0.6 ? (v - 0.6) * 0.45 : 0), -0.47 + v * 0.84), { lu: 0.1, lv: 1.1 }), 'linen', i % 2 ? '#efe4cb' : '#8b5648')
  }) },
  planter: { name: 'Flower box', on: 'floor', price: 45, size: [0.92, 0.36], tall: 0.42, where: OUT, build: kit((K) => {
    for (const y of [0.08, 0.2, 0.32]) { for (const s of [-1, 1]) K.add(box(0.9, 0.11, 0.022, { r: 0.004 }), 'wood', '#b58a5c', { p: [0, y, s * 0.16] }).add(box(0.022, 0.11, 0.32, { r: 0.004, grain: 'z' }), 'wood', '#a97e52', { p: [s * 0.44, y, 0] }) } K.add(box(0.86, 0.02, 0.3, { r: 0 }), 'soil', '#4a3426', { p: [0, 0.34, 0] })
    const r = rng(44), C = ['#e98f78', '#f2c566', '#f6e7e2', '#c9798a']; for (let i = 0; i < 26; i++) { const x = -0.38 + (i % 13) * 0.063 + r(-0.02, 0.02), z = i < 13 ? r(-0.1, -0.02) : r(0.02, 0.1), h = r(0.14, 0.26), c = C[i % 4]; K.add(tube([[x, 0.34, z], [x + r(-0.02, 0.02), 0.34 + h, z]], 0.003, { seg: 5, rs: 5 }), 'leaf', '#6f8f4e'); for (let k = 0; k < 3; k++) K.add(leaf(0.1, 0.035, { nu: 2, nv: 4, droop: 0.5 }), 'leaf', '#7d9c58', { p: [x, 0.35 + k * 0.04, z], r: [-0.6, k * 2.1 + i, 0] }); for (let k = 0; k < 6; k++) K.add(leaf(0.032, 0.02, { nu: 2, nv: 3, cup: 0.3 }), 'leaf', c, { p: [x, 0.345 + h, z], r: [-0.35, (k * TAU) / 6, 0] }) }
  }) },
}

let shots = null
/** A small picture of each piece, taken once, a few at a time. `list` is what is for sale: [id, piece]. */
export const pictures = (w, list) => (shots ??= (async () => {
  const N = 176, r = w.r, rt = new THREE.WebGLRenderTarget(N, N, { samples: 4 }), s = new THREE.Scene(), cam = new THREE.PerspectiveCamera(22, 1, 0.1, 40), lamp = new THREE.DirectionalLight('#fff3dc', 3), out = {}, px = new Uint8Array(N * N * 4), c = Object.assign(document.createElement('canvas'), { width: N, height: N }), g = c.getContext('2d'), b = new THREE.Box3(), mid = V(0, 0, 0), size = V(0, 0, 0), curve = (v) => 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)
  lamp.position.set(-2, 4, 3); s.add(lamp, new THREE.HemisphereLight('#fff', '#cbb596', 2.2))
  for (const [id, D] of list) {
    const m = D.build((w.rooms[D.where?.includes('living') === false ? 'garden' : 'living'] ?? w.rooms.hall).M); s.add(m); b.setFromObject(m); b.getCenter(mid); b.getSize(size)
    cam.position.copy(mid).add(V(0.55, D.flat ? 1.1 : 0.62, 1).normalize().multiplyScalar(size.length() * 2.7)); cam.lookAt(mid)
    const was = [r.getRenderTarget(), r.getClearAlpha(), r.shadowMap.needsUpdate, r.toneMapping]; r.toneMapping = THREE.NoToneMapping; r.setRenderTarget(rt); r.setClearAlpha(0); r.clear(); w.alone(() => r.render(s, cam)); r.readRenderTargetPixels(rt, 0, 0, N, N, px); r.setClearAlpha(was[1]); r.toneMapping = was[3]; r.setRenderTarget(was[0]); r.shadowMap.needsUpdate = was[2]
    const im = g.createImageData(N, N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (y * N + x) * 4, j = ((N - 1 - y) * N + x) * 4; for (let k = 0; k < 3; k++) im.data[j + k] = curve(px[i + k] / 255); im.data[j + 3] = px[i + 3] }
    g.putImageData(im, 0, 0); out[id] = c.toDataURL('image/webp', 0.9); m.removeFromParent(); m.traverse((q) => q.geometry?.dispose()); await new Promise((ok) => setTimeout(ok))
  }
  rt.dispose(); return out
})().catch((e) => { console.error(e); shots = null; return {} }))
