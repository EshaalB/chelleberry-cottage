// The living room: a fire, the television and a sofa by the door; at the far end the bed loft over the desk, and a window seat.
import * as THREE from 'three'
import { V, box, cyl, lathe, round, tube, sheet, pillow, fbm, rng, xf } from './geo'
import { windowSet, windowSeat, bookshelf, hearth, sofaRug, DESK } from './set'
import { shellOf, floorPlane, vault, casement } from './shell'
import { carcass, drawer, hinged, kit, tray, part } from './fittings'
import { ROOMS, WINDOWS, MORE, SWAP, ROOMY, LOFT } from './plan'
import * as BD from './bedroom'
import { living as lived, halo } from './cosy'

const [, , L, D] = ROOMS.living.size
/** Shelves and hearth were drawn against one long wall; a zone turns them onto the wall they live on. */
export const ZONE = { n: { p: [0, 0, 0], r: 0 }, books: { p: [12.85, 0, D], r: Math.PI }, fire: { p: [-9.28, 0, 0], r: 0 }, bed: { p: [-0.4, LOFT.top, 0], r: 0 }, desk: { p: [7.13 + SWAP, 0, D], r: Math.PI }, nook: { p: [0, 0, 0], r: 0 }, loft: { p: [6.8, 0, D], r: Math.PI } }
const m4 = new THREE.Matrix4(), yAx = V(0, 1, 0)
export function zoned(zone, [x, y, z]) { const o = ZONE[zone]; return V(x, y, z).applyMatrix4(m4.makeRotationAxis(yAx, o.r).setPosition(...o.p)) }
export const zdir = (zone, [x, y, z]) => V(x, y, z).applyAxisAngle(yAx, ZONE[zone].r)

