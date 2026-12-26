// Stones. A lump is cut by a few flat faces, its edges are worn round and chipped, and then it is left outside for years:
// pale where feet and weather rub it, dark in the hollows, moss on top, rings of lichen, earth where it sits in the ground.
// How the chips, the joints and the lichen lie was worked out from GLSL Studies (cobblestones, lichen growth) by Gökay Aydoğan, MIT.
import * as THREE from 'three'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { V, rng, fbm, noise, boxUV, detail } from './geo'
import { lite } from './materials'

const C = (h) => new THREE.Color(h), mix = (a, b, t) => a + (b - a) * Math.min(1, Math.max(0, t)), ss = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t) }
const PALE = C('#c2baa9'), DEEP = C('#5f5c56'), WARM = C('#a88c69'), MOSS = C('#4e5e24'), MOSS2 = C('#7c8a38'), EARTH = C('#5a4836'), LICHEN = [C('#d9dcc6'), C('#c9a552'), C('#aeb8a0')]
const BALLS = {} // the round lumps they are all cut from, one of each fineness
const ball = (n) => (BALLS[n] ??= (() => { const g = new THREE.IcosahedronGeometry(1, n); g.deleteAttribute('uv'); g.deleteAttribute('normal'); return mergeVertices(g, 1e-4) })()).clone()
/** One stone, its middle at the origin. size: half its width, height and depth. flat: a paving stone, level on top. sunk: how far up the earth has stained it. */
export function rock(seed, { size = [0.2, 0.14, 0.18], flat = false, n = 10, moss = 0.5, lichen = 0.6, sunk = 0.1 } = {}) {
  if (lite.flat) n = n && Math.max(2, Math.round(n * 0.6)) // painted flat, a stone needs its outline and little else
  const r = rng(seed * 7 + 3), cuts = [], [sx, sy, sz] = size, S = Math.min(sx, sz), P = flat ? 26 : 13
  if (flat) { const m = 5 + Math.floor(r(3)); for (let i = 0; i < m; i++) { const a = (i + r(-0.28, 0.28)) / m * 6.283; cuts.push([V(Math.cos(a), r(-0.12, 0.2), Math.sin(a)).normalize(), r(0.76, 0.94)]) } cuts.push([V(r(-0.05, 0.05), 1, r(-0.05, 0.05)).normalize(), 0.62], [V(0, -1, 0), 0.7]) }
  else { for (let i = 0; i < 11; i++) { const y = 1 - (i + 0.5) / 5.5, a = i * 2.4 + r(-0.5, 0.5), q = Math.sqrt(1 - y * y); cuts.push([V(Math.cos(a) * q, y, Math.sin(a) * q), r(0.64, 0.95)]) } }
  let g = ball(n && Math.max(1, Math.round(n * detail.k))) // nought is for gravel: twenty faces are plenty on a thing the size of a pea
  const p = g.attributes.position, d = V(0, 0, 0), edges = new Float32Array(p.count), low = new Float32Array(p.count), o = seed * 3.7
  for (let i = 0; i < p.count; i++) {
    d.fromBufferAttribute(p, i).normalize(); let sum = 1, most = 0
    for (const [f, k] of cuts) { const c = f.dot(d); if (c > 0) { const t = Math.pow(c / k, P); sum += t; most = Math.max(most, t) } }
    let q = Math.pow(sum, -1 / P); const e = Math.min(1, (1 - Math.max(most, 1) / sum) * 2.2), x = d.x * q * sx / S, y = d.y * q * sy / S, z = d.z * q * sz / S
    // broken edges, the grain of its layers, hollows, and small knocks
    const flaw = noise(x * 3.4 + o, y * 3.4, z * 3.4), bed = (y + x * 0.22 + fbm(x * 1.4, z * 1.4, o, 2) * 0.3) * 7, ledge = Math.abs(bed - Math.round(bed)) * 2, hole = Math.max(0, -fbm(x * 5 + o, y * 5, z * 5, 3) - 0.14), side = 1 - ss(0.55, 0.95, d.y)
    const cut = e * Math.max(0, flaw) * 0.2 + e * Math.max(0, noise(x * 9, y * 9 + o, z * 9)) * 0.07 + (1 - ledge) ** 4 * 0.035 * side + hole * 0.16
    q *= 1 - cut * (flat ? 0.75 : 1) + fbm(x * 2.2, y * 2.2 + o, z * 2.2, 3) * (flat ? 0.05 : 0.13)
    edges[i] = e; low[i] = cut
    p.setXYZ(i, d.x * q * sx, d.y * q * sy, d.z * q * sz)
  }
  g.computeVertexNormals()
  const N = g.attributes.normal, col = new Float32Array(p.count * 3), c = new THREE.Color(), base = DEEP.clone().lerp(PALE, r(0.12, 0.72)).lerp(WARM, r(0.6))
  const spots = Array.from({ length: Math.round(lichen * 14) }, () => { const i = Math.floor(r(p.count)); return [V(0, 0, 0).fromBufferAttribute(p, i), S * r(0.07, 0.26), LICHEN[Math.floor(r(3))], N.getY(i) > -0.1] }).filter((s) => s[3])
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), up = N.getY(i), u = x / S, v = y / S, w = z / S, f = fbm(u * 2.6 + o, v * 2.6, w * 2.6, 3), g2 = noise(u * 11, v * 11 + o, w * 11)
    c.copy(base).multiplyScalar(0.92 + f * 0.85 + g2 * 0.16).lerp(PALE, edges[i] * 0.34 * ss(-0.2, 0.3, up)); c.multiplyScalar(1 - Math.min(0.55, low[i] * 3.2))
    let rag; for (const [at, R, tone] of spots) { const a = x - at.x, b = y - at.y, e = z - at.z, far = Math.sqrt(a * a + b * b + e * e) / R; if (far > 1.7) continue; const l = far * (1 + (rag ??= noise(u * 9, v * 9, w * 9 + o)) * 0.35); if (l < 1.1) c.lerp(tone, (1 - ss(0.86, 1.08, l)) * (0.5 + 0.4 * ss(0.3, 0.8, l))) }
    const m = moss * ss(-0.1, 0.22, f + (low[i] * 2.4) + (up - 0.62) * 0.45 + (flat ? (1 - ss(0.4, 0.8, up)) * 0.4 - 0.13 : 0) + g2 * 0.12); c.lerp(g2 > 0.05 ? MOSS2 : MOSS, m * 0.88)
    c.lerp(EARTH, (1 - ss(-sy * 0.35, sy * 0.35, y + f * sy * 0.4 - sy * sunk)) * 0.72)
    col.set([c.r, c.g, c.b], i * 3)
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g = boxUV(g); g.userData.shaded = true
  return g
}
/** Pebbles, a few shapes of them, for scattering. */
export const pebbles = () => [1, 2, 3].map((i) => rock(i + 60, { size: [1, [0.62, 0.5, 0.75][i - 1], [0.8, 0.95, 0.7][i - 1]], n: detail.k < 1 ? 0 : 2, moss: 0.12, lichen: 0, sunk: -1.4 }))
const TONES = ['#a7a297', '#8c877d', '#c1b8a6', '#9a8874', '#77756f', '#b5a894', '#d2cabb']
/** Where pebbles lie: a list ready for scatter(). at(r) gives [x, y, z, size] or nothing. */
export const strew = (r, n, at) => { const l = [[], [], []]; for (let i = 0; i < n; i++) { const q = at(r); if (q) l[i % 3].push([[q[0], q[1] + q[3] * 0.18, q[2]], [r(-0.3, 0.3), r(6.28), r(-0.3, 0.3)], q[3], TONES[Math.floor(r(TONES.length))]]) } return l }
