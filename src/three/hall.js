// The hall: where the outside is put down.
import * as THREE from 'three'
import { clock as house } from '../services/clock'
import { V, rng, box, cyl, lathe, tube, sheet, knob } from './geo'
import { basket } from './set'
import { shellOf, floorPlane } from './shell'
import { kit, wallSwitch } from './fittings'
import { canvasTex } from './fx'
import { ROOMS } from './plan'

const PI = Math.PI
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
  floorPlane(K, ROOMS.hall.size, 'slate', '@floor')
  shellOf(K, 'hall', { bmat: 'pine' })
  // doormat
  K.add(box(0.74, 0.018, 0.44, { r: 0.006 }), 'rug', '#8a6f4c', { p: [1.02, 0.009, 5.04] })
  K.add(box(0.7, 0.003, 0.4, { r: 0 }), 'rug', '#6d5638', { p: [1.02, 0.0185, 5.04] })

  // the shoe rack on the left: three slatted shelves between two sides; shoes stand on the bottom one, and anything can be put on the others
  K.at({ p: [0, 0, 3.55], r: [0, PI / 2, 0] }, () => {
    for (const a of [-1, 1]) K.add(box(0.035, 0.72, 0.32, { r: 0.008, grain: 'y' }), 'wood', '@wood*0.8', { p: [a * 0.53, 0.36, 0.165] })
    for (const y of [0.13, 0.39, 0.66]) {
      for (let i = 0; i < 4; i++) K.add(box(1.03, 0.02, 0.064, { r: 0.004 }), 'wood', '@wood', { p: [0, y, 0.05 + i * 0.076] })
      K.add(box(1.03, 0.03, 0.014, { r: 0.004 }), 'wood', '@wood*0.8', { p: [0, y + 0.012, 0.325] }) // a lip, so nothing slides off
    }
  })
  // a little board with hooks by the front door, for the keys
  K.add(box(0.22, 0.07, 0.018, { r: 0.006 }), 'wood', '@wood*0.74', { p: [1.86, 1.45, 5.39] })
  for (const x of [1.8, 1.92]) K.add(tube([[x, 1.45, 5.38], [x, 1.445, 5.35], [x, 1.465, 5.34]], 0.004, { seg: 10, rs: 6 }), 'brass', '#96764a')
  // umbrella stand by the bathroom door
  basket(K, [0.16, 0, 4.72], 0.12, 0.36)
  // the cord of the ceiling light
  K.add(cyl(0.004, 0.004, 0.36, 8), 'linen', '#3b3430', { p: [1.02, 2.56, 2.75] }); K.add(cyl(0.05, 0.05, 0.02, 24), 'brass', '#8f7448', { p: [1.02, 2.71, 2.75] })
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

export function hallParts(M) { return { 'hall-light': wallSwitch(M, [0.34, 1.2, 5.397], PI) } } // beside the handle of the front door

/** Your keys: a ring and three of them, to pick up and put back in the tray. */
export function hallKeys(M) {
  const keys = new THREE.Group()
  keys.add(kit(M, (K) => {
    K.add(new THREE.TorusGeometry(0.016, 0.0016, 8, 28), 'iron', '#8d8a84', { r: [PI / 2, 0, 0] })
    for (let i = 0; i < 3; i++) K.at({ p: [0, 0.002 + i * 0.002, 0], r: [0, i * 0.7 - 0.6, 0] }, () => {
      K.add(new THREE.TorusGeometry(0.008, 0.0022, 6, 18), 'brass', ['#a98652', '#9a9790', '#8f7448'][i], { p: [0.025, 0, 0], r: [PI / 2, 0, 0] })
      K.add(box(0.034, 0.002, 0.005, { r: 0 }), 'brass', ['#a98652', '#9a9790', '#8f7448'][i], { p: [0.05, 0, 0] })
      K.add(box(0.006, 0.002, 0.01, { r: 0 }), 'brass', ['#a98652', '#9a9790', '#8f7448'][i], { p: [0.062, 0, 0.004] })
    })
  }))
  keys.position.set(1.8, 1.447, 5.345)
  keys.rotation.set(PI / 2, 0, -PI / 2, 'ZYX'); keys.userData.loose = { id: 'keys', name: 'keys', up: 'keys', down: 'keys' } // hung on the hook
  return keys
}