function livingShell(K) {
  floorPlane(K, ROOMS.living.size, 'floor', '@floor')
  shellOf(K, 'living', { ceiling: false, finish: 'oak', mat: 'pine' })
}
/** The bed loft: a plank floor on beams, one post, an open rail with a gap for the ladder, a bright blanket over it and a lantern underneath. */
function loft(K) {
  const { top, x1, z1, ladder: A } = LOFT, x0 = -0.4, PI = Math.PI, w = x1 - x0, OAK = '#b98a5c', STICK = '#c99c6c', RAIL = 0.66, gap = [A.x0 - 0.03, A.x1 + 0.03]
  K.add(box(w, 0.045, z1, { r: 0.004 }), 'wood', '#d3a97a', { p: [x0 + w / 2, top - 0.0225, z1 / 2] })
  for (const z of [0.09, 0.79, 1.56, z1 - 0.06]) K.add(box(w, 0.11, 0.1, { r: 0.012 }), 'wood', OAK, { p: [x0 + w / 2, top - 0.1, z] })
  K.add(box(0.1, 0.13, z1, { r: 0.012, grain: 'z' }), 'wood', OAK, { p: [x1 - 0.05, top - 0.09, z1 / 2] })
  K.add(box(0.14, top - 0.15, 0.14, { r: 0.012, grain: 'y' }), 'wood', OAK, { p: [x1 - 0.07, (top - 0.15) / 2, z1 - 0.07] })
  const stick = (x, z, h = RAIL, r = 0.019) => K.add(cyl(r * 0.85, r, h, 10), 'wood', STICK, { p: [x, top + h / 2, z] })
  for (let x = x0 + 0.1; x < x1 - 0.1; x += 0.19) if (x < gap[0] - 0.05 || x > gap[1] + 0.05) stick(x, z1 - 0.04)
  for (let z = 0.12; z < z1 - 0.1; z += 0.19) stick(x1 - 0.04, z)
  for (const x of [x1 - 0.04, ...gap]) stick(x, z1 - 0.04, RAIL + 0.08, 0.032)
  for (const [a, b] of [[x0 + 0.01, gap[0]], [gap[1], x1 - 0.01]]) if (b - a > 0.05) K.add(cyl(0.028, 0.028, b - a, 10), 'wood', OAK, { p: [(a + b) / 2, top + RAIL, z1 - 0.04], r: [0, 0, PI / 2] })
  K.add(cyl(0.028, 0.028, z1 - 0.04, 10), 'wood', OAK, { p: [x1 - 0.04, top + RAIL, (z1 - 0.04) / 2], r: [PI / 2, 0, 0] })
  // the ladder: part of the loft itself. Two square posts straight up its front edge into the rail, and flat steps between
  for (const x of [A.x0 + 0.04, A.x1 - 0.04]) K.add(box(0.07, top + RAIL + 0.08, 0.07, { r: 0.014, grain: 'y' }), 'wood', OAK, { p: [x, (top + RAIL + 0.08) / 2, z1 + 0.035] })
  for (let y = 0.27; y < top + 0.01; y += 0.27) K.add(box(A.x1 - A.x0 - 0.1, 0.038, 0.075, { r: 0.012 }), 'wood', STICK, { p: [(A.x0 + A.x1) / 2, Math.min(y, top - 0.02), z1 + 0.035] })
  // a blanket hung over the rail: a short side to the bed, a long one to the room
  K.add(sheet(48, 40, (u, v) => {
    const t = v * 0.9 - 0.3, a = Math.max(-1, Math.min(1, t / 0.07)), out = Math.max(0, Math.abs(t) - 0.07)
    return V(0.1 + u * 1.1 + fbm(u * 4, v * 3, 6, 2) * 0.015, top + RAIL + 0.036 - (1 - Math.cos(a * 1.4)) * 0.045 - out, z1 - 0.04 + Math.sin(a * 1.4) * 0.045 + Math.sin(u * 17) * out * 0.035)
  }, { lu: 1.1, lv: 0.9 }), 'knit', '#d9795d')
}
/** The window in the far wall, by the desk. Its curtains move, so world.js hangs them. */
function farWindows(K) {
  K.at({ p: [L, 0, 0], r: [0, -Math.PI / 2, 0] }, () => {
    casement(K, WINDOWS.desk, { sill: 0.18 })
  })
}
/** The pets' corner: a low wooden fence against the far wall, with a soft mat inside. The gap in the front takes the gate. */
function pen(K) {
  K.add(box(1.62, 0.008, 2.38, { r: 0.003 }), 'knit', '#cdbb97', { p: [6.37, 0.004, 1.75] })
  for (const [x0, z0, x1, z1] of [[5.55, 0.55, 7.18, 0.55], [5.55, 2.95, 7.18, 2.95], [5.55, 0.55, 5.55, 1.68], [5.55, 2.32, 5.55, 2.95]]) fence(K, x0, z0, x1, z1)
}
function fence(K, x0, z0, x1, z1) {
  const len = Math.hypot(x1 - x0, z1 - z0), n = Math.max(1, Math.round(len / 0.14)), ry = Math.atan2(x1 - x0, z1 - z0)
  for (const y of [0.1, 0.4]) K.add(box(0.026, 0.036, len, { r: 0.008 }), 'wood', '@wood', { p: [(x0 + x1) / 2, y, (z0 + z1) / 2], r: [0, ry, 0] })
  for (let i = 0; i <= n; i++) { const end = i === 0 || i === n; K.add(box(end ? 0.05 : 0.022, end ? 0.47 : 0.38, end ? 0.05 : 0.022, { r: 0.006 }), 'wood', '@wood', { p: [x0 + ((x1 - x0) * i) / n, end ? 0.235 : 0.23, z0 + ((z1 - z0) * i) / n] }) }
}
/** The gate swings out into the room. It starts open; shut is the part's "on". */
export function penGate(M) {
  const g = new THREE.Group(); g.position.set(5.55, 0, 1.68); g.add(kit(M, (K) => fence(K, 0, 0.03, 0, 0.61)))
  return { 'pen-gate': part(g, (k) => { g.rotation.y = -1.5 * (1 - k) }, { sec: 0.6, on: 'close', off: 'open' }) }
}
export const roof = (M) => kit(M, (K) => vault(K, ROOMS.living.size[0], L))
export const jobs = [[livingShell], [loft, 'loft'], [windowSet], [windowSeat, 'nook'], [farWindows], [pen], [bookshelf, 'books'], [hearth, 'fire'], [sofaRug, 'rug'], [lowTable, 'low'], [standLamp, 'lamp'], [lounge], [lived], ...BD.jobs]

