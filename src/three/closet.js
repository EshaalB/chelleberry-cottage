// The wardrobe, built against the bathroom wall: a rail behind two doors, drawers for socks and underclothes, shelves for towels.
import * as THREE from 'three'
import { V, box, cyl, doorKnob, folded, pillow, sheet } from './geo'
import { part, hinged, drawer, tray, kit } from './fittings'

const PI = Math.PI, OAK = '@wood*0.74', DARK = '@wood*0.6'
/** x: its middle. z: the wall it is fixed to. split: where the hanging side ends and the shelves begin, from the middle. */
export const ROBE = { x: 3.64, z: 0, w: 1.6, h: 2.2, d: 0.56, split: 0.16, rail: 1.8 }
/** Along it as you face it, up, and out from the wall, in the room's own measure. */
export const inRobe = (x, y, z) => [ROBE.x + x, y, ROBE.z + z]
const { w, h, d, split } = ROBE, L = -w / 2, R = w / 2
const DRAWERS = [['robe-drawer', L, R, 0.09, 0.37], ['robe-under', split, R, 0.38, 0.69], ['robe-socks', split, R, 0.7, 1.01]]

export function closet(K) {
  K.at({ p: [ROBE.x, 0, ROBE.z] }, () => {
    const D = d - 0.02, board = (x0, x1, y, t = 0.018, z = D) => K.add(box(x1 - x0, t, z, { r: 0.002 }), 'wood', OAK, { p: [(x0 + x1) / 2, y, z / 2] })
    K.add(box(w - 0.03, 0.08, D - 0.04, { r: 0.002 }), 'wood', DARK, { p: [0, 0.04, (D - 0.04) / 2] }) // a plinth down to the floor, set back for your toes
    K.add(box(w - 0.02, h - 0.09, 0.012, { r: 0 }), 'wood', '#c39a6b', { p: [0, h / 2 + 0.03, 0.05] })
    for (const x of [L + 0.011, R - 0.011]) K.add(box(0.022, h - 0.08, D, { r: 0.002, grain: 'y' }), 'wood', OAK, { p: [x, h / 2 + 0.04, D / 2] })
    K.add(box(0.02, h - 0.37, D, { r: 0.002, grain: 'y' }), 'wood', OAK, { p: [split, (h + 0.37) / 2, D / 2] })
    board(L, R, 0.085); board(L, R, 0.375); board(L, R, h - 0.012)
    board(L, split, 1.9, 0.016, D - 0.03)
    board(split, R, 0.695); for (const y of [1.018, 1.42, 1.8]) board(split, R, y, 0.018, D - 0.004)
    K.add(box(w + 0.05, 0.05, d + 0.03, { r: 0.012, seg: 3 }), 'wood', '@wood*0.7', { p: [0, h + 0.02, (d + 0.03) / 2] })
    for (const x of [L - 0.006, R + 0.006]) K.add(box(0.014, h, 0.05, { r: 0.003, grain: 'y' }), 'wood', OAK, { p: [x, h / 2, 0.025] }) // scribed to the tiles, so no light shows behind it
    K.add(cyl(0.012, 0.012, split - L - 0.03, 18), 'chrome', '#fff', { p: [(L + split) / 2, ROBE.rail, 0.27], r: [0, 0, PI / 2] })
    for (const x of [L + 0.026, split - 0.014]) K.add(cyl(0.022, 0.022, 0.008, 20), 'chrome', '#fff', { p: [x, ROBE.rail, 0.27], r: [0, 0, PI / 2] })
  })
}
export function closetParts(M) {
  const parts = {}, at = () => { const g = new THREE.Group(); g.position.set(ROBE.x, 0, ROBE.z); return g }
  const g = at(), dw = (split - L) / 2 - 0.004, dh = h - 0.4, c = '@wood*0.8', knob = (K, x, y) => K.add(doorKnob(), 'chrome', '#fff', { p: [x, y, 0.022], r: [PI / 2, 0, 0] })
  const leaf = (dir) => hinged(M, [dir > 0 ? L + 0.002 : split - 0.002, 0.388, d - 0.018], dir, dw, 1.42, (K) => {
    for (const a of [0.04, dw - 0.04]) K.add(box(0.08, dh, 0.022, { r: 0.004, grain: 'y' }), 'wood', c, { p: [a, dh / 2, 0.011] })
    for (const a of [0.05, dh / 2, dh - 0.05]) K.add(box(dw - 0.158, 0.1, 0.022, { r: 0.004 }), 'wood', c, { p: [dw / 2, a, 0.011] })
    K.add(box(dw - 0.14, dh - 0.12, 0.009, { r: 0, grain: 'y' }), 'wood', '@wood*0.7', { p: [dw / 2, dh / 2, 0.007] })
    knob(K, dir > 0 ? dw - 0.04 : 0.04, dh / 2 - 0.1)
  })
  const a = leaf(1), b = leaf(-1); g.add(a.g, b.g)
  parts.wardrobe = part(g, (k) => { a.set(Math.min(1, k * 1.15)); b.set(Math.max(0, k * 1.15 - 0.15)) }, { sec: 1.1, on: 'cupboard', off: 'cupboard-shut' })
  for (const [id, x0, x1, y0, y1] of DRAWERS) {
    const W = x1 - x0, H = y1 - y0 - 0.006, o = at(), q = drawer(M, [(x0 + x1) / 2, (y0 + y1) / 2, d - 0.018], 0.34, (K) => {
      K.add(box(W - 0.008, H, 0.022, { r: 0.004 }), 'wood', c, { p: [0, 0, 0.011] }); K.add(box(W - 0.09, H - 0.09, 0.006, { r: 0.002 }), 'wood', '@wood*0.7', { p: [0, 0, 0.022] }); tray(K, W - 0.07, 0.2, 0.46)
      for (const s of W > 1 ? [-0.45, 0.45] : [0]) knob(K, s, 0)
    })
    o.add(q.g); parts[id] = { ...q, g: o, travel: [0, 0, 0.34] }
  }
  return parts
}
/** What is kept in it when you move in. All of it can be picked up. */
export function closetThings(M) {
  const put = (id, name, p, draw, more) => { const g = kit(M, draw); g.position.set(...inRobe(...p)); g.userData.loose = { id, name, soft: true, up: 'cloth', down: 'cloth', ...more }; return g }
  const cloth = (id, name, p, c, [w, d, t], seed, more, mat = 'knit') => put(id, name, p, (K) => K.add(folded(w, d, t, seed, 3), mat, c), more)
  const roll = (K, c, stripe) => { // a pair rolled into itself: two turns of knitting with the cuff folded over
    for (const s of [-1, 1]) K.add(sheet(26, 16, (u, v) => { const a = u * PI * 2, q = v * 2 - 1, r = 0.028 * Math.pow(1 - q ** 4, 0.35) * (1 + 0.03 * Math.sin(a * 2 + s)); return V(q * 0.045 + s * 0.004, 0.028 + Math.sin(a) * r, s * 0.018 + Math.cos(a) * r) }, { lu: 0.17, lv: 0.09 }), 'knit', c)
    K.add(new THREE.TorusGeometry(0.0285, 0.0055, 8, 28), 'knit', stripe, { p: [0.018, 0.028, 0.018], r: [0, PI / 2, 0] })
  }
  const socks = [['#7c8a96', '#e9dfca'], ['#b8705a', '#e9dfca'], ['#6f8a72', '#d9c08a'], ['#e6dcc6', '#8a6a52'], ['#54484a', '#c98a6a'], ['#c9a86a', '#54616b']]
  const under = ['#ece4d4', '#d9c9c0', '#c3cdc6', '#ece4d4', '#b9b4bf', '#d8cfb8']
  return [
    ...socks.map(([c, s], i) => put(`socks-${i + 1}`, 'pair of socks', [0.33 + (i % 3) * 0.15, 0.7645, 0.42 - Math.floor(i / 3) * 0.16], (K) => roll(K, c, s), { drawer: 'robe-socks' })),
    ...under.map((c, i) => cloth(`under-${i + 1}`, 'folded underclothes', [0.31 + (i % 3) * 0.17, 0.4645, 0.42 - Math.floor(i / 3) * 0.17], c, [0.14, 0.14, 0.036], 160 + i, { drawer: 'robe-under' }, 'linen')),
    ...[['sheet', 'folded sheet', '#d8ccb4'], ['sheet-2', 'other sheet', '#c9bda6']].map(([id, name, c], i) => cloth(id, name, [-0.5 + i * 0.5, 0.178, 0.3], c, [0.34, 0.26, 0.075], 100 + i, { drawer: 'robe-drawer' })),
    cloth('blanket-1', 'blanket', [-0.56, 0.4355, 0.29], '#a9774e', [0.36, 0.3, 0.1], 142), cloth('blanket-2', 'spare blanket', [-0.1, 0.4355, 0.29], '#75846f', [0.34, 0.3, 0.1], 143),
    put('pillow-4', 'spare pillow', [-0.34, 1.978, 0.27], (K) => K.add(pillow(0.62, 0.4, 0.14, { seed: 91, wrinkle: 0.01 }), 'linen', '#d8ccb4'), { down: 'soft' }),
    cloth('towel-4', 'spare towel', [0.34, 1.0655, 0.3], '#a9bfae', [0.24, 0.3, 0.075], 101, {}, 'rug'), cloth('towel-5', 'spare towel', [0.62, 1.0655, 0.3], '#d9b7a4', [0.24, 0.3, 0.075], 103, {}, 'rug'),
  ]
}
