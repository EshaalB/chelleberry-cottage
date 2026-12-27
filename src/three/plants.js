// Everything that grows: one plant to a plot, each fruit by itself, so you take the very one you are looking at.
import * as THREE from 'three'
import { V, rng, box, cyl, lathe, tube, sheet, leaf, noise, xf, merge, tint } from './geo'
import { GARDEN, soilAt, tips } from './garden'
import { windy } from './weather'
import { APPLES, MANGOES, BEDS, COUNT, ONE, PLOTS } from '../services/growth'
import { canvasTex } from './fx'

const PI = Math.PI, HALFPI = PI / 2
const TALL = { tomatoes: 1.1, peppers: 0.5, marigolds: 0.3, carrots: 0.32, lettuce: 0.2, strawberries: 0.16 }, CELL = new THREE.Box3(), RAY = new THREE.Ray()
export const plotAt = (id) => { const [b, n] = id.split('-').map(Number), bed = GARDEN.beds[b], x = bed[0] - 0.6 + (n % 4) * 0.4, z = bed[1] + (n < 4 ? -0.2 : 0.2); return [x, soilAt(x, z, bed), z] }
/** The colour each one is known by: on its marker, and on its packet of seed. */
export const PACKET = { strawberries: '#d3182a', tomatoes: '#c22a14', peppers: '#e0a012', carrots: '#dd6a16', lettuce: '#5d8a30', marigolds: '#f08a12' }
// leaf colour, dark at the stalk and light at the edge
const green = (g, a, b, len) => {
  g = tint(g, '#fff')
  const p = g.attributes.position, c = g.attributes.color, A = new THREE.Color(a), B = new THREE.Color(b), q = new THREE.Color()
  for (let i = 0; i < p.count; i++) { q.copy(A).lerp(B, Math.min(1, p.getZ(i) / len)); c.setXYZ(i, q.r, q.g, q.b) }
  return g
}
const up = (g, tilt, yaw, p) => xf(xf(g, { r: [tilt, 0, 0] }), { r: [0, yaw, 0], p }) // lean it, then turn it round the stalk
const blade = (len, wid, a, b, o = {}) => green(leaf(len, wid, { nu: 2, nv: 4, droop: 0.5, ...o }), a, b, len)

