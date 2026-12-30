// npm run leaves: real leaves and fir twigs, photographed by Poly Haven, laid out as the sprays that crown.js and fir.js hang on their trees.
// Red: how light it is. Green: is there anything here. Blue: how yellow the leaf is (sprays), or bark rather than needles (boughs).
// A whole tree from there weighs 60 to 900 MB; its leaves, laid out like this, about a tenth of one.
import sharp from 'sharp'
import { rng } from '../src/three/geo.js'
const P = 'assets-src/polyhaven/', OUT = 'src/assets/nature/'
const raw = async (f, n = 1024) => { const { data, info } = await sharp(P + f).resize(n, n, { fit: 'fill' }).removeAlpha().raw().toBuffer({ resolveWithObject: true }); return { d: data, n: info.width } }
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t) }
/** Cuts pieces out of a sheet: [x0, y0, x1, y1] of 400. Tones are stretched so that every piece uses the same range. */
function cut(col, alp, boxes) {
  return boxes.map((b) => {
    const [x0, y0, x1, y1] = b.map((v) => Math.round((v / 400) * col.n)), w = x1 - x0, h = y1 - y0, t = new Float32Array(w * h), a = new Float32Array(w * h), hue = new Float32Array(w * h), all = []
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const q = ((y + y0) * col.n + x + x0) * 3, i = y * w + x, [R, G, B] = [col.d[q], col.d[q + 1], col.d[q + 2]]; a[i] = alp.d[q] / 255; t[i] = R * 0.3 + G * 0.6 + B * 0.1; hue[i] = Math.min(1, Math.max(0, (R / Math.max(G, 1) - 0.55) * 1.6)); if (a[i] > 0.6) all.push(t[i]) }
    all.sort((p, q) => p - q); const lo = all[(all.length * 0.03) | 0], hi = all[(all.length * 0.97) | 0]; for (let i = 0; i < t.length; i++) t[i] = Math.min(1.15, Math.max(-0.15, (t[i] - lo) / (hi - lo)))
    return { w, h, t, a, hue }
  })
}
const page = (w, h) => ({ w, h, t: new Float32Array(w * h).fill(0.42), a: new Float32Array(w * h), b: new Float32Array(w * h) })
const at = (s, f, x, y) => { const i = Math.floor(x), j = Math.floor(y); if (i < 0 || j < 0 || i >= s.w - 1 || j >= s.h - 1) return 0; const u = x - i, v = y - j, q = j * s.w + i; return (f[q] * (1 - u) + f[q + 1] * u) * (1 - v) + (f[q + s.w] * (1 - u) + f[q + s.w + 1] * u) * v }
/** Lays a piece down: its foot at x, y, pointing along ang, len long. It throws a soft shade on what lies under it. tone(t, along, across) → 0…1 */
function lay(p, s, x, y, ang, len, tone, { wide = 1, shade = 0.5, flip = 1, blue } = {}) {
  const k = s.h / len, C = Math.cos(ang), S = Math.sin(ang), R = Math.ceil(len * 1.2)
  for (const pass of shade ? [0, 1] : [1]) for (let v = -R; v <= R; v++) for (let u = -R; u <= R; u++) {
    const X = Math.round(x) + u, Y = Math.round(y) + v; if (X < 0 || Y < 0 || X >= p.w || Y >= p.h) continue
    const dx = X - x - (pass ? 0 : 3), dy = Y - y - (pass ? 0 : 5), al = dx * C + dy * S, ac = (-dx * S + dy * C) * flip / wide; if (al < -2 || al > len + 2) continue
    const sx = s.w / 2 + ac * k, sy = s.h - al * k, q = Y * p.w + X
    if (!pass) { let m = 0; for (const [i, j] of [[0, 0], [-5, 0], [5, 0], [0, -5], [0, 5]]) m += at(s, s.a, sx + i * k, sy + j * k) / 5; p.t[q] *= 1 - shade * m; continue }
    const a = smooth(0.3, 0.6, at(s, s.a, sx, sy)); if (a < 0.01) continue
    p.t[q] += (tone(at(s, s.t, sx, sy), al / len, (ac / len) * flip) - p.t[q]) * a; p.b[q] += ((blue ?? at(s, s.hue, sx, sy)) - p.b[q]) * a; p.a[q] = Math.max(p.a[q], a)
  }
}
const line = (p, x0, y0, x1, y1, w0, w1, t, b) => { const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0)); for (let i = 0; i <= n; i++) { const e = i / n, w = w0 + (w1 - w0) * e, x = x0 + (x1 - x0) * e, y = y0 + (y1 - y0) * e; for (let v = -Math.ceil(w); v <= w; v++) for (let u = -Math.ceil(w); u <= w; u++) if (u * u + v * v <= w * w) { const X = Math.round(x + u), Y = Math.round(y + v); if (X >= 0 && Y >= 0 && X < p.w && Y < p.h) { const q = Y * p.w + X; p.t[q] = t * (1 - 0.35 * (v / w)); p.a[q] = 1; p.b[q] = b } } } }
/** Half the size, and the colour carried a little past every edge, so that no dark rim shows when it is seen small. */
async function save(p, name) {
  let t = p.t.slice(), b = p.b.slice(), on = Uint8Array.from(p.a, (v) => (v > 0.5 ? 1 : 0))
  for (let k = 0; k < 14; k++) { const T = t.slice(), B = b.slice(), O = on.slice(); for (let y = 1; y < p.h - 1; y++) for (let x = 1; x < p.w - 1; x++) { const q = y * p.w + x; if (on[q]) continue; let n = 0, s = 0, z = 0; for (const d of [-1, 1, -p.w, p.w]) if (on[q + d]) { n++; s += t[q + d]; z += b[q + d] } if (n) { T[q] = s / n; B[q] = z / n; O[q] = 1 } } t = T; b = B; on = O }
  const o = Buffer.alloc(p.w * p.h * 3); for (let i = 0; i < t.length; i++) { o[i * 3] = Math.round(255 * Math.min(1, Math.max(0, t[i]))); o[i * 3 + 1] = Math.round(255 * p.a[i]); o[i * 3 + 2] = Math.round(255 * Math.min(1, b[i])) }
  const r = await sharp(o, { raw: { width: p.w, height: p.h, channels: 3 } }).resize(p.w / 2, p.h / 2, { kernel: 'lanczos3' }).webp({ quality: 88, smartSubsample: true }).toFile(OUT + name + '.webp'); console.log(name, p.w / 2, p.h / 2, Math.round(r.size / 1024) + ' KB')
}
await import('node:fs').then((fs) => fs.mkdirSync(OUT, { recursive: true }))

