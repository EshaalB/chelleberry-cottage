// The kitchen. Along the window wall: pans, food, sink, dishes. Along the next: spices over the corner, the cooker, the fridge, the water.
// Behind you as you cook: the dresser, the fruit, and a table with room to walk round it.
import * as THREE from 'three'
import { V, rng, box, cyl, lathe, tube, leaf, sheet, upright } from './geo'
import { plantPot } from './set'
import { shellOf, floorPlane, casement, beams } from './shell'
import { tasty } from './materials'
import { kit, part, front, hinged, drawer, tray, carcass, jet, drain, mixer, wallSwitch } from './fittings'
import { KITCHEN_TABLE, ROOMS, WINDOWS, COLD, HOB, HOTPOT, ALONG } from './plan'
import { gas, steam, canvasTex } from './fx'
import { binPart } from './cleaning'
import { rack, glassShelf, soil, holds } from './dishes'

const PI = Math.PI, C = '@cabinet', OAK = '@wood', Y = 0.9, [, , W, D] = ROOMS.kitchen.size
export const SINK = { x: 1.45 + ALONG, z: 0.34 }, PREP = { cup: [3.42, Y, 0.4], extra: [3.19, Y, 0.4], kettle: [3.84, Y, 0.3] }, TIP = [-0.132, 0.15, 0], DINE = KITCHEN_TABLE
const STONE = ['polished', '#cdc2af'], PINE = '#efd3a4' // the worktops, the dresser
const top = (K, x0, x1, z0, z1) => K.add(box(x1 - x0, 0.036, z1 - z0, { r: 0.006 }), ...STONE, { p: [(x0 + x1) / 2, Y - 0.018, (z0 + z1) / 2] })
// a cupboard under the worktop: the box is here, its door is a part (OPEN)
const base = (K, x0, x1) => {
  K.at({ p: [(x0 + x1) / 2, 0.09, 0] }, () => carcass(K, x1 - x0, Y - 0.127, 0.56, C, [0.36]))
  K.add(box(x1 - x0, 0.09, 0.02, { r: 0 }), 'painted', `${C}*0.6`, { p: [(x0 + x1) / 2, 0.045, 0.5] })
}
/** Doors under the worktops by the cooker, one each, and the pairs along the window wall. Then where the rest stands. */
const OPEN = [['cup-corner', -1.05, -0.62, 1], ['cup-bread', -2.07, -1.65, -1]], PAIRS = [['cup-left', 0.64, 1.42], ['cup-slim', 1.42, 2.19]]
/** How high the racks on the fridge door are, and the middle of its drawers along the wall. CHILL: the middle of the cold water's panel. */
export const RACKS = [0.3, 0.58, 0.86, 1.14, 1.42], CRISP = 2.42, CHILL = 1.2
const DISHES = 3.59, SINK_W = 1, SPICES = { z: 0.57, y: 1.5, w: 0.74, h: 0.7, d: 0.26 }, DRESSER = 0.95, STAND = 2.05
/** A plain wooden chair facing +z, origin on the floor under the seat. */
export function chair(K, col = '@wood*0.8') {
  for (const a of [-1, 1]) {
    K.add(cyl(0.017, 0.013, 0.45, 12), 'wood', col, { p: [a * 0.18, 0.225, 0.17], r: [-0.04, 0, a * 0.03] })
    K.add(tube([[a * 0.17, 0, -0.2], [a * 0.175, 0.45, -0.18], [a * 0.18, 0.88, -0.25]], 0.016, { seg: 18, rs: 10 }), 'wood', col)
    K.add(cyl(0.008, 0.008, 0.34, 8), 'wood', col, { p: [a * 0.177, 0.2, 0], r: [PI / 2, 0, 0] })
  }
  K.add(box(0.42, 0.03, 0.4, { r: 0.012 }), 'wicker', '#d9b980', { p: [0, 0.45, 0] })
  for (const [y, z] of [[0.84, -0.24], [0.64, -0.215]]) K.add(box(0.36, 0.07, 0.018, { r: 0.006 }), 'wood', col, { p: [0, y, z], r: [0.14, 0, 0] })
  K.add(box(0.37, 0.035, 0.36, { r: 0.016, seg: 3 }), 'linen', '#75846f', { p: [0, 0.482, 0.005] })
}

