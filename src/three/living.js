// The living room: the bed at one end, a desk and a wardrobe; at the other a fire, a sofa, a wall of books and the big window.
import * as THREE from 'three'
import { V, box, cyl, lathe, round, tube, sheet, pillow, fbm, rng, xf } from './geo'
import { windowSet, bookshelf, hearth, sofaRug } from './set'
import { shellOf, floorPlane, vault, casement } from './shell'
import { carcass, drawer, hinged, kit, tray } from './fittings'
import { ROOMS, WINDOWS, MORE, SWAP, ROOMY, SCREEN } from './plan'
import * as BD from './bedroom'
import { living as lived, halo } from './cosy'

const [, , L, D] = ROOMS.living.size
/** Shelves and hearth were drawn against one long wall; a zone turns them onto the wall they live on. */
export const ZONE = { n: { p: [0, 0, 0], r: 0 }, books: { p: [L, 0, -5.75], r: -Math.PI / 2 }, fire: { p: [L, 0, -7.43], r: -Math.PI / 2 }, bed: { p: [-0.4, 0, 0], r: 0 }, desk: { p: [7.13 + SWAP, 0, D], r: Math.PI } }
const m4 = new THREE.Matrix4(), yAx = V(0, 1, 0)
export function zoned(zone, [x, y, z]) { const o = ZONE[zone]; return V(x, y, z).applyMatrix4(m4.makeRotationAxis(yAx, o.r).setPosition(...o.p)) }
export const zdir = (zone, [x, y, z]) => V(x, y, z).applyAxisAngle(yAx, ZONE[zone].r)

export function livingShell(K) {
  floorPlane(K, ROOMS.living.size, 'slate', '@floor')
  shellOf(K, 'living', { ceiling: false, finish: 'oak', mat: 'pine' })
  corner(K); frame(K)
}
/** The end you sleep in: an open oak screen between it and the rest of the room.
 *  The screen stops short of the line from the pillow to the television. */
function corner(K) {
  const { x, z0, z1, h } = SCREEN
  for (const z of [z0 + 0.03, z1 - 0.03]) K.add(box(0.07, h, 0.06, { r: 0.006, grain: 'y' }), 'wood', '#d8b083', { p: [x, h / 2, z] })
  for (const y of [0.09, h - 0.04]) K.add(box(0.06, 0.07, z1 - z0, { r: 0.006, grain: 'z' }), 'wood', '#d8b083', { p: [x, y, (z0 + z1) / 2] })
  for (let i = 1; i < 11; i++) K.add(box(0.045, h - 0.16, 0.026, { r: 0.004, grain: 'y', seg: 1 }), 'wood', '#e6c398', { p: [x, h / 2 + 0.02, z0 + 0.03 + (i * (z1 - z0 - 0.06)) / 11] })
}
/** What holds the roof up where the bed ends and the room begins: two posts, the beam they carry, and a brace in each corner. You walk through it from one part to the other. */
const FRAME = { x: SCREEN.x, W: 0.14, C: '#cfa678', Y: 2.5, a: 1.22, b: D - 0.07 }
function frame(K) {
  const { x, W, C, a, b } = FRAME
  for (const [z, h] of [[a, 3.0], [b, 3.5]]) K.add(box(W, h, W, { r: 0.012, grain: 'y' }), 'wood', C, { p: [x, h / 2, z] }).add(box(W + 0.05, 0.07, W + (z === b ? 0.025 : 0.05), { r: 0.008 }), 'wood', C, { p: [x, 0.035, z - (z === b ? 0.0125 : 0)] })
}
/** The beam and its braces come off with the roof. */
function tie(K) {
  const { x, W, C, Y, a, b } = FRAME
  K.add(box(W, 0.17, b - a, { r: 0.012, grain: 'z' }), 'wood', C, { p: [x, Y, (a + b) / 2] })
  for (const [z, s] of [[a, 1], [b, -1]]) { const n = 14, curve = Array.from({ length: n + 1 }, (_, i) => { const t = i / n, q = t * Math.PI / 2; return [0.05 + 0.6 * (1 - Math.cos(q)), Y - 0.72 + 0.66 * Math.sin(q)] }), o = new THREE.Shape([...curve.map(([u, v]) => new THREE.Vector2(u, v)), ...curve.reverse().map(([u, v]) => new THREE.Vector2(u - 0.02, v + 0.115))]) // sawn from a bent branch: thick in the middle, thin where it is let in
    const g = new THREE.ExtrudeGeometry(o, { depth: 0.07, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 1, curveSegments: 1 }); K.add(g, 'wood', C, { p: [x - s * 0.035, 0, z], r: [0, s > 0 ? -Math.PI / 2 : Math.PI / 2, 0] }) }
}
/** Over the desk: the wall there is an outside one. */
function deskWindow(K) { const w = WINDOWS.desk; K.at({ p: [L, 0, D], r: [0, Math.PI, 0] }, () => casement(K, { ...w, x0: L - w.x1, x1: L - w.x0 }, { sill: 0.18 })) }
export const roof = (M) => kit(M, (K) => { vault(K, ROOMS.living.size[0], L); tie(K) })
export const jobs = [[livingShell], [windowSet], [deskWindow], [bookshelf, 'books'], [hearth, 'fire'], [sofaRug, 'rug'], [lowTable, 'low'], [standLamp, 'lamp'], [lounge], [lived], ...BD.jobs]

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

export const LAMP = { x: 8.76, z: 0.98 }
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
  K.at({ p: [8.38, 0, 4.4] }, () => { K.add(round([[0, 0], [0.185, 0], [0.194, 0.008], [0.19, 0.03], [0, 0.026]], 48), 'wood', '@wood*0.9', { p: [0, 0.42, 0] }); for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.5; K.add(cyl(0.015, 0.011, 0.43, 14), 'wood', '@wood*0.8', { p: [Math.cos(a) * 0.135, 0.212, Math.sin(a) * 0.135], r: [Math.sin(a) * -0.13, 0, Math.cos(a) * 0.13] }) } })
}
/** In the corner beside the bookcase, across the room from the desk, until you move it. */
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
