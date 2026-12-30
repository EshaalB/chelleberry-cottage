// Geometry helpers. Everything is modelled in metres, and UVs are metres too, so one
// oak texture has the same grain size on a table leg and on a beam.
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export const V = (x, y, z) => new THREE.Vector3(x, y, z)
export const C = (h) => new THREE.Color(h)
// numbers in motion: hold between two, ease in and out, go like an arm goes (no jerk at either end), settle at a rate, and the short way round
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
export const ease = (k) => k * k * (3 - 2 * k)
export const smooth = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k) }
export const glide = (v) => { const k = clamp(v); return k * k * k * (10 - 15 * k + 6 * k * k) }
export const damp = (a, b, l, dt) => b + (a - b) * Math.exp(-l * dt)
export const turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a))
export function rng(seed) {
  let s = seed >>> 0 || 1
  return (a = 1, b) => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    const r = ((t ^ (t >>> 14)) >>> 0) / 4294967296
    return b === undefined ? r * a : a + r * (b - a)
  }
}
const uvr = rng(77)

/** How finely to cut everything: 1 on a proper graphics card, about half on an old phone. */
export const detail = { k: 1 }
const cut = (n, min) => (detail.k === 1 ? n : Math.max(Math.min(n, min), Math.round(n * detail.k)))

/* small CPU noise for shaping cloth and organic forms */
const part = (k) => { const s = Math.sin(k) * 43758.5453; return s - Math.floor(s) }
export function noise(x, y = 0, z = 0) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z)
  let fx = x - ix, fy = y - iy, fz = z - iz
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); fz = fz * fz * (3 - 2 * fz)
  // written out in full: this runs millions of times while the house is built
  const x0 = ix * 127.1, x1 = (ix + 1) * 127.1, y0 = iy * 311.7, y1 = (iy + 1) * 311.7, z0 = iz * 74.7, z1 = (iz + 1) * 74.7
  const a = part(x0 + y0 + z0), b = part(x1 + y0 + z0), c = part(x0 + y1 + z0), d = part(x1 + y1 + z0), e = part(x0 + y0 + z1), f = part(x1 + y0 + z1), g = part(x0 + y1 + z1), h = part(x1 + y1 + z1)
  const p = a + (b - a) * fx, q = c + (d - c) * fx, r = e + (f - e) * fx, s = g + (h - g) * fx, u = p + (q - p) * fy, v = r + (s - r) * fy
  return (u + (v - u) * fz) * 2 - 1
}
export const fbm = (x, y, z = 0, o = 4) => {
  let a = 0.5, s = 0
  for (let i = 0; i < o; i++) {
    s += a * noise(x, y, z)
    x *= 2.03; y *= 2.03; z *= 2.03; a *= 0.5
  }
  return s
}