/** Kept apart from the room, so that it can be lifted off with the roof. */
export const rafters = (M) => kit(M, (K) => beams(K, [1.2, 2.8, 4.4], 0, D, 2.72))
function room(K) {
  floorPlane(K, ROOMS.kitchen.size, 'slate', '@floor')
  shellOf(K, 'kitchen', { finish: 'oak', clad: { s: [], e: [], n: [[0, 4.03]] }, bcol: '#f0dcb8', bmat: 'pine' }) // the side you eat at
  casement(K, WINDOWS.kitchen, { sill: 0.2, mullions: 1 })
  const w = WINDOWS.kitchen
  // splashback, stopping at the window
  K.add(box(w.x0 - 0.06, 0.4, 0.012, { r: 0 }), 'tile', '#e9e2d0', { p: [(w.x0 - 0.06) / 2, Y + 0.2, 0.02] })
  K.add(box(0.72, 0.6, 0.012, { r: 0 }), 'tile', '#e9e2d0', { p: [3.67, Y + 0.3, 0.02] }); K.add(box(1.24, 0.16, 0.012, { r: 0 }), 'tile', '#e9e2d0', { p: [SINK.x, Y + 0.08, 0.02] })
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
  for (const [, a, b] of PAIRS) base(K, a, b)
  // the cupboard below the sink stops at the underside of the bowl, so the bowl is empty all the way down
  K.at({ p: [SINK.x, 0.09, 0] }, () => carcass(K, SINK_W, 0.585, 0.56, C, [])); K.add(box(SINK_W, 0.09, 0.02, { r: 0 }), 'painted', `${C}*0.6`, { p: [SINK.x, 0.045, 0.5] })
  for (const s of [-1, 1]) K.add(box(0.18, 0.19, 0.02, { r: 0.001 }), 'painted', C, { p: [SINK.x + s * 0.41, 0.77, 0.572] }) // the cupboard is wider than the bowl: this fills in beside it
  // what stands under it, and in every other cupboard, is in stores.js
  K.add(tube([[SINK.x, 0.69, 0.35], [SINK.x, 0.5, 0.35], [SINK.x, 0.42, 0.3], [SINK.x, 0.43, 0.22], [SINK.x, 0.52, 0.18], [SINK.x, 0.52, 0.07]], 0.02, { seg: 50, rs: 12 }), 'enamel', '#cfcabd')
  // the inside corner, where the two runs meet: a post between the doors, and the kick boards carried round
  K.add(box(0.085, Y - 0.13, 0.06, { r: 0.002, seg: 1, grain: 'y' }), 'painted', C, { p: [0.6, 0.092 + (Y - 0.13) / 2, 0.591] }); K.add(box(0.16, 0.09, 0.02, { r: 0 }), 'painted', `${C}*0.6`, { p: [0.57, 0.045, 0.5] }); K.add(box(0.02, 0.09, 0.14, { r: 0 }), 'painted', `${C}*0.6`, { p: [0.5, 0.045, 0.56] })
  top(K, 0, SINK.x - 0.32, 0, 0.62); top(K, SINK.x + 0.32, 4.01, 0, 0.62); K.add(box(0.64, 0.036, 0.09, { r: 0.004 }), ...STONE, { p: [SINK.x, Y - 0.018, 0.045] })
  // the empty box under the preparing end; its drawer and doors move
  K.at({ p: [DISHES, 0.09, 0] }, () => carcass(K, 0.8, Y - 0.127, 0.56, C, [0.24, 0.6])); K.add(box(0.8, 0.09, 0.02, { r: 0 }), 'painted', `${C}*0.6`, { p: [DISHES, 0.045, 0.5] })
  // sink, one deep bowl of glazed clay
  const s = SINK.x, e = '#ddd8cc'
  K.add(box(0.64, 0.025, 0.52, { r: 0.006 }), 'enamel', e, { p: [s, 0.695, 0.35] })
  for (const a of [-1, 1]) {
    K.add(box(0.03, 0.215, 0.52, { r: 0.01, seg: 3 }), 'enamel', e, { p: [s + a * 0.305, 0.795, 0.35] })
    K.add(box(0.64, 0.215, 0.03, { r: 0.01, seg: 3 }), 'enamel', e, { p: [s, 0.795, 0.35 + a * 0.245] })
  }
  drain(K, [s, 0.709, 0.35], 0.034)
  rack(K); glassShelf(K)
  // cupboard on the wall over the preparing end; its doors move
  K.at({ p: [3.67, 1.52, 0] }, () => { carcass(K, 0.66, 0.74, 0.3, C, [0.25, 0.49]); K.add(box(0.7, 0.03, 0.33, { r: 0.006 }), 'painted', C, { p: [0, 0.752, 0.16] }) })
}
// the wall with the stove on it, drawn along its own x (room z is −x)
const west = (K, fn) => K.at({ p: [0, 0, 0], r: [0, PI / 2, 0] }, fn)
function stoveWall(K) {
  west(K, () => {
    base(K, -1.05, -0.62); base(K, -2.07, -1.65); top(K, -1.05, 0, 0, 0.62); top(K, -2.07, -1.65, 0, 0.62)
    K.add(box(2.06, 0.6, 0.012, { r: 0 }), 'tile', '#e9e2d0', { p: [-1.04, Y + 0.3, 0.02] })
    // the spice cabinet, an arm's length from the pots; its doors move
    K.at({ p: [-SPICES.z, SPICES.y, 0] }, () => { const { w, h, d } = SPICES; carcass(K, w, h, d, C, [0.23, 0.45]); K.add(box(w + 0.03, 0.026, d + 0.03, { r: 0.006 }), 'painted', C, { p: [0, h + 0.012, d / 2 + 0.012] }) })
    // cooker: body, hob, rail; the oven door is a part
    K.at({ p: [-1.35, 0.09, 0] }, () => {
      carcass(K, 0.592, 0.66, 0.55, '#3b3733', [0.3], { mat: 'enamel' })
      for (let i = 0; i < 9; i++) K.add(cyl(0.003, 0.003, 0.5, 6), 'iron', '#8d8a84', { p: [-0.24 + i * 0.06, 0.312, 0.28], r: [PI / 2, 0, 0] })
    })
    K.add(box(0.592, 0.09, 0.02, { r: 0 }), 'iron', '#25211f', { p: [-1.35, 0.045, 0.5] })
    K.add(box(0.592, 0.14, 0.58, { r: 0.006 }), 'enamel', '#e8dec6', { p: [-1.35, 0.82, 0.3] }); K.add(box(0.592, 0.014, 0.6, { r: 0.005 }), 'enamel', '#2b2825', { p: [-1.35, 0.897, 0.3] })
    // hood
    K.add(box(0.62, 0.06, 0.46, { r: 0.008 }), 'painted', '#e8dec6', { p: [-1.35, 1.64, 0.23] }).add(box(0.632, 0.022, 0.472, { r: 0.004 }), 'brass', '#c98458', { p: [-1.35, 1.675, 0.23] }); K.add(box(0.5, 1.08, 0.3, { r: 0.008 }), 'plaster', '@wall', { p: [-1.35, 2.19, 0.15] })
    // the freezer and the fridge, side by side in one steel case: a grille at the foot, a steel back that holds the cold, shelves of glass
    for (const { z, w, y } of Object.values(COLD)) K.at({ p: [-z, 0, 0] }, () => {
      K.add(box(w - 0.02, 0.06, 0.56, { r: 0 }), 'iron', '#25211f', { p: [0, 0.03, 0.29] }); for (let i = 0; i < 4; i++) K.add(box(w - 0.04, 0.006, 0.01, { r: 0.002 }), 'steel', '#9da1a3', { p: [0, 0.012 + i * 0.012, 0.574] })
      K.at({ p: [0, 0.06, 0] }, () => { carcass(K, w, 1.76, 0.58, '#eef0ef', [], { mat: 'enamel', t: 0.03 }); K.add(box(w - 0.062, 1.69, 0.006, { r: 0 }), 'steel', '#c9cdcf', { p: [0, 0.88, 0.061] }) })
      for (const s of [-1, 1]) K.add(box(0.004, 1.76, 0.58, { r: 0 }), 'steel', '#b3b7ba', { p: [s * (w / 2 + 0.0005), 0.94, 0.29] }); K.add(box(w + 0.004, 0.006, 0.6, { r: 0 }), 'steel', '#b3b7ba', { p: [0, 1.823, 0.3] })
      for (const q of y.slice(1)) K.add(box(w - 0.062, 0.008, 0.4, { r: 0 }), 'glass', '#fff', { p: [0, q - 0.004, 0.262] }).add(box(w - 0.062, 0.014, 0.008, { r: 0.003 }), 'enamel', '#f4f6f5', { p: [0, q - 0.001, 0.465] })
    })
  })
}
function table(K) {
  const { x, z, y, w, d } = DINE
  K.add(box(w, 0.034, d, { r: 0.012, seg: 3 }), 'wood', OAK, { p: [x, y - 0.017, z] })
  for (const s of [-1, 1]) K.add(box(w - 0.2, 0.075, 0.02, { r: 0.003 }), 'wood', '@wood*0.9', { p: [x, y - 0.07, z + s * (d / 2 - 0.08)] }).add(box(0.02, 0.075, d - 0.2, { r: 0.003, grain: 'z' }), 'wood', '@wood*0.9', { p: [x + s * (w / 2 - 0.08), y - 0.07, z] })
  for (const a of [-1, 1]) for (const b of [-1, 1]) K.add(cyl(0.032, 0.021, y - 0.034, 20), 'wood', OAK, { p: [x + a * (w / 2 - 0.09), (y - 0.034) / 2, z + b * (d / 2 - 0.09)] })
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
  K.at({ p: [DRESSER, 0, D], r: [0, PI, 0] }, () => {
    K.at({ p: [0, 0.06, 0] }, () => carcass(K, 0.88, 0.8, 0.4, PINE, [0.4], { mat: 'wood' })); K.add(box(0.92, 0.03, 0.44, { r: 0.006 }), 'wood', OAK, { p: [0, 0.875, 0.21] })
    K.at({ p: [0, 0.89, 0] }, () => carcass(K, 0.88, 1.08, 0.24, PINE, [0.36, 0.7], { mat: 'wood' })); K.add(box(0.94, 0.035, 0.28, { r: 0.008 }), 'wood', PINE, { p: [0, 1.985, 0.13] })
  })
}
/** All the fruit in one place, each kind in its own bay, with onions and potatoes in the cool at the bottom. */
export const BAYS = [0.3, 0.62, 0.94]
/** A place in one of its bays: row from the bottom, bay from the wall's right end, and a little across and out from the middle. */
export const bay = (row, col, dx = 0, dz = 0) => [STAND - (row ? (col - 1.5) * 0.2175 : 0) - dx, BAYS[row], D - 0.2 - dz]
function fruitStand(K) {
  K.at({ p: [STAND, 0, D], r: [0, PI, 0] }, () => {
    for (const s of [-1, 1]) K.add(box(0.03, 1.12, 0.36, { r: 0.006, grain: 'y' }), 'wood', PINE, { p: [s * 0.45, 0.56, 0.2] })
    BAYS.forEach((y, i) => {
      K.add(box(0.87, 0.02, 0.36, { r: 0.003 }), 'wood', PINE, { p: [0, y - 0.01, 0.2] }).add(box(0.87, 0.075, 0.016, { r: 0.004 }), 'wood', PINE, { p: [0, y + 0.02, 0.385] }).add(box(0.87, 0.11, 0.014, { r: 0.003 }), 'wood', PINE, { p: [0, y + 0.045, 0.027] })
      for (const x of i ? [-0.2175, 0, 0.2175] : [0]) K.add(box(0.012, 0.07, 0.34, { r: 0.002 }), 'wood', PINE, { p: [x, y + 0.035, 0.2] })
    })
  })
}
export const jobs = [[room], [worktops], [stoveWall], [table, 'dine'], [dresser], [fruitStand]]

