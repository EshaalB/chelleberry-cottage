// Your own head, for the mirror: the plain shape of one, with no eyes and no mouth. Your own eyes never see it.
import * as THREE from 'three'
import { kit } from './fittings'

export const MIRROR = 3 // the layer only the mirror's camera looks at
export const HAIR = ['Short hair', 'Tied back', 'Headscarf']
const smooth = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k) }
const bend = (g, f) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, ...f(p.getX(i), p.getY(i), p.getZ(i))); g.computeVertexNormals(); return g }
/** Skull, cheeks and chin, from a ball. It looks along -z, and its eyes would be at 0. up: how much bigger all round, for what is worn over it. */
const shape = (x, y, z, up = 0) => {
  const low = smooth(0.1, -1, y), front = smooth(0.2, -0.9, z), nose = Math.exp(-((x / 0.13) ** 2) - ((y + 0.3) / 0.24) ** 2) * smooth(-0.6, -0.95, z)
  const X = x * (0.076 - low * 0.024), Y = y * (y > 0 ? 0.118 : 0.122), Z = z * 0.094 * (1 - low * 0.16) - low * front * 0.012 - nose * 0.013 + Math.exp(-(((y - 0.02) / 0.16) ** 2)) * front * (1 - Math.min(1, Math.abs(x) * 1.2)) * 0.004
  return [X * (1 + up / 0.076), Y * (1 + up / 0.118), Z * (1 + up / 0.094)]
}
const ball = () => new THREE.SphereGeometry(1, 48, 36)
export function head(M, skin, hair, scarf = '#8d8894') {
  const g = new THREE.Group()
  g.add(kit(M, (K) => {
    K.add(bend(ball(), (x, y, z) => shape(x, y, z)), 'wax', skin); K.add(new THREE.CylinderGeometry(0.046, 0.058, 0.2, 24), 'wax', skin, { p: [0, -0.15, 0.022] })
    if (hair < 2) for (const s of [-1, 1]) K.add(new THREE.SphereGeometry(1, 16, 12).scale(0.009, 0.03, 0.018), 'wax', skin, { p: [s * 0.076, -0.012, 0.012], r: [0, s * 0.3, 0] })
    // hair or cloth is the same shape a little larger; where the face shows, it goes back inside the head
    const edge = (x, y, z) => (hair === 2 ? 1 - smooth(0.74, 0.86, Math.hypot(x / 0.92, (y + 0.12) / 0.86)) : Math.max(smooth(0.5, 0.36, y + Math.abs(x) * 0.1), 0)) * smooth(0.18, -0.12, z)
    const back = (y, z) => (hair === 2 ? 0 : smooth(-0.35, -0.75, y) * smooth(-0.4, 0.2, z))
    K.add(bend(ball(), (x, y, z) => shape(x, y, z, (hair === 2 ? 0.013 : 0.011 + Math.max(0, y) * 0.006) * (1 - 2.2 * Math.max(edge(x, y, z), back(y, z))))), hair === 2 ? 'linen' : 'wood', hair === 2 ? scarf : '#3b2a22')
    if (hair === 1) { K.add(new THREE.SphereGeometry(0.04, 24, 18).scale(1, 0.95, 0.85), 'wood', '#3b2a22', { p: [0, 0.02, 0.122] }) }
    if (hair === 2) K.add(new THREE.CylinderGeometry(0.066, 0.13, 0.15, 36, 4, true).translate(0, -0.15, 0.012), 'linen', scarf)
  }))
  return only(g)
}
/** Shoulders, and an upper arm for each side: 1 long, from its own middle along -z. */
export function shoulders(M, mat, c) {
  const top = only(kit(M, (K) => K.add(new THREE.SphereGeometry(1, 40, 20).scale(0.205, 0.085, 0.108), mat, c)))
  return [top, ...[0, 1].map(() => only(kit(M, (K) => K.add(new THREE.CapsuleGeometry(0.056, 1, 8, 24).rotateX(Math.PI / 2).translate(0, 0, -0.5), mat, c))))]
}
const only = (g) => { g.traverse((m) => { m.layers.set(MIRROR); if (m.isMesh) { m.castShadow = m.receiveShadow = false; m.userData.moves = true; m.frustumCulled = false } }); return g }