{ // broad leaves: four sprays, two by two: a full one, a fuller one, a thin one of long shoots, and one of many small young leaves. Leaves in pairs along a few forked twigs, the lowest ones first and in the shade of those above
  const leaves = cut(await raw('island_tree_01/leaves_diff.jpg'), await raw('island_tree_01/leaves_alpha.jpg'), [[2, 5, 66, 168], [65, 5, 137, 160], [204, 5, 262, 150], [274, 5, 332, 170], [2, 238, 76, 396], [84, 230, 146, 400], [164, 238, 228, 398]]), N = 1024, p = page(N * 2, N * 2)
  for (let v = 0; v < 4; v++) {
    const r = rng(41 + v * 7), X = (v % 2 + 0.5) * N, Y = (v >> 1) * N + N / 2, list = [], [mid, shoots, near, far, big] = [[40, 13, 0.24, 0.38, 1], [40, 13, 0.24, 0.38, 1], [16, 9, 0.32, 0.42, 1.12], [64, 17, 0.2, 0.4, 0.74]][v]
    for (let i = 0; i < mid; i++) { const q = Math.sqrt(r()) * 0.3, a = r(6.283); list.push([Math.cos(a) * q, Math.sin(a) * q, a + r(-1, 1), r(0.11, 0.15) * big, -1 + r(0.4)]) }
    for (let i = 0; i < shoots; i++) { const a = i * 2.39996 + r(-0.3, 0.3), l = r(near, far), bend = r(-0.6, 0.6), up = r(1)
      for (let j = 0; j < 10; j++) { const q = 0.02 + 0.98 * (j / 9), b = a + bend * q * q, s = j === 9 ? 0 : j % 2 ? 1 : -1; list.push([Math.cos(b) * l * q, Math.sin(b) * l * q, b + s * r(0.5, 1), r(0.1, 0.13) * big * (1.1 - q * 0.3), up * 0.6 + q * 0.4 + r(0.12), i]) } }
    list.sort((a, b) => a[4] - b[4])
    list.forEach(([x, y, a, l], n) => { const base = 0.16 + 0.42 * (n / list.length) + r(-0.05, 0.05), lift = r(-0.09, 0.09); lay(p, leaves[Math.floor(r(leaves.length))], X + x * N, Y + y * N, a, Math.min(l, Math.max(0.05, 0.495 - Math.max(Math.abs(x + Math.cos(a) * l), Math.abs(y + Math.sin(a) * l)) + l)) * N, (t, al, ac) => base + t * 0.24 + (ac > 0 ? lift : -lift) + al * 0.05, { wide: r(0.9, 1.2), shade: 0.42, flip: r() < 0.5 ? 1 : -1 }) })
  }
  await save(p, 'spray')
}
{ // a fir bough from above: it leaves the stem at the left edge and points right, side twigs all the way along, each one a real twig
  const tw = cut(await raw('fir_tree_01/twig_diff.jpg'), await raw('fir_tree_01/twig_alpha.jpg'), [[122, 160, 258, 312], [254, 178, 388, 334], [260, 12, 378, 150], [76, 14, 168, 126]]), p = page(1024, 512), r = rng(17), one = () => tw[Math.floor(r(tw.length))]
  const put = (x, y, a, l, base) => lay(p, one(), x, y, a, l, (t, al) => base + t * 0.42 + al * 0.14, { wide: r(0.85, 1.05), shade: 0.4, flip: r() < 0.5 ? 1 : -1, blue: 0 })
  line(p, 0, 256, 900, 256, 6, 2, 0.4, 1)
  for (const under of [1, 0]) for (let i = 0; i < 15; i++) for (const s of [-1, 1]) { const q = 0.02 + i * 0.058 + r(0.02), l = 262 * Math.sin(Math.PI * Math.min(1, 0.2 + q * 0.83)) ** 0.75 * r(0.82, 1.04); put(q * 1010, 256, s * r(0.62, 1.05), Math.min(l, 250), under ? 0.08 : 0.2 + 0.12 * q) }
  for (let i = 0; i < 7; i++) put(60 + i * 122, 256 + r(-10, 10), r(-0.25, 0.25), 190, 0.24)
  line(p, 0, 256, 620, 256, 5, 2, 0.42, 1); await save(p, 'bough')
}
{ // a pine bough: a bent twig with tufts of long needles at the end of every fork, and a strip of bark along the foot of the picture
  const src = [await raw('pine_tree_01/twig_diff.jpg'), await raw('pine_tree_01/twig_alpha.jpg')], tw = cut(...src, [[15, 16, 84, 142]]), p = page(1024, 512), r = rng(23), M = 226
  const put = (x, y, a, l, base) => { for (let i = 0; i < 3; i++) lay(p, tw[0], x - Math.cos(a) * l * 0.2 * i, y - Math.sin(a) * l * 0.2 * i, a + (i - 1) * 0.42 + r(-0.12, 0.12), l * r(0.85, 1.05), (t, al) => base + t * 0.42 + al * 0.1, { wide: 1.3, shade: 0.35, flip: r() < 0.5 ? 1 : -1, blue: 0 }) }
  line(p, 0, M, 500, M + 8, 7, 5, 0.36, 1); line(p, 500, M + 8, 890, M, 5, 3, 0.36, 1)
  for (const [x, s, l] of [[150, 1, 100], [230, -1, 130], [330, -1, 130], [430, 1, 140], [560, -1, 140], [650, 1, 128], [750, -1, 104], [800, 1, 90]]) { const a = s * r(0.6, 0.85), X = x + Math.cos(a) * l * 0.55, Y = M + Math.sin(a) * l * 0.55; line(p, x, M + 4, X, Y, 4, 2, 0.36, 1); put(X, Y, a, 128, 0.16 + r(0.12)) }
  for (const x of [600, 720, 830]) put(x, M, r(-0.12, 0.12), 170, 0.24)
  const bark = await raw('fir_tree_01/twig_diff.jpg'); for (let y = 0; y < 54; y++) for (let x = 0; x < 1024; x++) { const q = (y + 456) * 1024 + x, v = 0; p.a[q] = y < 2 ? 0 : 1; p.b[q] = 1; const g = (Math.sin(x * 0.045 + Math.sin(y * 0.4) * 3) + Math.sin(x * 0.017 + y * 0.9)) * 0.12; p.t[q] = 0.42 + g + (bark.d[((y * 6 + v) % 1024 * 1024 + 150) * 3] / 255 - 0.4) * 0.5 + r(-0.1, 0.1) }
  await save(p, 'pine')
}