/* ------------------------------------------------------------------ sofa and what's in front of it */
const S = { x: 4.58 + MORE - ROOMY, z: 3.5 }
export function sofa(K, style = 'loose') {
  // faces the fire (+x)
  K.at({ p: [S.x, 0, S.z], r: [0, Math.PI / 2, 0] }, () => {
    const W = 1.78, C = '@sofa', tight = style === 'buttoned'
    for (const a of [-1, 1]) for (const c of [-1, 1]) K.add(cyl(0.022, 0.015, 0.13, 14), 'wood', '@wood*0.6', { p: [a * (W / 2 - 0.1), 0.065, c * 0.32] })
    K.add(box(W, 0.2, 0.8, { r: 0.035, seg: 3 }), 'linen', C, { p: [0, 0.23, 0] })
    // arms: rolled or squared
    for (const s of [-1, 1]) tight
      ? K.add(xf(new THREE.CylinderGeometry(0.1, 0.1, 0.78, 28, 1), { r: [Math.PI / 2, 0, 0] }), 'linen', C, { p: [s * (W / 2 - 0.08), 0.56, 0.01] }).add(box(0.13, 0.32, 0.78, { r: 0.03, seg: 3 }), 'linen', C, { p: [s * (W / 2 - 0.075), 0.42, 0.01] })
      : K.add(box(0.17, 0.42, 0.82, { r: 0.05, seg: 4 }), 'linen', C, { p: [s * (W / 2 - 0.075), 0.42, 0] })
    K.add(sheet(80, 40, (u, v) => {
      const x = (u - 0.5) * (W - 0.1), e = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u * 2 - 1), 12)), 0.4)
      let q = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(v * 2 - 1), 6)), 0.5) * 0.11 * (0.6 + e * 0.4)
      if (tight) for (let i = 0; i < 7; i++) for (let j = 0; j < 3; j++) q -= 0.03 * Math.exp(-((x - (i - 3 + (j % 2) * 0.5) * 0.23) ** 2 + ((v - 0.3 - j * 0.24) * 0.6) ** 2) / 0.0013)
      return V(x, 0.3 + v * 0.55, -0.32 + q - v * 0.06 + fbm(x * 3, v * 3, 2, 2) * 0.01)
    }, { lu: W, lv: 0.6 }), 'linen', C)
    K.add(box(W - 0.06, 0.55, 0.06, { r: 0.03, seg: 3 }), 'linen', C, { p: [0, 0.575, -0.365], r: [-0.06, 0, 0] })
    const sw = (W - 0.34) / 2
    for (const s of [-1, 1]) K.add(pillow(sw + 0.04, 0.64, 0.19, { seed: 50 + s, wrinkle: 0.009 }), 'linen', `${C}*1.04`, { p: [(s * sw) / 2, 0.405, 0.07] })
    if (!tight) for (const s of [-1, 1]) K.add(pillow(sw, 0.46, 0.18, { seed: 60 + s, wrinkle: 0.012 }), 'linen', `${C}*1.02`, { p: [(s * sw) / 2, 0.67, -0.19], r: [1.32, 0, 0] })
    // a throw over one arm
    K.add(sheet(34, 60, (u, v) => {
      const t = (v - 0.5) * 1.05, x0 = W / 2 - 0.075, a = Math.max(-1, Math.min(1, t / 0.13)), out = Math.max(0, Math.abs(t) - 0.13)
      return V(x0 + Math.sin(a * 1.35) * 0.105 + Math.sign(t) * (Math.sin(u * 20) * 0.008 * out * 2), 0.655 - (1 - Math.cos(a * 1.35)) * 0.06 - out, 0.06 + (u - 0.5) * 0.44 + fbm(v * 3, u * 2, 4, 2) * 0.02)
    }, { lu: 0.45, lv: 1.05 }), 'knit', '@throw')
  })
}

