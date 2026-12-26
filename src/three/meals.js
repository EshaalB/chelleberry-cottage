// Hot food, all of it halal: burgers, pizza, fried chicken, and desi dishes in bowls with roti. Made here, piece by piece.
import * as THREE from 'three'
import { V, rng, box, cyl, lathe, tube, sheet, leaf, fbm } from './geo'
import { kit } from './fittings'

const PI = Math.PI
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
const samosa = (M) => kit(M, (K) => {
  const g = new THREE.ConeGeometry(0.036, 0.05, 3, 10), p = g.attributes.position // three soft sides standing on a crimped edge
  for (let i = 0; i < p.count; i++) { const y = p.getY(i), k = 1 + Math.sin((0.5 - y / 0.05) * PI) * 0.16; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k) }
  g.computeVertexNormals(); K.add(g, 'wax', '#dba04c', { p: [0, 0.026, 0] }); const c = Array.from({ length: 4 }, (_, i) => { const a = (i * PI * 2) / 3; return [Math.sin(a) * 0.034, 0.004, Math.cos(a) * 0.034] }); K.add(tube(c, 0.0034, { seg: 40, rs: 8 }), 'wax', '#cf9040')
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
const roti = (M, i) => kit(M, (K) => {
  const R = 0.078, r = rng(i + 60), lay = (y, up) => K.add(sheet(64, 14, (u, v) => { const a = (up ? -1 : 1) * u * PI * 2, q = v * R * (1 + fbm(Math.cos(a) * 1.5 + i, Math.sin(a) * 1.5, 3, 2) * 0.05), x = Math.cos(a) * q, z = Math.sin(a) * q; return V(x, y + fbm(x * 26 + i * 3, z * 26, 5, 2) * 0.0022 * (1 - v * v), z) }, { lu: 0.4, lv: 0.08 }), 'wax', '#ecc88c')
  lay(0.0034, true); lay(0.0006, false)
  for (let n = 0; n < 15; n++) { const a = n * 2.4 + i, q = R * 0.84 * Math.sqrt((n + 0.5) / 15), s = r(0.004, 0.0095); K.add(new THREE.SphereGeometry(1, 14, 6).scale(s, 0.0011, s * r(0.6, 1)), 'wax', ['#b0713a', '#c98a4a', '#9a5c2c'][n % 3], { p: [Math.cos(a) * q, 0.0041, Math.sin(a) * q], r: [0, r(3), 0] }) }
})

/** put, china and F as in stores.js: this fills the fridge and the dresser's top. */
export function meals(M, put, china, F) {
  const hot = (id, name, p, g, o) => put(id, name, p, g, o)
  hot('burger-chicken', 'chicken burger', F(-0.2, 1.1655, 0.21), burger(M, false)); hot('burger-beef', 'beef burger', F(-0.1, 1.1655, 0.21), burger(M, true))
  // two plates of fried things
  const plate = (id, at, name) => china(id, 'plate', F(...at), name, { r: 0.1 })
  plate('plate-21', [-0.13, 1.4255, 0.43], '#f0e6d2')
  for (let i = 0; i < 3; i++) hot(`tender-${i + 1}`, 'chicken tender', F(-0.18 + i * 0.046, 1.4377, 0.385), tender(M, i), { on: ['plate-21'], ry: 0.1 - i * 0.12 })
  for (let i = 0; i < 4; i++) hot(`strip-${i + 1}`, 'chicken strip', F(-0.18 + i * 0.03, 1.4377, 0.482), strip(M, i), { on: ['plate-21'], ry: 0.05 + i * 0.1 })
  plate('plate-22', [0.17, 1.1655, 0.45], '#f0e6d2')
  for (let i = 0; i < 2; i++) { hot(`drumstick-${i + 1}`, 'piece of fried chicken', F(0.13 + i * 0.062, 1.1777, 0.41), drumstick(M, i), { on: ['plate-22'], ry: 0.2 - i * 0.3 }); hot(`samosa-${i + 1}`, 'samosa', F(0.135 + i * 0.072, 1.1777, 0.505), samosa(M), { on: ['plate-22'], ry: i * 1.1 }) }
  // bowls that are full in the morning
  const full = (id, name, at, col, holds) => china(id, 'bowl', F(...at), col, { r: 0.074, h: 0.05, holds, full0: name })
  full('bowl-21', 'bowl of qeema aloo', [0.19, 0.6565, 0.25], '#f0e6d2', ['masala', 'qeema', 'aloo', 'dhania'])
  full('bowl-22', 'bowl of boneless chicken karahi', [0.19, 0.6565, 0.43], '#c8bca6', ['masala', 'boneless', 'dhania'])
  full('bowl-23', 'bowl of daal', [0.02, 0.6565, 0.43], '#f0e6d2', ['daal', 'tarka', 'dhania'])
  full('bowl-24', 'bowl of chicken biryani', [-0.15, 0.6565, 0.46], '#8f9a88', ['biryani', 'boneless', 'dhania'])
  // on the dresser, ready for the table
  hot('pizza', 'chicken pizza', [1.0, 0.9055, 4.57], pizza(M))
  china('plate-23', 'plate', [0.755, 0.9055, 4.55], '#f0e6d2', { r: 0.092 }); for (let i = 0; i < 4; i++) hot(`roti-${i + 1}`, 'roti', [0.755 + (i % 2) * 0.004, 0.9175 + i * 0.0052, 4.55], roti(M, i), { on: [i ? `roti-${i}` : 'plate-23'], ry: i * 1.3 })
}