/** Project UVs in metres from the dominant axis of each triangle. `grain` = axis the texture's u runs along. */
export function boxUV(g, grain = 'x') {
  if (g.index) g = g.toNonIndexed()
  const p = g.attributes.position
  const uv = new Float32Array(p.count * 2)
  const ou = uvr(4), ov = uvr(4)
  const gi = { x: 0, y: 1, z: 2 }[grain], q = p.array // no helpers in here: every triangle in the house comes through
  for (let i = 0; i < p.count; i += 3) {
    const o = i * 3, ax = q[o], ay = q[o + 1], az = q[o + 2], bx = q[o + 3] - ax, by = q[o + 4] - ay, bz = q[o + 5] - az, cx = q[o + 6] - ax, cy = q[o + 7] - ay, cz = q[o + 8] - az
    const nx = Math.abs(by * cz - bz * cy), ny = Math.abs(bz * cx - bx * cz), nz = Math.abs(bx * cy - by * cx)
    const d = nx >= ny && nx >= nz ? 0 : ny >= nz ? 1 : 2
    let u = d === 0 ? 1 : 0, v = d === 2 ? 1 : 2; if (v === gi) { const t = u; u = v; v = t }
    for (let k = 0; k < 3; k++) { uv[(i + k) * 2] = q[o + k * 3 + u] + ou; uv[(i + k) * 2 + 1] = q[o + k * 3 + v] + ov + d * 0.37 }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  return g
}

/** A round top cut from boards: the grain runs straight across, not round and round. */
export const round = (pts, seg = 48) => boxUV(lathe(pts, { seg }))
export function box(w, h, d, { r = 0.004, grain, seg = 2 } = {}) {
  const rr = Math.min(r, w / 2.01, h / 2.01, d / 2.01)
  if (rr < 0.012) seg = cut(seg, 1)
  const g = rr > 0.0005 ? new RoundedBoxGeometry(w, h, d, seg, rr) : new THREE.BoxGeometry(w, h, d)
  return boxUV(g, grain ?? (w >= h && w >= d ? 'x' : h >= d ? 'y' : 'z'))
}
export function cyl(rt, rb, h, seg = 24, open = false) {
  seg = cut(seg, 8)
  const g = new THREE.CylinderGeometry(rt, rb, h, seg, 1, open)
  const uv = g.attributes.uv
  const c = Math.PI * (rt + rb)
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i) * h, uv.getX(i) * c) // grain runs up the length
  return g
}
/** Revolve [radius, height] pairs; smoothed through a spline when `smooth`. */
export function lathe(pts, { seg = 48, smooth = 0, wobble = 0 } = {}) {
  seg = cut(seg, 14); if (smooth) smooth = cut(smooth, 10)
  let v = pts.map(([x, y]) => new THREE.Vector2(x, y))
  if (smooth) v = new THREE.SplineCurve(v).getPoints(smooth).map((q) => new THREE.Vector2(Math.max(0, q.x), q.y))
  // a closed profile has to run up the outside and back down the inside, or the surface faces inward
  if (v[0].x < 0.035 && v.at(-1).x < 0.035) { let a = 0; for (let i = 0; i < v.length; i++) { const p = v[i], q = v[(i + 1) % v.length]; a += p.x * q.y - q.x * p.y } if (a < 0) v.reverse() }
  const g = new THREE.LatheGeometry(v, seg)
  const uv = g.attributes.uv, p = g.attributes.position
  let len = 0
  for (let i = 1; i < v.length; i++) len += v[i].distanceTo(v[i - 1])
  const maxR = Math.max(...v.map((q) => q.x))
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * Math.PI * 2 * maxR, uv.getY(i) * len)
  if (wobble) {
    for (let i = 0; i < p.count; i++) {
      const a = Math.atan2(p.getZ(i), p.getX(i))
      const k = 1 + wobble * (noise(Math.cos(a) * 1.4 + 3, Math.sin(a) * 1.4, p.getY(i) * 9) )
      p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k)
    }
  }
  g.computeVertexNormals()
  // LatheGeometry duplicates the seam; copy normals across it
  const n = g.attributes.normal, rows = v.length
  for (let j = 0; j < rows; j++) n.setXYZ(seg * rows + j, n.getX(j), n.getY(j), n.getZ(j))
  return g
}
export function tube(points, r, { seg = 40, rs = 10, taper, closed = false } = {}) {
  seg = cut(seg, 6); rs = cut(rs, 5)
  const curve = new THREE.CatmullRomCurve3(points.map((q) => (q.isVector3 ? q : V(...q))), closed)
  const g = new THREE.TubeGeometry(curve, seg, r, rs, closed)
  const L = curve.getLength(), uv = g.attributes.uv
  if (taper) {
    const p = g.attributes.position
    for (let i = 0; i <= seg; i++) {
      const c = curve.getPointAt(i / seg), k = taper(i / seg)
      for (let j = 0; j <= rs; j++) {
        const id = i * (rs + 1) + j
        p.setXYZ(id, c.x + (p.getX(id) - c.x) * k, c.y + (p.getY(id) - c.y) * k, c.z + (p.getZ(id) - c.z) * k)
      }
    }
    g.computeVertexNormals()
  }
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * L, uv.getY(i) * r * 6.28)
  return g
}
/** Parametric sheet: f(u, v) -> Vector3. UVs measured in metres along the sheet. */
/** The same sheet with its picture the right way up, for one that runs from the top down. */
export const upright = (g) => { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setY(i, 1 - u.getY(i)); return g }
export function sheet(nu, nv, f, { lu = 1, lv = 1 } = {}) {
  nu = cut(nu, 2); nv = cut(nv, 4)
  const pos = [], uv = [], idx = []
  for (let j = 0; j <= nv; j++)
    for (let i = 0; i <= nu; i++) {
      const q = f(i / nu, j / nv)
      pos.push(q.x, q.y, q.z)
      uv.push((i / nu) * lu, (j / nv) * lv)
      if (i < nu && j < nv) {
        const a = j * (nu + 1) + i
        idx.push(a, a + nu + 1, a + 1, a + 1, a + nu + 1, a + nu + 2)
      }
    }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}
