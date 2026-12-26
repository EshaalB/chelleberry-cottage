// node tools/build-brush.mjs: paints the brush marks that every surface in the house shares, and saves them as one small tiling picture.
// red: broad strokes, laid over each other. green: a nearly dry brush, streaky. blue: where the paint was mixed warmer or cooler.
import sharp from 'sharp'
const S = 512, out = Buffer.alloc(S * S * 3)
let seed = 7; const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296 }
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }
function layer({ n, len, wide, spread, dry, soft }) {
  const v = new Float32Array(S * S).fill(0.5)
  for (let i = 0; i < n; i++) {
    const cx = rnd() * S, cy = rnd() * S, a = (rnd() < 0.72 ? -0.5 : 0.95) + (rnd() - 0.5) * spread, L = len * (0.5 + rnd()), W = wide * (0.5 + rnd()), c = Math.cos(a), s = Math.sin(a), tone = 0.5 + (rnd() - 0.5) * 0.95, bend = (rnd() - 0.5) * 0.5 * W
    const lanes = Array.from({ length: 40 }, () => rnd()), R = Math.ceil(Math.hypot(L, W) + 2)
    for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) {
      const u = (x * c + y * s) / L, w0 = -x * s + y * c + bend * (u * u - 0.5), w = w0 / W; if (Math.abs(u) > 1 || Math.abs(w) > 1) continue
      const q = (w * 0.5 + 0.5) * 38, l = lanes[Math.floor(q)] + (lanes[Math.floor(q) + 1] - lanes[Math.floor(q)]) * (q % 1)
      const end = 1 - smooth(0.62 + l * 0.3, 0.72 + l * 0.3, Math.abs(u)), side = 1 - smooth(1 - soft, 1, Math.abs(w)), k = end * side * (1 - dry * smooth(0.35, 0.75, l * 0.7 + (u * 0.5 + 0.5) * 0.45)) * 0.85
      const at = (((cy + y) | 0) + S) % S * S + (((cx + x) | 0) + S) % S; v[at] += (tone + (l - 0.5) * 0.22 - v[at]) * k
    }
  }
  let m = 0; for (const x of v) m += x; m /= v.length; let d = 0; for (const x of v) d += (x - m) ** 2; d = Math.sqrt(d / v.length)
  return v.map((x) => Math.min(1, Math.max(0, 0.5 + ((x - m) / d) * 0.17))) // the middle is exactly a half, so from far away it changes nothing
}
const A = layer({ n: 900, len: 62, wide: 15, spread: 0.7, dry: 0.45, soft: 0.25 }), B = layer({ n: 1500, len: 46, wide: 8, spread: 0.5, dry: 0.95, soft: 0.5 }), D = layer({ n: 240, len: 90, wide: 60, spread: 3, dry: 0, soft: 0.9 })
const blur = (v, r) => { for (const st of [1, S]) for (let t = 0; t < 2; t++) { const q = v.slice(); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { let s = 0; for (let k = -r; k <= r; k++) s += st === 1 ? q[y * S + (x + k + S) % S] : q[((y + k + S) % S) * S + x]; v[y * S + x] = s / (2 * r + 1) } } }
blur(A, 1); blur(B, 1); blur(D, 7)
for (let i = 0; i < S * S; i++) { out[i * 3] = A[i] * 255; out[i * 3 + 1] = B[i] * 255; out[i * 3 + 2] = D[i] * 255 }
const f = await sharp(out, { raw: { width: S, height: S, channels: 3 } }).webp({ quality: 86, smartSubsample: true }).toFile('src/assets/brush.webp'); console.log(f.size)
