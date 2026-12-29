// The kitchen: a sink under the window, a stove, a fridge with a light in it, a small round table by the other window.
import * as THREE from 'three'
import { rng, box, cyl, lathe, round, tube, leaf } from './geo'
import { plantPot } from './set'
import { shellOf, floorPlane, casement, beams } from './shell'
import { tasty } from './materials'
import { kit, part, front, hinged, drawer, tray, carcass, jet, drain, tapHead, wallSwitch, hanging } from './fittings'
import { KITCHEN_TABLE, ROOMS, WINDOWS, COLD } from './plan'
import { gas, steam } from './fx'
import { rack, glassShelf, plate, soil, holds } from './dishes'
import { cleaningCupboard } from './cleaning'
import { pinned } from './cosy'

const PI = Math.PI, C = '@cabinet', OAK = '@wood', Y = 0.9, [, , W, D] = ROOMS.kitchen.size
export const SINK = { x: 1.45, z: 0.34 }, PREP = { cup: [2.18, Y, 0.4], extra: [1.95, Y, 0.4], kettle: [2.6, Y, 0.3] }, TIP = [-0.132, 0.15, 0], DINE = KITCHEN_TABLE
const top = (K, x0, x1, z0, z1) => K.add(box(x1 - x0, 0.036, z1 - z0, { r: 0.006 }), 'wood', OAK, { p: [(x0 + x1) / 2, Y - 0.018, (z0 + z1) / 2] })
// a cupboard under the worktop: the box is here, its door is a part (OPEN)
const base = (K, x0, x1) => {
  K.at({ p: [(x0 + x1) / 2, 0.09, 0] }, () => carcass(K, x1 - x0, Y - 0.127, 0.56, C, [0.36]))
  K.add(box(x1 - x0, 0.09, 0.02, { r: 0 }), 'painted', `${C}*0.6`, { p: [(x0 + x1) / 2, 0.045, 0.5] })
}
/** Doors under the worktops. wall: which run they are in; hinge: 1 on the left. */
export const OPEN = [['cup-left', 'n', 0.64, 1.13, -1, 'left cupboard'], ['cup-slim', 'n', 1.77, 1.95, 1, 'narrow cupboard'], ['cup-corner', 'w', -1.05, -0.62, 1, 'corner cupboard'], ['cup-bread', 'w', -2.07, -1.65, -1, 'bread cupboard']]
/** A plain wooden chair facing +z, origin on the floor under the seat. */
export function chair(K, col = '@wood*0.8') {
  for (const a of [-1, 1]) {
    K.add(cyl(0.017, 0.013, 0.45, 12), 'wood', col, { p: [a * 0.18, 0.225, 0.17], r: [-0.04, 0, a * 0.03] })
    K.add(tube([[a * 0.17, 0, -0.2], [a * 0.175, 0.45, -0.18], [a * 0.18, 0.88, -0.25]], 0.016, { seg: 18, rs: 10 }), 'wood', col)
    K.add(cyl(0.008, 0.008, 0.34, 8), 'wood', col, { p: [a * 0.177, 0.2, 0], r: [PI / 2, 0, 0] })
  }
  K.add(box(0.42, 0.03, 0.4, { r: 0.012 }), 'wood', col, { p: [0, 0.45, 0] })
  for (const [y, z] of [[0.84, -0.24], [0.64, -0.215]]) K.add(box(0.36, 0.07, 0.018, { r: 0.006 }), 'wood', col, { p: [0, y, z], r: [0.14, 0, 0] })
  K.add(box(0.37, 0.035, 0.36, { r: 0.016, seg: 3 }), 'linen', '#75846f', { p: [0, 0.482, 0.005] })
}