/** The sideboard: its middle along the south wall, and how big it is. */
export const SIDE = { x: 6.15 + MORE - SWAP, w: 1.5, h: 0.64, d: 0.42 }
/** What opens on it. */
export function sideboardParts(M) {
  const { x, w, h, d } = SIDE, third = w / 3, H = h - 0.18, out = {}
  const hung = (q, travel) => { const g = new THREE.Group(); g.position.set(x, 0, D); g.rotation.y = Math.PI; g.add(q.g); return { ...q, g, ...(travel && { travel }) } }
  for (const [id, dir, at] of [['side-left', 1, -w / 2 + 0.003], ['side-right', -1, w / 2 - 0.003]]) out[id] = hung(hinged(M, [at, 0.163, d], dir, third - 0.006, 1.8, (K) => {
    const W = third - 0.006, t = H - 0.006
    for (const a of [0.028, W - 0.028]) K.add(box(0.056, t, 0.02, { r: 0.004, grain: 'y' }), 'wood', '@wood*0.92', { p: [a, t / 2, 0.01] }); for (const a of [0.028, t - 0.028]) K.add(box(W - 0.11, 0.056, 0.02, { r: 0.004 }), 'wood', '@wood*0.92', { p: [W / 2, a, 0.01] })
    for (let i = 0; i < 9; i++) K.add(cyl(0.0125, 0.0125, t - 0.1, 10), 'wood', '#e6c795', { p: [0.072 + (i * (W - 0.144)) / 8, t / 2, 0.008] }) // reeds, side by side
    K.add(new THREE.SphereGeometry(0.014, 18, 12), 'brass', '#c79a5a', { p: [dir > 0 ? W - 0.028 : 0.028, t * 0.62, 0.034] }).add(cyl(0.005, 0.007, 0.02, 10), 'brass', '#c79a5a', { p: [dir > 0 ? W - 0.028 : 0.028, t * 0.62, 0.02], r: [Math.PI / 2, 0, 0] })
  }))
  out['side-drawer'] = hung(drawer(M, [0, 0.16 + H - 0.128, d], 0.27, (K) => {
    K.add(box(third - 0.01, 0.2, 0.02, { r: 0.004 }), 'wood', '@wood*0.92', { p: [0, 0.018, 0.01] }); tray(K, third - 0.05, 0.13, 0.36)
    K.add(new THREE.SphereGeometry(0.014, 18, 12), 'brass', '#c79a5a', { p: [0, 0.03, 0.034] }).add(cyl(0.005, 0.007, 0.02, 10), 'brass', '#c79a5a', { p: [0, 0.03, 0.02], r: [Math.PI / 2, 0, 0] })
  }), [0, 0, -0.27])
  return out
}

/** The two drawers under the desk. They open towards you, and what you put in them goes in with them. */
export function deskParts(M) {
  const [zx, , zz] = ZONE.desk.p, z = DESK.z1 - 0.075, y = DESK.y - 0.075, out = {}
  for (const [id, x] of [['desk-left', 5.38], ['desk-right', 6.18]]) {
    const q = drawer(M, [x, y, z], 0.27, (K) => {
      K.add(box(0.4, 0.08, 0.018, { r: 0.004 }), 'wood', '@wood*1.08', { p: [0, -0.004, -0.009] })
      K.add(new THREE.SphereGeometry(0.012, 18, 12), 'brass', '#c79a5a', { p: [0, -0.004, 0.018] }).add(cyl(0.004, 0.006, 0.016, 10), 'brass', '#c79a5a', { p: [0, -0.004, 0.006], r: [Math.PI / 2, 0, 0] })
      tray(K, 0.38, 0.07, 0.34)
    })
    const g = new THREE.Group(); g.position.set(zx, 0, zz); g.rotation.y = Math.PI; g.add(q.g)
    const at = zx - x, front = zz - z // the same drawer, measured the way the room is
    out[id] = { ...q, g, travel: [0, 0, -0.27], stow: { set: 'study', T: -0.27, x0: at - 0.19, x1: at + 0.19, z0: front, z1: front + 0.34, lip: zz - DESK.z1 + 0.04, y: y - 0.027, h: 0.072 } }
  }
  return out
}