/** What each plant looks like fully grown, in one piece, and where its fruit hangs. */
const PLANT = {
  tomatoes() {
    const r = rng(3), out = [tint(cyl(0.007, 0.009, 1.2, 6).translate(0.03, 0.56, -0.02), '#a58c62'), tint(tube([[0, 0, 0], [0.025, 0.3, 0], [0, 0.65, 0.015], [0.02, 1.0, 0]], 0.007, { seg: 10, rs: 5, taper: (t) => 1 - t * 0.6 }), '#6c8a3c')]
    for (let i = 0; i < 17; i++) {
      const y = 0.14 + i * 0.052, a = i * 2.4, L = 0.17 * (1 - Math.abs(i / 17 - 0.45) * 0.7)
      for (const [s, t] of [[0, 1], [-0.75, 0.72], [0.75, 0.72]]) out.push(xf(blade(L * t, L * t * 0.56, '#4c6d2c', '#86a848'), { p: [Math.sin(a) * 0.05, y, Math.cos(a) * 0.05], r: [0.12 + r(-0.2, 0.25), a + s, 0] }))
    }
    return merge(out)
  },
  strawberries() {
    const r = rng(6), out = []
    for (let i = 0; i < 11; i++) {
      const a = i * 2.4, L = r(0.07, 0.115), h = r(0.055, 0.12), x = Math.sin(a) * L * 0.75, z = Math.cos(a) * L * 0.75
      out.push(tint(tube([[0, 0, 0], [x * 0.6, h * 0.8, z * 0.6], [x, h, z]], 0.0022, { seg: 5, rs: 4 }), '#8aa050'))
      for (const s of [0, -1.5, 1.5]) out.push(xf(blade(0.062, 0.052, '#46702f', '#7fae4c', { droop: 0.25, cup: 0.3 }), { p: [x, h, z], r: [0.05, a + s, 0] }))
    }
    return merge(out)
  },
  peppers() {
    const r = rng(9), out = [tint(tube([[0, 0, 0], [0.01, 0.2, 0], [0, 0.4, 0.01]], 0.008, { seg: 6, rs: 5, taper: (t) => 1 - t * 0.5 }), '#6f8f42')]
    for (let i = 0; i < 24; i++) {
      const a = i * 2.4, y = 0.13 + (i / 24) * 0.32, L = r(0.1, 0.14)
      out.push(xf(blade(L, L * 0.5, '#35602c', '#69973f', { droop: 0.7 }), { p: [Math.sin(a) * 0.045, y, Math.cos(a) * 0.045], r: [r(-0.35, 0.1), a, 0] }))
    }
    return merge(out)
  },
  marigolds() {
    const r = rng(12), out = []
    for (let i = 0; i < 30; i++) {
      const a = i * 2.4, y = 0.02 + r(0.12), L = r(0.05, 0.085)
      out.push(up(blade(L, L * 0.24, '#3f642c', '#7d9d45', { droop: 0.4 }), r(-0.7, -0.1), a, [Math.sin(a) * 0.03, y, Math.cos(a) * 0.03]))
    }
    for (const [x, y, z] of FRUIT.marigolds) out.push(tint(tube([[0, 0, 0], [x * 0.7, y * 0.6, z * 0.7], [x, y, z]], 0.0028, { seg: 6, rs: 4 }), '#6f8f42'))
    return merge(out)
  },
  carrots() {
    const r = rng(15), out = []
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4, tilt = r(-1.25, -0.8), L = r(0.17, 0.25), g = [tint(tube([[0, 0, 0], [0, 0, L]], 0.002, { seg: 3, rs: 4 }), '#8db04c')]
      for (let j = 1; j < 9; j++) for (const s of [-1, 1]) g.push(xf(blade(0.045 * (1.15 - j * 0.09), 0.013, '#4f7a2f', '#8bb64c', { droop: 0.2 }), { p: [0, 0, L * j * 0.115], r: [0, s * 0.9, 0] }))
      out.push(up(merge(g), tilt, a))
    }
    return merge(out)
  },
}
/** Where on the plant, in its own metres. */
const FRUIT = {
  tomatoes: [[0.075, 0.42, 0.075], [-0.085, 0.56, 0.05], [0.05, 0.3, -0.085], [0.07, 0.72, -0.05], [-0.05, 0.86, 0.075]],
  strawberries: [[0.12, 0.03, 0.05], [-0.06, 0.028, 0.125], [-0.13, 0.03, -0.03], [0.02, 0.028, -0.13], [0.1, 0.03, -0.09]],
  peppers: [[0.085, 0.27, 0.06], [-0.09, 0.3, 0.035], [0.015, 0.23, -0.1]],
  marigolds: [[0.035, 0.2, 0.05], [-0.065, 0.17, 0.01], [0.03, 0.155, -0.06]],
  lettuce: [[0, 0.004, 0]], carrots: [[0, 0.012, 0]],
}
const calyx = (n, len, y, c = '#5f8636') => Array.from({ length: n }, (_, i) => xf(blade(len, len * 0.36, c, c, { droop: 0.7, nv: 3 }), { p: [0, y, 0], r: [-0.12, (i / n) * 6.283, 0] }))
/** One of each, hanging from its origin (what stands on the ground stands on it). The colour is that of a ripe one. */
export const FRUITS = {
  tomatoes: () => merge([tint(lathe([[0, -0.056], [0.02, -0.053], [0.031, -0.036], [0.031, -0.018], [0.02, -0.004], [0.006, -0.003], [0, -0.006]], { smooth: 16, seg: 20 }), '#ea4a30'), ...calyx(5, 0.021, -0.003), tint(cyl(0.0018, 0.0018, 0.014, 5).translate(0, 0.004, 0), '#5f8636')]),
  strawberries() {
    const g = tint(lathe([[0, -0.034], [0.006, -0.031], [0.014, -0.018], [0.0165, -0.008], [0.011, -0.001], [0, -0.001]], { smooth: 16, seg: 18 }), '#ea3b46'), p = g.attributes.position, c = g.attributes.color
    for (let i = 0; i < p.count; i++) {
      const a = Math.atan2(p.getZ(i), p.getX(i)), s = Math.sin(a * 7) * Math.sin(p.getY(i) * 520 + Math.floor(a * 2.2) * 1.6)
      if (s > 0.72) c.setXYZ(i, 0.85, 0.5, 0.16)
    }
    return merge([g, ...calyx(6, 0.013, -0.001)])
  },
  peppers() {
    const g = sheet(20, 14, (u, v) => {
      const a = u * 2 * PI, r = v === 0 || v === 1 ? 0 : 0.031 * Math.pow(Math.sin(PI * Math.min(1, 0.1 + v * 0.82)), 0.55) * (1 + 0.1 * Math.cos(a * 3)) * (1 - v * 0.18) // closed at both ends
      return V(Math.sin(a) * r, -0.004 - v * 0.082 + (v < 0.12 ? -0.004 * Math.cos(a * 3) : 0), Math.cos(a) * r)
    }, { lu: 0.2, lv: 0.1 })
    return merge([tint(g, '#f5b62a'), ...calyx(5, 0.016, -0.004), tint(cyl(0.004, 0.003, 0.02, 7).translate(0, 0.006, 0), '#5f8636')])
  },
  marigolds() {
    const out = [tint(lathe([[0, -0.014], [0.006, -0.012], [0.009, 0], [0, 0.002]], { seg: 10 }), '#6f8f42')]
    for (let q = 0; q < 4; q++) for (let i = 0; i < 9 - q; i++) out.push(up(green(leaf(0.026 - q * 0.004, 0.017, { nu: 2, nv: 3, droop: 0.3 + q * 0.1, cup: 0.3 }), '#c4480c', '#ffa21a', 0.026), -0.12 - q * 0.36, i * (6.283 / (9 - q)) + q * 0.4, [0, q * 0.0035, 0]))
    return merge(out)
  },
  // a loose head: each leaf cupped round the heart, thin and frilled at its edge, paler toward the rib
  lettuce() {
    const n = 13, out = []
    for (let q = 0; q < n; q++) {
      const t = q / (n - 1), len = 0.125 * (1 - t * 0.3), wid = 0.125 * (1 - t * 0.3), ph = q * 1.9
      const g = tint(sheet(22, 11, (u, v) => {
        const s = u * 2 - 1, w = wid * 0.5 * (0.2 + 0.8 * Math.sin(Math.min(1, v * 1.12) * HALFPI) ** 1.2) * Math.sqrt(Math.max(0, 1 - Math.max(0, (v - 0.72) / 0.28) ** 2 * (0.25 + 0.7 * s * s))), e = Math.max(Math.abs(s) ** 3, v ** 5)
        return V(s * w, s * s * w * (0.62 + t * 0.35) + v * v * len * (0.2 + t * 0.34) + Math.sin(s * 11 + v * 9 + ph) * 0.0058 * e, v * len * (1 - 0.1 * s * s))
      }), '#fff'), p = g.attributes.position, c = g.attributes.color
      for (let i = 0; i < p.count; i++) { const z = p.getZ(i) / len, rib = Math.exp(-((p.getX(i) / (0.0065 * (1.3 - z))) ** 2)) * (1 - z * 0.75), k = (0.62 + t * 0.42) * (0.72 + 0.5 * z); c.setXYZ(i, 0.3 * k + rib * 0.42 + t * 0.12, 0.62 * k + rib * 0.36, 0.1 * k + rib * 0.26 + t * 0.03) }
      out.push(up(g, -0.24 - t * 0.98, q * 2.4, [0, 0.004 + t * 0.012, 0]))
    }
    return merge(out)
  },
  carrots() {
    const g = lathe([[0, -0.165], [0.004, -0.15], [0.011, -0.095], [0.017, -0.035], [0.018, -0.008], [0.011, 0], [0, 0.001]], { smooth: 22, seg: 16 }), p = g.attributes.position
    for (let i = 0; i < p.count; i++) { const k = 1 + noise(p.getY(i) * 130, 2) * 0.05; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k) } g.computeVertexNormals()
    const top = []; for (let i = 0; i < 5; i++) top.push(xf(tint(tube([[0, 0, 0], [0.004, 0.03, 0], [0.012, 0.062, 0]], 0.0018, { seg: 4, rs: 4 }), '#7fa045'), { r: [0, i * 1.26, 0] }))
    return merge([tint(g, '#f58a34'), ...top])
  },
  apples: () => merge([tint(lathe([[0, -0.052], [0.012, -0.061], [0.026, -0.06], [0.037, -0.04], [0.037, -0.02], [0.024, -0.001], [0.01, 0], [0, -0.009]], { smooth: 18, seg: 20 }), '#e0503c'), tint(cyl(0.0016, 0.0016, 0.022, 5).translate(0, 0, 0), '#5a4630')]),
}
FRUITS.mangoes = () => { // heavy at the shoulder, bent to one side, blushing where the sun was
  const g = tint(sheet(22, 18, (u, v) => { const a = u * 2 * PI, r = Math.sin(PI * v) ** 0.72 * 0.036 * (1.1 - v * 0.24); return V(Math.sin(a) * r + Math.sin(v * PI) * 0.007 - v * v * 0.006, -0.004 - v * 0.098, Math.cos(a) * r * 0.86) }, { lu: 0.2, lv: 0.12 }), '#fff'), p = g.attributes.position, c = g.attributes.color, A = new THREE.Color('#f6a81c'), B = new THREE.Color('#e8542a'), G = new THREE.Color('#c9c23a'), q = new THREE.Color()
  for (let i = 0; i < p.count; i++) { const h = -p.getY(i) / 0.1; q.copy(A).lerp(G, Math.max(0, h - 0.6) * 1.4).lerp(B, Math.max(0, 1 - h * 1.7) * Math.max(0, 0.55 + p.getX(i) * 16)); c.setXYZ(i, q.r, q.g, q.b) }
  return merge([g, tint(cyl(0.0018, 0.0022, 0.045, 6).translate(0, 0.018, 0), '#6b5334')])
}
const MAT = { tomatoes: 'liquid', strawberries: 'liquid', peppers: 'liquid', marigolds: 'leaf', lettuce: 'leaf', carrots: 'cork', apples: 'paper', mangoes: 'paper' }
// what a green one is multiplied by; these are far from white because ripe colours have next to no green in them
const RAW = { tomatoes: [0.45, 9, 5], strawberries: [0.75, 28, 5], peppers: [0.25, 0.85, 1.5], apples: [0.7, 9, 3], mangoes: [0.42, 1.05, 1.4], marigolds: [0.6, 1.5, 1], lettuce: [1, 1, 1], carrots: [1, 1, 1] }
const SIZE = { tomatoes: 1.05, strawberries: 1.05, peppers: 1.05 }
const cache = {}
export const fruit = (c) => (cache[c] ??= FRUITS[c]())
/** One of them to carry about: the same shape as on the plant. */
export function single(M, c, s = 1) { const m = new THREE.Mesh(fruit(c), M[MAT[c]]); m.castShadow = m.receiveShadow = true; const g = new THREE.Group(); g.add(m); m.scale.setScalar(s); return g }