/** Kept apart from the room, so that it can be lifted off with the roof. */
export const rafters = (M) => kit(M, (K) => beams(K, [1.45, 2.62, 4.35], 0, 4.8, 2.72))
function room(K) {
  floorPlane(K, ROOMS.kitchen.size, 'slate', '@floor')
  shellOf(K, 'kitchen', { finish: 'oak', clad: { s: [], e: [] }, bcol: '#f0dcb8', bmat: 'pine' }) // the side you eat at
  casement(K, WINDOWS.kitchen, { sill: 0.2, mullions: 1 }); casement(K, WINDOWS.table, { sill: 0.2 })
  const w = WINDOWS.kitchen
  // splashback, stopping at the window
  K.add(box(w.x0 - 0.06, 0.4, 0.012, { r: 0 }), 'glaze', '#e6d9bd', { p: [(w.x0 - 0.06) / 2, Y + 0.2, 0.02] })
  K.add(box(0.72, 0.6, 0.012, { r: 0 }), 'glaze', '#e6d9bd', { p: [2.43, Y + 0.3, 0.02] }); K.add(box(1.24, 0.16, 0.012, { r: 0 }), 'glaze', '#e6d9bd', { p: [1.45, Y + 0.08, 0.02] })
}
/** A pot of basil for the window sill, its foot at the origin. */
export function basil(M) { return kit(M, (K) => { plantPot(K, [0, 0, 0], 0.045, 0.075, '#a8674a'); herbs(K, 0, 0, 0) }) }
function herbs(K, bx, y, bz) {
  const r = rng(44)
  for (let i = 0; i < 24; i++) {
    const a = r(6.28), h = r(0.06, 0.14), sp = r(0.01, 0.05), tip = [bx + Math.cos(a) * sp, y + 0.07 + h, bz + Math.sin(a) * sp]
    K.add(tube([[bx + Math.cos(a) * 0.012, y + 0.065, bz + Math.sin(a) * 0.012], [bx + Math.cos(a) * sp * 0.4, y + 0.065 + h * 0.5, bz + Math.sin(a) * sp * 0.4], tip], 0.0013, { seg: 5, rs: 4 }), 'leaf', '#5f7046')
    for (let k = 0; k < 5; k++) K.add(leaf(r(0.016, 0.028), 0.015, { nu: 2, nv: 4 }), 'leaf', new THREE.Color('#5f7f45').lerp(new THREE.Color('#8ea65f'), r()), { p: [tip[0], tip[1] - k * h * 0.14, tip[2]], r: [r(-0.6, 0.3), r(6.28), 0] })
  }
}
function worktops(K) {
  // under the window
  base(K, 0.64, 1.13); base(K, 1.77, 1.95)
  // the cupboard below the sink stops at the underside of the bowl, so the bowl is empty all the way down
  K.at({ p: [SINK.x, 0.09, 0] }, () => carcass(K, 0.64, 0.585, 0.56, C, [])); K.add(box(0.64, 0.09, 0.02, { r: 0 }), 'painted', `${C}*0.6`, { p: [SINK.x, 0.045, 0.5] })
  // what stands under it, and in every other cupboard, is in stores.js
  K.add(tube([[SINK.x, 0.69, 0.35], [SINK.x, 0.5, 0.35], [SINK.x, 0.42, 0.3], [SINK.x, 0.43, 0.22], [SINK.x, 0.52, 0.18], [SINK.x, 0.52, 0.07]], 0.02, { seg: 50, rs: 12 }), 'enamel', '#cfcabd')
  // the inside corner, where the two runs meet: a post between the doors, and the kick boards carried round
  K.add(box(0.085, Y - 0.13, 0.06, { r: 0.002, seg: 1, grain: 'y' }), 'painted', C, { p: [0.6, 0.092 + (Y - 0.13) / 2, 0.591] }); K.add(box(0.16, 0.09, 0.02, { r: 0 }), 'painted', `${C}*0.6`, { p: [0.57, 0.045, 0.5] }); K.add(box(0.02, 0.09, 0.14, { r: 0 }), 'painted', `${C}*0.6`, { p: [0.5, 0.045, 0.56] })
  top(K, 0, SINK.x - 0.32, 0, 0.62); top(K, SINK.x + 0.32, 2.77, 0, 0.62); K.add(box(0.64, 0.036, 0.09, { r: 0.004 }), 'wood', OAK, { p: [SINK.x, Y - 0.018, 0.045] })
  // the empty box under the preparing end; its drawer and doors move
  K.at({ p: [2.35, 0.09, 0] }, () => carcass(K, 0.8, Y - 0.127, 0.56, C, [0.24, 0.6])); K.add(box(0.8, 0.09, 0.02, { r: 0 }), 'painted', `${C}*0.6`, { p: [2.35, 0.045, 0.5] })
  // sink, one deep bowl of glazed clay
  const s = SINK.x, e = '#ddd8cc'
  K.add(box(0.64, 0.025, 0.52, { r: 0.006 }), 'enamel', e, { p: [s, 0.695, 0.35] })
  for (const a of [-1, 1]) {
    K.add(box(0.03, 0.215, 0.52, { r: 0.01, seg: 3 }), 'enamel', e, { p: [s + a * 0.305, 0.795, 0.35] })
    K.add(box(0.64, 0.215, 0.03, { r: 0.01, seg: 3 }), 'enamel', e, { p: [s, 0.795, 0.35 + a * 0.245] })
  }
  drain(K, [s, 0.709, 0.35], 0.034)
  K.add(tube([[s, Y, 0.05], [s, 1.12, 0.05], [s, 1.2, 0.1], [s, 1.215, 0.18], [s, 1.18, 0.26], [s, 1.13, 0.28]], 0.0115, { seg: 34, rs: 12 }), 'brass', '#a98652')
  rack(K); glassShelf(K)
  // cupboard on the wall over the preparing end; its doors move
  K.at({ p: [2.43, 1.52, 0] }, () => { carcass(K, 0.66, 0.74, 0.3, C, [0.25, 0.49]); K.add(box(0.7, 0.03, 0.33, { r: 0.006 }), 'painted', C, { p: [0, 0.752, 0.16] }) })
}
// the wall with the stove on it, drawn along its own x (room z is −x)
const west = (K, fn) => K.at({ p: [0, 0, 0], r: [0, PI / 2, 0] }, fn)
function stoveWall(K) {
  west(K, () => {
    base(K, -1.05, -0.62); base(K, -2.07, -1.65); top(K, -1.05, 0, 0, 0.62); top(K, -2.07, -1.65, 0, 0.62)
    K.add(box(2.06, 0.6, 0.012, { r: 0 }), 'glaze', '#e6d9bd', { p: [-1.04, Y + 0.3, 0.02] })
    // cooker: body, hob, rail; the oven door is a part
    K.at({ p: [-1.35, 0.09, 0] }, () => {
      carcass(K, 0.592, 0.66, 0.55, '#3b3733', [0.3], { mat: 'enamel' })
      for (let i = 0; i < 9; i++) K.add(cyl(0.003, 0.003, 0.5, 6), 'iron', '#8d8a84', { p: [-0.24 + i * 0.06, 0.312, 0.28], r: [PI / 2, 0, 0] })
    })
    K.add(box(0.592, 0.09, 0.02, { r: 0 }), 'iron', '#25211f', { p: [-1.35, 0.045, 0.5] })
    K.add(box(0.592, 0.14, 0.58, { r: 0.006 }), 'enamel', '#e8dec6', { p: [-1.35, 0.82, 0.3] }); K.add(box(0.592, 0.014, 0.6, { r: 0.005 }), 'enamel', '#2b2825', { p: [-1.35, 0.897, 0.3] })
    // hood
    K.add(box(0.62, 0.06, 0.46, { r: 0.008 }), 'painted', '#e8dec6', { p: [-1.35, 1.64, 0.23] }); K.add(box(0.5, 1.08, 0.3, { r: 0.008 }), 'plaster', '@wall', { p: [-1.35, 2.19, 0.15] })
    // shelf in the corner with jars and hanging mugs
    K.add(box(0.76, 0.026, 0.19, { r: 0.004 }), 'wood', '@wood*0.74', { p: [-0.56, 1.55, 0.1] })
    for (const x of [-0.86, -0.26]) K.add(tube([[x, 1.42, 0.03], [x, 1.45, 0.05], [x, 1.52, 0.12], [x, 1.536, 0.17]], 0.005, { seg: 18, rs: 6 }), 'iron', '#4a4540')
    ;['#8f9a88', '#c8bca6', '#a9786a'].forEach((c, i) => {
      const x = -0.76 + i * 0.18
      K.add(tube([[x, 1.538, 0.13], [x, 1.52, 0.13], [x, 1.51, 0.142], [x, 1.52, 0.152]], 0.0022, { seg: 14, rs: 6 }), 'brass', '#8f7448')
    })
    // the fridge and the freezer, side by side
    for (const { z, w, y } of Object.values(COLD)) K.at({ p: [-z, 0, 0] }, () => {
      K.add(box(w - 0.02, 0.06, 0.56, { r: 0 }), 'iron', '#25211f', { p: [0, 0.03, 0.29] })
      K.at({ p: [0, 0.06, 0] }, () => carcass(K, w, 1.73, 0.58, '#ece4d0', [], { mat: 'enamel', t: 0.03 }))
      for (const q of y.slice(1)) K.add(box(w - 0.062, 0.008, 0.48, { r: 0 }), 'glass', '#fff', { p: [0, q - 0.004, 0.28] })
    })
    // a rail along each shelf
    for (const { z, w, y } of Object.values(COLD)) for (const q of y.slice(1)) K.add(box(w - 0.062, 0.012, 0.006, { r: 0.002 }), 'enamel', '#eceae0', { p: [-z, q + 0.001, 0.521] })
  })
}
function table(K) {
  const { x, z, y } = DINE
  K.add(round([[0, 0], [0.45, 0], [0.462, 0.008], [0.462, 0.022], [0.45, 0.03], [0, 0.03]], 64), 'wood', OAK, { p: [x, y - 0.03, z] })
  K.add(lathe([[0, 0], [0.05, 0], [0.036, 0.1], [0.045, 0.3], [0.03, 0.45], [0.055, 0.6], [0.06, 0.63], [0, 0.63]], { smooth: 40, seg: 28 }), 'wood', OAK, { p: [x, 0.085, z] })
  for (let i = 0; i < 4; i++) {
    const a = i * 1.571 + 0.78
    K.add(tube([[x, 0.13, z], [x + Math.cos(a) * 0.17, 0.1, z + Math.sin(a) * 0.17], [x + Math.cos(a) * 0.32, 0.02, z + Math.sin(a) * 0.32]], 0.022, { seg: 14, rs: 10, taper: (t) => 1.1 - t * 0.35 }), 'wood', OAK)
  }
}
/** A vase of flowers for the table, its foot at the origin. */
export const posy = (M) => kit(M, (K) => {
  const x = 0.05, y = 0, z = 0.01
  K.add(lathe([[0, 0], [0.03, 0], [0.04, 0.03], [0.036, 0.08], [0.018, 0.12], [0.022, 0.135], [0.019, 0.135], [0.014, 0.12], [0, 0.11]], { smooth: 40, seg: 32, wobble: 0.02 }), 'ceramic', '#8f9a88', { p: [x - 0.05, y, z - 0.01] })
  const r = rng(21)
  for (let i = 0; i < 9; i++) {
    const a = r(6.28), h = r(0.12, 0.2), q = r(0.02, 0.07), t = [x - 0.05 + Math.cos(a) * q, y + 0.13 + h, z - 0.01 + Math.sin(a) * q]
    K.add(tube([[x - 0.05, y + 0.12, z - 0.01], [x - 0.05 + Math.cos(a) * q * 0.4, y + 0.13 + h * 0.5, z - 0.01 + Math.sin(a) * q * 0.4], t], 0.0014, { seg: 8, rs: 5 }), 'leaf', '#5f7a41')
    for (let k = 0; k < 9; k++) K.at({ p: t, r: [r(-0.4, 0.4), 0, r(-0.4, 0.4)] }, () => K.add(leaf(0.021, 0.009, { nu: 2, nv: 4, droop: 0.2, cup: 0.3 }), 'leaf', ['#e9e2d2', '#c9b9d6', '#e9e2d2'][i % 3], { r: [-0.3, k * 0.698, 0] }))
    K.add(new THREE.SphereGeometry(0.005, 8, 6), 'soil', '#c79a2a', { p: t })
  }
})
function dresser(K) {
  K.at({ p: [0.7, 0, D], r: [0, PI, 0] }, () => {
    K.at({ p: [0, 0.06, 0] }, () => carcass(K, 0.88, 0.8, 0.4, C, [0.4])); K.add(box(0.92, 0.03, 0.44, { r: 0.006 }), 'wood', OAK, { p: [0, 0.875, 0.21] })
    K.at({ p: [0, 0.89, 0] }, () => carcass(K, 0.88, 1.08, 0.24, C, [0.36, 0.7])); K.add(box(0.94, 0.035, 0.28, { r: 0.008 }), 'painted', C, { p: [0, 1.985, 0.13] })
  })
}
export const jobs = [[room], [worktops], [stoveWall], [table, 'dine'], [dresser], [cleaningCupboard]]