/** Three drawers under the window seat, below the big window: they pull out into the room. */
export const NOOK_X = [3.25, 3.75, 4.25]
export function nookParts(M) {
  const P = '#d6ccb8', out = {}
  NOOK_X.forEach((x, i) => {
    const q = drawer(M, [0, 0, 0], 0.3, (K) => {
      K.add(box(0.466, 0.306, 0.018, { r: 0.004 }), 'painted', P, { p: [0, 0, 0.001] })
      for (const s of [-1, 1]) { K.add(box(0.44, 0.045, 0.01, { r: 0.003 }), 'painted', P, { p: [0, s * 0.122, 0.014] }); K.add(box(0.045, 0.2, 0.01, { r: 0.003 }), 'painted', P, { p: [s * 0.1975, 0, 0.014] }) }
      K.add(new THREE.SphereGeometry(0.014, 18, 12), 'brass', '#c79a5a', { p: [0, 0, 0.034] }).add(cyl(0.005, 0.007, 0.02, 10), 'brass', '#c79a5a', { p: [0, 0, 0.02], r: [Math.PI / 2, 0, 0] })
      tray(K, 0.44, 0.22, 0.44)
    })
    const g = new THREE.Group(); g.position.set(x, 0.235, 0.54); g.add(q.g); out[`nook-${i + 1}`] = { ...q, g, travel: [0, 0, 0.3] }
  })
  return out
}

