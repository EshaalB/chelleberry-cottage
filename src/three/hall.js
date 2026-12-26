// The hall: where the outside is put down.
import * as THREE from 'three'
import { clock as house } from '../services/clock'
import { V, rng, box, cyl, lathe, tube, sheet, knob } from './geo'
import { runner, basket } from './set'
import { shellOf, floorPlane } from './shell'
import { kit, part, drawer, tray, wallSwitch } from './fittings'
import { canvasTex } from './fx'
import { ROOMS } from './plan'

const PI = Math.PI, [, , W, D] = ROOMS.hall.size
/** The coat on the pegs, hung from its own hook. */
export function coat(K) {
  const c = COAT[1], x = 0, w = 0.36, h = 0.88
  K.add(sheet(36, 40, (u, v) => {
    const a = (u - 0.5) * PI * 1.25, k = 0.35 + 0.65 * Math.pow(v, 0.35), q = 1 + Math.sin(u * 22 + 1) * 0.05 * v
    return V(Math.sin(a) * (w / 2) * k * q, 1.67 - v * h - Math.pow(Math.abs(u - 0.5) * 2, 2) * 0.05 * (1 - v), 0.05 + Math.cos(a) * 0.115 * k * q)
  }, { lu: 0.8, lv: h }), 'linen', c)
  for (const e of [-1, 1]) K.add(tube([[x + e * w * 0.3, 1.5, 0.08], [x + e * w * 0.52, 1.24, 0.1], [x + e * w * 0.5, 1.0, 0.11]], 0.045, { seg: 16, rs: 12, taper: (t) => 1.05 - t * 0.25 }), 'linen', c)
}
export const COAT = ['coat', '#5c5147', 'linen']
/** What stands under the bench: [name, colour, along it, is it a boot]. */
export const SHOES = [['brown boots', '#5a4232', -0.32, true], ['green shoes', '#7c8a78', -0.05], ['tan shoes', '#b39a7c', 0.24]]
export function shoes(K, [, c, , boot]) {
  for (const e of [-1, 1]) K.at({ p: [e * 0.052, 0, 0], r: [0, e * 0.05, 0] }, () => {
    K.add(new THREE.SphereGeometry(0.045, 22, 14), 'linen', c, { p: [0, 0.032, 0.05], s: [0.86, 0.72, 1.5] })
    K.add(new THREE.SphereGeometry(0.042, 22, 14), 'linen', c, { p: [0, 0.042, -0.055], s: [0.9, 1, 1.25] })
    if (boot) K.add(cyl(0.041, 0.037, 0.13, 20), 'linen', c, { p: [0, 0.11, -0.06] })
    K.add(box(0.074, 0.012, 0.25, { r: 0.006, seg: 3 }), 'iron', '#2b2622', { p: [0, 0.004, 0] })
  })
}
/** The umbrella from the stand by the bathroom door. */
export function umbrella(M) {
  const g = kit(M, (K) => {
    K.add(lathe([[0.004, 0], [0.012, 0.06], [0.03, 0.3], [0.036, 0.52], [0.016, 0.6], [0.006, 0.61]], { seg: 16, wobble: 0.12 }), 'linen', '#3e4652')
    K.add(tube([[0, 0.6, 0], [0, 0.78, 0], [0.02, 0.83, 0], [0.055, 0.83, 0], [0.068, 0.79, 0]], 0.009, { seg: 24, rs: 10 }), 'wood', '#6d4a30')
  })
  g.position.set(0.16, 0.05, 4.72); g.rotation.set(0.08, 0, 0.1); g.userData.loose = { id: 'umbrella', name: 'umbrella', thin: 0.05 }; return g
}
export function hall(K) {
  floorPlane(K, ROOMS.hall.size, 'glaze', '#a89c87', 0.62)
  shellOf(K, 'hall')
  runner(K)
  // doormat
  K.add(box(0.74, 0.018, 0.44, { r: 0.006 }), 'rug', '#8a6f4c', { p: [1.02, 0.009, 0.36] })
  K.add(box(0.7, 0.003, 0.4, { r: 0 }), 'rug', '#6d5638', { p: [1.02, 0.0185, 0.36] })

  // pegs on the left, a bench under them; the coat and the shoes can be put on (clothes.js)
  K.at({ p: [0, 0, 1.1], r: [0, PI / 2, 0] }, () => {
    K.add(box(1.06, 0.1, 0.022, { r: 0.005 }), 'wood', '@wood*0.74', { p: [0, 1.66, 0.012] })
    for (let i = 0; i < 5; i++) {
      const x = -0.42 + i * 0.21
      K.add(tube([[x, 1.66, 0.02], [x, 1.655, 0.07], [x, 1.675, 0.095], [x, 1.705, 0.098]], 0.0055, { seg: 16, rs: 8 }), 'brass', '#96764a')
      K.add(new THREE.SphereGeometry(0.009, 12, 10), 'brass', '#96764a', { p: [x, 1.708, 0.098] })
    }
    K.add(box(1.06, 0.035, 0.3, { r: 0.007 }), 'wood', '@wood', { p: [0, 0.44, 0.16] }); K.add(box(1.0, 0.02, 0.27, { r: 0.004 }), 'wood', '@wood', { p: [0, 0.13, 0.16] })
    for (const a of [-1, 1]) K.add(box(0.035, 0.43, 0.28, { r: 0.005, grain: 'y' }), 'wood', '@wood', { p: [a * 0.5, 0.215, 0.16] })
    K.add(box(0.5, 0.05, 0.27, { r: 0.022, seg: 4 }), 'linen', '#8b8068', { p: [-0.2, 0.478, 0.16] })
  })

  // console on the right; the drawer is a part
  K.at({ p: [W, 0, 1.475], r: [0, -PI / 2, 0] }, () => {
    K.add(box(1.02, 0.026, 0.3, { r: 0.006 }), 'wood', '@wood', { p: [0, 0.82, 0.155] })
    for (const a of [-1, 1]) for (const c of [0.03, 0.28]) K.add(cyl(0.017, 0.012, 0.81, 14), 'wood', '@wood', { p: [a * 0.47, 0.405, c] })
    for (const a of [-1, 1]) K.add(box(0.27, 0.13, 0.27, { r: 0.002 }), 'wood', '@wood*0.94', { p: [a * 0.355, 0.742, 0.15] })
    K.add(box(0.98, 0.13, 0.012, { r: 0.002 }), 'wood', '@wood*0.94', { p: [0, 0.742, 0.02] })
    K.add(lathe([[0, 0.003], [0.07, 0.003], [0.085, 0.012], [0.09, 0.02], [0.086, 0.021], [0.07, 0.009], [0, 0.008]], { seg: 40 }), 'brass', '#8f7448', { p: [0.32, 0.833, 0.16] }) // tray for the keys
  })
  // umbrella stand by the bathroom door
  basket(K, [0.16, 0, 4.72], 0.12, 0.36)
  // the cord of the ceiling light
  K.add(cyl(0.004, 0.004, 0.36, 8), 'linen', '#3b3430', { p: [1.02, 2.56, 2.75] }); K.add(cyl(0.05, 0.05, 0.02, 24), 'brass', '#8f7448', { p: [1.02, 2.71, 2.75] })
  // shallow step outside the front door
  K.add(box(2.2, 0.12, 1.1, { r: 0.01 }), 'slab', '#a09a8e', { p: [1.02, -0.07, -0.72] })
}

