import * as THREE from 'three'
import { water, caustic } from './water'
import { V, rng, smooth, box, cyl, lathe, tube, sheet, folded, noise, mesh, ell, cap, sm } from './geo'
import { paper } from './clothes'
import { closet, closetParts, closetThings, inRobe } from './closet'
import { plantPot, spider, basket } from './set'
import { shellOf, floorPlane, casement } from './shell'
import { kit, part, hinged, jet, spray, wallSwitch, bottle, running, pool, hops, plug, drain, bubbles, spill, film, raft, flask, beads } from './fittings'
import { flame, steam, canvasTex, time } from './fx'
import { halo } from './cosy'
import { BATH_BASKET, ROOMS, WINDOWS } from './plan'

const PI = Math.PI
/** Shower glass: clear where you look through it, a mirror where you look along it, with a frosted band at waist height so you see it is there. */
const pane = () => {
  const m = new THREE.MeshStandardMaterial({ color: '#dfeeea', roughness: 0.06, transparent: true, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.4, map: canvasTex(64, 512, (c) => {
    c.fillStyle = 'rgba(200,226,220,.07)'; c.fillRect(0, 0, 64, 512); c.fillStyle = 'rgba(232,238,232,.17)'; c.fillRect(0, 214, 64, 104); c.fillRect(0, 204, 64, 4); c.fillRect(0, 324, 64, 4)
  }) })
  m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'diffuseColor.a = mix(diffuseColor.a, 1., .04 + .8 * pow(1. - abs(dot(normal, normalize(vViewPosition))), 5.));\n#include <opaque_fragment>') }
  m.customProgramCacheKey = () => 'pane'
  return m
}
/** The washstand, seen from in front of it: how far along the wall, how high its floor and its shelf are, how deep. */
const BOWL_Z = 0.236, OVAL = 0.84 // the basin is an oval, so there is room behind it for the tap
const VANITY = { x: [-0.145, 0.865], y: 0.2, shelf: 0.49, d: 0.42 }
/** The one towel rail: on the door wall, in the room's own measure. */
/** A towel over the rail, both ends of it; the rail is its origin. */
const overRail = (w, l, s) => sheet(34, 54, (a, v) => { const t = v - 0.42, o = Math.max(0, Math.abs(t) - 0.018), k = o * 2; return V((a - 0.5) * w * (1 - k * 0.05), 0.0135 - o * l * 1.75, (t > 0 ? 0.017 + k * 0.02 : -0.014 - k * 0.012) + Math.sin(a * 13 + s) * 0.008 * k + Math.sin(a * 5 + s) * 0.006 * k) }, { lu: w, lv: l * 2 })
const RAIL = { x0: 3.71, x1: 4.69, y: 1.36, z: 3.765, wall: 3.84 }
/** The cabinet over the basin, along the washstand from its middle. */
const CAB = { x: 0.36, y: 1.28, w: 0.92, h: 0.68, d: 0.2 }
export const BATH = { W: 6.4, D: 3.84, win: WINDOWS.bath, tub: { x: 1.5, z: 0.56, y: 0.56 }, loo: 2.1, shower: { x: 5.93, z: 0.47, x0: 5.43 } }

const steel = '#d5dad9', oak = '#815838', jade = '#436959'
const showerNozzles = [8, 14, 20].flatMap((count, row) => Array.from({ length: count }, (_, i) => [
  i * 2 * PI / count, 0.024 + row * 0.033,
]))

/** One tap for all three: a round column, a short curved spout, and a flat lever on top. Lift the lever and it runs; turn it to the red side and it runs warm.
 *  h: how tall the column is. spout: points from the column to where the water leaves, z being forward. */
function mixer(M, at, rot, h, spout) {
  const g = new THREE.Group(), turn = new THREE.Group(), lever = new THREE.Group(), R = 0.021
  g.position.set(...at); g.rotation.set(...rot); turn.position.y = h
  g.add(kit(M, (K) => {
    K.add(lathe([[0, 0], [R + 0.009, 0], [R + 0.009, 0.004], [R + 0.004, 0.008], [R, 0.009], [R, h - 0.0015], [R - 0.0015, h], [0, h]], { seg: 40 }), 'chrome', steel)
    if (spout) { K.add(tube(spout, 0.0125, { seg: 40, rs: 18 }), 'chrome', steel); const e = spout.at(-1); K.add(cyl(0.0137, 0.0137, 0.01, 24), 'chrome', steel, { p: [e[0], e[1] + 0.004, e[2]] }); K.add(cyl(0.0095, 0.0095, 0.002, 20), 'iron', '#35322d', { p: [e[0], e[1] - 0.0016, e[2]] }) }
    for (const [s, c] of [[-1, '#c23a2c'], [1, '#2f74b5']]) K.add(new THREE.CircleGeometry(0.0048, 20, s < 0 ? PI / 2 : -PI / 2, PI), 'plastic', c, { p: [s * 0.0002, h - 0.014, R + 0.0004] }) // half red, half blue
  }), turn)
  turn.add(kit(M, (K) => K.add(lathe([[0, 0.0012], [R - 0.0015, 0.0012], [R, 0.0028], [R, 0.017], [R * 0.9, 0.0225], [R * 0.55, 0.0265], [0, 0.0275]], { seg: 40 }), 'chrome', steel)), lever)
  lever.position.set(0, 0.021, -0.008)
  lever.add(kit(M, (K) => { K.add(box(0.03, 0.0085, 0.088, { r: 0.004, seg: 4 }), 'chrome', steel, { p: [0, 0.006, 0.036] }); K.add(box(0.022, 0.014, 0.026, { r: 0.005, seg: 3 }), 'chrome', steel, { p: [0, 0, 0.008] }) }))
  return { g, flow: (k) => { lever.rotation.x = -k * 0.4 }, heat: (k) => { turn.rotation.y = 0.5 - k } }
}

/** The outline of the bath: between an ellipse and a box. How far out it is in this direction. */
const bulge = (c, s) => Math.pow(Math.abs(c) ** 2.7 + Math.abs(s) ** 2.7, -1 / 2.7)
/** How much wider it is than at the bottom, v of the way up. */
const flare = (v) => (0.62 + 0.38 * Math.pow(v, 0.55)) * (1 + 0.05 * v)
// the inside of the bath at a height: half its length and half its width, so water always meets the enamel
const inside = (y) => { const e = flare(Math.min(1, Math.max(0, (y - 0.185) / 0.375))); return [0.792 * e, 0.352 * e] }
const oval = (seg = 72) => {
  const g = new THREE.CircleGeometry(1, seg), p = g.attributes.position
  for (let i = 1; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), k = bulge(x, y); p.setXY(i, x * k, y * k) }
  return g.rotateX(-PI / 2)
}
// the lavatory's bowl, ring by ring from the rim down into the trap: height, half width, half length, how far back
const BOWL = [[0.397, 0.141, 0.186, 0.395], [0.388, 0.135, 0.18, 0.395], [0.374, 0.139, 0.184, 0.395], [0.345, 0.123, 0.161, 0.393], [0.315, 0.102, 0.131, 0.388], [0.288, 0.081, 0.1, 0.381], [0.262, 0.068, 0.08, 0.372], [0.235, 0.06, 0.066, 0.36], [0.205, 0.053, 0.055, 0.346], [0.175, 0.046, 0.047, 0.33], [0.15, 0.04, 0.041, 0.31]]
const ringAt = (y) => {
  const i = Math.max(0, Math.min(BOWL.length - 2, BOWL.findIndex((r) => r[0] <= y) - 1)), a = BOWL[i], b = BOWL[i + 1], t = (a[0] - y) / (a[0] - b[0])
  return a.map((q, j) => q + (b[j] - q) * t)
}
const bowlSkin = (y0, y1, inset, n = 26) => sheet(56, n, (a, v) => {
  const [y, rx, rz, z] = ringAt(y0 + (y1 - y0) * v), t = -a * PI * 2
  return V(Math.cos(t) * (rx - inset), y, z + Math.sin(t) * (rz - inset))
}, { lu: 0.9, lv: 0.4 })