export const LAMP = { x: 0, z: 0.42 }
/** A small round table at your left hand when you sit on the sofa; the fruit stands on it. */
export const TABLE = { x: 5.78 + MORE - ROOMY, z: 3.5, y: 0.4 }
function lowTable(K) {
  const { x, z, y } = TABLE
  // low round table
  K.add(round([[0, 0], [0.44, 0], [0.455, 0.006], [0.455, 0.022], [0.44, 0.03], [0, 0.03]], 64), 'wood', '@wood', { p: [x, y - 0.03, z] })
  for (let i = 0; i < 3; i++) {
    const a = i * 2.094 + 0.4
    K.add(cyl(0.021, 0.014, y - 0.02, 16), 'wood', '@wood', { p: [x + Math.cos(a) * 0.3, (y - 0.02) / 2, z + Math.sin(a) * 0.3], r: [Math.sin(a) * -0.14, 0, Math.cos(a) * 0.14] })
  }
}
function lounge(K) {
  // sideboard on the south wall: a cupboard at each end, a drawer over an open shelf between them
  K.at({ p: [SIDE.x, 0, D], r: [0, Math.PI, 0] }, () => {
    const { w: W, h: H, d } = SIDE, c = '@wood*0.86', third = W / 3
    for (const s of [-1, 0, 1]) K.at({ p: [s * third, 0.16, 0] }, () => carcass(K, third, H - 0.18, d, c, s ? [0.215] : [0.2], { mat: 'wood' }))
    K.add(box(W + 0.03, 0.026, d + 0.035, { r: 0.008, seg: 3 }), 'wood', '@wood*0.98', { p: [0, H - 0.008, d / 2 + 0.01] })
    for (const a of [-1, 1]) for (const z of [0.07, d - 0.05]) K.add(cyl(0.017, 0.011, 0.17, 12), 'wood', '@wood*0.8', { p: [a * (W / 2 - 0.09), 0.08, z], r: [0, 0, a * 0.08] })
    // on top: a jug of dried grasses, on a mat
    K.add(cyl(0.11, 0.11, 0.006, 40), 'rug', '#e6cf9f', { p: [0.52, H + 0.008, 0.2] })
    K.at({ p: [0.52, H + 0.011, 0.2] }, () => {
      K.add(lathe([[0, 0], [0.05, 0], [0.078, 0.05], [0.074, 0.11], [0.036, 0.17], [0.04, 0.2], [0.035, 0.2], [0.03, 0.17], [0, 0.16]], { seg: 40 }), 'glaze', '#5e8f8c')
      const r = rng(77); for (let i = 0; i < 26; i++) { const a = i * 2.4, l = r(0.26, 0.46), o = r(0.05, 0.2), x = Math.cos(a), z = Math.sin(a) * 0.7, tip = V(x * o, 0.18 + l, z * o); K.add(tube([[x * 0.01, 0.15, z * 0.01], [x * o * 0.35, 0.18 + l * 0.55, z * o * 0.35], tip.toArray()], 0.0013, { seg: 8, rs: 4 }), 'leaf', '#b9924e'); const col = ['#e8c987', '#f0ddb0', '#d98f6a', '#c9a35a'][i % 4]; K.add(new THREE.SphereGeometry(1, 8, 6), 'leaf', col, { p: tip.toArray(), s: i % 4 === 2 ? [0.013, 0.013, 0.013] : [0.007, 0.034, 0.007], r: [z * o * 2, 0, -x * o * 2] }) }
    })
  })
  // the stool the worry bowl stands on, by the fire
  K.at({ p: [2.55, 0, 0.62] }, () => { K.add(round([[0, 0], [0.185, 0], [0.194, 0.008], [0.19, 0.03], [0, 0.026]], 48), 'wood', '@wood*0.9', { p: [0, 0.42, 0] }); for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; K.add(cyl(0.015, 0.011, 0.43, 14), 'wood', '@wood*0.8', { p: [Math.cos(a) * 0.135, 0.212, Math.sin(a) * 0.135], r: [Math.sin(a) * -0.13, 0, Math.cos(a) * 0.13] }) } })
}
/** In the corner between the door and the fire, until you move it. */
function standLamp(K) {
  K.at({ p: [LAMP.x, 0, LAMP.z] }, () => {
    K.add(lathe([[0, 0], [0.14, 0], [0.142, 0.012], [0.03, 0.028], [0, 0.03]], { seg: 40 }), 'iron', '#3a3632')
    K.add(tube([[0, 0.02, 0], [0, 0.8, 0], [0, 1.43, 0]], 0.0095, { seg: 16, rs: 12 }), 'brass', '#8f7448')
  })
}
/** Pleated shade that lights from inside. Origin at the bulb. */
export function shade(M, r0 = 0.13, r1 = 0.19, h = 0.23, color = '#d8c6a4') {
  const g = new THREE.Group(), n = 72
  const geo = sheet(n * 2, 1, (u, v) => {
    const a = u * Math.PI * 2, k = (r0 + (r1 - r0) * v) * (1 + (Math.round(u * n * 2) % 2 ? 0.012 : -0.012))
    return V(Math.cos(a) * k, h * (0.62 - v), -Math.sin(a) * k)
  }, { lu: 1.2, lv: h })
  const m = new THREE.MeshStandardMaterial({ map: M.linen.map, color, side: THREE.DoubleSide, roughness: 0.95, emissive: new THREE.Color(1, 0.6, 0.3), emissiveMap: M.linen.map, emissiveIntensity: 1 })
  const s = new THREE.Mesh(geo, m); s.name = 'shade'; s.userData.lit = 0.62
  const b = new THREE.Mesh(new THREE.SphereGeometry(0.028, 20, 14), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.74, 0.46).multiplyScalar(6) })); b.name = 'bulb'
  g.add(s, b, halo(r1 * 5.4)); return g
}
