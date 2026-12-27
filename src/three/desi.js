// Desi dishes, made after photographs of the real ones: one glossy surface that reaches the brim, oil gathered at its edge,
// big pieces half sunk in it, and fresh things on top. Each is a function of how wide the dish is inside.
import * as THREE from 'three'
import { V, rng, box, tube, tint, merge, xf, fbm } from './geo'
import { canvasTex } from './fx'

const PI = Math.PI, N = 512
const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.42, ...o })
const mesh = (list, o) => { const m = new THREE.Mesh(merge(list), std({ color: '#fff', vertexColors: true, ...o })); m.castShadow = m.receiveShadow = true; m.userData.whole = true; return m }
const dot = (q, x, y, a, b, r, c) => { q.fillStyle = c; q.beginPath(); q.ellipse(x, y, a, b, r, 0, 7); q.fill() }
const disc = (r, lim = 1) => { const a = r(6.283), d = Math.sqrt(r()) * lim * N / 2; return [N / 2 + Math.cos(a) * d, N / 2 + Math.sin(a) * d] }
/** Oil that has come out of it: a bright rim where it meets the dish, and small pools with a light on each. */
function oil(q, r, c, n, rim = 0.86) {
  const g = q.createRadialGradient(N / 2, N / 2, N / 2 * rim, N / 2, N / 2, N / 2); g.addColorStop(0, `rgba(${c},0)`); g.addColorStop(0.6, `rgba(${c},.75)`); g.addColorStop(1, `rgba(${c},.95)`); q.fillStyle = g; q.fillRect(0, 0, N, N)
  for (let i = 0; i < n; i++) { const [x, y] = disc(r, 0.95), a = r(5, 17); dot(q, x, y, a, a * r(0.5, 0.9), r(3), `rgba(${c},.6)`); dot(q, x - a * 0.3, y - a * 0.3, a * 0.22, a * 0.12, 0.6, 'rgba(255,240,205,.75)') }
}
const PAINT = {
  qeema: (q, r) => {
    q.fillStyle = '#5a2612'; q.fillRect(0, 0, N, N)
    for (let i = 0; i < 1500; i++) { const [x, y] = disc(r), a = r(5, 12), b = a * r(0.55, 0.95), t = r(3); dot(q, x + 2, y + 3, a, b, t, 'rgba(48,16,6,.55)'); dot(q, x, y, a, b, t, ['#7c4021', '#8f5129', '#6d351a', '#a2652f', '#84431f'][i % 5]); dot(q, x - a * 0.25, y - b * 0.3, a * 0.4, b * 0.28, t, 'rgba(230,160,96,.38)') }
    for (let i = 0; i < 60; i++) { const [x, y] = disc(r); dot(q, x, y, r(3, 7), r(2, 4), r(3), 'rgba(196,52,20,.7)') } // bits of tomato
    oil(q, r, '222,104,24', 26)
  },
  karahi: (q, r) => {
    q.fillStyle = '#b23c16'; q.fillRect(0, 0, N, N)
    for (let i = 0; i < 520; i++) { const [x, y] = disc(r), a = r(8, 26); dot(q, x, y, a, a * r(0.4, 0.8), r(3), ['rgba(208,84,30,.32)', 'rgba(146,40,14,.3)', 'rgba(224,112,44,.26)', 'rgba(172,46,20,.34)'][i % 4]) }
    for (let i = 0; i < 90; i++) { const [x, y] = disc(r); dot(q, x, y, r(5, 14), r(2, 4), r(3), ['#8c2410', '#cf4a22', '#d9682e'][i % 3]) } // tomato skins
    for (let i = 0; i < 160; i++) { const [x, y] = disc(r); dot(q, x, y, r(1, 2.4), r(1, 2), 0, i % 3 ? '#4a1a0c' : '#efb46a') }
    oil(q, r, '236,120,28', 44, 0.8)
  },
  daal: (q, r) => {
    const g = q.createRadialGradient(N / 2, N / 2, 40, N / 2, N / 2, N / 2); g.addColorStop(0, '#f7c431'); g.addColorStop(0.8, '#efae1c'); g.addColorStop(1, '#d98f10'); q.fillStyle = g; q.fillRect(0, 0, N, N)
    for (let i = 0; i < 620; i++) { const [x, y] = disc(r), a = r(4, 10); dot(q, x, y, a, a * 0.7, r(3), ['rgba(255,221,112,.42)', 'rgba(214,142,20,.26)', 'rgba(250,206,70,.4)'][i % 3]) } // lentils, nearly melted
    // the tarka, poured on in a curl while it was still spitting
    q.lineCap = 'round'; for (const [w, c] of [[52, 'rgba(206,84,16,.34)'], [28, 'rgba(196,58,14,.42)'], [9, 'rgba(255,190,90,.35)']]) { q.lineWidth = w; q.strokeStyle = c; q.beginPath(); for (let i = 0; i < 70; i++) { const a = i * 0.13, d = 26 + i * 2.2; q.lineTo(N / 2 + Math.cos(a) * d, N / 2 + Math.sin(a) * d) } q.stroke() }
    for (let i = 0; i < 120; i++) { const [x, y] = disc(r, 0.72), a = r(3); q.lineWidth = 3.4; q.strokeStyle = i % 3 ? '#5a2c10' : '#2e1608'; q.beginPath(); q.moveTo(x, y); q.lineTo(x + Math.cos(a) * 9, y + Math.sin(a) * 9); q.stroke() } // cumin
    for (let i = 0; i < 260; i++) { const [x, y] = disc(r, 0.66); dot(q, x, y, r(1, 3.4), r(1, 2.6), r(3), 'rgba(190,38,12,.75)') } // chilli
  },
  biryani: (q, r) => { q.fillStyle = '#dcae5c'; q.fillRect(0, 0, N, N); for (let i = 0; i < 1500; i++) { const [x, y] = disc(r); dot(q, x, y, r(9, 15), 2.6, r(3.1), ['#fbf3dd', '#f3cf6a', '#f3e6c0', '#ee9a34', '#c98a48', 'rgba(92,48,18,.5)'][i % 6]) } },
}
const pics = {}, picture = (k, seed) => (pics[k] ??= canvasTex(N, N, (q) => PAINT[k](q, rng(seed))))
/** What it lies in, seen from above. heap: how far the middle stands up. */
function face(k, R, heap, rough, seed) {
  const n = 56, m = 14, pos = [], uv = [], ix = []
  for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) { const a = -(i / n) * PI * 2, d = j / m, x = Math.cos(a) * d * R, z = Math.sin(a) * d * R; pos.push(x, heap * (1 - d * d) + fbm(x * 150 + seed, z * 150, seed, 3) * rough * (1 - d ** 5) - 0.0012 * d ** 9, z); uv.push(x / R / 2 + 0.5, z / R / 2 + 0.5) }
  for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i, b = a + n + 1; ix.push(a, b, a + 1, a + 1, b, b + 1) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals()
  const o = new THREE.Mesh(g, std({ map: picture(k, seed), roughness: 0.32 })); o.receiveShadow = true; o.userData.whole = true; return o
}
/** One coriander leaf: three lobes with notched edges on a thin stalk. */
function coriander(s, c) {
  const h = new THREE.Shape(); h.moveTo(0, 0); const pts = [[0.2, 0.18], [0.62, 0.12], [0.8, 0.36], [0.6, 0.44], [0.78, 0.66], [0.5, 0.68], [0.34, 0.6], [0.44, 0.86], [0.22, 0.92], [0.12, 1.12], [0, 0.98]]
  for (const [x, y] of pts) h.lineTo(x, y); for (const [x, y] of [...pts].reverse().slice(1)) h.lineTo(-x, y); h.closePath()
  const g = new THREE.ShapeGeometry(h).rotateX(-PI / 2).scale(s, s, s), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, 0.0012 + (Math.abs(p.getX(i)) + Math.abs(p.getZ(i)) * 0.4) * 0.22)
  g.computeVertexNormals(); return tint(g.index ? g : new THREE.BufferGeometry().copy(g).setIndex([...Array(p.count).keys()]), c)
}
const sprigs = (r, n, lim, up = () => 0) => Array.from({ length: n }, (_, i) => { const a = r(6.283), d = Math.sqrt(r()) * lim, x = Math.cos(a) * d, z = Math.sin(a) * d; return xf(coriander(r(0.0085, 0.0125), ['#3f8f2c', '#57a83a', '#2f7a26'][i % 3]), { p: [x, up(x, z) + r(0.001, 0.003), z], r: [r(-0.35, 0.35), r(6.283), r(-0.35, 0.35)] }) })
/** A lump of meat, its sides browned and its hollows darker. */
function lump(r, [a, b, c], cols) {
  const g = new THREE.IcosahedronGeometry(1, 6), p = g.attributes.position, s = r(90), col = new Float32Array(p.count * 3), x0 = new THREE.Color(cols[0]), x1 = new THREE.Color(cols[1]), t = new THREE.Color()
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + fbm(x * 1.4 + s, y * 1.4, z * 1.4 + s, 2) * 0.42 + fbm(x * 6 + s, y * 6 + z * 5, s, 2) * 0.1; p.setXYZ(i, x * k * a, y * k * b, z * k * c); t.copy(x0).lerp(x1, Math.min(1, Math.max(0, 0.5 + fbm(x * 3 + s, y * 3, z * 3, 3) * 1.6))).toArray(col, i * 3) }
  g.computeVertexNormals(); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g.index ? g : g.setIndex([...Array(p.count).keys()])
}
const strip = (r, l, w, c) => tint(tube([[-l / 2, 0, 0], [0, r(0.0004, 0.002), r(-0.002, 0.002)], [l / 2, 0, 0]], w, { seg: 8, rs: 5 }), c)
const curl = (r, s, c) => tint(tube(Array.from({ length: 7 }, (_, i) => { const a = i * r(0.6, 0.85); return [Math.cos(a) * s * (1 - i * 0.05), i * 0.0006, Math.sin(a) * s] }), 0.0009, { seg: 18, rs: 5 }), c)
const chilli = (r, l, c = '#4c9a2c') => merge([tint(tube([[-l / 2, 0.001, 0], [-l * 0.1, 0.0035, l * 0.07], [l / 2, 0, 0]], 0.0031, { seg: 20, rs: 9, taper: (t) => Math.pow(Math.sin(PI * Math.min(0.98, 0.1 + t * 0.89)), 0.6) }), c), tint(tube([[-l / 2 - 0.005, 0.003, 0], [-l / 2, 0.0012, 0]], 0.0012, { seg: 4, rs: 6 }), '#6c8a3a')])
const lay = (r, n, lim, f) => Array.from({ length: n }, (_, i) => { const a = i * 2.4 + r(0.6), d = Math.sqrt((i + 0.6) / n) * lim; return f(Math.cos(a) * d, Math.sin(a) * d, i) })