/** A stuffed cushion: pinched corners, puffed middle, seams that pull. */
export function pillow(w, d, h, { seed = 1, wrinkle = 0.008, n = 40 } = {}) {
  const side = (s) =>
    sheet(n, n, (u, v) => {
      const x = u * 2 - 1, z = v * 2 - 1
      const px = Math.sign(x) * Math.pow(Math.abs(x), 0.9), pz = Math.sign(z) * Math.pow(Math.abs(z), 0.9)
      const edge = Math.pow(Math.max(0, (1 - Math.pow(Math.abs(x), 2.6)) * (1 - Math.pow(Math.abs(z), 2.6))), 0.42)
      const pinch = 1 - 0.07 * (1 - Math.abs(z)) * Math.abs(x) - 0.05 * (1 - Math.abs(x)) * Math.abs(z)
      const wr = (1 - Math.abs(fbm(px * 2.2 + seed * 5, pz * 2.2, seed, 3)) * 2) * wrinkle * edge
      return V((px * w * pinch) / 2, s * (h / 2) * edge + (s > 0 ? wr : 0), ((s > 0 ? 1 : -1) * pz * d * pinch) / 2)
    }, { lu: w, lv: d })
  // a cord sewn into the seam, all the way round: the line of light and shade that says cushion and not balloon
  const seam = new THREE.CatmullRomCurve3(Array.from({ length: 56 }, (_, i) => { const k = Math.floor(i / 14), t = (i % 14) / 7 - 1, [x, z] = [[t, -1], [1, t], [-t, 1], [-1, -t]][k], c = (q) => Math.sign(q) * Math.abs(q) ** 0.9, p = 1 - 0.07 * (1 - Math.abs(z)) * Math.abs(x) - 0.05 * (1 - Math.abs(x)) * Math.abs(z); return V((c(x) * w * p) / 2, 0, (c(z) * d * p) / 2) }), true)
  const cord = w > 0.3 ? [new THREE.TubeGeometry(seam, 72, 0.0055, 5, true)] : []; for (const g of cord) { const q = g.attributes.uv; for (let i = 0; i < q.count; i++) q.setXY(i, q.getX(i) * (w + d) * 2, q.getY(i) * 0.035) }
  return merge([side(1), side(-1), ...cord])
}

/* ---------- implicit surfaces for soft toys and handles ---------- */
export const sm = (a, b, k) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k
  return Math.min(a, b) - h * h * k * 0.25
}
export const ell = (p, c, r) => {
  const x = (p[0] - c[0]) / r[0], y = (p[1] - c[1]) / r[1], z = (p[2] - c[2]) / r[2]
  const k = Math.hypot(x, y, z)
  return (k - 1) * Math.min(...r)
}
export const cap = (p, a, b, r1, r2 = r1) => {
  const ba = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], pa = [p[0] - a[0], p[1] - a[1], p[2] - a[2]]
  const h = Math.min(1, Math.max(0, (pa[0] * ba[0] + pa[1] * ba[1] + pa[2] * ba[2]) / (ba[0] ** 2 + ba[1] ** 2 + ba[2] ** 2)))
  return Math.hypot(pa[0] - ba[0] * h, pa[1] - ba[1] * h, pa[2] - ba[2] * h) - (r1 + (r2 - r1) * h)
}
/** Naive surface nets over a signed distance function. */
export function mesh(sdf, min, max, step) {
  step *= Math.pow(detail.k, -0.6)
  const n = [0, 1, 2].map((i) => Math.ceil((max[i] - min[i]) / step) + 1)
  const id = (x, y, z) => x + n[0] * (y + n[1] * z)
  const val = new Float32Array(n[0] * n[1] * n[2])
  for (let z = 0; z < n[2]; z++) for (let y = 0; y < n[1]; y++) for (let x = 0; x < n[0]; x++) val[id(x, y, z)] = sdf([min[0] + x * step, min[1] + y * step, min[2] + z * step])
  const vid = new Int32Array(val.length).fill(-1)
  const pos = [], idx = []
  const E = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]]
  for (let z = 0; z < n[2] - 1; z++) for (let y = 0; y < n[1] - 1; y++) for (let x = 0; x < n[0] - 1; x++) {
    const c = []
    for (let i = 0; i < 8; i++) c.push(val[id(x + (i & 1), y + ((i >> 1) & 1), z + (i >> 2))])
    let k = 0, sx = 0, sy = 0, sz = 0
    for (const [a, b] of E) {
      if (c[a] < 0 === c[b] < 0) continue
      const t = c[a] / (c[a] - c[b])
      sx += (a & 1) + ((b & 1) - (a & 1)) * t
      sy += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t
      sz += (a >> 2) + ((b >> 2) - (a >> 2)) * t
      k++
    }
    if (!k) continue
    vid[id(x, y, z)] = pos.length / 3
    pos.push(min[0] + (x + sx / k) * step, min[1] + (y + sy / k) * step, min[2] + (z + sz / k) * step)
  }
  const quad = (a, b, c, d, f) => (f ? idx.push(a, b, c, a, c, d) : idx.push(a, c, b, a, d, c))
  for (let z = 1; z < n[2] - 1; z++) for (let y = 1; y < n[1] - 1; y++) for (let x = 1; x < n[0] - 1; x++) {
    const s = val[id(x, y, z)] < 0
    if (s !== val[id(x + 1, y, z)] < 0) quad(vid[id(x, y - 1, z - 1)], vid[id(x, y, z - 1)], vid[id(x, y, z)], vid[id(x, y - 1, z)], s)
    if (s !== val[id(x, y + 1, z)] < 0) quad(vid[id(x - 1, y, z - 1)], vid[id(x - 1, y, z)], vid[id(x, y, z)], vid[id(x, y, z - 1)], s)
    if (s !== val[id(x, y, z + 1)] < 0) quad(vid[id(x - 1, y - 1, z)], vid[id(x, y - 1, z)], vid[id(x, y, z)], vid[id(x - 1, y, z)], s)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  const nn = boxUV(g)
  return nn // boxUV keeps the smooth normals through toNonIndexed
}