/** What stands in the vase, from the vase's own foot. It goes wherever the vase goes. */
export function stems(M) {
  const g = kit(M, (K) => {
    const r = rng(8)
    for (let i = 0; i < 7; i++) {
      const a = r(-0.5, 0.5), h = r(0.2, 0.34), z = r(-0.05, 0.05)
      K.add(tube([[0, 0.05, 0], [0, 0.167, 0], [a * 0.05, 0.207 + h * 0.6, r(-0.03, 0.03)], [a * 0.3, 0.207 + h, z]], 0.0013, { seg: 12, rs: 5 }), 'wicker', '#b89b6a')
      K.add(new THREE.SphereGeometry(0.011, 10, 8), 'wicker', '#cbb285', { p: [a * 0.3, 0.207 + h, z], s: [0.8, 1.7, 0.8] })
    }
  })
  g.userData.air = true // too light to be in anything's way
  return g
}
/** A clock that tells the time. Faces +z. */
export function clock(M, R = 0.15) {
  const g = kit(M, (K) => {
    K.add(new THREE.TorusGeometry(R, 0.012, 12, 64), 'wood', '@wood*0.6', { p: [0, 0, 0.018] })
    K.add(cyl(R, R, 0.02, 48), 'wood', '@wood*0.6', { p: [0, 0, 0.01], r: [PI / 2, 0, 0] })
  })
  const tex = canvasTex(320, 320, (q, w) => {
    q.fillStyle = '#e8dfcc'
    q.fillRect(0, 0, w, w)
    q.translate(w / 2, w / 2)
    q.strokeStyle = '#3a322a'
    for (let i = 0; i < 60; i++) { q.lineWidth = i % 5 ? 1.5 : 5; q.beginPath(); q.moveTo(0, -146); q.lineTo(0, i % 5 ? -139 : -122); q.stroke(); q.rotate(PI / 30) }
    q.setTransform(1, 0, 0, 1, 0, 0)
  })
  const f = new THREE.Mesh(new THREE.CircleGeometry(R * 0.96, 48), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 })); f.position.z = 0.0215; g.add(f)
  const hand = (l, w, z, c) => {
    const h = new THREE.Group(), m = new THREE.Mesh(new THREE.BoxGeometry(w, l, 0.002).translate(0, l * 0.42, 0), new THREE.MeshStandardMaterial({ color: c, roughness: 0.5 }))
    h.add(m)
    h.position.z = z
    g.add(h)
    return h
  }
  const hh = hand(R * 0.55, 0.009, 0.0245, '#2b2420'), mm = hand(R * 0.8, 0.006, 0.027, '#2b2420'), ss = hand(R * 0.86, 0.0018, 0.0295, '#8b5648')
  g.userData.tell = (d = house.now()) => {
    const s = d.getSeconds(), m = d.getMinutes() + s / 60, h = d.getHours() + m / 60
    hh.rotation.z = (-h * PI) / 6
    mm.rotation.z = (-m * PI) / 30
    ss.rotation.z = (-s * PI) / 30
  }
  g.userData.tell()
  return g
}
export const globe = (r, bright = 2.2) => {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 28, 20), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.8, 0.56).multiplyScalar(bright) }))
  m.name = 'bulb'
  return m
}