export function bathroom(K) {
  const { W, D, win, tub } = BATH
  floorPlane(K, ROOMS.bath.size, 'stone', '#a99b84', 0.62)
  shellOf(K, 'bath', { finish: 'tiles' })
  const [x0, z0, x1, z1] = ROOMS.bath.size, nx = 10, nz = 8, r = rng(5)
  const dx = (x1 - x0) / nx, dz = (z1 - z0) / nz
  // limestone, laid like brickwork: every slab a little different from the next
  for (let z = 0; z < nz; z++) for (let x = 0; x <= nx; x++) {
    const a = Math.max(x0, x0 + (x - (z % 2) / 2) * dx), b = Math.min(x1, x0 + (x + 1 - (z % 2) / 2) * dx); if (b - a < 0.05) continue
    K.add(new THREE.PlaneGeometry(b - a - 0.006, dz - 0.006), 'polished', new THREE.Color('#cfc2aa').multiplyScalar(r(0.9, 1.04)), { p: [(a + b) / 2, 0.001, z0 + (z + 0.5) * dz], r: [-PI / 2, 0, 0] })
  }
  casement(K, win, { sill: 0.12, architrave: true })
  plantPot(K, [win.x1 - 0.16, win.y0, -0.03], 0.045, 0.07, '#a8674a'); spider(K, [win.x1 - 0.16, win.y0 + 0.062, -0.03], 21) // likes the damp and half shade, and is safe for the pets

  // roll-top bath: one skin outside, one inside. The outside goes right down to the floor, so nothing collects under it
  const L = 0.82, H = tub.y
  const skin = (inset, inside) => sheet(72, inside ? 32 : 22, (a, q) => {
    const v = inside ? Math.max(0, (q - 0.2) / 0.8) ** 1.5 : q // inside, the first of it is the bottom you lie on: one piece with the sides
    const th = a * PI * 2, e = inside && q < 0.2 ? flare(0) * Math.max(0.001, q / 0.2) : flare(v), rx = (L - inset) * e, rz = (0.38 - inset) * e, c = Math.cos(th), s = Math.sin(th), k = bulge(c, s)
    const y0 = inside ? 0.185 : 0
    return V(c * k * rx, y0 + v * (H - y0), (inside ? 1 : -1) * -s * k * rz)
  }, { lu: 3.6, lv: 0.5 })
  K.at({ p: [tub.x, 0, tub.z] }, () => {
    K.add(skin(0, false), 'enamel', '#a3ab95'); K.add(skin(0.028, true), 'enamel', '#f1e4cb')
    const rim = Array.from({ length: 48 }, (_, i) => {
      const th = (i / 48) * Math.PI * 2, c = Math.cos(th), s = Math.sin(th), k = bulge(c, s)
      return [c * k * (L - 0.01) * 1.05, H, s * k * 0.365 * 1.05]
    })
    K.add(tube(rim, 0.021, { seg: 160, rs: 12, closed: true }), 'enamel', '#ddd8cc')
    drain(K, [-0.45, 0.186, 0], 0.026, 'chrome', steel)
    K.at({ p: [-0.784, 0.514, 0], r: [0, 0, -PI / 2 - 0.16] }, () => {
      K.add(lathe([[0, 0.006], [0.026, 0.005], [0.031, 0.002], [0.032, 0]], { seg: 32 }), 'chrome', steel)
      for (let i = 0; i < 6; i++) K.add(cyl(0.0042, 0.0042, 0.001, 10), 'iron', '#141210', { p: [Math.cos(i * 1.047) * 0.014, 0.0062, Math.sin(i * 1.047) * 0.014] })
    })
  })
  // the washstand: a cabinet hung on the wall with the floor clear under it, two doors, a stone top and a basin standing on it
  K.at({ p: [0, 0, 2.28], r: [0, Math.PI / 2, 0] }, () => {
    const [x0, x1] = VANITY.x, y0 = VANITY.y, y1 = 0.772, d = VANITY.d, m = (x0 + x1) / 2
    for (const x of [x0 + 0.009, m, x1 - 0.009]) K.add(box(0.018, y1 - y0, d, { r: 0.002, grain: 'y' }), 'wood', oak, { p: [x, (y0 + y1) / 2, d / 2] })
    K.add(box(x1 - x0, 0.018, d, { r: 0.002 }), 'wood', oak, { p: [m, y0 + 0.009, d / 2] }); K.add(box(x1 - x0, 0.016, d - 0.03, { r: 0.002 }), 'wood', oak, { p: [m, VANITY.shelf, d / 2 - 0.01] }); K.add(box(x1 - x0, y1 - y0, 0.01, { r: 0 }), 'wood', '#c79f70', { p: [m, (y0 + y1) / 2, 0.02] })
    K.add(box(x1 - x0 + 0.05, 0.034, d + 0.045, { r: 0.012, seg: 4 }), 'enamel', '#e2d8c9', { p: [m, 0.789, d / 2 + 0.012] })
    K.add(box(x1 - x0 + 0.05, 0.09, 0.014, { r: 0.005 }), 'enamel', '#e2d8c9', { p: [m, 0.85, 0.007] })
    K.add(lathe([[0, 0.02], [0.1, 0.02], [0.17, 0.07], [0.186, 0.13], [0.192, 0.134], [0.198, 0.13], [0.192, 0.08], [0.17, 0.03], [0.15, 0.003], [0, 0]].reverse(), { seg: 64 }), 'enamel', '#e9e4da', { p: [0.36, 0.806, BOWL_Z], s: [1, 1, OVAL] })
    drain(K, [0.36, 0.827, BOWL_Z], 0.02, 'chrome', steel)
    K.at({ p: [0.36, 0.906, 0.0855], r: [PI / 2 - 0.28, 0, 0] }, () => {
      K.add(lathe([[0, 0.003], [0.009, 0.003], [0.013, 0.001], [0.0135, 0]], { seg: 24 }), 'chrome', steel)
      K.add(cyl(0.0065, 0.0065, 0.001, 18), 'iron', '#141210', { p: [0, 0.0032, 0] })
    })
    // a slate dish for what stands by the tap
    K.add(box(0.29, 0.008, 0.14, { r: 0.004, seg: 3 }), 'stone', '#8fa39c', { p: [0.015, 0.81, 0.13] })
    K.add(box(0.109, 0.013, 0.205, { r: 0.006 }), 'glaze', '#d19c75', { p: [0.691, 0.812, 0.178] })
    K.add(lathe([[0, 0], [0.032, 0], [0.037, 0.071], [0.032, 0.071], [0.028, 0.006], [0, 0.006]], { seg: 28 }), 'glaze', '#5c7968', { p: [0.691, 0.818, 0.118] })
    cabinet(K)
  })
  // lavatory; seat, lid and button are parts
  K.at({ p: [W, 0, BATH.loo], r: [0, -PI / 2, 0] }, () => {
    const c = '#ddd8cc'
    K.add(mesh((p) => {
      const o = sm(ell(p, [0, 0.335, 0.37], [0.185, 0.15, 0.25]), cap(p, [0, 0.29, 0.16], [0, 0.245, 0.3], 0.12, 0.15), 0.1)
      return Math.max(o, p[1] - 0.395, -p[1], -ell(p, [0, 0.42, 0.395], [0.15, 0.16, 0.195]), -cap(p, [0, 0.3, 0.385], [0, 0.17, 0.325], 0.09, 0.064))
    }, [-0.24, -0.01, 0.04], [0.24, 0.42, 0.66], 0.014), 'enamel', c)
    K.add(bowlSkin(0.397, 0.19, 0), 'enamel', '#e6e3da'); K.add(bowlSkin(0.19, 0.151, 0, 5), 'enamel', '#8d8b84'); K.add(cyl(0.043, 0.043, 0.002, 24), 'iron', '#191817', { p: [0, 0.153, 0.311] })
    K.add(box(0.4, 0.77, 0.17, { r: 0.02, seg: 4 }), 'enamel', c, { p: [0, 0.385, 0.1] }); K.add(box(0.42, 0.03, 0.19, { r: 0.01 }), 'enamel', c, { p: [0, 0.785, 0.1] })
    for (const s of [-1, 1]) {
      K.add(cyl(0.009, 0.009, 0.03, 14), 'chrome', steel, { p: [s * 0.075, 0.415, 0.2], r: [0, 0, PI / 2] })
    }
    // paper on its holder, a small bin, the bracket and valve for the hand shower
    K.add(tube([[-0.42, 0.72, 0.004], [-0.42, 0.72, 0.075], [-0.5, 0.72, 0.075]], 0.006, { seg: 16, rs: 8 }), 'chrome', steel)
    K.add(box(0.05, 0.07, 0.012, { r: 0.004 }), 'chrome', steel, { p: [SH.x, SH.y - 0.02, 0.006] })
    K.add(tube([[SH.x - 0.018, SH.y - 0.01, 0.01], [SH.x - 0.02, SH.y - 0.01, 0.042], [SH.x + 0.02, SH.y - 0.01, 0.042], [SH.x + 0.018, SH.y - 0.01, 0.01]], 0.004, { seg: 18, rs: 8 }), 'chrome', steel)
    K.add(cyl(0.016, 0.018, 0.03, 20), 'chrome', steel, { p: [SH.x, 0.42, 0.015], r: [PI / 2, 0, 0] })
  })
  for (const x of [RAIL.x0 + 0.02, RAIL.x1 - 0.02]) { K.add(cyl(0.024, 0.024, 0.008, 28), 'chrome', steel, { p: [x, RAIL.y, RAIL.wall - 0.004], r: [PI / 2, 0, 0] }); K.add(cyl(0.009, 0.009, RAIL.wall - RAIL.z, 18), 'chrome', steel, { p: [x, RAIL.y, (RAIL.wall + RAIL.z) / 2], r: [PI / 2, 0, 0] }) }
  K.add(cyl(0.011, 0.011, RAIL.x1 - RAIL.x0, 20), 'chrome', steel, { p: [(RAIL.x0 + RAIL.x1) / 2, RAIL.y, RAIL.z], r: [0, 0, PI / 2] })
  for (const x of [RAIL.x0, RAIL.x1]) K.add(new THREE.SphereGeometry(0.0135, 20, 14), 'chrome', steel, { p: [x, RAIL.y, RAIL.z] })
  closet(K)
  basket(K, [BATH_BASKET[0], 0, BATH_BASKET[1]], 0.15, 0.42)
  // shower: tray, mixer, rail, hand set, big head, a shelf of bottles
  K.at({ p: [BATH.shower.x, 0, BATH.shower.z] }, () => {
    const b = steel, wx = W - BATH.shower.x
    K.add(box(0.94, 0.05, 0.935, { r: 0.004 }), 'enamel', '#ddd8cc', { p: [0, 0.025, -0.0025] })
    for (const s of [-1, 1]) { K.add(box(0.94, 0.02, 0.026, { r: 0.006, seg: 3 }), 'enamel', '#ddd8cc', { p: [0, 0.055, s * 0.4515] }); K.add(box(0.026, 0.02, 0.92, { r: 0.006, seg: 3 }), 'enamel', '#ddd8cc', { p: [s * 0.457, 0.055, 0] }) } // a lip all round, to keep the water in
    drain(K, [0, 0.0505, 0], 0.05, 'chrome', steel)
    K.add(cyl(0.04, 0.04, 0.0016, 32), 'chrome', steel, { p: [0, 0.0526, 0] }) // a strainer over it
    for (let q = 0; q < 2; q++) for (let i = 0; i < 6 + q * 6; i++) {
      const a = (i / (6 + q * 6)) * 6.283
      K.add(cyl(0.0035, 0.0035, 0.001, 8), 'iron', '#141210', { p: [Math.cos(a) * (0.014 + q * 0.014), 0.0532, Math.sin(a) * (0.014 + q * 0.014)] })
    }
    K.add(box(0.94, 0.8, 0.014, { r: 0 }), 'tile', '@tiles', { p: [0, 1.62, -0.455] }); K.add(box(0.014, 0.8, 0.92, { r: 0 }), 'tile', '@tiles', { p: [wx - 0.007, 1.62, 0] }) // up to the top of the frame
    K.add(tube([[wx - 0.03, 1.09, 0], [wx - 0.03, 1.8, 0], [wx - 0.03, 2.16, 0], [wx - 0.09, 2.22, 0], [0.12, 2.22, 0], [0.02, 2.2, 0], [0, 2.15, 0]], 0.0105, { seg: 60, rs: 12 }), 'chrome', steel)
    K.add(lathe([[0, 0.02], [0.02, 0.018], [0.11, 0.006], [0.115, 0], [0, -0.003]], { seg: 48 }), 'chrome', steel, { p: [0, 2.13, 0] })
    for (const [angle, radius] of showerNozzles) {
      K.add(cyl(0.0028, 0.0028, 0.002, 6), 'iron', '#383532', { p: [radius * Math.cos(angle), 2.126, radius * Math.sin(angle)] })
    }
    for (const y of [1.4, 2.02]) { K.add(cyl(0.0065, 0.0065, 0.03, 14), 'chrome', b, { p: [wx - 0.016, y, 0], r: [0, 0, PI / 2] }); K.add(cyl(0.016, 0.016, 0.006, 22), 'chrome', b, { p: [wx - 0.017, y, 0], r: [0, 0, PI / 2] }); K.add(cyl(0.0145, 0.0145, 0.022, 20), 'chrome', b, { p: [wx - 0.03, y, 0] }) } // held to the tiles
    K.add(box(0.34, 0.016, 0.1, { r: 0.004 }), 'ceramic', '@tiles*0.8', { p: [-0.1, 1.12, -0.4] })
    for (let i = 0; i < 2; i++) K.add(tube([[-0.262, 1.15 + i * 0.03, -0.356], [0.062, 1.15 + i * 0.03, -0.356]], 0.0028, { seg: 4, rs: 6 }), 'chrome', steel)
  })
  // a mat to step out on to, by the bath and by the shower: thick cotton, woven in ribs inside a plain border
  for (const [x, w] of [[1.5, 0.92], [5.9, 0.84]]) {
    K.add(box(w, 0.018, 0.54, { r: 0.008, seg: 3 }), 'rug', '#d9cdb6', { p: [x, 0.0095, 1.34] })
    for (let i = 0; i < 13; i++) K.add(box(w - 0.12, 0.013, 0.0345, { r: 0.0045, seg: 3 }), 'rug', i % 12 === 0 ? '#a9b7a6' : '#e4dac5', { p: [x, 0.0175, 1.34 + (i - 6) * 0.0335] })
  }
}