/** A folded cloth: two or three layers with a soft edge, not a cushion. */
export function folded(w, d, h, seed = 1, layers = 2) {
  const t = h / layers
  return merge(Array.from({ length: layers }, (_, i) => {
    const g = new RoundedBoxGeometry(w - i * 0.004, t * 0.96, d - i * 0.005, 4, t * 0.44), p = g.attributes.position, y = t * (i + 0.5)
    for (let k = 0; k < p.count; k++) p.setXYZ(k, p.getX(k) + noise(p.getZ(k) * 14, y * 30, seed) * 0.003, y + p.getY(k) + noise(p.getX(k) * 13 + seed * 3, p.getZ(k) * 11, y * 30) * 0.0035, p.getZ(k) + noise(p.getX(k) * 12, y * 30, seed + 5) * 0.003)
    g.computeVertexNormals(); return boxUV(g)
  }))
}

/** A flat leaf outline (width profile along its length), cupped and drooping. */
export function leaf(len, wid, { droop = 0.4, cup = 0.25, prof = (t) => Math.pow(Math.sin(Math.PI * Math.pow(t, 0.75)), 0.85), nu = 6, nv = 10, twist = 0 } = {}) {
  return sheet(nu, nv, (u, v) => {
    const s = u * 2 - 1, w = prof(v) * wid * 0.5
    const a = v * droop
    const y = (Math.sin(droop - a * 1.6) * len * v) * 0.5 + cup * Math.abs(s) * w
    const q = V(s * w, y, v * len)
    if (twist) q.applyAxisAngle(V(0, 0, 1), twist * v)
    return q
  }, { lu: wid, lv: len })
}

export function norm(g) {
  if (g.index) g = g.toNonIndexed()
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2))
  for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'color'].includes(k)) g.deleteAttribute(k)
  return g
}
export const merge = (list) => mergeGeometries(list.map(norm))

const mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler()
export function xf(g, { p = [0, 0, 0], r = [0, 0, 0], s = 1 } = {}) {
  g = norm(g)
  mtx.compose(V(...p), q.setFromEuler(e.set(...r)), typeof s === 'number' ? V(s, s, s) : V(...s))
  g.applyMatrix4(mtx)
  return g
}
const col = new THREE.Color()
/** Paints a piece one colour; one that was shaded by hand (userData.shaded) is multiplied by it instead. */
export function tint(g, color) {
  const shaded = g.userData.shaded
  g = norm(g)
  const keep = shaded && g.attributes.color
  const n = g.attributes.position.count, a = new Float32Array(n * 3)
  col.set(color)
  for (let i = 0; i < n; i++) { a[i * 3] = col.r; a[i * 3 + 1] = col.g; a[i * 3 + 2] = col.b }
  if (keep && keep.count === n) for (let i = 0; i < a.length; i++) a[i] *= keep.array[i]
  g.setAttribute('color', new THREE.BufferAttribute(a, 3))
  return g
}

