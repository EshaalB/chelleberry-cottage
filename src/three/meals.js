// Hot food, all of it halal: burgers, pizza, fried chicken, and desi dishes in bowls with roti. Made here, piece by piece.
import * as THREE from 'three'
import { V, rng, box, cyl, lathe, tube, sheet, leaf, fbm } from './geo'
import { kit } from './fittings'
import { COLD } from './plan'
import { roti as rotiTop } from './desi'

const PI = Math.PI, HALF = PI / 2
/** Something dipped in crumbs and fried: a lump with a rough golden crust. size: half its length, height and width. */
function fried(K, size, seed, o = {}) {
  const g = new THREE.IcosahedronGeometry(1, 9), p = g.attributes.position, r = rng(seed), bend = r(-0.25, 0.25)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + fbm(x * 2.1 + seed, y * 2.1 + z * 1.7, seed, 3) * 0.24 + fbm(x * 8 + seed, z * 8 + y * 5, seed + 4, 2) * 0.13
    p.setXYZ(i, x * k * size[0], y * k * size[1], z * k * size[2] + bend * x * x * size[2])
  }
  g.computeVertexNormals(); K.add(g, 'wax', o.col ?? ['#d58a35', '#cc7f2c', '#dc9440'][seed % 3], { p: [0, size[1], 0], ...o })
}
const tender = (M, i) => kit(M, (K) => fried(K, [0.052, 0.013, 0.019], i + 2)), strip = (M, i) => kit(M, (K) => fried(K, [0.05, 0.0095, 0.0105], i + 12))
const drumstick = (M, i) => kit(M, (K) => {
  fried(K, [0.034, 0.021, 0.024], i + 30, { p: [-0.018, 0.021, 0] }); fried(K, [0.026, 0.011, 0.012], i + 34, { p: [0.022, 0.017, 0] })
  K.add(cyl(0.0048, 0.0048, 0.03, 14), 'wax', '#f3e8d2', { p: [0.056, 0.0165, 0], r: [0, 0, PI / 2] }); for (const s of [-1, 1]) K.add(new THREE.SphereGeometry(0.0062, 14, 10), 'wax', '#f3e8d2', { p: [0.071, 0.0165, s * 0.0038] })
})
/** A cone of pastry, filled and pinched shut along the top edge, lying on its back: fat in the middle, three corners, blistered. */
const samosa = (M) => kit(M, (K) => {
  const A = [[0, 0.054], [-0.044, -0.03], [0.044, -0.03]], n = 30, put = (top) => sheet(n, n, (u, v) => { // a triangle, folded out of a square of points
    const a = 1 - v, b = v * (1 - u), c = v * u, x = A[0][0] * a + A[1][0] * b + A[2][0] * c, z = A[0][1] * a + A[1][1] * b + A[2][1] * c, m = Math.min(1, 27 * a * b * c), swell = Math.pow(m, 0.42)
    return V((top ? -1 : 1) * x, top ? 0.007 + swell * 0.031 + fbm(x * 90, z * 90, 2, 3) * 0.004 * m : 0.007 - swell * 0.006, z)
  }, { lu: 0.05, lv: 0.05 })
  const shade = (g) => { const p = g.attributes.position, c = new Float32Array(p.count * 3), a = new THREE.Color('#f0c47c'), b = new THREE.Color('#c07a34'), t = new THREE.Color(); for (let i = 0; i < p.count; i++) t.copy(a).lerp(b, Math.min(1, Math.max(0, 0.42 + fbm(p.getX(i) * 60, p.getZ(i) * 60, 8, 3) * 1.1 - (p.getY(i) - 0.02) * 9))).toArray(c, i * 3); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.userData.shaded = true; return g }
  K.add(shade(put(true)), 'wax', '#fff'); K.add(shade(put(false)), 'wax', '#fff')
  // the seam, crimped, and the fold down the back
  K.add(tube(Array.from({ length: 23 }, (_, i) => { const t = i / 22; return [-0.044 + t * 0.088, 0.0075 + (i % 2) * 0.0024, -0.031 - (i % 2) * 0.0022] }), 0.0034, { seg: 90, rs: 7 }), 'wax', '#cd8a42')
  K.add(tube([[0.004, 0.012, 0.045], [0.009, 0.031, 0.014], [0.014, 0.034, -0.008], [0.02, 0.014, -0.03]], 0.0021, { seg: 26, rs: 6 }), 'wax', '#d79a50')
})
const burger = (M, beef) => kit(M, (K) => {
  const R = 0.041, r = rng(beef ? 7 : 3), frill = (y, R0, col) => K.add(sheet(56, 3, (u, v) => { const a = u * PI * 2; return V(Math.cos(a) * R0 * (0.7 + v * 0.36), y + Math.sin(a * 9) * 0.0028 * v - v * v * 0.003, Math.sin(a) * R0 * (0.7 + v * 0.36)) }, { lu: 0.25, lv: 0.02 }), 'leaf', col)
  K.add(lathe([[0, 0], [R * 0.86, 0], [R, 0.006], [R * 0.98, 0.013], [R * 0.93, 0.0145], [0, 0.0145]], { seg: 44, smooth: 12 }), 'wax', '#dc9b4c')
  frill(0.0175, R, '#8fbf4e')
  if (beef) K.add(lathe([[0, 0], [R * 0.95, 0], [R * 1.03, 0.005], [R * 1.01, 0.011], [R * 0.94, 0.0135], [0, 0.0135]], { seg: 44, wobble: 0.05 }), 'wax', '#6b3a22', { p: [0, 0.0175, 0] }); else fried(K, [R * 1.0, 0.0075, R * 0.97], 5, { p: [0, 0.0245, 0] })
  K.add(box(R * 1.72, 0.0022, R * 1.72, { r: 0.001 }), 'wax', '#f5b83a', { p: [0, 0.0325, 0], r: [0, 0.5, 0] }) // its corners hang over the edge
  for (let i = 0; i < 4; i++) { const a = 0.5 + PI / 4 + i * PI / 2, q = R * 1.06; K.add(box(0.013, 0.0022, 0.013, { r: 0.001 }), 'wax', '#f5b83a', { p: [Math.cos(a) * q, 0.0295, Math.sin(a) * q], r: [0, -a, -0.75] }) }
  for (let i = 0; i < 2; i++) K.add(cyl(0.021, 0.021, 0.004, 26), 'wax', '#d2432c', { p: [(i - 0.5) * 0.035, 0.036, (i - 0.5) * 0.02] })
  K.add(lathe([[0, 0], [R * 0.95, 0], [R * 1.02, 0.004], [R * 0.99, 0.013], [R * 0.82, 0.0225], [R * 0.5, 0.0295], [0, 0.032]], { seg: 48, smooth: 22 }), 'wax', '#d98d3b', { p: [0, 0.0385, 0] })
  for (let i = 0; i < 30; i++) { const a = i * 2.4, q = Math.sqrt((i + 0.5) / 30) * R * 0.72, y = 0.0705 - (q / R) ** 2.4 * 0.022; K.add(new THREE.SphereGeometry(0.0016, 8, 6).scale(1.5, 0.6, 1), 'wax', '#fbf0d4', { p: [Math.cos(a) * q, y, Math.sin(a) * q], r: [0, r(6.3), 0] }) }
})
const pizza = (M) => kit(M, (K) => {
  const R = 0.115, r = rng(21), at = (k0, k1) => { const a = r(6.283), q = R * Math.sqrt(r(k0 * k0, k1 * k1)); return [Math.cos(a) * q, Math.sin(a) * q] }
  K.add(lathe([[0, 0], [R - 0.004, 0], [R, 0.005], [R - 0.001, 0.012], [R - 0.007, 0.0165], [R - 0.014, 0.0145], [R - 0.019, 0.0095], [0, 0.009]], { seg: 72, smooth: 20, wobble: 0.018 }), 'wax', '#d99a4e')
  K.add(lathe([[R - 0.0165, 0.0092], [R - 0.021, 0.0104], [0, 0.0104]], { seg: 72, wobble: 0.03 }), 'wax', '#c9452a'); K.add(lathe([[R - 0.024, 0.01], [R - 0.031, 0.0118], [0, 0.0118]], { seg: 72, wobble: 0.06 }), 'wax', '#f4c55a')
  for (let i = 0; i < 16; i++) { const [x, z] = at(0, 0.62), s = r(0.008, 0.014); K.add(new THREE.SphereGeometry(1, 16, 8).scale(s, 0.0022, s * r(0.7, 1)), 'wax', '#fbe3a0', { p: [x, 0.0116, z] }) }
  for (let i = 0; i < 13; i++) { const [x, z] = at(0.12, 0.7); K.add(new THREE.IcosahedronGeometry(0.0082, 2).scale(1.3, 0.55, 0.9), 'wax', ['#d9914a', '#c87a36'][i % 2], { p: [x, 0.0145, z], r: [r(0.4), r(6.3), 0] }) } // chicken
  for (let i = 0; i < 10; i++) { const [x, z] = at(0.15, 0.7); K.add(new THREE.TorusGeometry(0.0095, 0.0017, 7, 18, 3.6), 'wax', i % 2 ? '#5f9a3a' : '#d8482a', { p: [x, 0.0138, z], r: [PI / 2, 0, r(6.3)] }) }
  for (let i = 0; i < 9; i++) { const [x, z] = at(0.1, 0.72); K.add(new THREE.TorusGeometry(0.0042, 0.0019, 8, 16), 'wax', '#33302c', { p: [x, 0.0142, z], r: [PI / 2, 0, 0] }) }
  for (let i = 0; i < 26; i++) { const [x, z] = at(0, 0.72); K.add(leaf(0.0055, 0.003, { nu: 2, nv: 2 }), 'leaf', '#5a8f3c', { p: [x, 0.0136, z], r: [-0.1, r(6.3), 0] }) }
})
/** A roti: thin, soft, never quite round or flat, with bran in it and brown where it puffed against the tawa. */
const roti = (M, i) => {
  const R = 0.078, g = new THREE.Group(), n = 64, m = 16, pos = [], uv = [], ix = [], turn = i * 1.7
  for (const up of [1, 0]) for (let j = 0; j <= m; j++) for (let k = 0; k <= n; k++) { const a = (up ? -1 : 1) * (k / n) * PI * 2, d = j / m, q = d * R * (1 + fbm(Math.cos(a) * 1.4 + i, Math.sin(a) * 1.4, 3, 2) * 0.06), x = Math.cos(a) * q, z = Math.sin(a) * q; pos.push(x, (up ? 0.0036 : 0.0022) + fbm(x * 24 + i * 3, z * 24, 5, 2) * 0.0024, z); uv.push(0.5 + Math.cos(a + turn) * d * 0.5, 0.5 + Math.sin(a + turn) * d * 0.5) }
  for (const s of [0, (n + 1) * (m + 1)]) for (let j = 0; j < m; j++) for (let k = 0; k < n; k++) { const a = s + j * (n + 1) + k, b = a + n + 1; ix.push(a, a + 1, b, a + 1, b + 1, b) }
  const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); q.setIndex(ix); q.computeVertexNormals()
  const o = new THREE.Mesh(q, new THREE.MeshStandardMaterial({ map: rotiTop(), roughness: 0.85 })); o.castShadow = o.receiveShadow = true; g.add(o); return g
}

