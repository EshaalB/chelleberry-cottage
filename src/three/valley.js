// The shape of the land before water has been at it. tools/build-valley.mjs wears it down and saves the result, which is what the game reads.
import { noise, fbm, rng } from './geo.js'

export const C = [3, 8], IN = 9, OUT = 400, A = 512, R = 112, HIGH = 230 // the middle, how near and far it goes, how finely the mesh is cut, higher than any peak
const step = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t) }
/** The two ways you look out: straight down the garden, and out of the back windows. There the hills stay low and the mountains come forward. 0 … 1 */
export function view(a) { let m = 0; for (const [q, w] of [[-0.12, 0.42], [3.03, 0.4]]) { const d = Math.atan2(Math.sin(a - q), Math.cos(a - q)) / w; m = Math.max(m, Math.exp(-d * d)) } return m }
// The summits: which way they stand, how far off, how high, how wide at the foot. The first few are placed by eye, where the garden and the back windows look.
const TOPS = [[-0.3, 262, 168, 190], [0.12, 330, 150, 170], [-0.72, 225, 104, 130], [0.5, 232, 112, 140], [3.2, 255, 160, 185], [2.72, 300, 142, 170], [3.72, 228, 108, 140]]
{ const r = rng(29); for (let i = 0; i < 15; i++) { const a = 0.75 + (i / 15) * 6.283 + r(-0.1, 0.1); if (view(a) < 0.35) TOPS.push([a, r(215, 330), r(92, 150), r(125, 180)]) } }
const PEAKS = TOPS.map(([a, d, h, w], i) => [C[0] + Math.sin(a) * d, C[1] + Math.cos(a) * d, h, w, i * 1.9])
/** Pyramids with three or four sharp edges and hollow faces between them, run together where they meet. */
function peaks(x, z) {
  const u = x + fbm(x * 0.012, z * 0.012, 3, 4) * 42, v = z + fbm(x * 0.012, z * 0.012, 8, 4) * 42; let s = 0
  for (const [px, pz, h, w, t] of PEAKS) { const dx = u - px, dz = v - pz, d = Math.hypot(dx, dz) / w; if (d > 1.7) continue; const a = Math.atan2(dx, dz), edge = 1 - Math.abs(Math.sin(a * 1.5 + t + fbm(d * 2, t, 5, 3) * 1.6)), q = Math.max(0, 1 - d / (0.72 + 0.62 * edge * edge)); s += (h * q ** 1.25 * (0.86 + 0.14 * edge)) ** 5 }
  return s ** 0.2 * (1 + fbm(x * 0.03, z * 0.03, 12, 5) * 0.28)
}
/** Metres above the garden. World x and z. */
export function raw(x, z) {
  const dx = x - C[0], dz = z - C[1], r = Math.hypot(dx, dz), a = Math.atan2(dx, dz)
  const hills = step(15, 80, r) * (1 - 0.72 * view(a)) * (7 + 11 * noise(x * 0.021 + 4, z * 0.021, 2) + 4 * noise(x * 0.06, z * 0.06, 5)), near = noise(x * 0.11, z * 0.11, 9) * 0.5 * step(14, 22, r)
  const far = step(48, 150, r)
  return -0.7 + hills + near + Math.max(0, peaks(x, z)) * far
}