export function hallParts(M, note) {
  const parts = {}
  parts['hall-light'] = wallSwitch(M, [0.42, 1.16, 0.003])
  // drawer with a letter in it
  const con = new THREE.Group(); con.position.set(W, 0, 1.475); con.rotation.y = -PI / 2
  const dr = drawer(M, [0, 0.742, 0.288], 0.2, (K) => {
    K.add(box(0.43, 0.122, 0.016, { r: 0.004 }), 'wood', '@wood*1.06'); tray(K, 0.41, 0.09, 0.25)
    K.add(knob(), 'brass', '#a98652', { p: [0, 0, 0.008], r: [PI / 2, 0, 0] })
    K.add(box(0.17, 0.003, 0.12, { r: 0 }), 'paper', '#e2d6bd', { p: [-0.06, -0.036, -0.12], r: [0, 0.2, 0] })
    K.add(box(0.05, 0.02, 0.09, { r: 0.004 }), 'paper', '#7a4b40', { p: [0.12, -0.028, -0.1], r: [0, -0.3, 0] })
  })
  con.add(dr.g); parts['hall-drawer'] = { ...dr, g: con, move: dr.g }
  // keys: a ring and three of them, picked up and let fall
  const keys = new THREE.Group()
  keys.add(kit(M, (K) => {
    K.add(new THREE.TorusGeometry(0.016, 0.0016, 8, 28), 'iron', '#8d8a84', { r: [PI / 2, 0, 0] })
    for (let i = 0; i < 3; i++) K.at({ p: [0, 0.002 + i * 0.002, 0], r: [0, i * 0.7 - 0.6, 0] }, () => {
      K.add(new THREE.TorusGeometry(0.008, 0.0022, 6, 18), 'brass', ['#a98652', '#9a9790', '#8f7448'][i], { p: [0.025, 0, 0], r: [PI / 2, 0, 0] })
      K.add(box(0.034, 0.002, 0.005, { r: 0 }), 'brass', ['#a98652', '#9a9790', '#8f7448'][i], { p: [0.05, 0, 0] })
      K.add(box(0.006, 0.002, 0.01, { r: 0 }), 'brass', ['#a98652', '#9a9790', '#8f7448'][i], { p: [0.062, 0, 0.004] })
    })
  }))
  keys.position.set(W - 0.16, 0.846, 1.795)
  parts.keys = part(keys, (k) => {
    keys.position.y = 0.846 + Math.sin(k * PI) * 0.12
    keys.rotation.y = 0.4 + k * 2.4
    keys.rotation.z = Math.sin(k * PI * 5) * 0.3 * Math.sin(k * PI)
  }, { sec: 0.8, on: 'keys', once: true })
  return parts
}