export const SIGN = [2.38, 0, 2.98]
const X = new THREE.Object3D(), C = new THREE.Color(), hash = (n) => { const s = Math.sin(n * 127.1) * 43758.5; return s - Math.floor(s) }
export class Plots {
  constructor(M) {
    this.g = new THREE.Group(); this.g.userData.air = true; this.now = { plots: {}, tree: [], mango: [] }; this.things = new Map(); this.mesh = {}
    const im = (geo, mat, n) => {
      const m = new THREE.InstancedMesh(geo, mat, n)
      m.setColorAt(0, C.set('#fff'))
      m.count = 0
      m.castShadow = m.receiveShadow = true
      m.frustumCulled = false
      this.g.add(m)
      return m
    }
    const leafy = windy(M.leaf, 'plant'), n = BEDS * PLOTS
    for (const [c, fn] of Object.entries(PLANT)) this.mesh[c] = im(fn(), leafy, n)
    for (const c of Object.keys(FRUITS)) this.mesh['f-' + c] = im(fruit(c), M[MAT[c]], c === 'apples' ? APPLES : c === 'mangoes' ? MANGOES : n * COUNT[c])
    this.mesh.sprout = im(merge([0, PI].map((a) => xf(blade(0.026, 0.015, '#7fae4c', '#a8cc62', { droop: 0.2 }), { p: [0, 0.016, 0], r: [-0.35, a, 0] })).concat(tint(cyl(0.0012, 0.0016, 0.018, 5).translate(0, 0.008, 0), '#9cc05c'))), leafy, n)
    this.mesh.stick = im(merge([tint(box(0.022, 0.11, 0.003, { r: 0.001, seg: 1 }).translate(0, 0.045, 0), '#c9a878')]), M.wood, n)
    this.mesh.hill = im(tint(new THREE.SphereGeometry(0.075, 14, 7, 0, 2 * PI, 0, PI / 2).scale(1, 0.24, 1), '#8a6a4c'), M.soil, n)
    this.mesh.tag = im(tint(box(0.03, 0.032, 0.006, { r: 0.001, seg: 1 }).translate(0, 0.095, 0), '#fff'), M.paper, n)
    // a free place: a hole pressed in the soil, with what came out of it lying round
    this.mesh.hole = im(merge([tint(new THREE.TorusGeometry(0.062, 0.02, 7, 20).rotateX(HALFPI).scale(1, 0.62, 1), '#9a7757'), tint(new THREE.CircleGeometry(0.056, 20).rotateX(-HALFPI).translate(0, 0.004, 0), '#5f4735')]), M.soil, n)
    // the first bed is yours: a sign at its corner, turned to the door
    const post = new THREE.Mesh(merge([tint(box(0.045, 0.72, 0.045, { r: 0.006, grain: 'y' }).translate(0, 0.36, -0.03), '#94805f'), tint(box(0.5, 0.2, 0.026, { r: 0.01 }).translate(0, 0.62, 0), '#d9bd8c')]), M.wood), face = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.17), new THREE.MeshStandardMaterial({ map: canvasTex(512, 190, (q) => { q.fillStyle = '#4a3324'; q.textAlign = 'center'; q.font = '600 88px "M Hut Hand", sans-serif'; q.fillText('Plant seeds here', 256, 122, 480) }), transparent: true, roughness: 0.9 }))
    face.position.set(0, 0.62, 0.0145); post.castShadow = post.receiveShadow = true; const sign = new THREE.Group(); sign.add(post, face); sign.position.set(...SIGN); sign.rotation.y = -2.55; this.g.add(sign)
    // the lowest branches carry the fruit, so it can be reached
    const r = rng(5), low = tips().sort((a, b) => a.y - b.y)
    this.tree = Array.from({ length: APPLES }, (_, i) => { const p = low[(i * 2) % low.length]; return [p.x + r(-0.2, 0.2), Math.min(p.y - r(0.1, 0.22), r(1.98, 2.3)), p.z + r(-0.2, 0.2)] })
    const over = tips(true).sort((a, b) => a.y - b.y); this.mango = Array.from({ length: MANGOES }, (_, i) => { const p = over[(i * 2) % over.length]; return [p.x + r(-0.12, 0.12), Math.min(p.y - r(0.16, 0.26), r(1.78, 2.1)), p.z + r(-0.12, 0.12)] })
  }
  /** Sets everything out as it now is. Returns true if it looks different enough to draw the shadows again. */
  apply(now) {
    const was = this.now, put = {}, set = (k, p, ry, s, col, tilt = 0) => {
      const m = this.mesh[k], i = (put[k] = (put[k] ?? -1) + 1)
      X.position.set(...p)
      X.rotation.set(tilt, ry, 0)
      X.scale.setScalar(s)
      X.updateMatrix()
      m.setMatrixAt(i, X.matrix)
      m.setColorAt(i, col ?? C.set('#fff'))
    }
    this.now = now; this.spots = {}
    for (let b = 0; b < BEDS; b++) for (let n = 0; n < PLOTS; n++) if (!now.plots[`${b}-${n}`]) set('hole', plotAt(`${b}-${n}`), n * 1.3 + b, 1)
    for (const [id, { c, k, fruit: f }] of Object.entries(now.plots)) {
      const [x, y, z] = plotAt(id), h = hash(id.charCodeAt(0) * 9 + id.charCodeAt(2)), ry = h * 6.28, big = k < 0.12 ? 0 : 0.2 + 0.8 * Math.pow((k - 0.12) / 0.88, 0.75), size = (0.92 + h * 0.16) * big, spots = (this.spots[id] = [])
      const peg = [x + 0.13, soilAt(x + 0.13, z + 0.13, GARDEN.beds[id[0]]), z + 0.13]; set('stick', peg, 0.4 + h, 1); set('tag', peg, 0.4 + h, 1, C.set(PACKET[c])); set('hill', [x, y - 0.012, z], ry, 1)
      if (k < 0.16) set('sprout', [x, y + 0.012, z], ry, 0.7 + Math.min(1, k / 0.1))
      if (big && PLANT[c]) set(c, [x, y + 0.004, z], ry, size, C.setScalar(0.92 + h * 0.16))
      f.forEach((q, i) => {
        const [a, b, e] = FRUIT[c][i], co = Math.cos(ry), si = Math.sin(ry), p = [x + (a * co + e * si) * size, y + b * (PLANT[c] ? size : 1) + 0.004, z + (e * co - a * si) * size], s = (SIZE[c] ?? 1) * Math.pow(q, 0.6) * (0.9 + hash(h * 9 + i) * 0.2)
        spots.push(q >= 1 ? { p, s, ry: ry + i } : null); if (q > 0.04 && big) set('f-' + c, p, ry + i, s, tone(c, q))
      })
    }
    for (const [k, c] of [['tree', 'apples'], ['mango', 'mangoes']]) this.spots[k] = (now[k] ?? []).map((q, i) => { const p = this[k][i]; if (q > 0.04) set('f-' + c, p, i, Math.pow(q, 0.6), tone(c, q)); return q >= 1 ? { p, s: 1, ry: i } : null })
    for (const [k, m] of Object.entries(this.mesh)) { m.count = (put[k] ?? -1) + 1; m.visible = m.count > 0; m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true }
    const sum = (n) => Object.values(n.plots).reduce((a, p) => a + p.k + p.fruit.reduce((x, y) => x + y, 0) * 0.3, [...n.tree, ...n.mango].reduce((x, y) => x + y, 0) * 0.3)
    return Math.abs(sum(was) - sum(now)) > 0.02 || Object.keys(was.plots).join() !== Object.keys(now.plots).join()
  }
  /** Which plant or patch of soil the line meets first, and where: a fruit it passes close to, or else the plot itself, as tall as what stands in it. */
  #met(ray) {
    let best = null; const p = V(0, 0, 0)
    for (let b = 0; b < BEDS; b++) for (let n = 0; n < PLOTS; n++) {
      const id = `${b}-${n}`, q = plotAt(id), it = this.now.plots[id], h = it ? TALL[it.c] * it.k : 0
      CELL.min.set(q[0] - 0.2, 0.05, q[2] - 0.21); CELL.max.set(q[0] + 0.2, 0.27 + h, q[2] + 0.21)
      for (const s of this.spots?.[id] ?? []) if (s) { p.set(...s.p); const d = ray.origin.distanceTo(p); if (ray.distanceToPoint(p) < 0.05 && (!best?.fruit || d < best.d)) best = { id, d, fruit: true, at: p.toArray() } }
      if (best?.fruit || !ray.intersectBox(CELL, p)) continue
      const d = ray.origin.distanceTo(p); if (!best || d < best.d) best = { id, d, at: p.toArray() }
    }
    return best
  }
  /** What is within reach of someone at (x, z), looking along `d` from `eye`, all in the garden's own metres. */
  near(x, z, eye, d) {
    const met = this.#met((RAY.origin.copy(eye), RAY.direction.copy(d), RAY)), out = [], to = V(0, 0, 0), add = (id, label, state, p, i, r) => {
      let t = this.things.get(id)
      if (!t) this.things.set(id, (t = { id: `plot-${id}`, plot: id, room: 'garden', target: new THREE.Box3() }))
      Object.assign(t, { label, state, i, p })
      t.local = [p, r]; t.wide = met?.id === id ? met.at : null
      out.push(t)
    }
    const best = (list, reach) => {
      let b = -1, q = 9
      list.forEach((s, i) => { if (!s) return; to.set(...s.p).sub(eye); const l = to.length(), a = to.angleTo(d); if (l < reach && a < q) { q = a; b = i } })
      return b
    }
    for (let b = 0; b < BEDS; b++) for (let n = 0; n < PLOTS; n++) {
      const id = `${b}-${n}`, p = plotAt(id); if (Math.hypot(p[0] - x, p[2] - z) > 1.9) continue
      const it = this.now.plots[id]
      if (!it) { add(id, 'Plant a seed here', 'empty', p, -1, 0.09); continue }
      const i = best(this.spots?.[id] ?? [], 1.9)
      if (i >= 0) add(id, it.c === 'lettuce' ? 'Cut the lettuce' : it.c === 'carrots' ? 'Pull up the carrot' : `Pick a ${ONE[it.c]}`, 'ready', this.spots[id][i].p, i, it.c === 'lettuce' ? 0.1 : 0.04); else add(id, `Look at the ${it.c}`, 'growing', [p[0], p[1] + 0.06, p[2]], -1, 0.07)
    }
    for (const [k, label, R] of [['tree', 'Pick an apple', 1.7], ['mango', 'Pick a mango', 2.4]]) if (Math.hypot(GARDEN[k][0] - x, GARDEN[k][1] - z) < R) { const i = best(this.spots?.[k] ?? [], 1.7); if (i >= 0) add(k, label, 'ready', this.spots[k][i].p, i, 0.055) }
    return out
  }
}
function tone(c, q) { const t = Math.min(1, Math.max(0, (q - 0.62) / 0.36)), [r, g, b] = RAW[c]; return C.setRGB(r + (1 - r) * t, g + (1 - g) * t, b + (1 - b) * t) }