const glassy = (w, h, c = '#1a1714', o = 0.72) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ color: c, roughness: 0.06, transparent: true, opacity: o, envMapIntensity: 1.4 }))
const glow = (w, h, c, k = 3) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(...c).multiplyScalar(k), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }))
  return m
}

/** The rings of the hob, drawn along the wall: name, where, how big the flame is. In step with their knobs. */
export const HOB = [['front left', -1.49, 0.42, 0.046], ['back left', -1.49, 0.17, 0.062], ['back right', -1.21, 0.17, 0.05], ['front right', -1.21, 0.42, 0.058]]
/** A pot with its lid on. It steams once it has stood on a lit ring for a while. */
export function pot(M) {
  const g = kit(M, (K) => {
    const c = '#8d5f4e'
    K.add(lathe([[0, 0], [0.1, 0], [0.108, 0.01], [0.112, 0.12], [0.116, 0.125], [0.109, 0.126], [0.104, 0.012], [0, 0.01]], { seg: 44 }), 'enamel', c)
    for (const s of [-1, 1]) K.add(new THREE.TorusGeometry(0.022, 0.006, 8, 20, PI), 'enamel', c, { p: [s * 0.112, 0.094, 0], r: [PI / 2, 0, (-s * PI) / 2] })
  })
  const lid = kit(M, (K) => {
    K.add(lathe([[0, 0.034], [0.03, 0.03], [0.11, 0.004], [0.115, 0], [0, 0]].reverse(), { seg: 44 }), 'enamel', '#8d5f4e')
    K.add(new THREE.SphereGeometry(0.014, 16, 12), 'wood', '#3b271a', { p: [0, 0.044, 0] })
  })
  const o = new THREE.Group(), s = steam(0.2, 0.34, 0); s.position.y = 0.134; s.visible = false; o.add(g, lid, s); soil(o, 0.09, 0.0125); holds(o, [0.013, 0.1, 0.1025, 0.107])
  o.userData.lid = (k) => { lid.position.set(-0.115 * k, 0.126 + 0.03 * k, 0); lid.rotation.z = 0.62 * k } // pushed back, resting on the far rim
  o.userData.lid(0); o.position.set(0.17, 0.9365, 1.49); o.rotation.y = PI / 2
  o.userData.warm = (v) => { s.visible = v > 0.02; s.userData.u.uA.value = v * 0.5 }; o.userData.loose = { id: 'pot', name: 'pot', dish: 'pot', level: true, stove: true, wash: true }
  return o
}
export function kitchenParts(M, mwave) {
  const P = {}, w = new THREE.Group(); w.rotation.y = PI / 2
  const onWest = (o) => { const g = new THREE.Group(); g.rotation.y = PI / 2; g.add(o); return g }
  // cutlery drawer and the cupboard under it
  P.cutlery = drawer(M, [2.35, 0.765, 0.566], 0.32, (K) => {
    front(K, 0.8, 0.17, C, { x: -0.4, y: -0.085, z: 0.02, pull: true }); tray(K, 0.72, 0.1, 0.42)
    for (let q = 0; q < 3; q++) {
      K.add(box(0.006, 0.05, 0.4, { r: 0 }), 'wood', '@wood*0.9', { p: [-0.18 + q * 0.18, -0.03, -0.21] })
      for (let i = 0; i < 5; i++) K.at({ p: [-0.32 + q * 0.18 + i * 0.022, -0.038 + (i % 2) * 0.004, -0.2] }, () => {
        K.add(box(0.008, 0.003, 0.17, { r: 0.001 }), 'iron', '#b5b1a8', { p: [0, 0, 0.02] })
        K.add(q === 1 ? box(0.016, 0.002, 0.07, { r: 0 }) : new THREE.SphereGeometry(0.014, 12, 8), 'iron', '#b5b1a8', { p: [0, 0, -0.08], s: q === 1 ? 1 : [0.8, 0.2, 1.4] })
      })
    }
    K.add(cyl(0.012, 0.012, 0.3, 12), 'wood', '#c9a274', { p: [0.29, -0.03, -0.22], r: [PI / 2, 0, 0] })
  }, { on: 'cutlery', off: 'drawer-shut' })
  const pair = (id, at, wd, h, d, col, extra = {}) => {
    const g = new THREE.Group(); g.position.set(...at); if (extra.ry) g.rotation.y = extra.ry
    const L = hinged(M, [-wd / 2, 0, d], 1, wd / 2, 1.7, (K) => front(K, wd / 2, h, col, { z: 0.02, knob: [wd / 2 - 0.04, extra.low ? h - 0.1 : 0.12] })), R = hinged(M, [wd / 2, 0, d], -1, wd / 2, 1.7, (K) => front(K, wd / 2, h, col, { z: 0.02, knob: [0.04, extra.low ? h - 0.1 : 0.12] }))
    g.add(L.g, R.g); P[id] = part(g, (k) => { L.set(Math.min(1, k * 1.2)); R.set(Math.max(0, k * 1.2 - 0.2)) }, { sec: 0.9, on: 'cupboard', off: 'cupboard-shut' })
  }
  pair('cupboard-low', [2.35, 0.092, 0], 0.8, 0.575, 0.56, C, { low: true })
  pair('cupboard', [2.43, 1.522, 0], 0.66, 0.736, 0.3, C)
  pair('pantry', [0.7, 0.062, D], 0.88, 0.79, 0.4, C, { low: true, ry: PI })
  // oven: the door comes down
  const ov = new THREE.Group()
  ov.add(kit(M, (K) => {
    K.add(box(0.58, 0.05, 0.03, { r: 0.004 }), 'enamel', '#e8dec6', { p: [0, 0.025, 0] })
    K.add(box(0.58, 0.14, 0.03, { r: 0.004 }), 'enamel', '#e8dec6', { p: [0, 0.57, 0] })
    for (const s of [-1, 1]) K.add(box(0.07, 0.62, 0.03, { r: 0.004 }), 'enamel', '#e8dec6', { p: [s * 0.255, 0.32, 0] })
    K.add(tube([[-0.22, 0.575, 0.05], [0, 0.575, 0.055], [0.22, 0.575, 0.05]], 0.009, { seg: 14, rs: 10 }), 'brass', '#a98652')
    for (const s of [-1, 1]) K.add(cyl(0.007, 0.007, 0.05, 10), 'brass', '#a98652', { p: [s * 0.2, 0.575, 0.03], r: [PI / 2, 0, 0] })
    K.add(hanging(0.2, 0.34, 5, 13, 0.006), 'linen', '#c97a58', { p: [0.08, 0.585, 0.066] })
  }))
  { const p = glassy(0.45, 0.46); p.position.set(0, 0.27, 0.004); ov.add(p) }
  ov.position.set(-1.35, 0.1, 0.565); P.oven = part(onWest(ov), (k) => (ov.rotation.x = 1.45 * k), { sec: 0.8, on: 'oven', off: 'oven-shut' })
  // a ring of small blue flames, and the knob that turns with it
  // four rings, each with its own knob, front left to front right; the fifth knob is the oven's
  const dial = (i) => {
    const g = new THREE.Group()
    g.add(kit(M, (K) => { K.add(cyl(0.022, 0.024, 0.02, 24), 'enamel', '#d5d2c6', { r: [PI / 2, 0, 0] }); K.add(box(0.004, 0.018, 0.004, { r: 0 }), 'enamel', '#3b3733', { p: [0, 0.008, 0.011] }) }))
    g.position.set(-1.54 + i * 0.095, 0.825, 0.6)
    return g
  }
  HOB.forEach(([, x, z, r], i) => {
    const g = new THREE.Group(), knob = dial(i), fire = gas(r, r > 0.05 ? 30 : 26, 0.035); fire.position.set(x, 0.914, z)
    g.add(kit(M, (K) => {
      K.add(cyl(r * 0.72, r * 0.78, 0.012, 28), 'iron', '#1f1d1b', { p: [x, 0.909, z] })
      K.add(cyl(r * 0.5, r * 0.56, 0.006, 28), 'brass', '#6f5a36', { p: [x, 0.917, z] })
      for (const q of [0, 1]) K.add(box(0.2, 0.01, 0.009, { r: 0.002 }), 'iron', '#25211f', { p: [x, 0.931, z], r: [0, q * (PI / 2), 0] })
      for (const e of [[1, 0], [-1, 0], [0, 1], [0, -1]]) K.add(box(0.009, 0.03, 0.009, { r: 0.001 }), 'iron', '#25211f', { p: [x + e[0] * 0.095, 0.917, z + e[1] * 0.095] })
    }), knob, fire)
    P[`hob-${i}`] = part(onWest(g), (k) => { knob.rotation.z = -1.5 * k; fire.userData.set(Math.max(0, k - 0.4) / 0.6) }, { sec: 0.55, on: 'hob', off: 'switch', loop: 'gas', limit: 240, live: false })
  })
  {
    const g = new THREE.Group(), knob = dial(4), heat = glow(0.5, 0.56, [1, 0.34, 0.08], 0.55), bar = glow(0.44, 0.012, [1, 0.3, 0.06], 3)
    heat.position.set(-1.35, 0.42, 0.062)
    bar.position.set(-1.35, 0.7, 0.3)
    bar.rotation.x = PI / 2
    bar.material.side = THREE.DoubleSide
    g.add(knob, heat, bar)
    P['oven-heat'] = part(onWest(g), (k) => {
      knob.rotation.z = -1.5 * k
      heat.material.opacity = bar.material.opacity = k
      heat.visible = bar.visible = k > 0.01
    }, { sec: 0.9, on: 'switch', off: 'switch', limit: 600, live: false })
  }
  // the hood: a strip of light and a fan
  {
    const g = new THREE.Group(), lit = glow(0.44, 0.1, [1, 0.9, 0.72], 2.2)
    lit.rotation.x = PI / 2
    lit.position.set(-1.35, 1.608, 0.28)
    const press = kit(M, (K) => K.add(box(0.05, 0.016, 0.008, { r: 0.003 }), 'enamel', '#e4dccb'))
    press.position.set(-1.16, 1.64, 0.462)
    g.add(lit, press, kit(M, (K) => K.add(box(0.46, 0.006, 0.12, { r: 0.002 }), 'enamel', '#cfc9bb', { p: [-1.35, 1.611, 0.28] })))
    P.hood = part(onWest(g), (k) => {
      press.position.z = 0.462 - k * 0.003
      lit.material.opacity = k * 0.7
      lit.visible = k > 0.01
    }, { sec: 0.25, on: 'switch', off: 'switch', loop: 'fan', live: false })
  }
  // doors under the worktops
  for (const [id, wall, x0, x1, hinge] of OPEN) {
    const wd = x1 - x0, h = hinged(M, [hinge > 0 ? x0 : x1, 0.095, 0.562], hinge, wd, 1.6, (K) => front(K, wd, Y - 0.14, C, { z: 0.02, knob: [hinge > 0 ? wd - Math.min(0.05, wd / 3) : Math.min(0.05, wd / 3), 0.64] }))
    P[id] = wall === 'w' ? { ...h, g: onWest(h.g) } : h
  }
  pair('cup-sink', [SINK.x, 0.095, 0], 0.64, 0.575, 0.562, C, { low: true })
  // fridge and freezer doors
  for (const [id, dir, tint] of [['fridge', -1, [1, 0.93, 0.8]], ['freezer', 1, [0.8, 0.92, 1]]]) {
    const { z, w } = COLD[id], W = w - 0.006, h = 1.72, k0 = dir > 0 ? W - 0.05 : 0.05, D = hinged(M, [-z - (dir * w) / 2, 0.065, 0.585], dir, W, 1.65, (K) => {
      K.add(box(W, h, 0.05, { r: 0.014, seg: 3 }), 'enamel', '#ece4d0', { p: [W / 2, h / 2, 0.026] }); K.add(box(W - 0.07, h - 0.08, 0.006, { r: 0.002 }), 'enamel', '#e4e0d4', { p: [W / 2, h / 2, -0.001] }); K.at({ p: [0, 0, 0.051] }, () => pinned(K, id, W))
      K.add(tube([[k0, 0.66, 0.05], [k0, 0.69, 0.085], [k0, 1.21, 0.085], [k0, 1.24, 0.05]], 0.009, { seg: 24, rs: 10 }), 'brass', '#a98652')
    }), inside = glow(w - 0.1, 1.62, tint, 0.5), g = new THREE.Group(); inside.position.set(-z, 0.93, 0.064); g.add(D.g, inside)
    P[id] = part(onWest(g), (k) => { D.set(k); inside.material.opacity = Math.min(1, k * 5); inside.visible = k > 0.01 }, { sec: 0.8, on: 'fridge', off: 'fridge-shut' })
  }
  // microwave: door, plate that turns, light
  const mw = new THREE.Group(); mw.position.set(0.33, Y, 0.33); mw.rotation.y = PI / 4
  mw.add(mwave.shell, kit(M, (K) => {
    const g = '#c9c4b6'
    K.add(box(0.35, 0.21, 0.006, { r: 0 }), 'enamel', g, { p: [-0.05, 0.125, -0.15] }); for (const y of [0.022, 0.228]) K.add(box(0.35, 0.006, 0.3, { r: 0 }), 'enamel', g, { p: [-0.05, y, 0] })
    for (const x of [-0.226, 0.128]) K.add(box(0.006, 0.212, 0.3, { r: 0 }), 'enamel', g, { p: [x, 0.125, 0] })
  }))
  const md = hinged(M, [-0.235, 0, 0.152], 1, 0.36, 1.7, () => {}); mwave.door.position.set(0.235, 0, -0.152); md.g.add(mwave.door)
  const turn = new THREE.Group()
  turn.add(kit(M, (K) => K.add(cyl(0.115, 0.11, 0.006, 40), 'glass', '#fff', {})))
  turn.position.set(-0.05, 0.03, 0.0)
  const ml = glow(0.33, 0.196, [1, 0.8, 0.5], 0.5)
  ml.position.set(-0.05, 0.125, -0.14)
  mw.add(md.g, turn, ml)
  tasty(mw, false); P.microwave = part(mw, (k) => md.set(k), { sec: 0.6, on: 'fridge', off: 'oven-shut' })
  P.microwave.turn = turn
  P.microwave.light = (k) => { ml.material.opacity = k; ml.visible = k > 0 }
  P.microwave.light(0)
  // toaster
  const body = kit(M, (K) => {
    K.add(box(0.27, 0.155, 0.15, { r: 0.036, seg: 6 }), 'enamel', '#dcdccb', { p: [-1.87, Y + 0.1, 0.25] }); K.add(box(0.262, 0.03, 0.142, { r: 0.008 }), 'enamel', '#4a4c44', { p: [-1.87, Y + 0.016, 0.25] })
    K.add(box(0.215, 0.006, 0.1, { r: 0.002 }), 'enamel', '#a9ab9c', { p: [-1.87, Y + 0.177, 0.25] }); for (const s of [-1, 1]) K.add(box(0.185, 0.004, 0.026, { r: 0 }), 'iron', '#141211', { p: [-1.87, Y + 0.1795, 0.25 + s * 0.027] })
    K.add(box(0.004, 0.1, 0.01, { r: 0 }), 'iron', '#25221f', { p: [-1.734, Y + 0.1, 0.25] }); K.add(new THREE.CylinderGeometry(0.009, 0.009, 0.006, 16).rotateZ(PI / 2), 'enamel', '#4a4c44', { p: [-1.733, Y + 0.045, 0.285] })
  })
  const lever = new THREE.Group()
  lever.add(kit(M, (K) => K.add(box(0.03, 0.014, 0.03, { r: 0.004 }), 'enamel', '#c04a3c')))
  const slices = kit(M, (K) => { for (const s of [-1, 1]) K.add(box(0.1, 0.1, 0.012, { r: 0.004 }), 'cork', '#c9975a', { p: [0, 0, s * 0.028] }) })
  const th = glow(0.186, 0.022, [1, 0.26, 0.05], 0.9)
  th.rotation.x = -PI / 2
  th.geometry.translate(0, 0.028, 0)
  { const o = new THREE.Mesh(th.geometry, th.material); o.position.y = -0.056; th.add(o) } // one line of heat in each slot
  const tg = new THREE.Group(); tg.add(tasty(body, false), tasty(lever, false), tasty(slices), th); th.position.set(-1.87, Y + 0.181, 0.25); slices.visible = false
  P.toaster = part(onWest(tg), (k) => {
    lever.position.set(-1.87 + 0.142, Y + 0.14 - k * 0.075, 0.25)
    slices.position.set(-1.87, Y + 0.175 - k * 0.055, 0.25)
    th.material.opacity = k * 0.8
    th.visible = k > 0.5
  }, { sec: 0.25, on: 'lever', off: 'pop', live: false })
  P.toaster.slices = slices
  // tap over the sink
  const j = jet([SINK.x, 1.118, 0.28], 0.41), head = tapHead(M, [SINK.x + 0.1, Y, 0.05]), t2 = tapHead(M, [SINK.x - 0.1, Y, 0.05]), tap = new THREE.Group(); tap.add(j, head.g, t2.g)
  P['kitchen-tap'] = part(tap, (k) => { head.set(k); j.userData.run(k) }, { sec: 0.35, on: 'tap', off: 'tap', loop: 'water', limit: 25, live: false }); P['kitchen-tap'].jet = j
  P['kitchen-light'] = wallSwitch(M, [ROOMS.kitchen.size[2] - 0.003, 1.16, 3.04], -PI / 2)
  // kettle switch with its small light
  const rk = new THREE.Group(), dot = new THREE.Mesh(new THREE.CircleGeometry(0.0045, 16), new THREE.MeshBasicMaterial({ color: '#2a1410' }))
  rk.add(kit(M, (K) => K.add(box(0.026, 0.01, 0.014, { r: 0.003 }), 'enamel', '#d5d2c6')))
  rk.position.set(0, 0.012, 0.107)
  dot.position.set(0.026, 0, 0.004)
  rk.add(dot)
  P['kettle-switch'] = part(rk, (k) => { rk.rotation.x = 0.35 - 0.7 * k; dot.material.color.setRGB(0.16 + k * 2.4, 0.07 + k * 0.3, 0.05) }, { sec: 0.12, on: 'switch', off: 'switch', live: false })
  // a chair on each side of the table; the one you sit on slides back from it
  for (const [id, s] of [['chair', 1], ['chair2', -1]]) {
    const ch = new THREE.Group(); ch.add(kit(M, (K) => chair(K))); ch.rotation.y = s > 0 ? PI : 0
    P[id] = part(ch, (k) => ch.position.set(DINE.x, 0, DINE.z + s * (DINE.seat - DINE.z + k * 0.2)), { sec: 0.7, on: 'chair', off: 'chair' })
  }
  return P
}
/** Clear glass for the window over the sink; the garden beyond it is the real one. */
export function pane(w = WINDOWS.kitchen) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w.x1 - w.x0 - 0.08, w.y1 - w.y0 - 0.08), new THREE.MeshStandardMaterial({ color: '#dfe8e6', roughness: 0.05, transparent: true, opacity: 0.07, envMapIntensity: 1.2, depthWrite: false }))
  m.position.set((w.x0 + w.x1) / 2, (w.y0 + w.y1) / 2, -0.115)
  return m
}