const SH = { x: 0.33, y: 0.78 } // where the hand shower hangs, in the lavatory's own frame
// open-backed cabinet over the basin, in the basin's frame; its door is a part
function cabinet(K) {
  const { w, h, d } = CAB, c = '@wood*0.74'
  K.at({ p: [CAB.x, CAB.y, 0] }, () => {
    K.add(box(w, h, 0.008, { r: 0 }), 'wood', '@wood*0.6', { p: [0, h / 2, 0.004] })
    for (const s of [-1, 1]) K.add(box(0.016, h, d, { r: 0.002, grain: 'y' }), 'wood', c, { p: [(s * (w - 0.016)) / 2, h / 2, d / 2] })
    for (const y of [0.008, 0.24, 0.46, h - 0.008]) K.add(box(w - 0.03, 0.013, d - 0.006, { r: 0.001 }), 'wood', c, { p: [0, y, d / 2 - 0.002] })
  })
}

/** The water in the tub, with its foam, steam and light. */
function tubWater(M, g, P) {
  const { tub } = BATH
  const w = new THREE.Mesh(oval(), water('#5d8a84', 0.36, 3, false, { deep: '#2d5e5b' }))
  const bath = new THREE.Group(); bath.position.set(tub.x, 0, tub.z); bath.userData.air = true // all that floats, so it can tilt as one
  const st = [steam(0.7, 0.8, 0.13), steam(0.5, 0.6, 0.11)]
  st.forEach((s, i) => { s.position.set(tub.x - 0.25 + i * 0.45, tub.y, tub.z); s.visible = false })
  // a drift of bubbles on the water
  const r = (a, b) => a + Math.random() * (b - a), N = 170, foam = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 4, 0, PI * 2, 0, PI / 2), film(0.3), N), lather = raft(), m = new THREE.Matrix4()
  for (let i = 0; i < N; i++) {
    const a = r(0, 6.283), q = Math.sqrt(r(0.1, 1)), s = 0.005 + Math.pow(Math.random(), 2.4) * 0.022
    foam.setMatrixAt(i, m.makeScale(s, s, s).setPosition(Math.cos(a) * q * 0.68, r(0, 0.02), Math.sin(a) * q * 0.27))
  }
  foam.visible = false; foam.frustumCulled = false
  const jt = jet([tub.x - 0.6, 0.79, tub.z], 0.5, 0.011), flow = running(), whirl = new THREE.Mesh(pool(4, 0.12), flow); whirl.scale.setScalar(0.085); whirl.visible = false; whirl.userData.air = true
  const dance = M.tier > 0 ? caustic(1, 0.16, 9) : new THREE.Group(); dance.position.set(tub.x, 0.19, tub.z); dance.scale.set(0.49, 1, 0.22)
  bath.add(w, foam, lather); g.add(bath, ...st, jt, whirl, dance)
  /** 0 empty, 1 full. more: how far it has risen because you are in it, in metres. */
  P.fill = (k, more = 0) => {
    w.visible = k > 0.01
    dance.visible = k > 0.12
    const y = P.level = 0.19 + k * 0.29 + more, [a, b] = inside(y); bath.position.y = y
    w.scale.set(a - 0.001, 1, b - 0.001); lather.scale.copy(w.scale); foam.position.y = 0.004; lather.position.y = 0.005
    w.material.opacity = 0.1 + 0.42 * (1 - Math.exp(-(y - 0.19) * 7)) // the deeper it stands, the less of the enamel comes through
    whirl.position.set(tub.x - 0.45, y + 0.003, tub.z)
    jt.userData.drop = 0.79 - Math.max(y, 0.24)
  }
  /** How much slower it rises here than halfway up: the same water has more room to spread. */
  P.spread = (k) => { const [a, b] = inside(0.19 + k * 0.29), [c, d] = inside(0.335); return (c * d) / (a * b) }
  P.sway = (a, stir) => { bath.rotation.z = a; w.material.userData.u.uShiver.value = 1 + stir * 3 }
  P.whirl = (on) => { whirl.visible = on }
  P.foam = (k) => { foam.visible = k > 0.02 && w.visible; foam.count = Math.round(N * k); lather.userData.set(w.visible ? k : 0) }
  P.fill(0)
  return { jt, flow, st }
}
/** A squeezed tube, lying down: round at the neck, flat and wide at the crimped end. */
function toothpaste(K) {
  const R = 0.0165, N = 28, LONG = 0.125, y = R + 0.0005, ring = (v, grow = 0) => { // v: 0 the crimp, 1 the shoulder
    const e = smooth(0.02, 0.85, v), wide = 0.0255 + (R - 0.0255) * e + grow, high = 0.0012 + (R - 0.0012) * e - 0.0018 * Math.exp(-(((v - 0.52) / 0.1) ** 2)) + grow // a thumb has been here
    return (u) => { const a = u * PI * 2; return V(Math.cos(a) * wide, y - (R - high) * 0.75 + Math.sin(a) * high, (v - 0.5) * LONG) }
  }
  K.add(sheet(N, 28, (u, v) => ring(1 - v)(u)), 'enamel', '#eee7d8')
  for (const [a, b, c] of [[0.2, 0.34, '#6f9a86'], [0.37, 0.4, '#c98a6a'], [0.78, 0.93, '#6f9a86']]) K.add(sheet(N, 8, (u, v) => ring(b + (a - b) * v, 0.0003)(u)), 'enamel', c)
  K.add(box(0.052, 0.0026, 0.009, { r: 0.001 }), 'enamel', '#dcd3c0', { p: [0, y - R * 0.75, -LONG / 2 - 0.003] })
  for (let i = 0; i < 4; i++) K.add(box(0.0515, 0.0032, 0.0008, { r: 0 }), 'enamel', '#c3b9a4', { p: [0, y - R * 0.75, -LONG / 2 - 0.0062 + i * 0.002] })
  K.add(lathe([[R, 0], [R * 0.96, 0.002], [R * 0.6, 0.007], [0.0072, 0.0085], [0.0072, 0.011]], { seg: N }), 'enamel', '#eee7d8', { p: [0, y, LONG / 2], r: [PI / 2, 0, 0] })
  K.add(lathe([[0.0105, 0], [0.011, 0.0015], [0.0095, 0.0185], [0.0085, 0.02], [0, 0.02]], { seg: 22 }), 'enamel', '#6f9a86', { p: [0, y, LONG / 2 + 0.0085], r: [PI / 2, 0, 0] })
  for (let i = 0; i < 14; i++) { const a = (i / 14) * PI * 2; K.add(box(0.0012, 0.0012, 0.014, { r: 0 }), 'enamel', '#5d8472', { p: [Math.cos(a) * 0.0104, y + Math.sin(a) * 0.0104, LONG / 2 + 0.0185], r: [0, 0, a] }) }
}
/** Things to wash with, on the shower shelf, by the basin and in the cupboards; each can be carried off. */
function washThings(M, g, P, parts) {
  const { win } = BATH
  const wash = (id, name, use, p, draw, extra) => { const q = kit(M, draw); q.position.set(...p); q.userData.loose = { id, name, use, ...extra }; g.add(q) }
  wash('shampoo', 'shampoo', 'Use some shampoo', [BATH.shower.x - 0.21, 1.128, BATH.shower.z - 0.4], (K) => bottle(K, [0, 0, 0], 0.19, 0.027, '#7fb3a4', '#f1ede2', { label: '#eef3ec', ink: '#3f6b5e' }))
  wash('conditioner', 'conditioner', 'Use some conditioner', [BATH.shower.x - 0.13, 1.128, BATH.shower.z - 0.4], (K) => bottle(K, [0, 0, 0], 0.19, 0.027, '#e9dcd2', '#c98f7d', { label: '#c98f7d', ink: '#fbf3ea' }))
  wash('bodywash', 'body wash', 'Use some body wash', [BATH.shower.x - 0.045, 1.128, BATH.shower.z - 0.4], (K) => bottle(K, [0, 0, 0], 0.16, 0.03, '#e3b665', '#fbf5e8', { square: true, label: '#fbf5e8', ink: '#a5762b' }))
  // spares, in the washstand
  const under = (id, name, x, up, z, draw, extra) => wash(id, name, undefined, [z, (up ? VANITY.shelf + 0.009 : VANITY.y + 0.019), 2.28 - x], draw, extra)
  under('soapbox-2', 'handwash refill', -0.05, true, 0.3, K => bottle(K, [0, 0, 0], 0.18, 0.035, '#b9d3c4', '#f4efe4', { square: true, label: '#f4efe4', ink: '#5b7d6c' }))
  under('bathsalts', 'jar of bath salts', 0.1, true, 0.2, (K) => { K.add(cyl(0.04, 0.04, 0.09, 30), 'glaze', '#f3d3c6', { p: [0, 0.045, 0] }); K.add(cyl(0.036, 0.04, 0.022, 26), 'cork', '#d1a878', { p: [0, 0.1, 0] }) }, { level: true, use: 'Smell the salts', how: 'smell' })
  under('scrubber', 'cleaning brush', 0.36, false, 0.24, (K) => { K.add(box(0.16, 0.022, 0.05, { r: 0.009, seg: 3 }), 'wood', '#d9b486', { p: [0, 0.036, 0] }); for (let i = 0; i < 40; i++) K.add(cyl(0.0035, 0.0045, 0.026, 6), 'linen', '#f3e3c0', { p: [-0.068 + (i % 10) * 0.015, 0.013, -0.018 + Math.floor(i / 10) * 0.012] }) })
  // in the cabinet over the basin, seen from inside it: along, up from its floor, out from its back
  const USE = {}, shelf = (id, name, [x, y, z], draw, extra) => wash(id, name, USE[id][0], [z, CAB.y + y, 2.28 - CAB.x - x], draw, { level: true, how: USE[id][1], ...extra })
  const pump0 = (h, r, c, cap, o) => (K) => bottle(K, [0, 0, 0], h, r, c, cap, { ry: PI / 2, ...o })
  Object.assign(USE, { facewash: ['Wash your face with it', 'face'], lotion: ['Rub some in', 'cream'], cream: ['Rub some in', 'cream'], 'oil-1': ['Rub a little into your hair', 'oil'], perfume: ['Put some on your wrist', 'mist'], deodorant: ['Use the deodorant', 'mist'] })
  shelf('facewash', 'face wash', [-0.35, 0.016, 0.09], pump0(0.155, 0.024, '#a9cfd6', '#f3f6f4', { label: '#f3f6f4', ink: '#3f7482' })); shelf('lotion', 'moisturiser', [-0.24, 0.016, 0.09], pump0(0.15, 0.027, '#f1ebdf', '#8fae9a', { square: true, label: '#8fae9a', ink: '#f7f3e8' }))
  shelf('cream', 'pot of cream', [-0.13, 0.016, 0.09], (K) => { K.add(lathe([[0, 0], [0.03, 0], [0.033, 0.003], [0.033, 0.036], [0.031, 0.039], [0, 0.039]], { seg: 40 }), 'plastic', '#f0e6d6'); K.add(lathe([[0, 0], [0.0345, 0], [0.035, 0.001], [0.035, 0.013], [0.0335, 0.015], [0, 0.0155]], { seg: 40 }), 'chrome', steel, { p: [0, 0.0395, 0] }) })
  shelf('oil-1', 'bottle of oil', [-0.02, 0.016, 0.09], (K) => { // brown glass with a dropper
    K.add(flask([[0, 0.0001, 0.0001, 2], [0, 0.019, 0.019, 2], [0.002, 0.021, 0.021, 2], [0.062, 0.021, 0.021, 2], [0.07, 0.017, 0.017, 2], [0.076, 0.0095, 0.0095, 2], [0.082, 0.009, 0.009, 2]], { wide: 0.04 }), 'liquid', '#6b3412')
    K.add(new THREE.CylinderGeometry(0.0214, 0.0214, 0.034, 24, 1, true, -1, 2), 'paper', '#ecd9b4', { p: [0, 0.032, 0], r: [0, PI / 2, 0] }); K.add(cyl(0.0112, 0.0112, 0.016, 28), 'chrome', steel, { p: [0, 0.089, 0] }); K.add(lathe([[0, 0], [0.0075, 0], [0.0078, 0.012], [0.006, 0.024], [0, 0.028]], { seg: 24 }), 'plastic', '#2c2623', { p: [0, 0.097, 0] })
  })
  shelf('perfume', 'bottle of perfume', [0.1, 0.016, 0.09], (K) => { // heavy clear glass: a thick foot, the scent inside it, a bright collar and a cut stopper
    const wall = (x, y, z, k = 0) => flask([[y, 0.0001, 0.0001, 5], [y, x * 0.94, z * 0.92, 5], [y + 0.002, x, z, 5], [0.058 - k, x, z, 5], [0.066 - k, x * 0.9, z * 0.88, 4], [0.07 - k, 0.0001, 0.0001, 3]], { wide: 0.05, seg: 64 })
    K.at({ r: [0, PI / 2, 0] }, () => { K.add(wall(0.027, 0, 0.0165), 'glass', '#fff'); K.add(wall(0.0232, 0.0105, 0.0128, 0.013), 'liquid', '#e6b77c'); K.add(cyl(0.0009, 0.0009, 0.046, 6), 'plastic', '#f6efe2', { p: [0, 0.044, 0] })
      K.add(cyl(0.0092, 0.0092, 0.009, 32), 'chrome', steel, { p: [0, 0.0725, 0] }); K.add(cyl(0.0055, 0.0055, 0.006, 24), 'chrome', steel, { p: [0, 0.079, 0] }); K.add(box(0.025, 0.024, 0.02, { r: 0.0035, seg: 2 }), 'glass', '#fff', { p: [0, 0.0935, 0] }); K.add(box(0.012, 0.014, 0.01, { r: 0.002 }), 'chrome', '#e8c79a', { p: [0, 0.0915, 0] }) })
  })
  { // a tall oval deodorant, pinched where you hold it, with a high domed cap: one cut like this for a man, a softer one for a woman
    const make = (man) => kit(M, (K) => K.at({ r: [0, PI / 2, 0] }, () => { const [c, cap, band, p] = man ? ['#23303d', '#8f9aa3', '#3f86b8', 2.8] : ['#f3ece8', '#d9a3b4', '#b7748c', 2], w = man ? 0.03 : 0.0265, d = man ? 0.0185 : 0.0175, t = man ? 0.05 : 0.044
      K.add(flask([[0, 0.0001, 0.0001, p], [0, w * 0.88, d * 0.88, p], [0.003, w * 0.96, d * 0.96, p], [0.022, w, d, p], [0.05, w * (man ? 0.9 : 0.8), d * 0.9, p], [0.078, w * 0.93, d * 0.97, p], [0.094, w * 0.98, d, p], [0.0945, 0.0001, 0.0001, p]], { wide: 0.05 }), 'plastic', c)
      K.add(flask([[0.0948, w * 0.985, d, p], [0.0965, w, d * 1.02, p], [0.094 + t * 0.6, w * 0.97, d * 0.98, p], [0.094 + t * 0.85, w * 0.78, d * 0.8, p], [0.094 + t * 0.96, w * 0.45, d * 0.5, 2], [0.094 + t, 0.0001, 0.0001, 2]], { wide: 0.05 }), 'plastic', cap)
      K.add(flask([[0.024, w * 1.006, d * 1.01, p], [0.031, w * 0.99, d, p]], { wide: 0.05 }), 'plastic', band)
      K.add(box(0.02, 0.0035, 0.0006, { r: 0 }), 'paper', man ? '#dfe6ea' : band, { p: [0, 0.066, d * 0.95 + 0.0002] }); K.add(box(0.013, 0.0014, 0.0006, { r: 0 }), 'paper', man ? '#dfe6ea' : band, { p: [0, 0.0605, d * 0.935 + 0.0002] }) })), q = new THREE.Group(), pair = [make(false), make(true)]
    q.add(...pair); q.position.set(0.09, CAB.y + 0.016, 2.28 - CAB.x - 0.24); q.userData.loose = { id: 'deodorant', name: 'deodorant', use: USE.deodorant[0], how: 'mist', level: true }; g.add(q)
    P.sure = (build) => { pair[1].visible = build === 'man'; pair[0].visible = !pair[1].visible }; P.sure()
  }
  Object.assign(USE, { 'toothpaste': ['Brush your teeth', 'teeth'] }); wash('toothpaste', 'toothpaste', USE.toothpaste[0], [0.23, 0.831, 1.58], (K) => { toothpaste(K) }, { how: 'teeth', level: true })
  Object.assign(USE, { 'comb': ['Comb your hair', 'comb'] }); shelf('comb', 'comb', [-0.3, 0.247, 0.09], (K) => { K.add(box(0.022, 0.006, 0.15, { r: 0.002 }), 'wood', '#6d4a30', { p: [0.012, 0.003, 0] }); for (let i = 0; i < 18; i++) K.add(box(0.026, 0.004, 0.0028, { r: 0 }), 'wood', '#6d4a30', { p: [-0.01, 0.003, -0.068 + i * 0.008] }) })
  Object.assign(USE, { 'plasters': ['Put one on', 'plaster'] }); shelf('plasters', 'box of plasters', [0.3, 0.247, 0.09], (K) => K.add(box(0.05, 0.06, 0.11, { r: 0.003 }), 'enamel', '#d9cdb4', { p: [0, 0.03, 0] }))

  for (let i = 0; i < 2; i++) {
    const colour = ['#f3e7d2', '#9fc0ae'][i]
    const q = new THREE.Group(), fold = kit(M, (K) => K.add(folded(0.24 - i * 0.012, 0.18, 0.046, 20 + i), 'rug', colour))
    const drape = kit(M, (K) => K.add(overRail(0.24, 0.3, i * 3 + 1), 'rug', colour))
    drape.visible = false
    q.add(fold, drape)
    q.position.set(...inRobe(0.32 + i * 0.29, 1.4525, 0.28))
    Object.assign(q.userData, { colour, towel: { fold, drape },
      loose: { id: `towel-${i + 1}`, name: 'towel', soft: true, up: 'cloth', down: 'cloth',
        use: 'Dry your hands with it', how: 'dry' } })
    g.add(q)
  }
  wash('bubblebath', 'bubble bath', 'Pour some into the bath', [win.x0 + 0.34, win.y0 + 0.001, -0.02], (K) => bottle(K, [0, 0, 0], 0.17, 0.034, '#e9a7a0', '#f3ead8', { label: '#fbf6ea', ink: '#b86a66' }), { level: true, how: 'bubbles' })
  { // the duck: on the sill, or bobbing about on the water
    const q = kit(M, (K) => {
      const y = '#f7c62f'; K.add(new THREE.SphereGeometry(0.04, 36, 24).scale(1.25, 0.8, 0.98), 'enamel', y, { p: [0, 0.03, 0] }); K.add(new THREE.SphereGeometry(0.026, 30, 22), 'enamel', y, { p: [0.026, 0.074, 0] })
      K.add(cyl(0.001, 0.02, 0.036, 20), 'enamel', y, { p: [-0.05, 0.05, 0], r: [0, 0, 0.75] }); for (const s of [-1, 1]) { K.add(new THREE.SphereGeometry(0.022, 24, 16).scale(1.2, 0.72, 0.34), 'enamel', '#f2b91f', { p: [-0.008, 0.038, s * 0.036], r: [s * -0.2, 0, 0.18] }); K.add(new THREE.SphereGeometry(0.0042, 14, 10), 'enamel', '#2b211c', { p: [0.045, 0.081, s * 0.0135] }) }
      for (const [d, c] of [[0.003, '#f08a24'], [-0.003, '#e0761a']]) K.add(new THREE.SphereGeometry(0.0125, 20, 12).scale(1, 0.3, 1.05), 'enamel', c, { p: [0.054, 0.07 + d, 0] })
    }), home = [win.x0 + 0.17, win.y0 + 0.001, -0.02]; q.userData.air = true; q.rotation.y = -1.2; q.position.set(...home); g.add(q); P.duck = Object.assign(q, { home }); parts.duck = part(q, () => {}, { live: false })
  }
  const holes = (q, s) => {
    const e = q.attributes.position
    for (let i = 0; i < e.count; i++) { const k = 1 - Math.max(0, noise(e.getX(i) * 95 + s, e.getY(i) * 95, e.getZ(i) * 95)) * 0.16; e.setXYZ(i, e.getX(i) * k, e.getY(i) * k, e.getZ(i) * k) }
    q.computeVertexNormals()
    return q
  }
  wash('sponge', 'sponge', 'Lather up', [BATH.shower.x + 0.045, 1.13, BATH.shower.z - 0.4], (K) => K.add(holes(new THREE.SphereGeometry(0.043, 40, 28).scale(1.05, 0.62, 0.8), 2), 'cork', '#ecdcae', { p: [0, 0.026, 0] }))
  P.suds = spill(60, true); P.bubbles = bubbles(); P.spit = spill(130); g.add(P.suds, P.bubbles, P.spit)
}
/** A tap's two saved switches: how much, and how warm. */
const mixerInto = (parts) => (id, heatId, handle, flow, settings, place = (o) => o) => {
  parts[id] = part(place(handle.g), (k) => { handle.flow(k); flow(k) }, { sec: 0.4, live: false, on: 'tap', off: 'tap', ...settings })
  parts[heatId] = part(new THREE.Group(), handle.heat, { sec: 0.35, live: false, on: 'tap', off: 'tap' })
  handle.heat(1)
}
/** The basin: its taps, plug, candle, soap and doors; and the towels beside it. */
function basin(M, g, P, parts, { jt, flow }, mixerParts) {
  const { tub } = BATH
  const bathMixer = mixer(M, [tub.x - 0.98, 0, tub.z], [0, PI / 2, 0], 0.9, [[0, 0.83, 0.01], [0, 0.848, 0.08], [0, 0.858, 0.2], [0, 0.85, 0.31], [0, 0.83, 0.36], [0, 0.795, 0.38]])
  mixerParts('bath-tap', 'bath-heat', bathMixer, jt.userData.run, { loop: 'water' })

  const at = (o) => { const q = new THREE.Group(); q.position.set(0, 0, 2.28); q.rotation.y = PI / 2; q.add(o); return q }
  const jb = jet([0.36, 1.008, 0.158], 0.176, 0.008)
  g.add(at(jb))
  mixerParts('basin-tap', 'basin-heat', mixer(M, [0.36, 0.806, 0.045], [0, 0, 0], 0.235, [[0, 0.178, 0.01], [0, 0.198, 0.04], [0, 0.214, 0.075], [0, 0.214, 0.1], [0, 0.203, 0.113]]), jb.userData.run, { loop: 'water', limit: 20 }, at)
  // the basin fills if its plug is in
  const bw = new THREE.Mesh(new THREE.CircleGeometry(1, 44).rotateX(-PI / 2), water('#c5dedb', 0.34, 6, false, { deep: '#8fb5b1' })), bv = new THREE.Mesh(pool(4, 0.1), flow), bg = new THREE.Group()
  bg.add(bw, bv)
  bv.scale.setScalar(0.05)
  bv.visible = false
  g.add(at(bg))
  bg.userData.air = true
  P.basin = (k, whirling) => {
    const h = 0.021 + 0.09 * k, r = h < 0.07 ? 0.1 + (0.07 * (h - 0.02)) / 0.05 : 0.17 + (0.02 * (h - 0.07)) / 0.06
    bw.visible = k > 0.015
    bw.position.set(0.36, 0.806 + h, BOWL_Z)
    bw.scale.set(r - 0.002, 1, (r - 0.002) * OVAL)
    bv.visible = whirling && k > 0.03
    bv.position.set(0.36, 0.8085 + h, BOWL_Z)
    jb.userData.drop = 1.008 - 0.806 - h - (k > 0.015 ? 0 : 0.004)
  }
  P.basin(0)
  { const p = plug(M, [0.36, 0.829, BOWL_Z], [0.47, 0.8065, 0.044], [0.377, 0.957, 0.059], 0.019); parts['basin-plug'] = { ...p, g: at(p.g) } }
  { // a scented candle in an amber glass, on the slate dish
    const c = new THREE.Group(), glass = new THREE.Mesh(lathe([[0.034, 0.002], [0.038, 0.006], [0.038, 0.088], [0.0355, 0.088], [0.0355, 0.008]], { seg: 36 }), new THREE.MeshStandardMaterial({ color: '#c98a4a', roughness: 0.08, transparent: true, opacity: 0.42, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.5 }))
    c.add(kit(M, (K) => {
      K.add(cyl(0.0345, 0.0345, 0.052, 32), 'wax', '#f3e6c9', { p: [0, 0.03, 0] }); K.add(cyl(0.0009, 0.0009, 0.012, 5), 'soil', '#17120f', { p: [0, 0.061, 0] })
      K.add(sheet(16, 1, (u, v) => { const a = (u - 0.5) * 1.5; return V(Math.cos(a) * 0.0386, 0.022 + v * 0.036, -Math.sin(a) * 0.0386) }, { lu: 0.06, lv: 0.036 }), 'paper', '#efe2c8', { r: [0, -PI / 2, 0] })
    }), glass)
    const f = flame(0.04, 3), glow = halo(0.34, 1.1); const size = f.scale.clone(); f.position.y = 0.063; glow.position.y = 0.082; glow.userData.sw = 'bath-candle'; c.add(f, glow)
    c.position.set(-0.05, 0.814, 0.13); parts['bath-candle'] = part(at(c), () => {}, { sec: 0.3, on: 'match', off: 'puff', live: false })
    P.candle = (k) => { f.visible = glow.visible = k > 0.02; f.scale.copy(size).multiplyScalar(Math.max(0.01, k)) }; P.candle(0)
  }
  const pump = new THREE.Group(), soapy = kit(M, (K) => K.add(cyl(0.029, 0.029, 0.086, 32), 'liquid', '#a5cdb6', { p: [0, 0.043, 0] })), body = kit(M, (K) => { K.add(lathe([[0, 0], [0.03, 0], [0.032, 0.005], [0.032, 0.09], [0.028, 0.099], [0.014, 0.106], [0.014, 0.112]], { seg: 36 }), 'glass', '#fff'); K.add(new THREE.CylinderGeometry(0.0324, 0.0324, 0.04, 28, 1, true, -0.9, 1.8), 'paper', '#f4efe4', { p: [0, 0.048, 0] }); K.add(new THREE.CylinderGeometry(0.0328, 0.0328, 0.005, 28, 1, true, -0.5, 1), 'paper', '#5b7d6c', { p: [0, 0.055, 0] }); K.add(cyl(0.0145, 0.0145, 0.012, 28), 'chrome', steel, { p: [0, 0.108, 0] }) })
  const nz = new THREE.Group()
  nz.add(kit(M, (K) => {
    K.add(cyl(0.005, 0.005, 0.045, 10), 'chrome', steel, { p: [0, 0.022, 0] })
    K.add(cyl(0.012, 0.012, 0.008, 18), 'chrome', steel, { p: [0, 0.045, 0] })
    K.add(tube([[0, 0.044, 0], [0, 0.046, 0.025], [0, 0.036, 0.045]], 0.004, { seg: 12, rs: 8 }), 'chrome', steel)
  }))
  soapy.position.y = 0.004; P.pump = (k) => { soapy.scale.y = Math.max(0.02, k); soapy.visible = k > 0.01 }; pump.add(soapy, body, nz)
  pump.position.set(0.12, 0.814, 0.14)
  pump.name = 'Liquid handwash dispenser'
  parts.soap = part(at(pump), (k) => (nz.position.y = 0.108 - Math.sin(k * PI) * 0.02), { sec: 0.5, on: 'pump', once: true })
  const brush = new THREE.Group()
  brush.add(kit(M, (K) => {
    K.add(box(0.0115, 0.0075, 0.18, { r: 0.0036, seg: 4 }), 'wood', '#c9a274', { p: [0, 0, 0.01] })
    K.add(box(0.0115, 0.012, 0.026, { r: 0.001 }), 'linen', '#e9e2d4', { p: [0, 0.0088, -0.066] })
  }))
  brush.position.set(0.69, 0.917, 0.118); brush.rotation.set(PI / 2 - 0.1, 0, -0.18); g.add(at(brush)); P.brush = brush
  // the washstand's doors: a plain frame round a panel, a brass bar to pull
  for (const [id, dir, x] of [['sink-left', 1, VANITY.x[0] + 0.004], ['sink-right', -1, VANITY.x[1] - 0.004]]) {
    const w = (VANITY.x[1] - VANITY.x[0]) / 2 - 0.007, h = 0.772 - VANITY.y - 0.008, c = oak, q = hinged(M, [x, VANITY.y + 0.004, VANITY.d], dir, w, 1.75, (K) => {
      K.add(box(w - 0.02, h - 0.02, 0.01, { r: 0 }), 'painted', jade, { p: [w / 2, h / 2, 0.006] })
      for (const e of [0.03, w - 0.03]) K.add(box(0.06, h, 0.02, { r: 0.004, grain: 'y' }), 'wood', c, { p: [e, h / 2, 0.01] }); for (const e of [0.03, h - 0.03]) K.add(box(w - 0.1, 0.06, 0.02, { r: 0.004 }), 'wood', c, { p: [w / 2, e, 0.01] })
      for (let i = 1; i < 11; i++) {
        K.add(box(0.009, h - 0.123, 0.013, { r: 0.003, grain: 'y' }), 'painted', '#577963', { p: [0.065 + i * (w - 0.13) / 11, h / 2, 0.013] })
      }
      const b = dir > 0 ? w - 0.03 : 0.03; K.add(tube([[b, h - 0.2, 0.018], [b, h - 0.2, 0.038], [b, h - 0.08, 0.038], [b, h - 0.08, 0.018]], 0.0055, { seg: 20, rs: 10 }), 'chrome', steel)
    }); parts[id] = { ...q, g: at(q.g) }
  }
  // two towels over the rail: the big one and one for your hands
  P.towels = [['bath-towel', 0.4, 3.97, 0.46, '#cfc2a6', 3], ['hand-towel', 0.22, 4.31, 0.36, '#c3cfc0', 8]].map(([id, w, x, l, c, s]) => {
    const q = kit(M, (K) => K.add(overRail(w, l, s), 'rug', c))
    q.position.set(x, RAIL.y, RAIL.z); q.rotation.y = PI; q.userData.colour = c; q.name = id; g.add(q); return q
  })
  const W = CAB.w / 2, leaf = (dir) => hinged(M, [CAB.x - dir * W, CAB.y, CAB.d], dir, W - 0.002, 1.5, (K) => { // a plain cupboard door: a frame round a sunk board, all of it oak, so nobody takes it for a looking glass
    const w = W - 0.002, h = CAB.h; K.add(box(w - 0.1, h - 0.1, 0.012, { r: 0, grain: 'y' }), 'painted', '#5f7d6b', { p: [w / 2, h / 2, 0.006] })
    for (const x of [0.03, w - 0.03]) K.add(box(0.06, h, 0.024, { r: 0.004, grain: 'y' }), 'wood', oak, { p: [x, h / 2, 0.012] }); for (const y of [0.035, h / 2, h - 0.035]) K.add(box(w - 0.118, 0.07, 0.023, { r: 0.004 }), 'wood', oak, { p: [w / 2, y, 0.012] })
    K.add(lathe([[0, 0], [0.006, 0], [0.005, 0.01], [0.012, 0.017], [0.012, 0.021], [0, 0.024]], { seg: 24 }), 'chrome', steel, { p: [dir > 0 ? w - 0.03 : 0.03, 0.14, 0.023], r: [PI / 2, 0, 0] })
  }), a = leaf(1), b = leaf(-1), both = new THREE.Group(); both.add(a.g, b.g)
  parts.cabinet = part(at(both), (k) => { a.set(k); b.set(k) }, { sec: 0.6, on: 'cupboard', off: 'cupboard-shut' })
}
/** The lavatory: lid, water, flush, and the hand shower on its hose. */
function lavatory(M, g, P, parts, { flow }) {
  // lavatory: lid, button, hand shower on its hose
  const lo = (o) => { const q = new THREE.Group(); q.position.set(BATH.W, 0, BATH.loo); q.rotation.y = -PI / 2; q.add(o); return q }
  const seat = kit(M, (K) => {
    const s = new THREE.Shape()
    s.absellipse(0, 0.18, 0.186, 0.215, 0, PI * 2)
    const h = new THREE.Path()
    h.absellipse(0, 0.19, 0.115, 0.14, 0, PI * 2)
    s.holes.push(h)
    K.add(new THREE.ExtrudeGeometry(s, { depth: 0.014, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 3, curveSegments: 40 }), 'wood', '@wood*0.8', { r: [PI / 2, 0, 0], p: [0, 0.02, 0] })
  })
  const lid = new THREE.Group()
  lid.add(kit(M, (K) => K.add(cyl(0.186, 0.186, 0.016, 44), 'wood', '@wood*0.8', { p: [0, 0.01, 0.18], s: [1, 1, 1.156] })))
  lid.position.set(0, 0.424, 0.222)
  seat.position.set(0, 0.396, 0.215)
  const lg = new THREE.Group(); lg.add(seat, lid); parts.lid = part(lo(lg), (k) => (lid.rotation.x = -1.5 * k), { sec: 0.8, on: 'lid', off: 'lid' })
  // water standing in the bowl; flushing sends it down the sides, round, away and back
  const dished = () => { const g = new THREE.RingGeometry(0.004, 1, 56, 18), p = g.attributes.position; g.rotateX(-PI / 2); for (let i = 0; i < p.count; i++) p.setY(i, -Math.exp(-7 * (p.getX(i) ** 2 + p.getZ(i) ** 2))); return g }
  const pond = new THREE.Mesh(dished(), water('#bcd6d4', 0.34, 7, false, { deep: '#7fa5a3' })), gyre = new THREE.Mesh(pool(4, 0.08), flow), rs = bowlSkin(0.38, 0.245, 0.003, 14)
  // the froth it drags round: long arms, wound tighter towards the middle
  const froth = new THREE.Mesh(dished(), new THREE.MeshStandardMaterial({ transparent: true, depthWrite: false, roughness: 0.5, map: canvasTex(512, 512, (q, s) => {
    const r = rng(12), h = s / 2; q.lineCap = 'round'; q.strokeStyle = q.fillStyle = '#fff'
    for (let i = 0; i < 80; i++) { const a0 = r(6.283), R0 = Math.sqrt(r(0.06, 1)), n = 26, span = r(0.5, 1.9); q.globalAlpha = r(0.1, 0.5); q.lineWidth = r(1, 7); q.beginPath(); for (let j = 0; j <= n; j++) { const t = j / n, R = h * R0 * (1 - t * 0.42) * 0.97, a = a0 + t * span * (1.5 - R0 * 0.6); q[j ? 'lineTo' : 'moveTo'](h + Math.cos(a) * R, h + Math.sin(a) * R) } q.stroke() }
    for (let i = 0; i < 700; i++) { const a = r(6.283), R = h * 0.97 * Math.sqrt(r()); q.globalAlpha = r(0.2, 0.75); q.beginPath(); q.arc(h + Math.cos(a) * R, h + Math.sin(a) * R, r(0.8, 3.4), 0, 7); q.fill() }
  }) }))
  { const u = rs.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 2, u.getY(i)) }
  // water sheeting down from under the rim, in long uneven streaks
  const sheetTex = canvasTex(1024, 256, (q, w, h) => { const r = rng(5); q.lineCap = 'round'; for (let i = 0; i < 520; i++) { const x = r(w), y = r(-40, h), l = r(30, 190), g = r(0.08, 0.5); for (const d of [0, -h]) { q.globalAlpha = g; q.strokeStyle = r() > 0.25 ? '#ffffff' : '#a9c4c6'; q.lineWidth = r(0.8, 5); q.beginPath(); q.moveTo(x, y + d); q.bezierCurveTo(x + 5, y + d + l * 0.3, x - 5, y + d + l * 0.6, x + 2, y + d + l); q.stroke() } } }); sheetTex.wrapS = sheetTex.wrapT = THREE.RepeatWrapping
  const rinse = new THREE.Mesh(rs, new THREE.MeshStandardMaterial({ map: sheetTex, transparent: true, depthWrite: false, roughness: 0.15, side: THREE.DoubleSide })), pan = new THREE.Group(); pan.add(pond, gyre, froth, rinse); pan.userData.air = true; g.add(lo(pan))
  let ringing = 0
  P.pan = (h, { rush = 0, foam = 0, dip = 0, a = 0 } = {}) => {
    const [y, rx, rz, z] = ringAt(0.182 + 0.083 * h)
    pond.position.set(0, y, z); P.landing?.(y, z)
    const deep = Math.max(0.0001, dip * Math.min(0.055, Math.max(0, y - 0.176)))
    pond.scale.set(rx, deep, rz)
    gyre.visible = foam > 0.02 && dip < 0.4; rinse.visible = rush > 0.02; froth.visible = foam > 0.02; rinse.material.opacity = rush * 0.8; sheetTex.offset.set(a * 0.012, ringing = (ringing + 0.045) % 1)
    gyre.position.set(0, y + 0.002, z); froth.position.set(0, y + 0.0025, z)
    gyre.scale.set(rx * 0.97, 1, rz * 0.97); froth.rotation.y = a; froth.scale.set((rx + rz) / 2 * 0.94, deep, (rx + rz) / 2 * 0.94); froth.material.opacity = foam * 0.85
  }
  P.pan(1)
  { // used paper, floating in the bowl
    const r = rng(8), wad = new THREE.Group(), g = kit(M, (K) => { for (let i = 0; i < 3; i++) K.add(sheet(10, 10, (u, v) => V((u - 0.5) * 0.085, Math.abs(Math.sin(u * 7 + i) * Math.cos(v * 6 - i)) * 0.012 + i * 0.003, (v - 0.5) * 0.075), { lu: 0.08, lv: 0.08 }), 'paper', '#f7f3ea', { p: [r(-0.02, 0.02), 0, r(-0.02, 0.02)], r: [0, r(0, 6), 0] }) }); wad.add(g); wad.visible = false; pan.add(wad)
    P.paper = (on) => { wad.visible = Boolean(on); if (on) wad.position.set(0, pond.position.y + 0.003, pond.position.z) }; const was = P.pan
    P.pan = (h, o = {}) => { was(h, o); const d = o.dip ?? 0; wad.position.set(Math.cos(o.a ?? 0) * 0.03 * d, pond.position.y + 0.003 - d * 0.05, pond.position.z + Math.sin(o.a ?? 0) * 0.03 * d); wad.rotation.y = -(o.a ?? 0); if (h < 0.1) wad.visible = false }
  }
  { const q = paper(M); parts.paper = { ...q, g: lo(q.g) } }
  const btn = kit(M, (K) => K.add(cyl(0.02, 0.02, 0.012, 24), 'chrome', steel))
  parts.flush = part(lo(btn), (k) => btn.position.set(0, 0.806 - Math.sin(k * PI) * 0.006, 0.1), { sec: 0.5, on: 'flush', once: true, live: false })
  const hs = new THREE.Group(), hd = new THREE.Group()
  hd.add(kit(M, (K) => {
    const b = '#a98652'
    K.add(cyl(0.009, 0.0075, 0.1, 14), 'chrome', steel, { p: [0, -0.02, 0] })
    K.add(tube([[0, 0.03, 0], [0, 0.055, 0.006], [0, 0.066, 0.026]], 0.0105, { seg: 12, rs: 12 }), 'chrome', steel)
    K.add(cyl(0.016, 0.0115, 0.02, 20), 'chrome', steel, { p: [0, 0.069, 0.034], r: [PI / 2 + 0.25, 0, 0] })
    K.at({ p: [0, 0.069, 0.044], r: [PI / 2 + 0.25, 0, 0] }, () => {
      for (let i = 0; i < 6; i++) {
        const angle = i * PI / 3
        K.add(cyl(0.0018, 0.0018, 0.001, 6), 'iron', '#35322d', { p: [0.008 * Math.cos(angle), 0.001, 0.008 * Math.sin(angle)] })
      }
    })
    K.add(box(0.006, 0.05, 0.007, { r: 0.002 }), 'chrome', steel, { p: [0, 0.02, -0.013], r: [-0.12, 0, 0] })
  }))
  const mist = spray(420, 0.004, 0.022, 0.55, 0.07); mist.userData.light.value = 0.95; mist.position.set(0, 0.068, 0.046); mist.rotation.x = -PI / 2 + 0.25; hd.add(mist)
  const hoseM = new THREE.MeshStandardMaterial({ color: '#a9a59b', metalness: 0.85, roughness: 0.34 }), hose = new THREE.Mesh(new THREE.BufferGeometry(), hoseM)
  hose.castShadow = true
  hs.add(hd, hose)
  const lastHoseEnd = V(Infinity, 0, 0), hoseEnd = V()
  const lay = () => {
    hd.updateMatrix()
    const b = hoseEnd.set(0, -0.07, 0).applyMatrix4(hd.matrix)
    if (lastHoseEnd.distanceToSquared(b) < 0.0025 ** 2) return
    lastHoseEnd.copy(b)
    const a = V(SH.x, 0.42, 0.034), mid = a.clone().add(b).multiplyScalar(0.5)
    mid.y = Math.max(0.05, Math.min(a.y, b.y) - 0.24)
    hose.geometry.dispose()
    hose.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([a, a.clone().add(V(0, -0.02, 0.03)), mid, b.clone().add(V(0, -0.05, 0)), b]), 40, 0.0062, 8)
  }
  const h0 = V(SH.x, SH.y, 0.03), h9 = V(0.1, 0.74, 0.64), q0 = new THREE.Quaternion(), q9 = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.3, PI, 0)), qi = new THREE.Quaternion(); let into = false
  // where it lands in the bowl: rings running out from it, drops hopping up, and the whole surface trembling
  const lands = new THREE.Group(), rings = { uTime: time, uK: { value: 0 } }, plash = [new THREE.Mesh(new THREE.CircleGeometry(0.088, 40).rotateX(-PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: rings, vertexShader: 'varying vec2 vP; void main(){ vP = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'varying vec2 vP; uniform float uTime, uK; void main(){ vec2 p = vP; p += .07 * vec2(sin(p.y * 9. + uTime * 7.), cos(p.x * 8. - uTime * 6.)); float r = length(p), w = sin(r * 21. - uTime * 15.) + .45 * sin(length(p - vec2(.3, .16)) * 27. - uTime * 19.) + .35 * sin(length(p + vec2(.22, .3)) * 25. - uTime * 17.), k = (1. - smoothstep(.55, 1., length(vP))) * uK * (.45 + .55 * (1. - smoothstep(0., .9, r))); gl_FragColor = vec4(w > 0. ? vec3(.93, .98, .98) : vec3(.27, .42, .42), k * clamp(abs(w) - .25, 0., 1.) * .46); }' })), new THREE.Mesh(hops(), flow)]; plash[1].scale.setScalar(0.03); plash[1].frustumCulled = false; lands.add(...plash); lands.visible = false; pan.add(lands); P.landing = (y, z) => lands.position.set(0, y + 0.004, z); P.pan(1)
  parts.shattaf = part(lo(hs), (k) => {
    const e = k * k * (3 - 2 * k)
    hd.position.lerpVectors(h0, h9, e); hd.position.y += Math.sin(e * PI) * 0.06; hd.quaternion.slerpQuaternions(q0, q9, e); lay()
  }, { sec: 0.9, on: 'pick', off: 'knock' })
  parts.shattaf.head = hd
  /** Where your hand has it, which way it is turned, where the water comes down, and whether that is in the bowl. All in the world's own measure. */
  parts.shattaf.hold = (p, q, to, bowl) => {
    hs.updateWorldMatrix(true, false); hs.worldToLocal(h9.copy(p)); q9.copy(hs.getWorldQuaternion(qi).invert()).multiply(q); parts.shattaf.set(parts.shattaf.k); hd.updateMatrix()
    const from = mist.position.clone().applyMatrix4(hd.matrix), dir = hs.worldToLocal(to.clone()).sub(from), l = dir.length(); mist.quaternion.setFromUnitVectors(V(0, -1, 0), dir.divideScalar(l)).premultiply(hd.quaternion.clone().invert()); mist.scale.y = l / 0.55; into = bowl; pour()
  }
  parts.shattaf.bowl = (p, m) => { const q = hs.worldToLocal(p.clone()), [y, , , z] = ringAt(0.265); if (m) return hs.localToWorld(V(0, y, z)); return (q.x / 0.17) ** 2 + ((q.z - z) / 0.21) ** 2 < 1 }
  let run = 0; const pour = () => { const k = into ? run : 0; lands.visible = k > 0.02; rings.uK.value = k; pond.material.userData.u.uPour.value = 1.7 * k; pond.material.userData.u.uShiver.value = 1 + 2.5 * k }
  parts['shattaf-spray'] = part(new THREE.Group(), (k) => { mist.userData.run(run = k); pour() }, { sec: 0.35, on: 'tap', off: 'tap', loop: 'spray', limit: 40, live: false })
}
function shower(M, g, P, parts, { flow, st }, mixerParts) {
  // shower: glass, door, water, steam
  const sx = BATH.shower, glass = pane()
  const p1 = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.93), glass); p1.position.set(sx.x0, 1.03, sx.z); p1.rotation.y = PI / 2; g.add(p1)
  g.add(kit(M, (K) => { // the fixed pane stands in a frame, and a rail over both holds the door's post
    for (const z of [-0.459, 0.45]) K.add(box(0.022, 1.98, 0.022, { r: 0.003 }), 'chrome', steel, { p: [sx.x0, 1.04, sx.z + z] })
    for (const y of [0.06, 2.01]) K.add(box(0.022, 0.022, 0.92, { r: 0.003 }), 'chrome', steel, { p: [sx.x0, y, sx.z - 0.004] })
    K.add(box(0.97, 0.022, 0.022, { r: 0.003 }), 'chrome', steel, { p: [sx.x0 + 0.485, 2.01, 0.93] }); K.add(box(0.016, 1.98, 0.024, { r: 0.002 }), 'chrome', steel, { p: [BATH.W - 0.008, 1.04, 0.93] }) // the post it hangs from, on the wall
  }))
  // hung from the wall side, so it swings clear of the way in
  const sd = hinged(M, [sx.x0 + 0.95, 0.06, 0.93], -1, 0.93, 1.3, (K) => {
    for (const x of [0.01, 0.92]) K.add(box(0.022, 1.92, 0.022, { r: 0.003 }), 'chrome', steel, { p: [x, 0.97, 0] })
    for (const y of [0.021, 1.919]) K.add(box(0.9, 0.022, 0.022, { r: 0.003 }), 'chrome', steel, { p: [0.465, y, 0] })
    for (const s of [-1, 1]) K.add(tube([[0.09, 0.8, 0], [0.09, 0.8, 0.034 * s], [0.09, 0.814, 0.05 * s], [0.09, 0.98, 0.052 * s], [0.09, 1.146, 0.05 * s], [0.09, 1.16, 0.034 * s], [0.09, 1.16, 0]], 0.0105, { seg: 60, rs: 14 }), 'chrome', steel)
    for (const y of [0.8, 1.16]) K.add(cyl(0.018, 0.018, 0.014, 28), 'chrome', steel, { p: [0.09, y, 0], r: [PI / 2, 0, 0] }) // each end goes through the glass, between two washers
  }, { on: 'glass-door', off: 'glass-door', live: false })
  const p2 = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 1.9), glass); p2.position.set(-0.465, 0.97, 0); p2.renderOrder = 3; sd.g.add(p2); parts['shower-door'] = sd
  const fall = spray(840, 0.09, 0.23, 2.073, 0.041, showerNozzles); fall.userData.light.value = 0.75; fall.position.set(sx.x, 2.126, sx.z); g.add(fall)
  // where it lands: rings over the tray, and a turn round the grate
  const square = new THREE.PlaneGeometry(0.888, 0.876, 20, 20).rotateX(-PI / 2); { const p = square.attributes.position, u = square.attributes.uv; for (let i = 0; i < p.count; i++) { const a = p.getX(i) / 0.444, b = p.getZ(i) / 0.438, k = Math.max(Math.abs(a), Math.abs(b)) / (Math.hypot(a, b) || 1); u.setXY(i, 0.5 + a * k / 2, 0.5 + b * k / 2) } } // the tray's own shape; its edge counts as the water's edge
  const tray = new THREE.Mesh(square, water('#dfeceb', 0.2, 5, false, { fall: 1 })), eddy = new THREE.Mesh(pool(4, 0.2), flow), pour = tray.material.userData.u.uPour
  tray.position.set(sx.x, 0.0545, sx.z)
  eddy.scale.setScalar(0.085)
  eddy.position.set(sx.x, 0.056, sx.z)
  tray.visible = eddy.visible = false
  tray.userData.air = eddy.userData.air = true
  g.add(tray, eddy)
  const s2 = [steam(0.8, 1.5, 0.12), steam(0.8, 1.2, 0.1)]; s2.forEach((s, i) => { s.position.set(sx.x - 0.1 + i * 0.2, 0.3 + i * 0.5, sx.z); s.visible = false; g.add(s) })
  mixerParts('shower', 'shower-heat', mixer(M, [BATH.W, 1.1, sx.z], [PI / 2, 0, PI / 2], 0.105), (k) => { fall.userData.run(k); eddy.visible = k > 0.4 }, { sec: 0.6, loop: 'shower' })
  // what is left when you turn it off: a film on the tray, beads on the tray, the glass and the tiles, and in the bath
  const r = rng(77), T = BATH.tub, onTray = beads([
    ...Array.from({ length: 120 }, () => [[sx.x + r(-0.42, 0.42), 0.0506, sx.z + r(-0.42, 0.42)], [0, 1, 0], r(0.003, 0.009)]),
    ...Array.from({ length: 34 }, () => { const a = r(0, 6.283), q = r(0.07, 0.36); return [[sx.x + Math.cos(a) * q, 0.0506, sx.z + Math.sin(a) * q], [0, 1, 0], r(0.012, 0.034)] }), // small pools, slower to go than the drops
    ...Array.from({ length: 110 }, () => [[sx.x0 + 0.0015, 0.12 + r() ** 1.4 * 1.75, sx.z + r(-0.42, 0.42)], [1, 0, 0], r(0.0018, 0.0052)]),
    ...Array.from({ length: 60 }, () => [[BATH.W - 0.0145, 0.12 + r() * 1.7, sx.z + r(-0.42, 0.42)], [-1, 0, 0], r(0.002, 0.006)])])
  const inTub = beads(Array.from({ length: 150 }, () => { const a = r(0, 6.283), low = r() < 0.6, y = low ? 0.187 : r(0.2, 0.5), [rx, rz] = inside(y), q = low ? Math.sqrt(r(0, 1)) * 0.6 : 0.985, c = Math.cos(a), s = Math.sin(a), k = low ? 1 : bulge(c, s); return [[T.x + c * k * rx * q, y, T.z + s * k * rz * q], low ? [0, 1, 0] : [-c * 0.92, 0.38, -s * 0.92], r(0.003, 0.009)] }))
  g.add(onTray, inTub)
  P.leftover = (inShower, on, inBath) => { onTray.userData.set(on ? 0 : inShower); tray.visible = inShower > 0.02; pour.value = on ? 1 : 0; tray.position.y = on ? 0.0545 : 0.0504; tray.material.opacity = 0.2 * Math.min(1, inShower * 1.4); inTub.userData.set(inBath) }
  const roomSteam = [[1.1, 0.65, 1.4], [4.7, 0.94, 1.8], [2.7, 1.08, 2.9]].map(p => {
    const cloud = steam(2.15, 1.55, 0.1)
    cloud.position.set(...p)
    cloud.visible = false
    g.add(cloud)
    return cloud
  })
  P.steam = (shower, bath, room) => {
    for (const [clouds, amount, opacity] of [[s2, shower, 0.15], [st, bath, 0.13], [roomSteam, room, 0.22]]) for (const cloud of clouds) {
      cloud.visible = amount > 0.05
      cloud.userData.u.uA.value = opacity * amount
    }
  }
}
function extractor(M, g, parts) {
  const fan = new THREE.Group(), rot = new THREE.Group()
  fan.add(kit(M, (K) => {
    K.add(box(0.2, 0.2, 0.02, { r: 0.008 }), 'enamel', '#d5cebf', { p: [0, 0, 0.01] })
    K.add(cyl(0.082, 0.082, 0.006, 40), 'iron', '#25211f', { p: [0, 0, 0.021], r: [PI / 2, 0, 0] })
  }))
  rot.add(kit(M, (K) => { for (let i = 0; i < 5; i++) K.at({ r: [0, 0, i * 1.2566] }, () => K.add(box(0.026, 0.066, 0.002, { r: 0 }), 'enamel', '#8a857a', { p: [0, 0.042, 0], r: [0, 0.5, 0] })) }))
  rot.position.z = 0.028
  fan.add(rot)
  fan.position.set(2.42, 2.44, 0.004)
  parts.fan = part(fan, () => {}, { sec: 0.3, on: 'switch', off: 'switch', loop: 'fan', live: false }); parts.fan.rotor = rot
}
/** A place on the rim, beside the tap: where the plug lies while it is out. */
const EDGE = (() => { const c = Math.cos(0.42), s = Math.sin(0.42), k = bulge(c, s); return [-c * k * 0.81 * 1.05, s * k * 0.365 * 1.05] })()
export function bathProps(M) {
  const g = new THREE.Group(), P = { g, parts: {} }, { parts } = P, tub = tubWater(M, g, P), mixerParts = mixerInto(parts)
  parts['bath-plug'] = plug(M, [BATH.tub.x - 0.45, 0.188, BATH.tub.z], [BATH.tub.x + EDGE[0], BATH.tub.y + 0.0205, BATH.tub.z + EDGE[1]], [BATH.tub.x - 0.77, 0.52, BATH.tub.z], 0.025, (p) => { if (p.y > BATH.tub.y - 0.01) return; const [a, b] = inside(p.y), x = (p.x - BATH.tub.x) / a, z = (p.z - BATH.tub.z) / b, r = (Math.abs(x) ** 2.7 + Math.abs(z) ** 2.7) ** (1 / 2.7); if (r > 0.985) { p.x = BATH.tub.x + (x / r) * 0.985 * a; p.z = BATH.tub.z + (z / r) * 0.985 * b } })
  washThings(M, g, P, parts); basin(M, g, P, parts, tub, mixerParts); lavatory(M, g, P, parts, tub); shower(M, g, P, parts, tub, mixerParts); extractor(M, g, parts)
  Object.assign(parts, closetParts(M)); g.add(...closetThings(M))
  parts['bath-light'] = wallSwitch(M, [1.6, 1.36, BATH.D - 0.003], PI) // on the plaster, clear of the tiles and their rail
  return P
}