const TOP = {
  qeema: (r, R) => [lay(r, 9, R * 0.76, (x, z, i) => xf(tint(box(r(0.013, 0.017), 0.012, r(0.012, 0.016), { r: 0.0035, seg: 3 }), ['#f0bd55', '#e8ab3e', '#f3c868'][i % 3]), { p: [x, 0.0022, z], r: [r(-0.4, 0.4), r(6), r(-0.4, 0.4)] })), [...lay(r, 34, R * 0.9, (x, z, i) => xf(lump(r, [0.0042, 0.003, 0.0036], ['#6d351a', '#a2652f']), { p: [x, 0.0016, z], r: [0, i, 0] })), ...lay(r, 9, R * 0.8, (x, z) => xf(tint(new THREE.SphereGeometry(0.0034, 14, 10), '#86b63c'), { p: [z, 0.0028, x] })), ...lay(r, 5, R * 0.45, (x, z) => xf(strip(r, 0.02, 0.0009, '#f2dc93'), { p: [x, 0.0075, z], r: [0, r(3), 0] })), xf(chilli(r, 0.04), { p: [R * 0.2, 0.008, -R * 0.35], r: [0, 0.7, 0] })], sprigs(r, 9, R * 0.62, () => 0.0065)],
  karahi: (r, R) => [lay(r, 9, R * 0.74, (x, z) => xf(lump(r, [r(0.0125, 0.016), 0.0095, r(0.0105, 0.013)], ['#a8431c', '#e58c40']), { p: [x, 0.0012, z], r: [0, r(6), 0] })), [...lay(r, 13, R * 0.55, (x, z) => xf(strip(r, r(0.018, 0.026), 0.001, '#f6e3a0'), { p: [x, 0.0112, z], r: [r(-0.2, 0.2), r(3.1), r(-0.2, 0.2)] })), xf(chilli(r, 0.046), { p: [-R * 0.25, 0.0115, R * 0.3], r: [0, 2.3, 0] }), xf(chilli(r, 0.04, '#5aa835'), { p: [R * 0.36, 0.0105, -R * 0.12], r: [0, 0.4, 0] })], sprigs(r, 12, R * 0.66, () => 0.0095)],
  daal: (r, R) => [[], [...lay(r, 11, R * 0.5, (x, z, i) => xf(curl(r, r(0.006, 0.01), ['#8a4a1c', '#b8743a', '#6b3412'][i % 3]), { p: [x, 0.0022, z], r: [r(-0.2, 0.2), r(6), 0] })), ...lay(r, 6, R * 0.42, (x, z) => xf(tint(new THREE.SphereGeometry(0.0036, 12, 8).scale(1.4, 0.45, 1), '#d9a04a'), { p: [z, 0.0026, x], r: [0, r(3), 0] })), xf(chilli(r, 0.044, '#a3241a'), { p: [R * 0.12, 0.003, R * 0.3], r: [0, 0.5, 0] })], sprigs(r, 7, R * 0.42, () => 0.0032)],
}
const BIRYANI = (R, r) => {
  const g = new THREE.Group(), H = 0.022, up = (x, z) => H * (1 - (x * x + z * z) / R / R), n = 900, geo = new THREE.CapsuleGeometry(0.00105, 0.0076, 2, 6).rotateZ(PI / 2), p = geo.attributes.position, t = new THREE.Object3D(), c = new THREE.Color()
  for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) - (p.getX(i) / 0.005) ** 2 * 0.0007) // basmati is a little bent
  geo.computeVertexNormals(); const list = []
  for (let i = 0; i < n; i++) { const a = r(6.283), d = Math.sqrt(r()) * R * 0.99, x = Math.cos(a) * d, z = Math.sin(a) * d, f = fbm(x * 46, z * 46, 3, 2); t.position.set(x, up(x, z) + r(0.0002, 0.0032), z); t.rotation.set(r(-0.3, 0.3), r(6.283), r(-0.4, 0.4)); t.updateMatrix(); c.set(f > 0.12 ? ['#ef8a24', '#f5a83a', '#f9d26a'][i % 3] : f > -0.06 ? ['#f7dc84', '#fbf1d4', '#f3c552'][i % 3] : ['#fffaf0', '#f6ead0', '#d9b07a'][i % 3]); list.push(tint(geo.clone().applyMatrix4(t.matrix), `#${c.getHexString()}`)) }
  const s = face('biryani', R, H, 0.002, 41), grains = mesh(list, { roughness: 0.55 }), on = (x, z, q, o = {}) => xf(q, { p: [x, up(x, z) + (o.y ?? 0.003), z], r: o.r ?? [0, r(6), 0] })
  const big = mesh([on(R * 0.32, R * 0.18, lump(r, [0.017, 0.012, 0.0135], ['#a84d1c', '#e0933f'])), on(-R * 0.4, R * 0.05, lump(r, [0.0155, 0.011, 0.0125], ['#96431a', '#d9853a'])), on(R * 0.02, -R * 0.46, lump(r, [0.014, 0.0105, 0.012], ['#a84d1c', '#e6a04c'])), ...lay(r, 16, R * 0.75, (x, z, i) => on(x, z, curl(r, r(0.005, 0.009), ['#6b3412', '#8a4a1c'][i % 2]), { y: 0.0045 }))])
  const green = mesh(sprigs(r, 11, R * 0.7, (x, z) => up(x, z) + 0.004), { side: THREE.DoubleSide, roughness: 0.7 }); g.add(s, grains, big, green)
  const all = [grains, big, green].map((m) => [m, m.geometry.index?.count ?? m.geometry.attributes.position.count, m === grains ? n : 1])
  g.userData.left = (k) => { s.scale.set(1, 1, 1); g.scale.set(0.62 + 0.38 * k, 0.35 + 0.65 * k, 0.62 + 0.38 * k); for (const [m, c0, q] of all) if (q > 1) m.geometry.setDrawRange(0, Math.ceil((0.4 + 0.6 * k) * q) * (c0 / q)); big.visible = k > 0.4; green.visible = k > 0.3 }
  return g
}
/** A dish of it, R wide inside. userData.left(1…0) eats it down. deep: how far down there is to go. */
export function desi(k, R) {
  const r = rng(k.length * 7 + 3); if (k === 'biryani') return BIRYANI(R, r)
  const g = new THREE.Group(), top = face(k, R, k === 'daal' ? 0.0006 : 0.0045, k === 'daal' ? 0.0008 : 0.0045, k.length * 13), [big, small, green] = TOP[k](r, R * 0.96), parts = [[big, {}], [small, {}], [green, { side: THREE.DoubleSide, roughness: 0.7 }]].filter(([l]) => l.length).map(([l, o]) => { const m = mesh(l, o); g.add(m); return m })
  g.add(top); const lots = parts.map((m) => (m.geometry.index?.count ?? m.geometry.attributes.position.count))
  g.userData.left = (n) => { g.scale.set(0.6 + 0.4 * n, 1, 0.6 + 0.4 * n); parts.forEach((m, i) => m.geometry.setDrawRange(0, Math.floor((lots[i] * n) / 3) * 3)) }
  return g
}
export const roti = () => (pics.roti ??= canvasTex(N, N, (q) => {
  const r = rng(12); q.fillStyle = '#edd3a0'; q.fillRect(0, 0, N, N)
  for (let i = 0; i < 700; i++) { const [x, y] = disc(r, 1.1), a = r(6, 30); dot(q, x, y, a, a * r(0.5, 1), r(3), i % 2 ? 'rgba(250,232,192,.2)' : 'rgba(206,160,98,.13)') }
  for (let i = 0; i < 2600; i++) { const [x, y] = disc(r, 1.1); dot(q, x, y, r(0.6, 1.7), 1, 0, 'rgba(150,100,50,.35)') } // bran
  for (let i = 0; i < 40; i++) { const [x, y] = disc(r, 0.94), a = r(5, 25), t = r(3), s = r(0.4, 0.9); for (const [k, c] of [[1.55, 'rgba(204,140,66,.3)'], [1.12, 'rgba(170,96,38,.55)'], [0.66, 'rgba(98,48,18,.7)']]) dot(q, x + r(-2, 2), y + r(-2, 2), a * k, a * k * s, t, c) } // where it touched the tawa
}))
