// npm run valley: the mountains, worn down by water here and shipped as numbers. A height map 950 m across is rained on: each of 1,100,000 drops runs
// downhill, takes earth where it is quick and leaves it where it is slow. That is what cuts branching gullies and lays fans of scree, and noise cannot fake.
// It takes half a minute, so nobody else should have to wait for it. Out come the heights of the mesh and a picture of the finer shape: slope x, slope z, how open to the sky.
import fs from 'node:fs'
import sharp from 'sharp'
import { rng } from '../src/three/geo.js'
import { raw, C, IN, OUT, A, R, HIGH } from '../src/three/valley.js'
const N = 1200, SPAN = OUT * 2 + 150, CELL = SPAN / N, X0 = C[0] - SPAN / 2, Z0 = C[1] - SPAN / 2, r = rng(3), log = (s) => console.log(((performance.now()) / 1000).toFixed(1) + ' s', s)
const h = new Float32Array(N * N); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) h[j * N + i] = raw(X0 + i * CELL, Z0 + j * CELL)
const first = h.slice(), flow = new Float32Array(N * N); log('made')
// the garden and the house stay as they are; water works from 40 m out
const free = new Float32Array(N * N); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const d = Math.hypot(X0 + i * CELL - C[0], Z0 + j * CELL - C[1]), t = Math.min(1, Math.max(0, (d - 34) / 30)); free[j * N + i] = t * t * (3 - 2 * t) }
const slope = (x, y) => { const i = x | 0, j = y | 0, u = x - i, v = y - j, q = j * N + i, a = h[q], b = h[q + 1], c = h[q + N], d = h[q + N + 1]; return [(b - a) * (1 - v) + (d - c) * v, (c - a) * (1 - u) + (d - b) * u, a * (1 - u) * (1 - v) + b * u * (1 - v) + c * (1 - u) * v + d * u * v] }
const BR = []; for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) { const w = 3.2 - Math.hypot(x, y); if (w > 0) BR.push([y * N + x, w]) } { const s = BR.reduce((a, b) => a + b[1], 0); BR.forEach((b) => (b[1] /= s)) }
for (let n = 0; n < 1100000; n++) {
  let x = r(4, N - 6), y = r(4, N - 6), dx = 0, dy = 0, v = 1, water = 1, load = 0
  for (let k = 0; k < 72; k++) {
    const i = x | 0, j = y | 0, q = j * N + i, u = x - i, w = y - j, [gx, gy, H] = slope(x, y); dx = dx * 0.08 - gx * 0.92; dy = dy * 0.08 - gy * 0.92; const l = Math.hypot(dx, dy); if (l < 1e-5) break; dx /= l; dy /= l; x += dx; y += dy
    if (x < 4 || y < 4 || x > N - 6 || y > N - 6) break; const fall = slope(x, y)[2] - H, room = Math.max(-fall, 0.01) * v * water * 5; flow[q] += water
    if (load > room || fall > 0) { const d = (fall > 0 ? Math.min(fall, load) : (load - room) * 0.28) * free[q]; load -= d; h[q] += d * (1 - u) * (1 - w); h[q + 1] += d * u * (1 - w); h[q + N] += d * (1 - u) * w; h[q + N + 1] += d * u * w }
    else { const d = Math.min((room - load) * 0.28, -fall) * free[q]; for (const [o, m] of BR) h[q + o] -= d * m; load += d }
    v = Math.sqrt(Math.max(0, v * v - fall * 4)); water *= 0.985
  }
}
log('worn')
// loose rock slides until it lies at rest
for (let k = 0; k < 24; k++) for (let q = N + 1; q < N * N - N - 1; q++) for (const o of [1, N, N + 1, N - 1]) { const d = h[q] - h[q + o], m = CELL * (o === 1 || o === N ? 1 : 1.414) * 1.55; if (Math.abs(d) > m) { const s = (d - Math.sign(d) * m) * 0.2 * free[q]; h[q] -= s; h[q + o] += s } }
log('settled')
const read = (f, x, z) => { const a = Math.min(N - 2.01, Math.max(0, (x - X0) / CELL)), b = Math.min(N - 2.01, Math.max(0, (z - Z0) / CELL)), i = a | 0, j = b | 0, u = a - i, v = b - j, q = j * N + i; return (f[q] * (1 - u) + f[q + 1] * u) * (1 - v) + (f[q + N] * (1 - u) + f[q + N + 1] * u) * v }
const polar = (i, j, n, m) => { const d = IN * (OUT / IN) ** (j / m), a = (i / n) * 6.283185; return [C[0] + Math.sin(a) * d, C[1] + Math.cos(a) * d, d] }
const top = h.reduce((a, b) => Math.max(a, b), 0); log(`highest ${top.toFixed(1)} m, was ${first.reduce((a, b) => Math.max(a, b), 0).toFixed(1)}`)
const o = new Uint16Array(A * (R + 1)); for (let j = 0; j <= R; j++) for (let i = 0; i < A; i++) { const [x, z] = polar(i, j, A, R); o[j * A + i] = Math.round(((Math.min(HIGH, read(h, x, z)) + 20) / (HIGH + 20)) * 65535) }
fs.mkdirSync('src/assets/nature', { recursive: true }); fs.writeFileSync('src/assets/nature/valley.bin', Buffer.from(o.buffer))
// the picture: 2048 round, 512 out
const W = 2048, D = 512, p = Buffer.alloc(W * D * 3), F = flow.map((v) => Math.log(1 + v))
for (let j = 0; j < D; j++) for (let i = 0; i < W; i++) {
  const [x, z, d] = polar(i + 0.5, j + 0.5, W, D), e = Math.max(CELL * 0.75, d * 0.0035), nx = (read(h, x - e, z) - read(h, x + e, z)) / (2 * e), nz = (read(h, x, z - e) - read(h, x, z + e)) / (2 * e), l = Math.hypot(nx, 1, nz), H = read(h, x, z)
  let open = 0; for (let k = 0; k < 10; k++) { const a = k * 0.6283; let m = 0; for (const s of [2, 5, 11, 24, 50]) { const q = s * CELL; m = Math.max(m, (read(h, x + Math.cos(a) * q, z + Math.sin(a) * q) - H) / q) } open += 1 - m / Math.hypot(1, m) }
  const q = (j * W + i) * 3; p[q] = 128 + (nx / l) * 127; p[q + 1] = 128 + (nz / l) * 127; p[q + 2] = Math.min(255, Math.max(0, (open / 10) * 255 - Math.max(0, read(F, x, z) - 3.2) * 16))
}
const f = await sharp(p, { raw: { width: W, height: D, channels: 3 } }).webp({ quality: 84, smartSubsample: true }).toFile('src/assets/nature/valley.webp'); log(`${o.byteLength / 1024 | 0} KB heights, ${f.size / 1024 | 0} KB picture`)
if (process.argv[2]) { const v = Buffer.alloc(N * N); for (let j = 1; j < N - 1; j++) for (let i = 1; i < N - 1; i++) { const q = j * N + i; v[q] = Math.min(255, Math.max(0, 128 + (h[q] - h[q + 1] + h[q] - h[q + N]) * 70)) } await sharp(v, { raw: { width: N, height: N, channels: 1 } }).png().toFile(process.argv[2]) }
