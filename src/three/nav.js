// Walking through the house: what you bump into, which room you are in, and how to get somewhere.
import { ROOMS, DOORS, T, rect, toWorld, leafAt, leaves, side } from './plan'

export const R = 0.22
const C = 0.11 // size of a square on the map
const inside = (c, x, z, r) => (c.length === 4 ? x > c[0] - r && x < c[2] + r && z > c[1] - r && z < c[3] + r : ((x - c[0]) / (c[2] + r)) ** 2 + ((z - c[1]) / (c[3] + r)) ** 2 < 1)

const placed = (room, q) => (q.length === 4 ? rect(room, q) : [...toWorld(room, q[0], q[1]), q[2], q[3], 'o'])

export class House {
  /** open(id) → 0…1, how far a door stands open. way(id) → 1 into b, -1 into a. */
  constructor(open, shut = () => true, way = () => 1) {
    this.open = open; this.way = way; this.shut = shut
    this.rooms = Object.entries(ROOMS).map(([id, r]) => ({ id, b: rect(id, r.size), gate: r.gate && rect(id, r.gate), ...Object.fromEntries([['s', r.solids], ['soft', r.soft ?? []]].map(([k, l]) => [k, l.map((q, i) => Object.assign(placed(id, q), { key: `${id}${i}` }))])) }))
    this.doors = Object.values(DOORS).map((d) => {
      const u = d.w / 2 - R + 0.03, v = T / 2 + R + 0.03, [x, z] = d.mid
      return { d, r: d.along[0] ? [x - u, z - v, x + u, z + v] : [x - v, z - u, x + v, z + u] }
    })
    // where each leaf stands when it is open, one way and the other
    this.leaf = Object.values(DOORS).flatMap((d) => leaves(d).flatMap((s) => [1, -1].map((way) => {
      const { at, w } = leafAt(d, s), e = [at[0] + d.n[0] * w * way, at[1] + d.n[1] * w * way]
      return { id: d.id, way, room: way > 0 ? d.b : d.a, r: [Math.min(at[0], e[0]), Math.min(at[1], e[1]), Math.max(at[0], e[0]), Math.max(at[1], e[1])] }
    })))
    this.b = this.rooms.reduce((a, { b }) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])], [9, 9, -9, -9])
    this.w = Math.ceil((this.b[2] - this.b[0]) / C); this.h = Math.ceil((this.b[3] - this.b[1]) / C)
    this.g = new Uint8Array(this.w * this.h)
    this.gateShut = this.shut()
    for (let j = 0; j < this.h; j++) for (let i = 0; i < this.w; i++) this.g[j * this.w + i] = this.free(...this.at(i, j), true, R + 0.015) ? 0 : 1
  }
  /** Something that comes and goes, or moves: a rect or an oval in a room, or nothing to take it away. */
  put(key, room, q) {
    const m = this.rooms.find((r) => r.id === room), had = m.s.find((s) => s.key === key), it = q && Object.assign(placed(room, q), { key })
    if (had) m.s.splice(m.s.indexOf(had), 1); if (it) m.s.push(it)
    if (had) this.#rescan(had); if (it) this.#rescan(it)
  }
  /** One that was taken away for a moment, exactly as it was. */
  back(room, q) { this.rooms.find((r) => r.id === room).s.push(q); this.#rescan(q) }
  #rescan(q) {
    const [x0, z0, x1, z1] = q[4] === 'o' ? [q[0] - q[2], q[1] - q[3], q[0] + q[2], q[1] + q[3]] : q
    const c = (v, o) => Math.floor((v - o) / C)
    for (let j = c(z0 - 1, this.b[1]); j <= c(z1 + 1, this.b[1]); j++) for (let i = c(x0 - 1, this.b[0]); i <= c(x1 + 1, this.b[0]); i++) if (i >= 0 && j >= 0 && i < this.w && j < this.h) this.g[j * this.w + i] = this.free(...this.at(i, j), true, R + 0.015) ? 0 : 1
  }
  at(i, j) { return [this.b[0] + (i + 0.5) * C, this.b[1] + (j + 0.5) * C] }
  /** plan: pretend every door is open, because we will open it on the way. */
  free(x, z, plan = false, r = R) {
    for (const { d, r: q } of this.doors) if (x > q[0] && x < q[2] && z > q[1] && z < q[3]) return plan || this.open(d.id) > 0.72 || this.#clearOf(d, x, z)
    for (const m of this.rooms) {
      const b = m.b
      if (x < b[0] + r || x > b[2] - r || z < b[1] + r || z > b[3] - r) continue
      if (m.s.some((s) => inside(s, x, z, r)) || (m.gate && this.shut() && inside(m.gate, x, z, plan ? r : r * 0.3)) || (plan && m.soft.some((s) => inside(s, x, z, r)))) return false
      return !this.leaf.some((l) => l.room === m.id && (plan || (this.open(l.id) > 0.5 && this.way(l.id) === l.way)) && inside(l.r, x, z, r * 0.8))
    }
    return false
  }
  // near a shut door but still inside the room
  #clearOf(d, x, z) { return Math.abs(side(d, x, z)) > T / 2 + R }
  room(x, z) {
    for (const { d, r } of this.doors) if (x > r[0] && x < r[2] && z > r[1] && z < r[3]) return side(d, x, z) < 0 ? d.a : d.b
    return this.rooms.find(({ b }) => x >= b[0] && x <= b[2] && z >= b[1] && z <= b[3])?.id ?? null
  }
  /** Up in the lookout or down in the clearing: only what is there counts. */
  on({ size: [x0, z0, x1, z1], solids }) {
    const [px, pz] = ROOMS.porch.p
    return (x, z) => { x -= px; z -= pz; return x > x0 + R && x < x1 - R && z > z0 + R && z < z1 - R && !solids.some((s) => inside(s, x, z, R)) }
  }
  /** Move with sliding along whatever is in the way. */
  move(p, dx, dz, free = (x, z) => this.free(x, z)) {
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.05))
    // a door swung over you, or you stood up beside something: out by the shortest way, instead of standing stuck in it
    if (!free(p.x, p.z)) { for (let r = 0.03; r < 0.7; r += 0.03) for (let i = 0; i < 24; i++) { const a = i * 0.2618, c = Math.cos(a), s = Math.sin(a); if (free(p.x + c * r, p.z + s * r)) { const k = Math.min(r + 0.002, 0.05); p.x += c * k; p.z += s * k; return } } }
    for (let i = 0; i < n; i++) {
      const x = p.x, z = p.z; if (free(p.x + dx / n, p.z)) p.x += dx / n; if (free(p.x, p.z + dz / n)) p.z += dz / n
      if (p.x === x && p.z === z) for (const a of [0.5, -0.5, 1, -1, 1.35, -1.35]) { const c = Math.cos(a), s = Math.sin(a), u = ((dx * c - dz * s) / n) * c, v = ((dx * s + dz * c) / n) * c; if (free(x + u, z + v)) { p.x += u; p.z += v; break } } // round a corner instead of stopping dead at it
    }
  }
  near(x, z) {
    const i0 = Math.floor((x - this.b[0]) / C), j0 = Math.floor((z - this.b[1]) / C), room = this.room(x, z)
    let best = null
    for (let r = 0; r < 14; r++) {
      for (let j = j0 - r; j <= j0 + r; j++) for (let i = i0 - r; i <= i0 + r; i++) {
        if (Math.max(Math.abs(i - i0), Math.abs(j - j0)) !== r || i < 0 || j < 0 || i >= this.w || j >= this.h || this.g[j * this.w + i]) continue
        const p = this.at(i, j), d = Math.hypot(p[0] - x, p[1] - z) + (room && this.room(...p) !== room ? 3 : 0) // not the far side of a wall
        if (!best || d < best.d) best = { d, c: [i, j] }
      }
      if (best && best.d < r * C) break
    }
    return best?.c ?? null
  }
  clear(a, b) {
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(d / 0.06)
    for (let i = 0; i <= n; i++) if (!this.free(a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n, true)) return false
    return true
  }
  path(from, to) {
    const shut = this.shut()
    if (shut !== this.gateShut) {
      this.gateShut = shut
      for (const { gate } of this.rooms) if (gate) this.#rescan(gate)
    }
    const s = this.near(...from), e = this.near(...to), W = this.w
    if (!s || !e) return []
    const id = (i, j) => j * W + i, G = new Float64Array(W * this.h).fill(1e9), P = new Int32Array(W * this.h).fill(-1)
    const H = (i, j) => Math.hypot(i - e[0], j - e[1]), heap = []
    const push = (n) => { let i = heap.push(n) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= n[0]) break; heap[i] = heap[p]; i = p } heap[i] = n }
    const pop = () => {
      const top = heap[0], n = heap.pop()
      if (heap.length) {
        let i = 0
        for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[c][0] >= n[0]) break; heap[i] = heap[c]; i = c }
        heap[i] = n
      }
      return top
    }
    push([H(...s), ...s]); G[id(...s)] = 0
    while (heap.length) {
      const [, i, j] = pop()
      if (i === e[0] && j === e[1]) break
      for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) {
        if (!p && !q) continue
        const x = i + p, y = j + q
        if (x < 0 || y < 0 || x >= W || y >= this.h || this.g[id(x, y)] || (p && q && (this.g[id(x, j)] || this.g[id(i, y)]))) continue
        const c = G[id(i, j)] + (p && q ? Math.SQRT2 : 1)
        if (c < G[id(x, y)] - 1e-6) { G[id(x, y)] = c; P[id(x, y)] = id(i, j); push([c + H(x, y), x, y]) }
      }
    }
    let k = id(...e)
    if (P[k] < 0 && k !== id(...s)) return []
    const pts = []
    while (k >= 0) { pts.push(this.at(k % W, Math.floor(k / W))); k = P[k] }
    pts.reverse()
    // pull the string tight
    const out = [from]
    let a = 0
    while (a < pts.length - 1) { let b = pts.length - 1; while (b > a + 1 && !this.clear(out.at(-1), pts[b])) b--; out.push(pts[b]); a = b }
    return out.length > 1 ? out.slice(1) : [pts[0]]
  }
  /** The first shut door between two points, if there is one. */
  between(a, b) {
    for (const { d } of this.doors) {
      const s = side(d, ...a), t = side(d, ...b)
      if (s * t >= 0) continue
      const k = s / (s - t), x = a[0] + (b[0] - a[0]) * k - d.mid[0], z = a[1] + (b[1] - a[1]) * k - d.mid[1]
      if (Math.abs(x * d.along[0] + z * d.along[1]) < d.w / 2) return d
    }
    return null
  }
}