/** put, china and F as in stores.js: this fills the fridge and the dresser's top. */
export function meals(M, put, china, F) {
  const hot = (id, name, p, g, o) => put(id, name, p, g, o)
  // burgers beside the yogurts; two plates of fried things on the shelf under them, one kind to a side
  hot('burger-chicken', 'chicken burger', F(-0.06, 4, 0.4), burger(M, false)); hot('burger-beef', 'beef burger', F(0.09, 4, 0.4), burger(M, true))
  const plate = (id, at, col) => china(id, 'plate', F(...at), col, { r: 0.112 }), Y = COLD.fridge.y[3] + 0.0125
  plate('plate-21', [-0.115, 3, 0.29], '#f0e6d2'); plate('plate-22', [0.115, 3, 0.29], '#f0e6d2')
  for (let i = 0; i < 3; i++) hot(`tender-${i + 1}`, 'chicken tender', F(-0.16 + i * 0.045, Y, 0.245), tender(M, i), { on: ['plate-21'], ry: 0.08 - i * 0.08 })
  for (let i = 0; i < 4; i++) hot(`strip-${i + 1}`, 'chicken strip', F(-0.158 + i * 0.029, Y, 0.345), strip(M, i), { on: ['plate-21'], ry: 0.05 })
  for (let i = 0; i < 2; i++) { hot(`drumstick-${i + 1}`, 'piece of fried chicken', F(0.085 + i * 0.06, Y, 0.235), drumstick(M, i), { on: ['plate-22'], ry: 0.1 - i * 0.2 }); hot(`samosa-${i + 1}`, 'samosa', F(0.078 + i * 0.078, Y, 0.345), samosa(M), { on: ['plate-22'], ry: HALF + i * 0.3 }) }
  // bowls that are full in the morning, two and two
  const full = (id, name, x, z, col, k) => china(id, 'bowl', F(x, 2, z), col, { r: 0.082, h: 0.052, holds: [k], full0: name })
  full('bowl-21', 'bowl of qeema aloo', -0.11, 0.17, '#f0e6d2', 'qeema'); full('bowl-22', 'bowl of boneless chicken karahi', 0.09, 0.17, '#c8bca6', 'karahi')
  full('bowl-23', 'bowl of daal', -0.11, 0.38, '#f0e6d2', 'daal'); full('bowl-24', 'bowl of chicken biryani', 0.09, 0.38, '#8f9a88', 'biryani')
  // on the dresser, ready for the table
  hot('pizza', 'chicken pizza', [1.0, 0.9055, 4.57], pizza(M))
  china('plate-23', 'plate', [0.755, 0.9055, 4.55], '#f0e6d2', { r: 0.092 }); for (let i = 0; i < 4; i++) hot(`roti-${i + 1}`, 'roti', [0.755 + (i % 2) * 0.004, 0.9175 + i * 0.0052, 4.55], roti(M, i), { on: [i ? `roti-${i}` : 'plate-23'], ry: i * 1.3 })
}
