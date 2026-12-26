// What is solid in a room, so a cup can be put down on a real surface and nowhere else.
// The room is cut into small square columns, and each column remembers the heights at which there is something.
import * as THREE from 'three'

const JOIN = 0.012 // two heights closer than this count as one thing
const T = new Float64Array(9), A = new Float64Array(30), B = new Float64Array(30), ROW = new Float64Array(30)
/** Keeps the part of a flat shape (n corners in `from`) on one side of a line across the floor. Says how many corners are left. */
function cut(from, n, to, a, k, side) {
  let m = 0
  for (let i = 0; i < n; i++) {
    const p = i * 3, q = ((i + 1) % n) * 3, d = (from[p + a] - k) * side, e = (from[q + a] - k) * side
    if (d >= 0) { to[m] = from[p]; to[m + 1] = from[p + 1]; to[m + 2] = from[p + 2]; m += 3 }
    if (d * e < 0) { const t = d / (d - e); for (let c = 0; c < 3; c++) to[m++] = from[p + c] + (from[q + c] - from[p + c]) * t }
  }
  return m / 3
}
const plain = (m) => m?.isMeshStandardMaterial && !m.transparent

export class Space {
  /** size: the room's floor, in its own metres. pad: a little further, for window sills inside the wall. */
  constructor(size, cell, pad = 0.16) {
    this.x = size[0] - pad; this.z = size[1] - pad; this.s = cell
    this.w = Math.ceil((size[2] - size[0] + pad * 2) / cell); this.h = Math.ceil((size[3] - size[1] + pad * 2) / cell)
    this.c = new Array(this.w * this.h); this.ready = false
  }
  /** Reads every solid thing under `root`, a few milliseconds at a time: nobody should feel it happen. skip(object) leaves a branch out. */
  async read(root, skip, rest) {
    root.updateMatrixWorld(true)
    const inv = root.matrixWorld.clone().invert(), m = new THREE.Matrix4(), q = new THREE.Matrix4(), v = new THREE.Vector3(), jobs = []; let P = new Float64Array(3000)
    const walk = (o) => {
      if (!o.visible || skip(o)) return
      if (o.isMesh && (o.name === 'glass' || plain([o.material].flat()[0])) && o.geometry.attributes.position && !(o.isInstancedMesh && o.count > 60)) jobs.push(o)
      o.children.forEach(walk)
    }
    walk(root)
    let t = performance.now()
    for (const o of jobs) {
      const p = o.geometry.attributes.position, ix = o.geometry.index, n = ix ? ix.count : p.count
      for (let k = 0; k < (o.isInstancedMesh ? o.count : 1); k++) {
        m.multiplyMatrices(inv, o.matrixWorld); if (o.isInstancedMesh) { o.getMatrixAt(k, q); m.multiply(q) }
        if (P.length < p.count * 3) P = new Float64Array(p.count * 3)
        for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m); P[i * 3] = v.x; P[i * 3 + 1] = v.y; P[i * 3 + 2] = v.z }
        for (let i = 0; i < n; i += 3) {
          const a = (ix ? ix.getX(i) : i) * 3, b = (ix ? ix.getX(i + 1) : i + 1) * 3, c = (ix ? ix.getX(i + 2) : i + 2) * 3
          this.#tri(P[a], P[a + 1], P[a + 2], P[b], P[b + 1], P[b + 2], P[c], P[c + 1], P[c + 2])
          if (i % 300 === 0 && performance.now() - t > 5) { await rest(); t = performance.now() }
        }
      }
    }
    this.ready = true
  }
  #tri(ax, ay, az, bx, by, bz, cx, cy, cz) {
    const s = this.s, w = this.w, i0 = Math.max(0, Math.floor((Math.min(ax, bx, cx) - this.x) / s)), i1 = Math.min(w - 1, Math.floor((Math.max(ax, bx, cx) - this.x) / s)), j0 = Math.max(0, Math.floor((Math.min(az, bz, cz) - this.z) / s)), j1 = Math.min(this.h - 1, Math.floor((Math.max(az, bz, cz) - this.z) / s))
    if (i1 < i0 || j1 < j0) return
    if (i0 === i1 && j0 === j1) return this.#add(j0 * w + i0, Math.min(ay, by, cy), Math.max(ay, by, cy))
    // a big triangle: cut it into rows, and each row into columns, to know its height just there
    T[0] = ax; T[1] = ay; T[2] = az; T[3] = bx; T[4] = by; T[5] = bz; T[6] = cx; T[7] = cy; T[8] = cz
    for (let j = j0; j <= j1; j++) {
      const Z = this.z + j * s, r = cut(A, cut(T, 3, A, 2, Z, 1), ROW, 2, Z + s, -1); if (!r) continue
      for (let i = i0; i <= i1; i++) {
        const X = this.x + i * s, n = cut(A, cut(ROW, r, A, 0, X, 1), B, 0, X + s, -1); if (!n) continue
        let lo = Infinity, hi = -Infinity; for (let k = 1; k < n * 3; k += 3) { if (B[k] < lo) lo = B[k]; if (B[k] > hi) hi = B[k] }
        this.#add(j * w + i, lo, hi)
      }
    }
  }
  #add(k, lo, hi) {
    const a = this.c[k]; if (!a) { this.c[k] = [lo, hi]; return }
    for (let i = a.length - 2; i >= 0; i -= 2) if (lo <= a[i + 1] + JOIN && hi >= a[i] - JOIN) { lo = Math.min(lo, a[i]); hi = Math.max(hi, a[i + 1]); a.splice(i, 2) }
    a.push(lo, hi)
  }
  at(x, z) { const i = Math.floor((x - this.x) / this.s), j = Math.floor((z - this.z) / this.s); return i < 0 || j < 0 || i >= this.w || j >= this.h ? null : (this.c[j * this.w + i] ?? []) }
  /** The first solid thing along a line. top: it was come upon from above, so something could stand there. */
  ray(o, d, max, wall) {
    let py = o.y
    for (let t = 0.05; t < max; t += 0.01) {
      const x = o.x + d.x * t, y = o.y + d.y * t, z = o.z + d.z * t, a = this.at(x, z)
      if (!a || wall?.(x, y, z)) return { t, x, y, z, top: false }
      for (let i = 0; i < a.length; i += 2) if (Math.min(py, y) <= a[i + 1] && Math.max(py, y) >= a[i]) return { t, x, z, y: py >= a[i + 1] ? a[i + 1] : y, top: py >= a[i + 1] - 0.001 }
      py = y
    }
    return null
  }
  /** Is there anything between these two heights just here? */
  hits(x, z, lo, hi) { const a = this.at(x, z); if (a) for (let i = 0; i < a.length; i += 2) if (a[i + 1] > lo && a[i] < hi) return true; return false }
  /** The highest thing at or below y. */
  under(x, z, y) { const a = this.at(x, z); let b = null; if (a) for (let i = 0; i < a.length; i += 2) if (a[i + 1] <= y && (b === null || a[i + 1] > b)) b = a[i + 1]; return b }
  /** Can something r wide and h tall stand here? Flat enough all round, and nothing in the way above. */
  fits(x, y, z, r, h, slope = 0.008) {
    const s = this.s, n = Math.ceil(r / s)
    for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) {
      if (Math.hypot(i, j) * s > r) continue
      const a = this.at(x + i * s, z + j * s); if (!a) return false
      let held = Math.hypot(i, j) * s > r * 0.75 // the very rim may hang over an edge
      for (let q = 0; q < a.length; q += 2) { if (Math.abs(a[q + 1] - y) <= slope) held = true; else if (a[q + 1] > y && a[q] < y + h) return false }
      if (!held) return false
    }
    return true
  }
}
