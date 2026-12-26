// Your own head, for the mirror: the plain shape of one, with no eyes and no mouth. Your own eyes never see it.
import * as THREE from 'three'
import { kit } from './fittings'
import { lathe } from './geo'

export const MIRROR = 3 // the layer only the mirror's camera looks at
/** One lock: from a to b over the scalp, thick in the middle, ending in a point. */
const lock = (a, b, wide, up, tip = 0.1) => {
  const A = new THREE.Vector3(...a).normalize(), B = new THREE.Vector3(...b).normalize(), w = A.angleTo(B), at = (t) => A.clone().multiplyScalar(Math.sin((1 - t) * w)).addScaledVector(B, Math.sin(t * w)).divideScalar(Math.sin(w)).normalize(), P = (q, o) => new THREE.Vector3(...shape(q.x, q.y, q.z, o)), p = [], ix = [], m = 9, n = 8
  for (let i = 0; i <= m; i++) {
    const t = i / m, q = at(t), fwd = P(at(Math.min(1, t + 0.05)), up).sub(P(at(Math.max(0, t - 0.05)), up)).normalize(), nrm = q.clone(), side = fwd.clone().cross(nrm).normalize(), r = wide * (t < 0.55 ? 0.55 + 0.45 * smooth(0, 0.55, t) : 1 - (1 - tip) * smooth(0.6, 1, t)), c = P(q, up * (1 - 0.35 * smooth(0.75, 1, t)))
    for (let j = 0; j < n; j++) { const e = (j / n) * Math.PI * 2; c.clone().addScaledVector(side, Math.cos(e) * r).addScaledVector(nrm, Math.sin(e) * r * 0.42).toArray(p, p.length) }
    if (i) for (let j = 0; j < n; j++) { const u = (i - 1) * n + j, v = (i - 1) * n + ((j + 1) % n); ix.push(u, u + n, v, v, u + n, v + n) }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((p.length / 3) * 2), 2)); g.setIndex(ix); g.computeVertexNormals(); return g
}
/** [from, to, how wide]: short hair falls from the crown, hair that is tied back runs to the knot. */
const LOCKS = (() => {
  const short = [], tied = [], C = [0.12, 0.93, 0.32], T = [0, 0.16, 1]
  for (const [x, y] of [[-0.62, 0.36], [-0.44, 0.44], [-0.25, 0.4], [-0.05, 0.46], [0.14, 0.52], [0.34, 0.5], [0.54, 0.42]]) short.push([C, [x, y, -Math.sqrt(1 - x * x - y * y)], 0.02])
  for (const s of [-1, 1]) for (const [y, z, w] of [[0.16, -0.5, 0.018], [-0.12, -0.2, 0.017], [0.12, 0.05, 0.02], [0.02, 0.32, 0.021], [-0.3, 0.5, 0.022]]) short.push([C, [s * Math.sqrt(Math.max(0, 1 - y * y - z * z)), y, z], w])
  for (const x of [-0.5, -0.25, 0, 0.25, 0.5]) short.push([C, [x, -0.52, Math.sqrt(1 - x * x - 0.27)], 0.021])
  for (const a of [-1.45, -1.15, -0.85, -0.55, -0.25, 0.05, 0.35, 0.65, 0.95, 1.25, 1.55]) { const y = 0.62 - 0.4 * Math.min(1, Math.abs(a) / 1.5) ** 2, q = Math.sqrt(1 - y * y); tied.push([[Math.sin(a) * q, y, -Math.cos(a) * q], T, 0.019]) }
  for (const s of [-1, 1]) for (const [y, z] of [[-0.1, 0.3], [-0.4, 0.62], [-0.55, 0.8]]) tied.push([[s * Math.sqrt(Math.max(0.01, 1 - y * y - z * z)), y, z], T, 0.018])
  return [short, tied]
})()
export const HAIR = ['Short hair', 'Tied back', 'Headscarf']
const smooth = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k) }
const bend = (g, f) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, ...f(p.getX(i), p.getY(i), p.getZ(i))); g.computeVertexNormals(); return g }
/** Skull, cheeks and chin, from a ball. It looks along -z, and its eyes would be at 0. up: how much bigger all round, for what is worn over it. */
const shape = (x, y, z, up = 0) => {
  const low = smooth(0.1, -1, y), front = smooth(0.2, -0.9, z), nose = Math.exp(-((x / 0.13) ** 2) - ((y + 0.3) / 0.24) ** 2) * smooth(-0.6, -0.95, z)
  const jaw = smooth(-0.15, -0.6, y) * (1 - smooth(-0.8, -1, y)), X = x * (0.0755 - low * 0.012 + jaw * 0.004), Y = y * (y > 0 ? 0.118 : 0.122), Z = z * 0.094 * (1 - low * 0.16) - low * front * 0.012 - nose * 0.013 + Math.exp(-(((y - 0.02) / 0.16) ** 2)) * front * (1 - Math.min(1, Math.abs(x) * 1.2)) * 0.004
  return [X * (1 + up / 0.076), Y * (1 + up / 0.118), Z * (1 + up / 0.094)]
}
const ball = () => new THREE.SphereGeometry(1, 48, 36)
export function head(M, skin, hair, scarf = '#8d8894') {
  const g = new THREE.Group()
  g.add(kit(M, (K) => {
    K.add(bend(ball(), (x, y, z) => shape(x, y, z)), 'wax', skin); K.add(new THREE.CylinderGeometry(0.046, 0.058, 0.2, 24), 'wax', skin, { p: [0, -0.15, 0.022] })
    if (hair < 2) for (const s of [-1, 1]) K.add(new THREE.SphereGeometry(1, 16, 12).scale(0.009, 0.03, 0.018), 'wax', skin, { p: [s * 0.076, -0.012, 0.012], r: [0, s * 0.3, 0] })
    // hair or cloth is the same shape a little larger; where the face shows, it goes back inside the head
    const edge = (x, y, z) => (hair === 2 ? 1 - smooth(0.74, 0.86, Math.hypot(x / 0.92, (y + 0.12) / 0.86)) : Math.max(smooth(0.64, 0.52, y + x * x * 0.55), 0)) * smooth(0.18, -0.12, z)
    const back = (y, z) => (hair === 2 ? 0 : smooth(-0.35, -0.75, y) * smooth(-0.4, 0.2, z))
    K.add(bend(ball(), (x, y, z) => shape(x, y, z, (hair === 2 ? 0.013 : 0.011 + Math.max(0, y) * 0.006) * (1 - 2.2 * Math.max(edge(x, y, z), back(y, z))))), hair === 2 ? 'linen' : 'wood', hair === 2 ? scarf : '#3b2a22')
    if (hair < 2) LOCKS[hair].forEach(([a, b, w], i) => K.add(lock(a, b, w, hair ? 0.0125 : 0.017 + (i % 3) * 0.0015, hair ? 0.6 : 0.12), 'wood', i % 3 === 1 ? '#4a352b' : '#3f2d25'))
    if (hair === 1) { K.add(new THREE.SphereGeometry(0.04, 24, 18).scale(1, 0.95, 0.9), 'wood', '#3f2d25', { p: [0, 0.02, 0.128] }); K.add(new THREE.TorusGeometry(0.024, 0.006, 8, 22), 'linen', '#b98f80', { p: [0, 0.02, 0.102] }) }
    if (hair === 2) K.add(new THREE.CylinderGeometry(0.066, 0.13, 0.15, 36, 4, true).translate(0, -0.15, 0.012), 'linen', scarf)
  }))
  return only(g)
}
/** An upper arm for each side: 1 long, from the shoulder along -z, round over the shoulder. */
export const uppers = (M, mat, c) => [0, 1].map(() => kit(M, (K) => K.add(lathe([[0, -0.2], [0.03, -0.18], [0.049, -0.12], [0.06, -0.03], [0.063, 0.08], [0.061, 0.3], [0.0575, 0.6], [0.057, 1]], { seg: 28, smooth: 40 }).rotateX(-Math.PI / 2).scale(1, 0.92, 1), mat, c)))
const only = (g) => { g.traverse((m) => { m.layers.set(MIRROR); if (m.isMesh) { m.castShadow = m.receiveShadow = false; m.userData.moves = true; m.frustumCulled = false } }); return g }