const glassy = (w, h, c = '#1a1714', o = 0.72) => new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ color: c, roughness: 0.06, transparent: true, opacity: o, envMapIntensity: 1.4 }))
const glow = (w, h, c, k = 3) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(...c).multiplyScalar(k), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }))
  return m
}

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
  o.userData.lid = (k) => { lid.position.set(0, 0.126 - 0.022 * k + Math.sin(k * PI) * 0.09, -0.122 * k); lid.rotation.x = -1.27 * k } // off: its edge on what the pot stands on, stood up behind the pot, out of your way
  o.userData.lid(0); o.position.set(0.17, 0.9365, 1.49); o.rotation.y = PI / 2
  o.userData.warm = (v) => { s.visible = v > 0.02; s.userData.u.uA.value = v * 0.5 }; o.userData.loose = { id: 'pot', name: 'pot', dish: 'pot', level: true, stove: true, wash: true }
  return o
}
/** What the three buttons on the freezer give, each drawn on it: a drop, a cube, a cube in pieces. The one you chose last is lit. */
function iceKeys() {
  const g = new THREE.Group(), draw = [[new THREE.SphereGeometry(0.009, 14, 10).translate(0, -0.004, 0), new THREE.ConeGeometry(0.0078, 0.017, 14).translate(0, 0.0085, 0)], [box(0.018, 0.018, 0.004, { r: 0.002 }).rotateZ(PI / 4)], [[-0.008, -0.006], [0.007, -0.007], [0, 0.002], [-0.007, 0.01], [0.009, 0.009]].map(([x, y], i) => box(0.008, 0.007, 0.004, { r: 0.001 }).rotateZ(i).translate(x, y, 0))]
  const mats = draw.map((list, i) => { const m = new THREE.MeshBasicMaterial(); for (const q of list) { const o = new THREE.Mesh(q, m); o.scale.z = 0.15; o.position.x = (i - 1) * 0.06; g.add(o) } return m })
  g.userData.pick = (i) => mats.forEach((m, j) => m.color.set(i === j ? '#c8ecff' : '#5b6d76')); g.userData.pick(0); return g
}
/** The recipe book, open on its stand under the window end of the worktop. An arrow points at it until you have opened it once. */
function recipeBook(M) {
  const g = new THREE.Group(), b = new THREE.Group(); g.position.set(3.5, Y, 0.15); g.add(b); b.position.set(0, 0.026, 0.045); b.rotation.x = -0.42
  g.add(kit(M, (K) => { K.add(box(0.27, 0.018, 0.13, { r: 0.005 }), 'wood', '@wood', { p: [0, 0.009, 0.035] }).add(box(0.27, 0.016, 0.014, { r: 0.004 }), 'wood', '@wood*0.86', { p: [0, 0.026, 0.094] }) }))
  b.add(kit(M, (K) => {
    K.add(box(0.25, 0.19, 0.008, { r: 0.003 }), 'wood', '@wood*0.9', { p: [0, 0.095, -0.016] }); K.add(box(0.318, 0.216, 0.005, { r: 0.002 }), 'linen', '#a8553c', { p: [0, 0.109, -0.008] })
    for (const s of [-1, 1]) K.add(box(0.146, 0.2, 0.009, { r: 0.002 }), 'paper', '#efe6d0', { p: [s * 0.075, 0.108, -0.001] })
  }))
  for (const s of [-1, 1]) { const m = new THREE.Mesh(upright(sheet(14, 1, (u, v) => new THREE.Vector3((s < 0 ? u - 1 : u) * 0.148, 0.009 + (1 - v) * 0.2, 0.0045 + 0.011 * Math.sin(Math.PI * Math.pow(s < 0 ? 1 - u : u, 0.6))))), new THREE.MeshStandardMaterial({ map: page(s), roughness: 0.9, side: THREE.DoubleSide })); m.receiveShadow = true; b.add(m) }
  b.add(kit(M, (K) => K.add(box(0.007, 0.235, 0.0012, { r: 0 }), 'linen', '#5f7a5c', { p: [0.012, 0.098, 0.0165] })))
  g.traverse((m) => (m.userData.moves = true)); return part(g, () => {}, { live: false })
}
/** Its two pages: a drawing of a bowl on the left, what goes into it on the right. */
const page = (s) => canvasTex(384, 512, (q) => {
  const F = '"Klee One", "Zen Maru Gothic", sans-serif', ink = '#4a3a2c', text = (t, x, y, px, w = 600) => { q.font = `${w} ${px}px ${F}`; q.fillText(t, x, y) }; q.fillStyle = '#f7efdc'; q.fillRect(0, 0, 384, 512)
  const g = q.createLinearGradient(s < 0 ? 384 : 0, 0, s < 0 ? 300 : 84, 0); g.addColorStop(0, 'rgba(120,92,60,.4)'); g.addColorStop(1, 'rgba(120,92,60,0)'); q.fillStyle = g; q.fillRect(0, 0, 384, 512); q.fillStyle = ink; q.textAlign = 'center'
  if (s < 0) { text('Recipes', 184, 84, 58); q.strokeStyle = '#b5654a'; q.lineWidth = 5; q.beginPath(); q.moveTo(84, 108); q.quadraticCurveTo(184, 124, 284, 106); q.stroke()
    q.fillStyle = '#b5654a'; q.beginPath(); q.ellipse(184, 296, 116, 30, 0, 0, 7); q.fill(); q.fillStyle = '#e2a24c'; q.beginPath(); q.ellipse(184, 294, 100, 22, 0, 0, 7); q.fill(); q.fillStyle = '#c87a58'; q.beginPath(); q.moveTo(68, 298); q.bezierCurveTo(76, 410, 292, 410, 300, 298); q.bezierCurveTo(280, 336, 88, 336, 68, 298); q.fill()
    for (const [x, y, c] of [[140, 290, '#7f9a5c'], [186, 300, '#c9503a'], [228, 290, '#7f9a5c'], [168, 284, '#f4e3b4'], [206, 284, '#f4e3b4']]) { q.fillStyle = c; q.beginPath(); q.ellipse(x, y, 13, 6, 0.3, 0, 7); q.fill() }
    q.strokeStyle = 'rgba(74,58,44,.45)'; q.lineWidth = 6; q.lineCap = 'round'; for (const x of [146, 184, 222]) { q.beginPath(); q.moveTo(x, 246); q.bezierCurveTo(x - 22, 222, x + 22, 198, x, 170); q.stroke() } text('hot, cold and in between', 184, 452, 25)
  } else { q.textAlign = 'left'; for (const [i, t] of ['Chai', 'Daal', 'Biryani', 'Mango lassi', 'Garden salad'].entries()) { const y = 92 + i * 82; q.fillStyle = ['#b5654a', '#d9a441', '#7f9a5c'][i % 3]; q.beginPath(); q.arc(62, y - 11, 11, 0, 7); q.fill(); q.fillStyle = ink; text(t, 92, y, 38); q.fillStyle = 'rgba(74,58,44,.26)'; q.fillRect(92, y + 16, 230 - (i % 2) * 40, 5) } }
})
export function kitchenParts(M, mwave) {
  const P = { bin: binPart(M) }, w = new THREE.Group(); w.rotation.y = PI / 2
  const onWest = (o) => { const g = new THREE.Group(); g.rotation.y = PI / 2; g.add(o); return g }
  // cutlery drawer and the cupboard under it
  P.cutlery = drawer(M, [DISHES, 0.765, 0.566], 0.32, (K) => {
    front(K, 0.8, 0.17, C, { x: -0.4, y: -0.085, z: 0.02, pull: true }); tray(K, 0.72, 0.1, 0.42)
    for (const x of [-0.18, 0, 0.18]) K.add(box(0.006, 0.05, 0.4, { r: 0 }), 'wood', '@wood*0.9', { p: [x, -0.03, -0.21] }) // forks, spoons, knives: each a thing you can take (stores.js)
  }, { on: 'cutlery', off: 'drawer-shut' })
  const pair = (id, at, wd, h, d, col, { mat, panel, ...extra } = {}) => {
    const g = new THREE.Group(); g.position.set(...at); if (extra.ry) g.rotation.y = extra.ry
    const L = hinged(M, [-wd / 2, 0, d], 1, wd / 2, 1.7, (K) => front(K, wd / 2, h, col, { mat, panel, z: 0.02, knob: [wd / 2 - 0.04, extra.low ? h - 0.1 : 0.12] })), R = hinged(M, [wd / 2, 0, d], -1, wd / 2, 1.7, (K) => front(K, wd / 2, h, col, { mat, panel, z: 0.02, knob: [0.04, extra.low ? h - 0.1 : 0.12] }))
    g.add(L.g, R.g); P[id] = part(g, (k) => { L.set(Math.min(1, k * 1.2)); R.set(Math.max(0, k * 1.2 - 0.2)) }, { sec: 0.9, on: 'cupboard', off: 'cupboard-shut' })
  }
  P.cutlery.travel = [0, 0, 0.32]
  pair('cupboard-low', [DISHES, 0.092, 0], 0.8, 0.575, 0.56, C, { low: true })
  pair('spices', [0, SPICES.y + 0.002, SPICES.z], SPICES.w, SPICES.h - 0.004, SPICES.d, C, { ry: PI / 2 })
  for (const [id, a, b] of PAIRS) pair(id, [(a + b) / 2, 0.095, 0], b - a, Y - 0.14, 0.562, C, { low: true })
  pair('cupboard', [3.67, 1.522, 0], 0.66, 0.736, 0.3, C)
  pair('pantry', [DRESSER, 0.062, D], 0.88, 0.79, 0.4, PINE, { low: true, ry: PI, mat: 'wood' })
  // oven: the door comes down
  const ov = new THREE.Group()
  ov.add(kit(M, (K) => {
    K.add(box(0.58, 0.05, 0.03, { r: 0.004 }), 'enamel', '#e8dec6', { p: [0, 0.025, 0] })
    K.add(box(0.58, 0.14, 0.03, { r: 0.004 }), 'enamel', '#e8dec6', { p: [0, 0.57, 0] })
    for (const s of [-1, 1]) K.add(box(0.07, 0.62, 0.03, { r: 0.004 }), 'enamel', '#e8dec6', { p: [s * 0.255, 0.32, 0] })
    K.add(tube([[-0.22, 0.575, 0.05], [0, 0.575, 0.055], [0.22, 0.575, 0.05]], 0.009, { seg: 14, rs: 10 }), 'brass', '#a98652')
    for (const s of [-1, 1]) K.add(cyl(0.007, 0.007, 0.05, 10), 'brass', '#a98652', { p: [s * 0.2, 0.575, 0.03], r: [PI / 2, 0, 0] })
  }))
  { const p = glassy(0.45, 0.46, '#1a1714', 0.5); p.geometry.dispose(); p.geometry = new THREE.BoxGeometry(0.45, 0.46, 0.008); p.position.y = 0.27; ov.add(p) } // a slab, so it is there from the inside too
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
    const g = new THREE.Group(), knob = dial(4), hot = new THREE.MeshStandardMaterial({ color: '#2b2826', roughness: 0.7, emissive: '#ff4a12', emissiveIntensity: 0 })
    // two elements, over the rack and under it: a bent rod each, dark until there is heat in it
    for (const y of [0.7, 0.135]) g.add(new THREE.Mesh(tube([-0.21, -0.21, -0.07, -0.07, 0.07, 0.07, 0.21, 0.21].map((x, i) => [-1.35 + x, y, [0.1, 0.46, 0.46, 0.14, 0.14, 0.46, 0.46, 0.1][i]]), 0.0055, { seg: 90, rs: 8 }), hot))
    g.add(knob)
    P['oven-heat'] = part(onWest(g), (k) => { knob.rotation.z = -1.5 * k }, { sec: 0.3, on: 'switch', off: 'switch', limit: 600, live: false })
    P['oven-heat'].glow = (k) => { hot.emissiveIntensity = 2.4 * k * k } // iron only shows its heat near the top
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
  for (const [id, x0, x1, hinge] of OPEN) {
    const wd = x1 - x0, h = hinged(M, [hinge > 0 ? x0 : x1, 0.095, 0.562], hinge, wd, 1.6, (K) => front(K, wd, Y - 0.14, C, { z: 0.02, knob: [hinge > 0 ? wd - Math.min(0.05, wd / 3) : Math.min(0.05, wd / 3), 0.64] }))
    P[id] = { ...h, g: onWest(h.g) }
  }
  pair('cup-sink', [SINK.x, 0.095, 0], SINK_W, 0.575, 0.562, C, { low: true })
  // the two doors, each with a tall bar beside the other's; the freezer's gives cold water, the fridge's has racks on the inside
  const SWING = 1.95
  for (const [id, dir, tint] of [['fridge', -1, [1, 0.96, 0.88]], ['freezer', 1, [0.8, 0.92, 1]]]) {
    const { z, w } = COLD[id], W = w - 0.006, h = 1.75, k0 = dir > 0 ? W - 0.045 : 0.045, D = hinged(M, [-z - (dir * w) / 2, 0.065, 0.585], dir, W, SWING, (K) => {
      K.add(box(W, h, 0.05, { r: 0.012, seg: 3 }), 'steel', '#bfc3c6', { p: [W / 2, h / 2, 0.026] }).add(box(W - 0.07, h - 0.08, 0.006, { r: 0.002 }), 'enamel', '#f4f6f5', { p: [W / 2, h / 2, -0.001] })
      K.add(cyl(0.011, 0.011, 1.2, 16), 'chrome', '#d5dad9', { p: [k0, 0.93, 0.095] }); for (const y of [0.4, 1.46]) K.add(cyl(0.008, 0.008, 0.05, 12), 'chrome', '#d5dad9', { p: [k0, y, 0.072], r: [PI / 2, 0, 0] })
      if (id === 'fridge') for (const y of RACKS) { const m = W / 2, q = y - 0.065; K.add(box(W - 0.1, 0.008, 0.1, { r: 0.002 }), 'glass', '#fff', { p: [m, q, -0.054] }).add(box(W - 0.1, 0.085, 0.006, { r: 0.002 }), 'glass', '#fff', { p: [m, q + 0.04, -0.104] }).add(box(W - 0.1, 0.008, 0.01, { r: 0.003 }), 'enamel', '#f4f6f5', { p: [m, q + 0.086, -0.104] }); for (const s of [-1, 1]) K.add(box(0.006, 0.085, 0.1, { r: 0.002 }), 'glass', '#fff', { p: [m + s * (W - 0.1) / 2, q + 0.04, -0.054] }) }
      else K.at({ p: [W * 0.42, CHILL - 0.065, 0.051] }, () => {
        K.add(box(0.21, 0.36, 0.008, { r: 0.004 }), 'chrome', '#c4c9ca', { p: [0, 0, 0.002] }).add(box(0.19, 0.23, 0.004, { r: 0.002 }), 'enamel', '#2a2e31', { p: [0, -0.055, 0.007] }).add(box(0.19, 0.09, 0.006, { r: 0.002 }), 'enamel', '#14181b', { p: [0, 0.12, 0.007] })
        for (const x of [-0.06, 0, 0.06]) K.add(box(0.052, 0.066, 0.004, { r: 0.004 }), 'enamel', '#2b3236', { p: [x, 0.12, 0.011] })
        K.add(box(0.05, 0.022, 0.05, { r: 0.006 }), 'enamel', '#3a4044', { p: [0, 0.055, 0.03] }).add(cyl(0.007, 0.006, 0.02, 14), 'chrome', '#d5dad9', { p: [0, 0.036, 0.04] }).add(box(0.17, 0.012, 0.075, { r: 0.003 }), 'enamel', '#3a4044', { p: [0, -0.165, 0.045] })
        for (let i = 0; i < 6; i++) K.add(box(0.15, 0.003, 0.005, { r: 0 }), 'chrome', '#9fa5a8', { p: [0, -0.158, 0.018 + i * 0.011] })
      })
    }), inside = glow(w - 0.1, 1.62, tint, 0.5), g = new THREE.Group(); inside.position.set(-z, 0.93, 0.068); g.add(D.g, inside); const keys = id === 'freezer' && iceKeys(); if (keys) { keys.position.set(W * 0.42, CHILL + 0.055, 0.0645); D.g.add(keys) }
    P[id] = part(onWest(g), (k) => { D.set(k); inside.material.opacity = Math.min(1, k * 5); inside.visible = k > 0.01 }, { sec: 0.8, on: 'fridge', off: 'fridge-shut' }); if (keys) P.freezer.pick = keys.userData.pick
    if (id === 'fridge') P.fridge.swing = { at: [0.585, z - w / 2], max: SWING } // what stands in the racks goes round with the door
  }
  // two clear drawers at the bottom of it
  for (const [i, y] of [[1, 0.315], [2, 0.105]]) {
    const q = drawer(M, [-CRISP, y + 0.085, 0.46], 0.3, (K) => { const w = 0.5, h = 0.17, d = 0.39; K.add(box(w, 0.006, d, { r: 0.002 }), 'glass', '#fff', { p: [0, -h / 2 + 0.003, -d / 2] }).add(box(w, h, 0.008, { r: 0.003 }), 'glass', '#fff', { p: [0, 0, 0] }).add(box(w, h * 0.8, 0.005, { r: 0.002 }), 'glass', '#fff', { p: [0, -0.015, -d] }).add(box(w, 0.018, 0.022, { r: 0.005 }), 'enamel', '#f4f6f5', { p: [0, h / 2 - 0.009, 0.006] }); for (const s of [-1, 1]) K.add(box(0.005, h, d, { r: 0.002 }), 'glass', '#fff', { p: [s * w / 2, 0, -d / 2] }) })
    P[`crisper-${i}`] = { ...q, g: onWest(q.g), travel: [0.3, 0, 0] }
  }
  // the hot pot: two walls with air between them, and a lid that keeps the rotis warm
  {
    const [x, y, z] = HOTPOT, g = new THREE.Group(), lid = new THREE.Group(), red = '#b5483a', cream = '#f1e4c8'; g.position.set(x, y, z); g.rotation.y = PI
    g.add(kit(M, (K) => { K.add(lathe([[0, 0], [0.112, 0], [0.122, 0.006], [0.128, 0.03], [0.128, 0.085], [0.124, 0.093], [0.112, 0.093], [0.108, 0.086], [0.106, 0.016], [0, 0.014]], { seg: 56 }), 'enamel', cream).add(lathe([[0.1285, 0.034], [0.1305, 0.038], [0.1305, 0.07], [0.1285, 0.074]], { seg: 56 }), 'enamel', red).add(lathe([[0, 0.0155], [0.104, 0.0175], [0.1065, 0.086], [0.1085, 0.0885]], { seg: 48 }), 'steel', '#d0d4d5'); for (const s of [-1, 1]) K.add(box(0.03, 0.016, 0.07, { r: 0.007, seg: 3 }), 'enamel', red, { p: [s * 0.138, 0.066, 0] }) }))
    lid.position.set(0, 0.093, -0.118); lid.add(kit(M, (K) => K.add(lathe([[0, 0.05], [0.05, 0.046], [0.1, 0.03], [0.125, 0.01], [0.128, 0], [0.12, -0.003], [0.1, 0.012], [0, 0.03]], { seg: 56 }), 'enamel', red, { p: [0, 0, 0.118] }).add(lathe([[0, 0.02], [0.022, 0.018], [0.024, 0.008], [0.014, 0], [0, 0]].reverse(), { seg: 28 }), 'enamel', cream, { p: [0, 0.049, 0.118] })))
    g.add(lid); P.hotpot = part(g, (k) => (lid.rotation.x = -1.35 * k), { sec: 0.6, on: 'pot', off: 'set-down' })
  }
  // microwave: door, plate that turns, light
  const mw = new THREE.Group(); mw.position.set(1.08, Y, 0.2)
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
  // toaster, beside it
  const TX = 1.63
  const body = kit(M, (K) => {
    K.add(box(0.27, 0.155, 0.15, { r: 0.036, seg: 6 }), 'enamel', '#e4dcc8', { p: [TX, Y + 0.1, 0.25] }); K.add(box(0.262, 0.03, 0.142, { r: 0.008 }), 'enamel', '#4a4c44', { p: [TX, Y + 0.016, 0.25] })
    K.add(box(0.215, 0.006, 0.1, { r: 0.002 }), 'steel', '#bfc3c6', { p: [TX, Y + 0.177, 0.25] }); for (const s of [-1, 1]) K.add(box(0.185, 0.004, 0.026, { r: 0 }), 'iron', '#141211', { p: [TX, Y + 0.1795, 0.25 + s * 0.027] })
    K.add(box(0.004, 0.1, 0.01, { r: 0 }), 'iron', '#25221f', { p: [TX + 0.136, Y + 0.1, 0.25] }); K.add(new THREE.CylinderGeometry(0.009, 0.009, 0.006, 16).rotateZ(PI / 2), 'enamel', '#4a4c44', { p: [TX + 0.137, Y + 0.045, 0.285] })
  })
  const lever = new THREE.Group()
  lever.add(kit(M, (K) => K.add(box(0.03, 0.014, 0.03, { r: 0.004 }), 'enamel', '#b5654a')))
  const slices = kit(M, (K) => { for (const s of [-1, 1]) K.add(box(0.1, 0.1, 0.012, { r: 0.004 }), 'cork', '#c9975a', { p: [0, 0, s * 0.028] }) })
  const th = glow(0.186, 0.022, [1, 0.26, 0.05], 0.9)
  th.rotation.x = -PI / 2
  th.geometry.translate(0, 0.028, 0)
  { const o = new THREE.Mesh(th.geometry, th.material); o.position.y = -0.056; th.add(o) } // one line of heat in each slot
  const tg = new THREE.Group(); tg.add(tasty(body, false), tasty(lever, false), tasty(slices), th); th.position.set(TX, Y + 0.181, 0.25); slices.visible = false
  P.toaster = part(tg, (k) => {
    lever.position.set(TX + 0.142, Y + 0.14 - k * 0.075, 0.25)
    slices.position.set(TX, Y + 0.175 - k * 0.055, 0.25)
    th.material.opacity = k * 0.8
    th.visible = k > 0.5
  }, { sec: 0.25, on: 'lever', off: 'pop', live: false })
  P.toaster.slices = slices
  P.book = recipeBook(M)
  // tap over the sink
  const j = jet([SINK.x, 1.06, 0.28], 0.352), head = mixer(M, [SINK.x, Y, 0.07], [0, 0, 0], 0.15, [[0, 0.11, 0.01], [0, 0.15, 0.05], [0, 0.175, 0.1], [0, 0.18, 0.15], [0, 0.174, 0.19], [0, 0.164, 0.21]] /* short: all of it stays under the window sill */), tap = new THREE.Group(); tap.add(j, head.g); head.heat(0.5)
  P['kitchen-tap'] = part(tap, (k) => { head.flow(k); j.userData.run(k) }, { sec: 0.35, on: 'tap', off: 'tap', loop: 'water', limit: 25, live: false }); P['kitchen-tap'].jet = j
  // a linen blind over the sink: made at its full length and gathered up in folds, which get shallower as it comes down
  { const w = WINDOWS.kitchen, g = new THREE.Group(), cloth = kit(M, (K) => K.add(sheet(10, 90, (u, v) => V((u - 0.5) * 1.16, -v, Math.abs(Math.sin(v * PI * 5)) * 0.022 + v * 0.006), { lu: 1.1, lv: 1 }), 'linen', '#d8caa8')), bar = kit(M, (K) => K.add(box(1.16, 0.022, 0.014, { r: 0.004 }), 'wood', '@wood').add(cyl(0.0014, 0.0014, 0.09, 6), 'linen', '#e9dfc6', { p: [0, -0.05, 0.006] }).add(new THREE.SphereGeometry(0.009, 12, 9), 'wood', '@wood', { p: [0, -0.1, 0.006] }))
    g.position.set((w.x0 + w.x1) / 2, 2.17, 0.05); g.add(cloth, bar)
    P.blind = part(g, (k) => { const l = 0.2 + 0.8 * k; cloth.scale.set(1, l, 1.7 - 1.3 * k); bar.position.set(0, -l, 0.012) }, { sec: 1.5, on: 'cloth', off: 'cloth' }) }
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