/** Collects pieces and merges them by material, so a whole corner is a handful of draw calls. */
/** Something out of an oven or a pan: pale where the heat didn't reach, gold, then brown. cols: those three. up: how much more the top has caught than the foot. size: how wide its blisters are, in metres. */
export function baked(g, cols, { up = 0.7, size = 0.012, base = 0.15 } = {}) {
  g = norm(g); g.computeBoundingBox(); const { min, max } = g.boundingBox, p = g.attributes.position, n = p.count, a = new Float32Array(n * 3), c = cols.map((q) => new THREE.Color(q)), t = new THREE.Color(), H = Math.max(1e-4, max.y - min.y), k = 1 / size
  for (let i = 0; i < n; i++) {
    const x = p.getX(i) * k, y = p.getY(i) * k, z = p.getZ(i) * k, h = (p.getY(i) - min.y) / H, v = Math.min(1, Math.max(0, base + up * h * h + fbm(x, y + 3, z, 3) * 0.55 + Math.max(0, fbm(x * 0.35 + 9, y * 0.35, z * 0.35, 2)) * 0.5))
    ;(v < 0.5 ? t.copy(c[0]).lerp(c[1], v * 2) : t.copy(c[1]).lerp(c[2], v * 2 - 1)).toArray(a, i * 3)
  }
  g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.userData.shaded = true; return g
}
export class Kit {
  constructor(M) {
    this.M = M
    this.bins = {}
    this.stack = [new THREE.Matrix4()]
  }
  at(t, fn) {
    const m = new THREE.Matrix4().compose(V(...(t.p ?? [0, 0, 0])), new THREE.Quaternion().setFromEuler(new THREE.Euler(...(t.r ?? [0, 0, 0]))), typeof (t.s ?? 1) === 'number' ? V(t.s ?? 1, t.s ?? 1, t.s ?? 1) : V(...t.s))
    this.stack.push(this.stack.at(-1).clone().multiply(m))
    fn(this)
    this.stack.pop()
    return this
  }
  add(g, mat, color = '#fff', t) {
    if (t) g = xf(g, t)
    let bin = mat
    const dye = this.M.dye; if (dye && color === dye[0]) color = '@' + dye[1] // a piece in a colour of its own, see dyed()
    if (typeof color === 'string' && color[0] === '@') {
      let [name, k = 1] = color.slice(1).split('*'); if (dye && '@' + name === dye[0]) name = dye[1]
      bin = `${mat}@${name}`
      color = new THREE.Color().setScalar(Number(k))
    }
    g = tint(g, color)
    g.applyMatrix4(this.stack.at(-1))
    ;(this.bins[bin] ??= []).push(g)
    return this
  }
  build({ cast = true, receive = true } = {}) {
    const group = new THREE.Group()
    for (const [mat, list] of Object.entries(this.bins)) {
      const [base, slot] = mat.split('@')
      const m = new THREE.Mesh(mergeGeometries(list), slot ? this.M.slot(base, slot) : this.M[base])
      m.castShadow = cast && mat !== 'glass'
      m.receiveShadow = receive
      m.name = base
      group.add(m)
      list.forEach((g) => g.dispose())
    }
    return group
  }
}

/** One shape drawn many times in a single order. list: [position, rotation, size, colour] */
export function scatter(geo, mat, list, cast) {
  const m = new THREE.InstancedMesh(tint(geo, '#fff'), mat, list.length), o = new THREE.Object3D(), c = new THREE.Color()
  list.forEach(([p, r, s, col], i) => {
    o.position.set(...p); o.rotation.set(...r); o.scale.set(...(typeof s === 'number' ? [s, s, s] : s)); o.updateMatrix()
    m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.set(col))
  })
  m.castShadow = cast; m.receiveShadow = true
  return m
}

/** Small turned brass knobs. Stand on y = 0. */
export const knob = () => lathe([[0, 0], [0.007, 0], [0.006, 0.01], [0.012, 0.018], [0, 0.024]], { seg: 16 })
export const doorKnob = () => lathe([[0, 0], [0.009, 0], [0.007, 0.012], [0.016, 0.024], [0, 0.034]], { seg: 18 })
