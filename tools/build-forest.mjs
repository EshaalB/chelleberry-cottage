// npm run forest: draws the firs and pines of the game, standing, four side by side, for the thousands up the mountainsides.
// Red: how light, with the shade between the boughs in it. Green: is there tree here. Blue: which way that part faces, from left to right.
import sharp from 'sharp'
import * as THREE from 'three'
import { shape, tall } from '../src/three/conifer.js'
const W = 2048, H = 1024, w = W / 4, tone = new Float32Array(W * H).fill(0.35), cov = new Float32Array(W * H), side = new Float32Array(W * H).fill(0.5), z = new Float32Array(W * H).fill(-9), bark = new Float32Array(W * H)
const art = async (n) => { const { data, info } = await sharp(`src/assets/nature/${n}.webp`).removeAlpha().raw().toBuffer({ resolveWithObject: true }); return (u, v) => { const x = Math.min(info.width - 1, Math.max(0, u * info.width)) | 0, y = Math.min(info.height - 1, Math.max(0, (1 - v) * info.height)) | 0, q = (y * info.width + x) * 3; return [data[q] / 255, data[q + 1] / 255, data[q + 2] / 255] } }
const bough = await art('bough'), pine = await art('pine')
for (const [i, [g, tex, wide, turn]] of [[shape(9, 2), bough, 1.15, 0.4], [shape(13, 2), bough, 1.5, 2.2], [tall(9, 2), pine, 1.35, 1], [shape(21, 2), bough, 0.95, 4]].entries()) {
  const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, K = g.attributes.color, C = Math.cos(turn), S = Math.sin(turn), at = (q) => { const x = P.getX(q), y = P.getY(q), Z = P.getZ(q), nx = N.getX(q), nz = N.getZ(q); return [(i + 0.5) * w + (x * C - Z * S) * wide * H * 0.94, H - 4 - y * H * 0.985, (x * S + Z * C) * wide, U.getX(q), U.getY(q), K.getX(q), nx * C - nz * S, (x * C - Z * S) * wide] }
  for (let q = 0; q < P.count; q += 3) {
    const [a, b, c] = [at(q), at(q + 1), at(q + 2)], D = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]); if (Math.abs(D) < 1e-6) continue
    for (let y = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1]))); y <= Math.min(H - 1, Math.max(a[1], b[1], c[1])); y++) for (let x = Math.max(i * w + 4, Math.floor(Math.min(a[0], b[0], c[0]))); x <= Math.min((i + 1) * w - 5, Math.max(a[0], b[0], c[0])); x++) {
      const e = ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y - a[1])) / D, f = ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / D; if (e < 0 || f < 0 || e + f > 1) continue
      const m = (k) => a[k] * (1 - e - f) + b[k] * e + c[k] * f, d = m(2), t = tex(m(3), m(4)); if (t[1] < 0.45) continue; const p = y * W + x; if (d < z[p]) continue
      z[p] = d; cov[p] = 1; bark[p] = t[2]; const out = Math.min(1, Math.hypot(d, m(7)) / (0.25 * wide)); tone[p] = (t[2] > 0.5 ? 0.3 : 0.12 + t[0] * 0.75) * (0.5 + 0.55 * m(5)) * (0.62 + 0.38 * Math.min(1, 0.35 + out)) ; side[p] = 0.5 + 0.5 * Math.max(-1, Math.min(1, m(6) * 0.7 + (m(7) / (0.2 * wide)) * 0.45))
    }
  }
}
// shade falls from one tier on to the next: how much tree stands in front of and above each point
const o = Buffer.alloc(W * H * 3); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const p = y * W + x; let s = 0; if (cov[p]) for (const [u, v] of [[0, -10], [-7, -16], [7, -16], [0, -26], [-14, -8], [14, -8], [0, -40]]) { const q = p + u + v * W; if (q >= 0 && cov[q] && z[q] > z[p] + 0.012) s++ } o[p * 3] = Math.min(255, tone[p] * (1 - s * 0.085) * 1.35 * 255); o[p * 3 + 1] = cov[p] * 255; o[p * 3 + 2] = side[p] * 255 }
for (let k = 0; k < 10; k++) { const c = cov.slice(); for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const p = y * W + x; if (cov[p]) continue; let n = 0, r = 0, b = 0; for (const d of [-1, 1, -W, W]) if (cov[p + d]) { n++; r += o[(p + d) * 3]; b += o[(p + d) * 3 + 2] } if (n) { o[p * 3] = r / n; o[p * 3 + 2] = b / n; c[p] = 1 } } cov.set(c) }
const f = await sharp(o, { raw: { width: W, height: H, channels: 3 } }).resize(W / 2, H / 2, { kernel: 'lanczos3' }).webp({ quality: 86, smartSubsample: true }).toFile('src/assets/nature/trees.webp'); console.log('trees', f.size / 1024 | 0, 'KB')
// bare rock with moss in its cracks, for the mountains
const r = await sharp('assets-src/polyhaven/aerial_rocks_02/Diffuse.jpg').resize(512, 512).webp({ quality: 84, smartSubsample: true }).toFile('src/assets/nature/rock.webp'); console.log('rock', r.size / 1024 | 0, 'KB')
