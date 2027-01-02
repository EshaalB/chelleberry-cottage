// The two shapes of conifer, as corners and triangles: used by fir.js in the game and by tools/build-forest.mjs, which draws the far ones from them.
import * as THREE from 'three'
import { rng } from './geo.js'

const made = new Map()
/** One tree a metre tall, foot at the origin. */
export function shape(seed, tier) {
  const key = seed + '/' + tier; if (made.has(key)) return made.get(key)
  const r = rng(seed), pos = [], nor = [], uv = [], col = [], put = (p, n, u, v, c) => { pos.push(...p); const l = Math.hypot(...n) || 1; nor.push(n[0] / l, n[1] / l, n[2] / l); uv.push(u, v); col.push(c, c, c) }
  const levels = [20, 23, 27, 27][tier], cuts = tier > 2 ? 5 : 1
  for (let k = 0; k < levels; k++) {
    const q = k / (levels - 1), y = 0.1 + 0.86 * q ** 0.92, R = 0.225 * (1 - q) ** 0.86 * r(0.74, 1.12) + 0.016, n = Math.round(9 - 4.5 * q), a0 = r(6.28)
    for (let i = 0; i < n; i++) {
      const a = a0 + (i / n) * 6.283 + r(-0.25, 0.25), l = R * r(0.62, 1.2), tilt = -0.42 + 0.95 * q ** 1.6 + r(-0.2, 0.16), w = l * 0.4 + 0.008, C = Math.cos(a), S = Math.sin(a), Y = y + r(-0.026, 0.026), own = r(0.78, 1.16)
      const P = (t, s) => { const d = l * t; return [C * d - S * w * s, Y + d * Math.sin(tilt) - l * 0.16 * t * t - Math.abs(s) * w * 0.62 + (cuts > 1 ? Math.sin(t * 9.4 + own * 20) * l * 0.045 * t * (0.4 + Math.abs(s)) : 0), S * d + C * w * s] }, N = (t, s) => [C * (0.5 + 0.4 * t) - S * s * 0.45, 0.72, S * (0.5 + 0.4 * t) + C * s * 0.45]
      for (const s of [-1, 1]) { const v = (t, e) => put(P(t, e), N(t, e), t * 0.98 + 0.01, 0.5 + e * 0.49, (0.18 + 0.82 * t) * own); for (let j = 0; j < cuts; j++) { const a = j / cuts, b = (j + 1) / cuts; v(a, 0); v(b, 0); v(b, s); v(a, 0); v(b, s); v(a, s) } }
    }
  }
  for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283, b = ((i + 1) / 6) * 6.283, p = (t, y) => { const k = 0.019 * (1 - y * 0.96) * (y < 0.02 ? 1.5 : 1); return [[Math.cos(t) * k, y, Math.sin(t) * k], [Math.cos(t), 0.2, Math.sin(t)], 0.3, 0.5, 0.75] }; for (const [y0, y1] of [[0, 0.03], [0.03, 0.98]]) { put(...p(a, y0)); put(...p(a, y1)); put(...p(b, y1)); put(...p(a, y0)); put(...p(b, y1)); put(...p(b, y0)) } }
  const g = new THREE.BufferGeometry(); for (const [n, a, s] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', col, 3]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, s))
  made.set(key, g); return g
}
/** A pine: bare for two fifths of its height, then whorls of long boughs with sky between them, each lifting at its tip. */
export function tall(seed, tier) {
  const key = 'pine' + seed + '/' + tier; if (made.has(key)) return made.get(key)
  const r = rng(seed), pos = [], nor = [], uv = [], col = [], put = (p, n, u, v, c) => { pos.push(...p); const l = Math.hypot(...n) || 1; nor.push(n[0] / l, n[1] / l, n[2] / l); uv.push(u, v); col.push(c, c, c) }
  const rows = [12, 15, 18, 18][tier], parts = tier > 2 ? 5 : 2, bend = r(6.28), stem = (y) => [Math.cos(bend) * 0.012 * Math.sin(y * 3), Math.sin(bend) * 0.012 * Math.sin(y * 3)]
  for (let k = 0; k < rows; k++) { const q = k / (rows - 1), n = Math.round(5.4 - 2.2 * q), a0 = r(6.28)
    for (let i = 0; i < n; i++) {
      const y = 0.4 + 0.585 * q ** 0.9 + r(-0.014, 0.014), a = a0 + (i / n) * 6.283 + r(-0.35, 0.35), l = (0.165 * (1 - q) ** 0.6 * (0.72 + 0.9 * q * (1 - q) * 1.6) + 0.03) * r(0.7, 1.2), tilt = -0.02 + 0.75 * q * q + r(-0.18, 0.18), w = l * 0.46, C = Math.cos(a), S = Math.sin(a), [sx, sz] = stem(y), own = r(0.74, 1.16)
      const mid = (t) => { const d = l * t; return [sx + C * d, y + d * Math.sin(tilt) - l * 0.2 * t + l * 0.3 * t * t, sz + S * d] }
      const card = (side, lift) => { const P = (t, s) => { const m = mid(t); return [m[0] - S * w * s * side, m[1] + w * s * lift + (parts > 2 ? Math.sin(t * 9.4 + own * 20) * l * 0.05 * t : 0), m[2] + C * w * s * side] }, N = (t, s) => [C * (0.4 + 0.5 * t) - S * s * side * 0.5, 0.75, S * (0.4 + 0.5 * t) + C * s * side * 0.5]
        for (let j = 0; j < parts; j++) { const t0 = j / parts, t1 = (j + 1) / parts; const v = (t, s) => put(P(t, s), N(t, s), t * 0.98 + 0.01, 0.558 + s * 0.43, (0.3 + 0.7 * t * (0.75 + 0.25 * q)) * own); v(t0, -1); v(t1, -1); v(t1, 1); v(t0, -1); v(t1, 1); v(t0, 1) } }
      card(1, 0.22); card(0.15, 0.8)
    }
  }
  for (let i = 0; i < 7; i++) { const A = [i, i + 1].map((j) => (j / 7) * 6.283), p = (t, y, u) => { const k = 0.0125 * (1 - y * 0.9) * (y < 0.02 ? 1.5 : 1), [x, z] = stem(y); return [[x + Math.cos(t) * k, y, z + Math.sin(t) * k], [Math.cos(t), 0.2, Math.sin(t)], u, 0.012 + ((t / 6.283) % 0.5) * 0.16, 0.8] }, Y = [0, 0.03, 0.2, 0.37, 0.54, 0.7, 0.85, 0.99]
    for (let j = 1; j < Y.length; j++) { const a = Y[j - 1], b = Y[j], u = j % 2, w = 1 - u; put(...p(A[0], a, u)); put(...p(A[0], b, w)); put(...p(A[1], b, w)); put(...p(A[0], a, u)); put(...p(A[1], b, w)); put(...p(A[1], a, u)) } }
  const g = new THREE.BufferGeometry(); for (const [n, a, s] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', col, 3]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, s))
  made.set(key, g); return g
}
