// The bed end of the living room: the bed, a desk, a wardrobe.
import * as THREE from 'three'
import { box, cyl, doorKnob } from './geo'
import { bed, bedside, bedsideDrawer, bedRug, desk } from './set'
import { part, hinged, drawer, tray, carcass } from './fittings'

const PI = Math.PI
export const ROBE = { x: -0.37, z: 4.18, w: 0.88, h: 2.02, d: 0.55 } // clear of the panelling behind it, the hall door on one side and the desk on the other

function wardrobe(K) {
  K.at({ p: [ROBE.x, 0, ROBE.z], r: [0, PI / 2, 0] }, () => {
    const { w, h, d } = ROBE
    for (const a of [-1, 1]) for (const c of [0.05, d - 0.05]) K.add(box(0.05, 0.09, 0.05, { r: 0.006 }), 'wood', '@wood*0.6', { p: [a * (w / 2 - 0.05), 0.045, c] })
    K.at({ p: [0, 0.08, 0] }, () => carcass(K, w, h - 0.08, d - 0.02, '@wood*0.74', [0.3, 1.62], { mat: 'wood' }))
    K.add(box(w + 0.06, 0.045, d + 0.03, { r: 0.01 }), 'wood', '@wood*0.7', { p: [0, h + 0.02, d / 2] })
    K.add(cyl(0.011, 0.011, w - 0.04, 14), 'brass', '#8f7448', { p: [0, 1.6, d / 2 - 0.02], r: [0, 0, PI / 2] })
    // what hangs on the rail can be worn: clothes.js
  })
}
export const jobs = [[bed, 'bed'], [bedside, 'bed'], [bedRug, 'bed'], [desk, 'desk'], [wardrobe]]

export function bedroomParts(M) {
  const parts = {}, g = new THREE.Group(), { w, h, d, x, z } = ROBE, dw = w / 2 - 0.004, dh = h - 0.4
  g.position.set(x, 0, z); g.rotation.y = PI / 2
  const leaf = (dir) => hinged(M, [dir * -(w / 2 - 0.002), 0.385, d - 0.015], dir, dw, 1.75, (K) => {
    const c = '@wood*0.8'
    for (const a of [0.04, dw - 0.04]) K.add(box(0.08, dh, 0.022, { r: 0.004, grain: 'y' }), 'wood', c, { p: [a, dh / 2, 0.011] })
    for (const a of [0.05, dh / 2, dh - 0.05]) K.add(box(dw - 0.16, 0.1, 0.022, { r: 0.004 }), 'wood', c, { p: [dw / 2, a, 0.011] })
    K.add(box(dw - 0.14, dh - 0.12, 0.009, { r: 0, grain: 'y' }), 'wood', '@wood*0.7', { p: [dw / 2, dh / 2, 0.007] })
    const kx = dir > 0 ? dw - 0.04 : 0.04
    K.add(doorKnob(), 'brass', '#96764a', { p: [kx, dh / 2 - 0.02, 0.022], r: [PI / 2, 0, 0] })
  }, { on: 'cupboard', off: 'cupboard-shut' })
  const a = leaf(1), b = leaf(-1)
  g.add(a.g, b.g)
  parts.wardrobe = part(g, (k) => { a.set(Math.min(1, k * 1.15)); b.set(Math.max(0, k * 1.15 - 0.15) * 0.88) }, { sec: 1.1, on: 'cupboard', off: 'cupboard-shut' })
  const g2 = new THREE.Group(); g2.position.copy(g.position); g2.rotation.y = PI / 2
  const dr = drawer(M, [0, 0.235, d - 0.01], 0.34, (K) => {
    K.add(box(w - 0.02, 0.27, 0.022, { r: 0.004 }), 'wood', '@wood*0.8'); tray(K, w - 0.08, 0.2, 0.46)
    for (const s of [-1, 1]) K.add(doorKnob(), 'brass', '#96764a', { p: [s * 0.24, 0, 0.011], r: [PI / 2, 0, 0] })
  })
  g2.add(dr.g); parts['robe-drawer'] = { ...dr, g: g2, travel: [0.34, 0, 0] }
  parts.bedside = bedsideDrawer(M)
  return parts
}
