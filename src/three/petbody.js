// What a pet is made of. One continuous skin over a real skeleton, coloured like a drawing: flat paint, two tones, one ink line, and a face drawn by hand in two dimensions.
// The world around them is painted and solid; they are the drawn thing living in it.
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { V, fbm, detail } from './geo'
import { SCALE } from '../content/petlook'

const PI = Math.PI, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), C = (h) => new THREE.Color(h), lerp = (a, b, t) => a + (b - a) * t, step = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }
/* Everything in metres, nose to +z. head: where its middle is; skull: how wide, tall and deep. leg: how far apart, then the joints front and back. */
export const KINDS = {
  kitten: {
    speed: 0.8, stride: 0.05, likes: [], size: 0.12, hip: 0.112, neck: [0, 0.178, 0.112],
    hips: [0, 0.112, -0.068], chest: [0, 0.112, 0.056], r: [0.055, 0.055, 0.043], head: [0, 0.178, 0.112], skull: [0.0535, 0.0455, 0.0475], cheek: [0.021, -0.013, 0.014, 0.0275, 0.0235, 0.0275], muzzle: [0, -0.0145, 0.0385, 0.0165, 0.0112, 0.0145],
    x: 0.027, front: [[0.094, 0.068], [0.05, 0.058], [0.0165, 0.064]], back: [[0.098, -0.07], [0.057, -0.048], [0.0165, -0.078]], legs: [0.021, 0.0165, 0.0142, 0.036, 0.021, 0.0135], paw: 0.0155, toe: 0.014,
    ears: { up: [[0.0275, 0.027, -0.004], [0.038, 0.06, -0.008], 0.0225, 0.0035, 0.36], long: [[0.0275, 0.027, -0.004], [0.042, 0.08, -0.014], 0.0225, 0.0015, 0.36], folded: [[0.028, 0.028, -0.002], [0.042, 0.045, 0.02], 0.02, 0.007, 0.45] },
    tail: [0, 0.018, -0.032], tailL: 0.19, tailR: [0.0168, 0.0142, 0.0136, 0.0112], face: { ex: 0.0222, ey: 0, rx: 0.0074, ry: 0.0091, ny: -0.0112, nose: 0.0031, mouth: 0.005 }, whisk: true,
  },
  rabbit: {
    speed: 0.9, hop: true, stride: 0.05, likes: ['carrots', 'lettuce', 'apples', 'apple', 'strawberries', 'peppers', 'berries', 'pear'], size: 0.12, hip: 0.075, neck: [0, 0.142, 0.075],
    hips: [0, 0.075, -0.052], chest: [0, 0.078, 0.034], r: [0.058, 0.055, 0.042], head: [0, 0.142, 0.075], skull: [0.049, 0.045, 0.05], cheek: [0.019, -0.013, 0.018, 0.027, 0.025, 0.027], muzzle: [0, -0.013, 0.038, 0.0155, 0.0125, 0.013],
    x: 0.023, front: [[0.066, 0.045], [0.038, 0.036], [0.014, 0.046]], back: [[0.062, -0.052], [0.045, -0.014], [0.0135, -0.044]], legs: [0.019, 0.0135, 0.0125, 0.036, 0.022, 0.0135], paw: 0.013, toe: 0.012, footB: 0.036,
    ears: { up: [[0.017, 0.032, -0.014], [0.027, 0.135, -0.04], 0.0125, 0.0085, 0.42, 0.0195], long: [[0.017, 0.032, -0.014], [0.034, 0.175, -0.052], 0.013, 0.009, 0.42, 0.021], folded: [[0.022, 0.034, -0.012], [0.062, -0.045, 0.004], 0.0135, 0.013, 0.5, 0.021] },
    tail: [0, 0.02, -0.052], tailL: 0.018, tailR: [0.022, 0.024, 0.023, 0.018], face: { ex: 0.0268, ey: 0.002, rx: 0.0066, ry: 0.0084, ny: -0.0102, nose: 0.003, mouth: 0.0045 }, whisk: true,
  },
  puppy: {
    speed: 1.15, stride: 0.066, likes: ['carrots', 'apples', 'apple', 'slice', 'loaf', 'croissant', 'pear'], size: 0.15, hip: 0.136, fetch: true, neck: [0, 0.222, 0.128],
    hips: [0, 0.136, -0.082], chest: [0, 0.136, 0.06], r: [0.053, 0.056, 0.054], head: [0, 0.222, 0.128], skull: [0.059, 0.052, 0.052], cheek: [0.026, -0.014, 0.018, 0.031, 0.026, 0.03], muzzle: [0, -0.0155, 0.05, 0.026, 0.0185, 0.026],
    x: 0.034, front: [[0.112, 0.07], [0.062, 0.058], [0.021, 0.066]], back: [[0.122, -0.084], [0.07, -0.058], [0.021, -0.094]], legs: [0.028, 0.0215, 0.0195, 0.042, 0.025, 0.0175], paw: 0.021, toe: 0.018,
    ears: { folded: [[0.044, 0.036, -0.006], [0.07, -0.03, 0.006], 0.017, 0.016, 0.42, 0.025], long: [[0.044, 0.036, -0.006], [0.076, -0.062, 0.01], 0.018, 0.017, 0.42, 0.028], up: [[0.036, 0.034, -0.006], [0.056, 0.094, -0.014], 0.024, 0.004, 0.4] },
    tail: [0, 0.026, -0.038], tailL: 0.13, tailR: [0.017, 0.02, 0.018, 0.009], face: { ex: 0.0245, ey: 0.006, rx: 0.0062, ry: 0.0074, ny: -0.006, nose: 0.0078, mouth: 0.0085 },
  },
}

/* ------------------------------------------------------------ holding themselves */
// A pose says where the hips, the chest, the head and the four paws are, and how the tail goes. The joints between are worked out.
// [hips xyz, chest xyz, belly xyz (from the middle), head xyz (from the chest), nod turn tilt, paws FL FR BL BR xyz, tail lift curl side curl-side]
const flat = (o) => Float32Array.from([...o.hips, ...o.chest, ...(o.belly ?? [0, 0, 0]), ...o.head, ...(o.look ?? [0, 0, 0]), ...o.paws.flat(), ...o.tail])
export function poses(s) {
  const X = s.x, P = s.paw, r = s.r[0], fy = s.front[2][0], by = s.back[2][0], fz = s.front[2][1], bz = s.back[2][1], H = s.head.map((v, i) => v - s.chest[i]), y = s.hips[1], out = {}, two = (x, h, z) => [[x, h, z], [-x, h, z]], cat = s.whisk && !s.hop, dog = s.fetch
  const up = dog ? [1.05, 0.28, 0, 0] : [0.5, 0.42, 0, 0.12]
  out.stand = { hips: s.hips, chest: s.chest, belly: [0, -0.004, 0], head: H, paws: [...two(X, fy, fz), ...two(X, by, bz)], tail: up }
  out.sit = s.hop ? { hips: [0, y - 0.004, s.hips[2] + 0.004], chest: [0, s.chest[1] + 0.014, s.chest[2] - 0.008], head: [0, H[1] + 0.004, H[2] - 0.004], paws: [...two(X * 0.8, fy, fz - 0.004), ...two(X + 0.016, by, bz + 0.004)], tail: [0.5, 0, 0, 0] }
    : { hips: [0, r + 0.006, s.hips[2] * 0.62], chest: [0, s.chest[1] + 0.024, s.chest[2] * 0.42], belly: [0, -0.004, -0.014], head: [0, H[1] + 0.006, H[2] * 0.6], paws: [...two(X * 0.72, fy, s.chest[2] * 0.42 + 0.03), ...two(X + 0.022, by, 0.0)], tail: dog ? [0.25, 0.22, 0.2, 0.1] : [-0.16, 0.03, 0.75, 0.62] }
  const low = r * 0.98
  out.loaf = { hips: [0, low, s.hips[2] * 0.86], chest: [0, low + 0.003, s.chest[2] * 0.8], belly: [0, 0.002, 0], head: [0, H[1] * 0.86, H[2] * 0.78], paws: [...two(X * 0.6, fy, s.chest[2] + (dog ? 0.075 : 0.022)), ...two(X + 0.012, by, s.hips[2] * 0.4)], tail: dog ? [0, 0, 0.4, 0.3] : [-0.1, 0.02, 0.6, 0.7] }
  // round in a ring, nose to tail
  const R = 0.062 * (s.size / 0.12), n = low * 0.95; out.nap = { hips: [-R * 0.1, n, -R * 0.95], chest: [-R * 0.1, n - 0.004, R * 0.8], belly: [-R * 0.85, 0.004, 0], head: [R * 1.12, -n * 0.02, -R * 0.5], look: [-0.12, 1.45, -0.22], paws: [[R * 0.55, fy, R * 0.5], [R * 0.3, fy, R * 0.2], [R * 0.75, by, -R * 0.75], [R * 0.4, by, -R * 0.3]], tail: [-0.3, 0.05, 1.5, 0.66] }
  // the long one, front down and everything else up
  const S = s.hop ? 0.7 : 1; out.stretch = { hips: [0, y * 1.16, s.hips[2] - 0.012], chest: [0, s.r[2] + 0.012, s.chest[2] + 0.012], belly: [0, 0.004, -0.008], head: [0, H[1] * 0.3, H[2] * 1.14], look: [-0.22, 0, 0], paws: [...two(X * 0.9, fy, s.chest[2] + 0.128 * S * (s.size / 0.12)), ...two(X, by, bz - 0.006)], tail: [1.35, -0.1, 0, 0.05] }
  out.groom = { ...out.sit, head: [0.006, out.sit.head[1] - 0.012, out.sit.head[2] + 0.004], look: [0.42, 0.25, 0.12], paws: [[X * 0.45, out.sit.chest[1] + out.sit.head[1] - 0.05, out.sit.chest[2] + out.sit.head[2] + s.muzzle[2] + 0.004], ...out.sit.paws.slice(1)] }
  out.eat = { ...out.stand, chest: [0, s.chest[1] - 0.026, s.chest[2] + 0.004], head: [0, -s.chest[1] + 0.026 + s.skull[1] + 0.034, H[2] + 0.012], look: [0.62, 0, 0], paws: [...two(X * 1.1, fy, fz + 0.004), ...two(X, by, bz)] }
  // low and ready, back end up a little and wiggling
  out.crouch = { hips: [0, y * 0.78, s.hips[2]], chest: [0, s.r[2] + 0.018, s.chest[2] + 0.008], head: [0, H[1] * 0.5, H[2] * 1.05], look: [-0.12, 0, 0], paws: [...two(X, fy, fz + 0.045), ...two(X + 0.008, by, bz + 0.026)], tail: [0.1, 0.12, 0, 0.1] }
  out.bat = { ...out.crouch, chest: [0, s.r[2] + 0.034, s.chest[2] + 0.008], paws: [[X * 0.6, 0.075, fz + 0.085], ...out.crouch.paws.slice(1)] }
  out.leap = { hips: [0, y, s.hips[2] - 0.014], chest: [0, y + 0.02, s.chest[2] + 0.02], head: [0, H[1] * 0.7, H[2] * 1.1], look: [-0.1, 0, 0], paws: [...two(X * 0.9, y - 0.035, s.chest[2] + 0.115), ...two(X, y - 0.06, s.hips[2] - 0.085)], tail: [0.35, 0.05, 0, 0] }
  out.roll = { ...out.stand, chest: [0, s.chest[1], s.chest[2] - 0.004], head: [0, 0.01, H[2] * 1.2], look: [0.25, 0.25, 0.2], paws: [...two(X * 1.15, 0.05, fz + 0.01), ...two(X * 1.5, 0.045, bz + 0.012)], tail: [0.2, 0.1, 0.3, 0.2] }
  out.held = { ...out.loaf, chest: [0, low + 0.016, s.chest[2] * 0.86], hips: [0, low, s.hips[2] * 0.8], paws: [...two(X * 0.8, fy + 0.012, s.chest[2] + 0.04), ...two(X, by, s.hips[2] * 0.4)], tail: [-0.1, 0.02, dog ? 0.3 : 0.7, dog ? 0.2 : 0.62] } // the tail lies along its side, not down between your knees
  return Object.fromEntries(Object.entries(out).map(([k, o]) => [k, flat({ tail: up, ...o })]))
}

/* ------------------------------------------------------------ the skin */
/** Round-ended rods and balls, melted together. g: which of them may melt into each other: the body, or one leg. */
function shapes(s, L) {
  const [hy, hz] = [s.hips[1], s.hips[2]], [cy, cz] = [s.chest[1], s.chest[2]], [r0, r1, r2] = s.r, H = s.head, puff = { short: 0, fluffy: 0.0055, cloud: 0.012 }[L.fluff], list = [], nm = [0, (cy + H[1]) / 2, (cz + H[2]) / 2], mid = [0, (hy + cy) / 2 - 0.004, (hz + cz) / 2]
  const rod = (a, b, ra, rb, A, B, g = 0, k = 0.018, part = 'body') => list.push({ a, b, ra, rb, A, B, g, k, part }), ball = (c, q, B, k = 0.012, part = 'head') => list.push({ c, q, A: B, B, g: 0, k, part })
  rod(s.hips, mid, r0 + puff, r1 + puff, 'hips', 'belly'); rod(mid, s.chest, r1 + puff, r2 + puff, 'belly', 'chest'); rod([0, cy + 0.004, cz + 0.006], nm, r2 * 0.9 + puff, r2 * 0.72 + puff, 'chest', 'neck'); rod(nm, [0, H[1] - 0.012, H[2] - 0.008], r2 * 0.72 + puff, r2 * 0.7, 'neck', 'head')
  const at = ([x, y, z]) => [x, H[1] + y, H[2] + z], pf = puff * 0.55; ball(H, s.skull.map((v) => v + pf), 'head'); for (const q of [1, -1]) ball(at([q * s.cheek[0], s.cheek[1], s.cheek[2]]), [s.cheek[3] + pf, s.cheek[4] + pf, s.cheek[5]], 'head'); ball(at(s.muzzle.slice(0, 3)), s.muzzle.slice(3), 'head', 0.007)
  if (puff) rod([0, cy + 0.02, cz + r2 * 0.6], [0, cy - 0.012, cz + r2 + puff * 1.6], 0.02, 0.004, 'chest', 'chest', 0, 0.014)
  const e = s.ears[L.ears] ?? Object.values(s.ears)[0], hat = L.head === 'hat' && s.whisk && !s.hop
  if (!hat) for (const q of [1, -1]) { const a = at([q * e[0][0], e[0][1], e[0][2]]), b = at([q * e[1][0], e[1][1], e[1][2]]); list.push({ a, b, ra: e[2], rb: e[3], rm: e[5], thin: e[4], A: q > 0 ? 'earL' : 'earR', B: q > 0 ? 'earL' : 'earR', g: 0, k: 0.007, part: 'ear' }) }
  const n = 6, base = [0, hy + s.tail[1], hz + s.tail[2]], tp = (i) => [0, base[1], base[2] - (s.tailL * i) / n], fat = 1 + puff * 75, thick = (t) => { const q = t * 3, i = Math.min(2, Math.floor(q)); return lerp(s.tailR[i], s.tailR[i + 1], step(0, 1, q - i)) } // full where it leaves the back, slim to the end
  for (let i = 0; i < n; i++) rod(tp(i), tp(i + 1), thick(i / n) * (i ? fat : 1), thick((i + 1) / n) * fat, `t${i}`, `t${Math.min(n - 1, i + 1)}`, 0, i ? 0.008 : 0.024, 'tail')
  for (const [i, [q, J, b]] of [[1, s.front, 0], [-1, s.front, 0], [1, s.back, 1], [-1, s.back, 1]].entries()) {
    const p = J.map(([y, z]) => [q * s.x, y, z]), w = s.legs.slice(b * 3, b * 3 + 3); if (b) { p[0][0] *= 0.94; p[1][0] *= 1.14 }
    rod(p[0], p[1], w[0] + puff * 0.7, w[1] + puff * 0.4, `u${i}`, `l${i}`, i + 1, b ? 0.016 : 0.013, 'leg'); rod(p[1], p[2], w[1] + puff * 0.3, w[2], `l${i}`, `p${i}`, i + 1, 0.008, 'leg'); rod([p[2][0], s.paw * 0.98, p[2][2]], [p[2][0], s.paw * 0.86, p[2][2] + ((b && s.footB) || s.toe)], s.paw, s.paw * 0.9, `p${i}`, `p${i}`, i + 1, 0.006, 'leg')
  }
  for (const p of list) if (p.a) { p.d = p.b.map((v, i) => v - p.a[i]); p.l = 1 / (p.d[0] ** 2 + p.d[1] ** 2 + p.d[2] ** 2) }
  return { list, nm, mid, base, tp, puff }
}
const reach = (p, x, y, z) => {
  if (p.c) { const u = x - p.c[0], v = y - p.c[1], w = z - p.c[2], [l, m, n] = p.q, k0 = Math.sqrt((u / l) ** 2 + (v / m) ** 2 + (w / n) ** 2), k1 = Math.sqrt((u / (l * l)) ** 2 + (v / (m * m)) ** 2 + (w / (n * n)) ** 2) || 1; p.t = 0; return k0 < 1e-4 ? -Math.min(l, m, n) : (k0 * (k0 - 1)) / k1 }
  const [ax, ay, az] = p.a, [bx, by, bz] = p.d, t = clamp(((x - ax) * bx + (y - ay) * by + (z - az) * bz) * p.l), dx = x - ax - bx * t, dy = y - ay - by * t, dz = z - az - bz * t; p.t = t
  if (p.thin) { const wide = p.rm ? (t < 0.5 ? lerp(p.ra, p.rm, step(0, 0.5, t)) : lerp(p.rm, p.rb, step(0.5, 1, t) ** 1.4)) : lerp(p.ra, p.rb, t ** 1.15), th = Math.max(0.0028, wide * p.thin), e = Math.sqrt(dx * dx + dy * dy + (dz * wide / th) ** 2) - wide; return e > 0 && Math.abs(dz) < Math.sqrt(dx * dx + dy * dy) ? e : e * (th / wide) }
  return Math.sqrt(dx * dx + dy * dy + dz * dz) - lerp(p.ra, p.rb, t)
}
const melt = (a, b, k) => { const h = Math.max(0, k - Math.abs(a - b)) / k; return Math.min(a, b) - h * h * k * 0.25 }
function field({ list }, near) {
  const of = (g) => list.filter((p) => p.g === g && (!near || near.has(p))), core = of(0), legs = [1, 2, 3, 4].map(of)
  return (x, y, z) => {
    let d = 9; for (const p of core) d = melt(d, reach(p, x, y, z), p.k); const body = d; let leg = 0
    for (let i = 0; i < 4; i++) { if (!legs[i].length) continue; let e = body; for (const p of legs[i]) e = melt(e, reach(p, x, y, z), p.k); if (e < d) { d = e; leg = i + 1 } }
    field.leg = leg; return d
  }
}
/** The surface where the shapes end: a net thrown over a grid of little cubes, then pulled tight. */
async function net(S, lo, hi, h, rest) {
  const blocks = new Map(), whole = field(S)
  const N = lo.map((v, i) => Math.ceil((hi[i] - v) / h) + 1), [nx, ny, nz] = N, F = new Float32Array(nx * ny * nz).fill(1), at = (i, j, k) => i + nx * (j + ny * k), B = 6, far = B * h * 0.9 + 0.012
  for (let c = 0; c < nz; c += B) for (let b = 0; b < ny; b += B, await rest()) for (let a = 0; a < nx; a += B) { const X = lo[0] + (a + B / 2) * h, Y = lo[1] + (b + B / 2) * h, Z = lo[2] + (c + B / 2) * h, D = S.list.map((p) => reach(p, X, Y, Z)), least = Math.min(...D); if (least > far) continue; const f = field(S, new Set(S.list.filter((_, i) => D[i] < Math.max(least, 0) + far * 1.7))); blocks.set(at(a, b, c), f); for (let k = c; k < Math.min(nz, c + B); k++) for (let j = b; j < Math.min(ny, b + B); j++) for (let i = a; i < Math.min(nx, a + B); i++) F[at(i, j, k)] = f(lo[0] + i * h, lo[1] + j * h, lo[2] + k * h) }
  const id = new Int32Array(F.length).fill(-1), P = [], ix = [], E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], v = new Float32Array(8)
  for (let k = 0; k < nz - 1; k++, await rest()) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let m = 0; for (let q = 0; q < 8; q++) { v[q] = F[at(i + (q & 1), j + ((q >> 1) & 1), k + (q >> 2))]; if (v[q] < 0) m |= 1 << q } if (!m || m === 255) continue
    let x = 0, y = 0, z = 0, n = 0; for (const [a, b] of E) if (v[a] < 0 !== v[b] < 0) { const t = v[a] / (v[a] - v[b]); x += lerp(a & 1, b & 1, t); y += lerp((a >> 1) & 1, (b >> 1) & 1, t); z += lerp(a >> 2, b >> 2, t); n++ }
    id[at(i, j, k)] = P.length / 3; P.push(lo[0] + (i + x / n) * h, lo[1] + (j + y / n) * h, lo[2] + (k + z / n) * h)
  }
  for (let k = 1; k < nz - 1; k++, await rest()) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) { const s = F[at(i, j, k)] < 0
    for (const [di, dj, dk, a, b] of [[1, 0, 0, [0, 1, 0], [0, 0, 1]], [0, 1, 0, [0, 0, 1], [1, 0, 0]], [0, 0, 1, [1, 0, 0], [0, 1, 0]]]) { if (s === F[at(i + di, j + dj, k + dk)] < 0) continue; const q = (u, w) => id[at(i - a[0] * u - b[0] * w, j - a[1] * u - b[1] * w, k - a[2] * u - b[2] * w)], Q = [q(0, 0), q(1, 0), q(1, 1), q(0, 1)]; if (Q.includes(-1)) continue; s ? ix.push(Q[0], Q[1], Q[2], Q[0], Q[2], Q[3]) : ix.push(Q[0], Q[2], Q[1], Q[0], Q[3], Q[2]) } }
  let f = whole; const n = [0, 0, 0], grad = (x, y, z, e) => { n[0] = f(x + e, y, z) - f(x - e, y, z); n[1] = f(x, y + e, z) - f(x, y - e, z); n[2] = f(x, y, z + e) - f(x, y, z - e); const l = Math.hypot(...n) || 1; n[0] /= l; n[1] /= l; n[2] /= l; return n }, G = new Float32Array(P.length), leg = new Uint8Array(P.length / 3)
  for (let i = 0; i < P.length; i += 3) { if (i % 120 === 0) await rest(); const q = [0, 1, 2].map((a) => Math.floor(Math.floor((P[i + a] - lo[a]) / h) / B) * B); f = blocks.get(at(...q)) ?? whole; const d = f(P[i], P[i + 1], P[i + 2]); grad(P[i], P[i + 1], P[i + 2], 0.0015); for (let a = 0; a < 3; a++) P[i + a] -= n[a] * clamp(d, -h, h) * 0.9; f(P[i], P[i + 1], P[i + 2]); leg[i / 3] = field.leg; G.set(grad(P[i], P[i + 1], P[i + 2], 0.0045), i) }
  return { P: new Float32Array(P), G, ix, leg }
}

/* ------------------------------------------------------------ what is painted where */
export const NAMES = ['hips', 'belly', 'chest', 'neck', 'head', 'earL', 'earR', ...Array.from({ length: 6 }, (_, i) => `t${i}`), ...[0, 1, 2, 3].flatMap((i) => [`u${i}`, `l${i}`, `p${i}`])], B = Object.fromEntries(NAMES.map((n, i) => [n, i]))
/** How much a point is of the second colour, white, and pink. The shader cuts each off sharp at a half, as a brush would. */
function painter(s, L, kind) {
  const H = s.head, cat = kind === 'kitten', seed = { kitten: 3.1, rabbit: 8.2, puppy: 5.4 }[kind], spot = (x, y, z, c, r) => 1 - Math.hypot((x - c[0]) / r[0], (y - c[1]) / r[1], (z - c[2]) / r[2]) / 2, wob = (x, y, z, q = 22) => (fbm(x * q + seed, y * q, z * q, 1)) * 0.06
  return (part, x, y, z, k, leg, front, arm) => {
    const hx = x, hy = y - H[1], hz = z - H[2], b = part === 'body' || part === 'leg', w = wob(x, y, z), back = (y - s.hips[1]) / s.r[1]; let m = 0, white = 0, pink = 0
    if (L.marks === 'patches') m = part === 'tail' ? (k > 0.3 ? 1 : 0) : part === 'ear' ? 1 : part === 'head' ? Math.max(spot(Math.abs(hx), hy, hz, [s.skull[0] * 0.78, s.skull[1] * 0.72, -0.004], [s.skull[0] * 0.64, s.skull[1] * 1.0, 0.075])) + w * 0.5 : leg < 2 && x > 0 ? 0.5 + (0.0035 - arm) * 90 + w : part === 'body' ? spot(x, y, z, [0.024, s.hips[1] + 0.05, s.hips[2] + 0.034], [0.07, 0.08, 0.078]) + w : 0
    if (L.marks === 'stripes') { const band = (v, o = 0) => 0.5 + 0.62 * Math.sin(v + o) - 0.18; m = part === 'tail' || part === 'leg' ? band(k * (part === 'tail' ? 26 : 13) + w * 6) - (part === 'leg' ? 0.12 : 0) : part === 'ear' ? 0 : part === 'head' ? Math.max(hy > s.skull[1] * 0.42 && hz > -0.02 ? 0.5 + 0.8 * (0.0042 - Math.abs(((Math.abs(hx) + 0.0062) % 0.0125) - 0.0062)) * 160 * (Math.abs(hx) < 0.021 ? 1 : 0) - 0.25 : 0, Math.abs(hx) > s.skull[0] * 0.72 && hz < 0.026 ? band(hy * 330 + hz * 90) - 0.05 : 0) : (band(z * 118 + Math.abs(x) * 26 + w * 9)) * step(-0.75, -0.1, back) }
    if (L.marks === 'spots') { const q = 21, X = (x + seed) * q, Y = y * q, Z = z * q, r = (a, d, e) => { const t = Math.sin(a * 127.1 + d * 311.7 + e * 74.7) * 43758.5; return t - Math.floor(t) }; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let l = -1; l < 2; l++) { const a = Math.floor(X) + i, d = Math.floor(Y) + j, e = Math.floor(Z) + l; m = Math.max(m, 0.5 + (0.27 + r(e, d, a) * 0.17 - Math.hypot(a + r(a, d, e) - X, d + r(d, e, a) - Y, e + r(e, a, d) - Z)) * 3) } if (part === 'head' && hz > 0.012) m = 0 }
    if (L.marks === 'points') m = part === 'ear' || part === 'tail' ? 1 : part === 'leg' ? 0.5 + (k - 0.52) * 5 + w : part === 'head' ? spot(hx, hy, hz, [0, s.face.ny + 0.004, s.skull[2]], [s.face.ex * 1.5, s.face.ex * 1.25, 0.05]) + w * 0.4 : 0
    if (L.marks === 'back') m = part === 'ear' ? 1 : part === 'tail' ? (k < 0.75 ? 1 : 0) : part === 'leg' ? 0.2 - k + (back > 0 ? 0.6 : 0) : part === 'head' ? 0.5 + (hy - s.face.ey - 0.002 - Math.max(0, 0.013 - Math.abs(hx)) * 2.4 + Math.max(0, Math.abs(hx) - 0.03) * 1.4 - Math.max(0, hz - 0.035) * 1.5) * 40 + w : 0.5 + (back - 0.05 + Math.max(0, -z) * 2) * 1.6 + w
    if (L.marks === 'half') m = part === 'tail' ? 1 : 0.5 + (x + w * 0.05) * 60
    if (L.bib) { white = part === 'body' ? 0.5 + Math.max((-back - 0.42) * 2.2, (front - 0.045) * 26 * 1 - (y < H[1] - s.skull[1] * 0.3 ? 0 : 9)) + w : part === 'leg' ? 0.5 + (k - 0.66) * 6 + w * 0.6 : part === 'tail' && L.marks !== 'patches' ? 0.5 + (k - 0.84) * 9 + w : part === 'head' ? Math.max(spot(hx, hy, hz, [0, s.face.ny - 0.011, s.skull[2]], [s.face.ex * 1.16, s.face.ex * 0.92, 0.06]), cat || kind === 'puppy' ? 0.5 + (0.0052 + Math.max(0, -hy + s.face.ey) * 0.5 - Math.abs(hx) + Math.max(0, s.skull[1] * 0.75 - hy) * 0.06) * 60 - (hz > 0 && hy < s.skull[1] * 0.82 ? 0 : 9) : 0) + w * 0.25 : 0; if (L.marks === 'points') white = part === 'body' && front > 0.05 ? white : 0 }
    if (part === 'ear') { white = 0; pink = 0 }
    return [clamp(m), clamp(white), pink]
  }
}

/* ------------------------------------------------------------ the face */
/** Eight faces, drawn once: awake, half shut, asleep, happy, yawning, wide-eyed, tongue out, washing. */
export const MOODS = { open: 0, sleepy: 1, shut: 2, happy: 3, yawn: 4, wide: 5, pant: 6, lick: 7 }
const SPAN = 0.15 // metres across one drawing
function drawFace(s, L, kind) {
  const q = detail.k > 0.6 ? 384 : 256, cv = Object.assign(document.createElement('canvas'), { width: q * 4, height: q * 2 }), c = cv.getContext('2d'), f = s.face, u = q / SPAN, INK = '#3b221c', W = 0.00085
  const line = (w = W) => { c.strokeStyle = INK; c.lineWidth = w * u; c.lineCap = c.lineJoin = 'round' }, path = (pts, w) => { line(w); c.beginPath(); c.moveTo(pts[0] * u, pts[1] * u); if (pts.length === 6) c.quadraticCurveTo(pts[2] * u, pts[3] * u, pts[4] * u, pts[5] * u); else c.lineTo(pts[2] * u, pts[3] * u); c.stroke() }, oval = (x, y, a, b, r = 0) => { c.beginPath(); c.ellipse(x * u, y * u, a * u, b * u, r, 0, 7) }
  const dog = kind === 'puppy', pink = '#e98a86'
  for (const [mood, i] of Object.entries(MOODS)) {
    c.save(); c.beginPath(); c.rect((i % 4) * q, (i >> 2) * q, q, q); c.clip(); c.translate(((i % 4) + 0.5) * q, ((i >> 2) + 0.5) * q) // y goes down the page from here
    for (const d of [1, -1]) {
      const x = d * f.ex, y = -f.ey, a = f.rx, b = f.ry
      if (['open', 'wide', 'pant', 'sleepy'].includes(mood)) {
        const k = mood === 'wide' ? 1.1 : 1, half = mood === 'sleepy'
        c.save(); if (half) { c.beginPath(); c.rect((x - a * 2) * u, (y - b * 0.34) * u, a * 4 * u, b * 3 * u); c.clip() }
        oval(x, y, a * k, b * k, d * 0.08); c.fillStyle = L.eyes; c.fill(); 
        oval(x - d * a * 0.05, y + b * 0.02, a * (mood === 'wide' ? 0.84 : 0.7), b * (mood === 'wide' ? 0.88 : 0.8)); c.fillStyle = '#1b0f10'; c.fill()
        oval(x - a * 0.24, y - b * 0.34, a * 0.24, b * 0.22); c.fillStyle = '#fff'; c.fill()
        oval(x, y, a * k, b * k, d * 0.08); line(W * 0.9); c.stroke(); c.restore()
        const t = half ? y - b * 0.34 : y - b * k * 0.72; path([x - d * a * 0.8 * k, half ? t : t + b * 0.12, x + d * a * 0.1, half ? t - b * 0.34 : t - b * 0.66, x + d * a * 1.0 * k, half ? t + b * 0.1 : t + b * 0.3], W * 1.35) // the lid, thicker, with a flick at the outer end
      } else if (mood === 'happy') path([x - a * 1.05, y + b * 0.3, x, y - b * 0.75, x + a * 1.05, y + b * 0.3], W * 1.7)
      else if (mood === 'yawn') path([x - d * a * 0.9, y + b * 0.35, x, y - b * 0.05, x + d * a * 1.1, y - b * 0.2], W * 1.6)
      else path([x - a * 1.05, y + b * 0.05, x, y + b * 0.62, x + a * 1.05, y + b * 0.05], W * 1.7)
    }
    const n = f.nose, y = -f.ny, m = f.mouth, wide = mood === 'yawn', open = wide || mood === 'pant' || mood === 'lick'
    if (open) { const mh = wide ? 0.0155 : 0.0072, mw = wide ? 0.0092 : m * 0.8, my = y + n * 1.1 + mh * 0.92; oval(0, my, mw, mh); c.fillStyle = '#8d3238'; c.fill(); c.save(); c.clip(); oval(0, my + mh * 0.62, mw * 0.82, mh * 0.75); c.fillStyle = '#f0928e'; c.fill(); if (wide) { c.fillStyle = '#fffaf0'; for (const d of [1, -1]) { c.beginPath(); c.moveTo(d * mw * 0.3 * u, (my - mh) * u); c.lineTo(d * mw * 0.72 * u, (my - mh) * u); c.lineTo(d * mw * 0.52 * u, (my - mh * 0.62) * u); c.fill() } } c.restore(); oval(0, my, mw, mh); line(W * 0.85); c.stroke(); if (!wide) { oval(0, my + mh * 0.95, mw * 0.62, mh * 0.8); c.fillStyle = '#f0928e'; c.fill(); line(W * 0.6); c.stroke() } }
    if (!wide) { path([0, y + n * 0.6, 0, y + n * 1.5], W * 0.9); for (const d of [1, -1]) path([0, y + n * 1.5, d * m * 0.5, y + n * 1.5 + m * 0.72, d * m, y + n * 1.35], W) }
    c.beginPath(); c.moveTo(-n * u, (y - n * 0.62) * u); c.quadraticCurveTo(0, (y - n * 1.02) * u, n * u, (y - n * 0.62) * u); c.quadraticCurveTo(n * 0.95 * u, (y + n * 0.25) * u, 0, (y + n * 0.78) * u); c.quadraticCurveTo(-n * 0.95 * u, (y + n * 0.25) * u, -n * u, (y - n * 0.62) * u); c.fillStyle = dog ? '#2c1b1c' : pink; c.fill(); line(W * 0.7); c.stroke()
    if (dog) { oval(-n * 0.3, y - n * 0.42, n * 0.3, n * 0.14); c.fillStyle = 'rgba(255,255,255,.55)'; c.fill() }
    c.restore()
  }
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t
}

/* ------------------------------------------------------------ paint and ink */
const VERT = `attribute vec4 paint, tint; attribute vec3 aux; varying vec4 vPaint, vTint; varying vec3 vAux, vRest, vN, vV; uniform vec3 uHead, uJaw; uniform vec2 uRes; uniform float uLine;
#include <common>
#include <skinning_pars_vertex>
void main() {
  vPaint = paint; vTint = tint; vAux = aux; vRest = position; vec3 objectNormal = normal, transformed = position;
  { vec3 q = position - uHead; float k = aux.x * (1. - smoothstep(uJaw.y - .012, uJaw.y + .004, q.y)) * smoothstep(.0, .035, q.z); transformed.y -= k * uJaw.x; transformed.z -= k * uJaw.x * .25; }
  #include <skinbase_vertex>
  #include <skinnormal_vertex>
  #include <skinning_vertex>
  vec4 wp = modelMatrix * vec4(transformed, 1.); vN = mat3(modelMatrix) * objectNormal; vN /= max(length(vN), 1e-5); vV = cameraPosition - wp.xyz;
  gl_Position = projectionMatrix * viewMatrix * wp;
  if (uLine > 0.) { float d = max(.05, length(vV)), k = tint.a > .4 && tint.a < .6 ? 0. : min(uLine * 2. * d / (projectionMatrix[1][1] * uRes.y), .0011); gl_Position = projectionMatrix * viewMatrix * vec4(wp.xyz + vN * k, 1.); }
}`
const FRAG = `varying vec4 vPaint, vTint; varying vec3 vAux, vRest, vN, vV; uniform vec3 uA, uB, uW, uInk, uSun, uLit, uDim, uHead, uKnit, uKnit2; uniform vec4 uPaw; uniform float uLine, uMood, uWear; uniform sampler2D uFace;
float cut(float v) { float w = max(fwidth(v), .02); return smoothstep(.5 - w, .5 + w, v); }
void main() {
  vec3 N = vN / max(length(vN), 1e-4), Vw = vV / max(length(vV), 1e-4); vec3 c;
  if (uLine > 0.) { c = mix(mix(uA, uB, cut(vPaint.x)), uW, cut(vPaint.y)); c = mix(c, vTint.rgb, step(.4, vTint.a)); c = mix(c * vec3(.34, .22, .17), uInk, .35) * uDim; }
  else {
    c = mix(mix(uA, uB, cut(vPaint.x)), uW, cut(vPaint.y)); c = mix(c, vec3(.86, .4, .36), cut(vPaint.z) * .72);
    if (uWear > .5) { float z = vRest.z * 74., k = step(1.5, mod(floor(z), 3.)); c = mix(c, mix(uKnit, uKnit2, k) * (.9 + .1 * step(.5, fract(vRest.x * 150. + step(.5, fract(z)) * .5))), cut(vPaint.w)); }
    vec3 q = vRest - uHead; float ink = 0.;
    if (vAux.x > .5 && q.z > .012) { vec2 u = q.xy / ${SPAN} + .5; u.y = 1. - u.y; float m = floor(uMood + .5); u = vec2((u.x + mod(m, 4.)) / 4., 1. - (u.y + floor(m / 4.)) / 2.); vec4 f = texture2D(uFace, u); f.rgb /= max(f.a, .001); c = mix(c, f.rgb, f.a * smoothstep(.012, .022, q.z)); }
    if (vAux.y > .5) { float x = abs(abs(vRest.x) - uPaw.x), w = max(fwidth(x), .0003), z = vRest.z - (vRest.z > 0. ? uPaw.y : uPaw.z); ink = (1. - smoothstep(0., w, abs(x - uPaw.w * .33) - .0004)) * step(uPaw.w * .72, z) * step(vRest.y, uPaw.w * 1.5) * (1. - smoothstep(.5, 1.4, length(vV))); }
    c = mix(c, vTint.rgb, step(.4, vTint.a)); c = max(vec3(0.), mix(vec3(dot(c, vec3(.3, .6, .1))), c, 1.22)); // a little stronger than the room, so the eye finds them
    float lit = smoothstep(-.09, .1, dot(N, uSun)) * smoothstep(-.9, -.5, N.y);
    c = mix(c, c * .42 + uInk * .25, ink * .6) * mix(uDim, uLit, lit);
    // the round of them, as a wet brush leaves it: softer below, softer again where the body turns away and where a leg or the tail lies against it
    float fv = max(0., dot(N, Vw)); c *= mix(vec3(.74, .66, .62), vec3(1.), smoothstep(-.75, .85, dot(N, uSun))) * mix(vec3(.8, .73, .69), vec3(1.), smoothstep(.12, .62, fv));
  }
  if (!(dot(c, vec3(1.)) < 1e4)) c = mix(uA, uB, step(.5, vPaint.x)); // a chip that made nonsense of the sum still shows their coat, never a black shape
  gl_FragColor = vec4(c, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`
/** Paint and ink for whatever hangs on these bones: the pets, and the birds. parts carry position, normal, skinIndex, skinWeight, paint, aux and tint. */
export function painted(g, parts, bones, inv, L, more = {}) {
  const all = mergeGeometries(parts), skeleton = new THREE.Skeleton(bones, inv); parts.forEach((p) => p.dispose())
  const ink = C(L.coat).lerp(C(L.second), 0.4).multiplyScalar(0.16).lerp(C('#2a1210'), 0.6), U = { uA: { value: C(L.coat) }, uB: { value: C(L.second) }, uW: { value: C('#f8ecd8') }, uInk: { value: ink }, uSun: { value: V(0.4, 0.8, 0.5).normalize() }, uLit: { value: C('#fff') }, uDim: { value: C('#b7a3ad') }, uHead: { value: V() }, uKnit: { value: C(L.neckC) }, uKnit2: { value: C('#fff1da') }, uWear: { value: L.neck === 'jumper' ? 1 : 0 }, uPaw: { value: new THREE.Vector4() }, uMood: { value: 0 }, uFace: { value: null }, uJaw: { value: V() }, uRes, ...more }
  const mat = (line) => new THREE.ShaderMaterial({ uniforms: { ...U, uLine: { value: line } }, vertexShader: VERT, fragmentShader: FRAG, side: line ? THREE.BackSide : THREE.FrontSide })
  const skins = [mat(0), mat(1)].map((q, i) => { const o = new THREE.SkinnedMesh(all, q); o.name = i ? 'line' : 'skin'; o.boundingBox = new THREE.Box3(V(-0.3, -0.05, -0.4), V(0.3, 0.5, 0.4)); o.boundingSphere = new THREE.Sphere(V(0, 0.18, 0), 0.5); o.userData.moves = true; g.add(o); o.bind(skeleton, new THREE.Matrix4()); return o }); g.userData.air = true
  return { U, free: () => { all.dispose(); skins.forEach((o) => o.material.dispose()); U.uFace.value?.dispose(); skeleton.dispose() } }
}
/** One pet, from its shape and what you chose for it. set(pose) puts its bones where a pose says. */
export async function build(kind, L, rest = async () => {}) {
  const s = structuredClone(KINDS[kind]), S = shapes(s, L), h = detail.k > 0.6 ? 0.0042 : detail.k > 0.3 ? 0.0054 : 0.0066, H = s.head, ears = Math.max(0.05, ...(s.ears[L.ears] ?? [[0, 0]]).slice(0, 2).map((q) => q[1])), g = new THREE.Group()
  const m = await net(S, [-0.115, -0.006, s.hips[2] - s.tailL - 0.09], [0.115, H[1] + ears + 0.045, H[2] + 0.115], h, rest), n = m.P.length / 3, tone = painter(s, L, kind), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), paint = new Float32Array(n * 4), aux = new Float32Array(n * 3), tint = new Float32Array(n * 4), sum = new Float32Array(NAMES.length), chestF = s.chest[2]
  for (let i = 0; i < n; i++) {
    if (i % 40 === 0) await rest(); const x = m.P[i * 3], y = m.P[i * 3 + 1], z = m.P[i * 3 + 2], leg = m.leg[i]; sum.fill(0); let near = 9, part = 'body', k = 0, seg = 0
    for (const p of S.list) { if (p.g && p.g !== leg) continue; const d = reach(p, x, y, z), w = Math.exp(-Math.max(0, d + 0.004) / 0.0055), t = p.A === p.B ? 0 : p.part === 'tail' ? p.t : step(0.12, 0.95, p.t); sum[B[p.A]] += w * (1 - t); sum[B[p.B]] += w * t; if (d < near) { near = d; part = p.part; k = p.t; seg = p } }
    if (part === 'tail') k = clamp((S.base[2] - z) / s.tailL); if (part === 'leg') { const J = leg < 3 ? s.front : s.back; k = clamp((J[0][0] - y) / (J[0][0] - 0.01)) }
    for (let i = 0; i < 6; i++) { sum[B.hips] += sum[B.t0 + i]; sum[B.t0 + i] = 0 }
    if (part === 'tail') { const q = clamp(k, 0, 0.9999) * 6, i0 = Math.floor(q), f = q - i0, on = step(0.05, 0.24, k), T = (j) => B[`t${clamp(j, 0, 5)}`]; for (let b = 0; b < sum.length; b++) sum[b] *= 1 - on; const all = sum.reduce((a, b) => a + b, 0) / (1 - on || 1) || 1; if (on < 1) for (let b = 0; b < sum.length; b++) sum[b] /= all; sum[i0 ? T(i0 - 1) : B.hips] += on * 0.5 * (1 - f) ** 2; sum[T(i0)] += on * (0.5 + f * (1 - f)); sum[T(i0 + 1)] += on * 0.5 * f * f } // one bone melts into the next, so it bends like a rope and not like a chain
    let all = 0; for (let j = 0; j < 4; j++) { let b = 0; for (let q = 1; q < sum.length; q++) if (sum[q] > sum[b]) b = q; si[i * 4 + j] = b; sw[i * 4 + j] = sum[b]; all += sum[b]; sum[b] = 0 } for (let j = 0; j < 4; j++) sw[i * 4 + j] /= all || 1
    const arm = Math.min(...S.list.filter((p) => p.g === 1).map((p) => reach(p, x, y, z))), [a, b] = tone(part, x, y, z, k, leg, z - chestF, arm); let pink = 0; if (part === 'ear' && seg.thin) { const mid = 1 - Math.abs(k - 0.42) / 0.62, flop = seg.b[1] < seg.a[1]; const c = seg.t, ax = lerp(seg.a[0], seg.b[0], c), wide = seg.rm ? (c < 0.5 ? lerp(seg.ra, seg.rm, c * 2) : lerp(seg.rm, seg.rb, c * 2 - 1)) : lerp(seg.ra, seg.rb, c); pink = flop || m.G[i * 3 + 2] < 0.1 ? 0 : clamp(0.5 + (0.6 - Math.abs(x - ax) / wide) * 1.6 + Math.min(0, mid - 0.2) * 2) }
    const wear = L.neck === 'jumper' ? 0.5 + Math.min((z - s.hips[2] * 0.6) * 60, (1 - (part === 'head' ? 1.4 : 0)) * 0.6, part === 'leg' ? (leg < 3 ? (0.52 - k) * 6 : -0.6) : 0.6, part === 'ear' || part === 'tail' ? -1 : 1, (H[1] - s.skull[1] * 0.72 - y) * 60) : 0
    paint.set([a, b, pink, wear], i * 4); aux.set([part === 'head' ? 1 : 0, part === 'leg' && y < s.paw * 2 ? 1 : 0, 0], i * 3); if (wear > 0.4) for (let j = 0; j < 3; j++) m.P[i * 3 + j] += m.G[i * 3 + j] * 0.0042 * step(0.4, 0.6, wear)
  }
  for (let t = ['stripes', 'spots'].includes(L.marks) ? 11 : 0; t < 12; t++) { const sum = new Float32Array(n * 3); for (let i = 0; i < m.ix.length; i += 3) for (let a = 0; a < 3; a++) { const p = m.ix[i + a], q = m.ix[i + ((a + 1) % 3)]; sum[p * 3] += paint[q * 4]; sum[p * 3 + 1] += paint[q * 4 + 1]; sum[p * 3 + 2]++ } for (let i = 0; i < n; i++) if (sum[i * 3 + 2]) for (let a = 0; a < 2; a++) paint[i * 4 + a] = lerp(paint[i * 4 + a], sum[i * 3 + a] / sum[i * 3 + 2], 0.6) } // the edge of a patch is one easy curve
  await rest()
  const geo = new THREE.BufferGeometry(); for (const [k, a, z] of [['position', m.P, 3], ['normal', m.G, 3], ['skinIndex', si, 4], ['skinWeight', sw, 4], ['paint', paint, 4], ['aux', aux, 3], ['tint', tint, 4]]) geo.setAttribute(k, new THREE.BufferAttribute(a, z)); geo.setIndex(m.ix)
  // the bones, all side by side: each is put where it belongs, not hung from the last
  const bones = NAMES.map((name) => Object.assign(new THREE.Bone(), { name })), at = {}, joint = (k, p) => { at[k] = V(...p) }, e0 = (s.ears[L.ears] ?? Object.values(s.ears)[0])[0]
  joint('hips', s.hips); joint('belly', S.mid); joint('chest', s.chest); joint('neck', S.nm); joint('head', H); for (const q of [1, -1]) joint(q > 0 ? 'earL' : 'earR', [q * e0[0], H[1] + e0[1], H[2] + e0[2]]); for (let i = 0; i < 6; i++) joint(`t${i}`, S.tp(i))
  for (let i = 0; i < 4; i++) { const J = i < 2 ? s.front : s.back, q = i % 2 ? -1 : 1, w = i < 2 ? [1, 1, 1] : [0.94, 1.14, 1]; ['u', 'l', 'p'].forEach((k, j) => joint(k + i, [q * s.x * w[j], ...J[j]])) }
  bones.forEach((b, i) => { b.position.copy(at[NAMES[i]]); if (!NAMES[i].startsWith('ear')) g.add(b) }); for (const k of ['earL', 'earR']) { bones[B.head].add(bones[B[k]]); bones[B[k]].position.sub(at.head) }
  const { U, free } = painted(g, [geo, ...dress(L, s, S, at)], bones, NAMES.map((k) => new THREE.Matrix4().makeTranslation(-at[k].x, -at[k].y, -at[k].z)), L, { uHead: { value: at.head }, uPaw: { value: new THREE.Vector4(s.x, s.front[2][1], s.back[2][1] + (s.footB ? s.footB - s.toe : 0), s.paw) }, uFace: { value: drawFace(s, L, kind) }, uJaw: { value: V(0, s.face.ny - 0.006, 0) } })
  g.scale.setScalar(SCALE[L.size])
  const rig = { g, s, U, bones, at, head: bones[B.head], ears: [bones[B.earL], bones[B.earR]], poses: poses(s), free, now: null }; rig.set = (p) => place(rig, p); rig.set(rig.poses.stand)
  /** How far the skin reaches below the ground when it is drawn like this. The poses are written for the bones, and how thick the fur on them is differs from pet to pet. */
  const deep = {}; rig.deep = (k) => (deep[k] ??= (() => { rig.set(rig.poses[k]); g.updateWorldMatrix(true, true); const y = g.getWorldPosition(V()).y, v = V(); let lo = y; g.traverse((m) => { if (m.isSkinnedMesh) for (let i = 0; i < m.geometry.attributes.position.count; i += 5) lo = Math.min(lo, m.getVertexPosition(i, v).applyMatrix4(m.matrixWorld).y) }); return Math.max(0, y - lo - 0.001) })())
  return rig
}
const uRes = { value: new THREE.Vector2(1280, 720) }
export const inkFor = (w, h) => uRes.value.set(w, h)

/** A point on the back, from the crown (0) to the root of the tail (1), which way is out of the skin there, and which way is towards the head. */
export function spine(rig, u, at, out, ahead) {
  const { bones, s } = rig, P = ['head', 'neck', 'chest', 'belly', 'hips'].map((k) => bones[B[k]].position), R = [s.skull[1], s.r[2] * 0.8, s.r[2], s.r[1], s.r[0]], q = clamp(u, 0, 0.9999) * 4, i = Math.floor(q), f = q - i, a = P[Math.max(0, i - 1)], b = P[i], c = P[i + 1], d = P[Math.min(4, i + 2)], cr = (k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * f + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * f * f + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * f ** 3)
  at.set(cr('x'), cr('y'), cr('z')); ahead.copy(b).sub(c).normalize(); out.set(0, 1, 0).addScaledVector(ahead, -ahead.y).normalize(); at.addScaledVector(out, lerp(R[i], R[i + 1], f)); rig.g.updateMatrixWorld(); at.applyMatrix4(rig.g.matrixWorld); out.transformDirection(rig.g.matrixWorld); ahead.transformDirection(rig.g.matrixWorld); return at
}
/** The animal as a dozen soft balls, [x, y, z, r] in the world: what a hand feels for. Ears and tail give way, so they are left out. */
export function balls(rig) {
  const { bones, s } = rig, g = rig.g, k = g.scale.x, L = (rig.balls ??= Array.from({ length: 13 }, () => [0, 0, 0, 0])), P = ['neck', 'chest', 'belly', 'hips'].map((n) => bones[B[n]].position), R = [s.r[2] * 0.82, s.r[2] * 1.02, s.r[1] * 1.03, s.r[0] * 1.02], h = bones[B.head]; let n = 0
  const add = (v, r) => { v.applyMatrix4(g.matrixWorld); const o = L[n++]; o[0] = v.x; o[1] = v.y; o[2] = v.z; o[3] = r * k }
  g.updateMatrixWorld(); add(b0.copy(h.position), Math.max(...s.skull)); for (const q of [1, -1]) add(b0.set(s.cheek[0] * q, s.cheek[1], s.cheek[2]).applyQuaternion(h.quaternion).add(h.position), s.cheek[3]); add(b0.set(...s.muzzle.slice(0, 3)).applyQuaternion(h.quaternion).add(h.position), s.muzzle[3]); add(b0.copy(h.position).lerp(P[0], 0.5), (s.skull[1] + R[0]) / 2)
  for (let i = 0; i < 4; i++) { add(b0.copy(P[i]), R[i]); if (i < 3) add(b0.copy(P[i]).lerp(P[i + 1], 0.5), (R[i] + R[i + 1]) / 2) } L.length = n; return L
}
const b0 = V()
/** From a pose to every bone: the back bends through its middle, elbows go back, knees go forward. */
const q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), m0 = new THREE.Matrix4(), X = V(), Y = V(), Z = V(), a0 = V(), a1 = V(), a2 = V(), a3 = V(), eu = new THREE.Euler()
const face = (d, out) => { Z.copy(d).normalize(); X.set(0, 1, 0).cross(Z); if (X.lengthSq() < 1e-4) X.set(1, 0, 0); X.normalize(); Y.crossVectors(Z, X); return out.setFromRotationMatrix(m0.makeBasis(X, Y, Z)) }
function place(rig, p) {
  const { at, s, bones } = rig, put = (k, pos, q) => { const b = bones[B[k]]; b.position.copy(pos); if (q) b.quaternion.copy(q); return b }, hips = a0.set(p[0], p[1], p[2]).clone(), chest = a1.set(p[3], p[4], p[5]).clone(), mid = hips.clone().lerp(chest, 0.5).add(a2.set(p[6], p[7] - 0.002, p[8])), head = chest.clone().add(a2.set(p[9], p[10], p[11]))
  if (!rig.rest) { rig.rest = {}; rig.rest.hips = face(a2.copy(at.belly).sub(at.hips), new THREE.Quaternion()).clone().invert(); rig.rest.belly = face(a2.copy(at.chest).sub(at.hips), new THREE.Quaternion()).invert(); rig.rest.chest = face(a2.copy(at.chest).sub(at.belly), new THREE.Quaternion()).invert(); rig.rest.neck = a2.copy(at.head).sub(at.chest).normalize().clone(); rig.len = [0, 1, 2, 3].map((i) => [at[`u${i}`].distanceTo(at[`l${i}`]), at[`l${i}`].distanceTo(at[`p${i}`])]); rig.seg = at.t0.distanceTo(at.t1) }
  const bend = (k, from, to) => face(a2.copy(to).sub(from), q0).multiply(rig.rest[k])
  const H = put('hips', hips, bend('hips', hips, mid)); put('belly', mid, bend('belly', hips, chest)); const Ch = put('chest', chest, bend('chest', mid, chest)); put('neck', a3.copy(chest).lerp(head, 0.5), q0.setFromUnitVectors(rig.rest.neck, a2.copy(head).sub(chest).normalize())); put('head', head, q0.setFromEuler(eu.set(p[12], p[13], p[14], 'YXZ')))
  const o = a3.copy(at.t0).sub(at.hips).applyQuaternion(H.quaternion).add(hips); let pt = p[27], yw = p[29]; const wv = rig.wave; for (let i = 0; i < 6; i++) { const sw = wv ? Math.sin(wv.t - i * 0.8) * wv.a * (0.4 + i * 0.25) : 0, c = Math.cos(pt); a2.set(Math.sin(yw + sw) * c, Math.sin(pt), -Math.cos(yw + sw) * c); put(`t${i}`, o, q0.setFromEuler(eu.set(pt, -yw - sw, 0, 'YXZ'))); o.addScaledVector(a2, rig.seg); o.y = Math.max(o.y, s.tailR[1] * 0.9); pt += p[28] * 0.66; yw += p[30] * 0.66 }
  for (let i = 0; i < 4; i++) {
    const [l1, l2] = rig.len[i], up = i < 2 ? Ch : H, base = i < 2 ? at.chest : at.hips, S = V().copy(at[`u${i}`]).sub(base).applyQuaternion(up.quaternion).add(up.position), P = V(p[15 + i * 3], p[16 + i * 3], p[17 + i * 3]), d = V().copy(P).sub(S), D = clamp(d.length(), Math.abs(l1 - l2) + 0.002, l1 + l2 - 0.0005); d.normalize()
    const c = (l1 * l1 + D * D - l2 * l2) / (2 * D), hgt = Math.sqrt(Math.max(0, l1 * l1 - c * c)), side = V(0, 0, i < 2 ? -1 : 1).addScaledVector(up.quaternion ? a1.set(0, 1, 0).applyQuaternion(up.quaternion) : a1, 0.15); side.addScaledVector(d, -side.dot(d)).normalize(); const K = V().copy(S).addScaledVector(d, c).addScaledVector(side, hgt)
    put(`u${i}`, S, q0.setFromUnitVectors(a1.copy(at[`l${i}`]).sub(at[`u${i}`]).normalize(), a2.copy(K).sub(S).normalize())); put(`l${i}`, K, q1.setFromUnitVectors(a1.copy(at[`p${i}`]).sub(at[`l${i}`]).normalize(), a2.copy(P).sub(K).normalize())); const lift = clamp((P.y - s.paw * 1.6) / 0.06); put(`p${i}`, P, q0.identity().slerp(q1, lift * 0.8))
  }
}

/* ------------------------------------------------------------ to wear */
/** What they have on, in the same flat paint. Each piece hangs on one bone. */
export function dress(L, s, S, at) {
  const out = [], ink = '#4a2f28', add = (geo, col, bone, { p = [0, 0, 0], r = [0, 0, 0], k = 1, flat = 1 } = {}) => {
    const g = geo.index ? geo : geo, n = g.attributes.position.count, M = new THREE.Matrix4().compose(V(...p).add(at[bone]), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), V(k, k, k)), c = C(col), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), t = new Float32Array(n * 4); g.applyMatrix4(M); g.deleteAttribute('uv')
    for (let i = 0; i < n; i++) { si[i * 4] = B[bone]; sw[i * 4] = 1; t.set([c.r, c.g, c.b, flat], i * 4) } g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); g.setAttribute('paint', new THREE.BufferAttribute(new Float32Array(n * 4), 4)); g.setAttribute('aux', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('tint', new THREE.BufferAttribute(t, 4)); out.push(g)
  }, ball = (r, x = 1, y = 1, z = 1) => new THREE.SphereGeometry(r, 20, 14).scale(x, y, z), up = V().copy(at.head).sub(at.chest), tilt = Math.atan2(up.z, up.y), R = s.r[2] * 0.86 + S.puff * 0.9 + 0.003, ring = (r, t, col, o = 0) => add(new THREE.TorusGeometry(r, t, 12, 40).rotateX(PI / 2), col, 'neck', { p: [0, o, 0], r: [tilt * 0.8, 0, 0] }), front = [0, -Math.sin(tilt * 0.8) * R - 0.002, Math.cos(tilt * 0.8) * R + 0.002]
  const F = s.face, white = '#fff1da'
  if (s.whisk) for (const q of [1, -1]) for (let i = 0; i < 2; i++) add(new THREE.CylinderGeometry(0.0001, 0.0003, 0.03, 5).translate(0, 0.015, 0), ink, 'head', { p: [q * 0.0145, F.ny - 0.004 - i * 0.0036, s.muzzle[2] + 0.0075], r: [0.25, 0, q * (-1.32 - i * 0.2)], flat: 0.5 })
  const ribbon = (bone, p, r, col, k) => { const M = new THREE.Euler(...r), at2 = (x, y, z) => V(x * k, y * k, z * k).applyEuler(M).add(V(...p)).toArray(); for (const q of [1, -1]) { add(ball(0.0165, 1, 0.76, 0.46), col, bone, { p: at2(q * 0.0165, 0.001, 0), r: [r[0], r[1], r[2] + q * 0.3], k }); add(ball(0.0088, 0.62, 1.5, 0.32), col, bone, { p: at2(q * 0.0085, -0.0155, 0), r: [r[0], r[1], r[2] + q * 0.42], k }) } add(ball(0.0072), C(col).multiplyScalar(0.8), bone, { p: at2(0, 0, 0.004), k }) }
  if (L.neck === 'collar') { ring(R, 0.0036, L.neckC); add(new THREE.CylinderGeometry(0.0062, 0.0062, 0.0025, 22).rotateX(PI / 2), '#f6c344', 'neck', { p: [0, front[1] - 0.008, front[2] + 0.004] }) }
  if (L.neck === 'bow') { ring(R, 0.004, L.neckC); ribbon('neck', [0, front[1] - 0.001, front[2] + 0.007], [-0.1, 0, 0], L.neckC, 1.15) }
  if (L.neck === 'scarf') { ring(R * 0.99, 0.0115, L.neckC); for (let i = 0; i < 6; i++) add(ball(0.0125, 1, 0.66, 0.44), i === 4 ? white : L.neckC, 'neck', { p: [R * 0.5, front[1] - 0.006 - i * 0.0092, front[2] * 0.93 + 0.004], r: [0.1, 0.4, 0] }) }
  if (L.neck === 'jumper') ring(R * 0.97, 0.0085, white, 0.001)
  const [rx, ry, rz] = s.skull.map((v) => v + S.puff * 0.55), side = [rx * 0.6, ry * 0.86, rz * 0.45]
  if (L.head === 'bow') ribbon('head', side, [-0.3, 0.35, -0.5], L.headC, 1.35)
  if (L.head === 'daisy') { const M = new THREE.Euler(0.05, 0.4, -0.3); for (let i = 0; i < 9; i++) { const a = (i / 9) * PI * 2, o = V(Math.cos(a) * 0.0135, Math.sin(a) * 0.0135, 0).applyEuler(M); add(ball(0.0098, 1.25, 0.62, 0.3).applyMatrix4(new THREE.Matrix4().makeRotationZ(a)), L.headC, 'head', { p: [side[0] + o.x, side[1] + 0.002 + o.y, side[2] + 0.01 + o.z], r: [0.05, 0.4, -0.3] }) } add(ball(0.0082, 1, 1, 0.7), '#f2b02e', 'head', { p: [side[0] + 0.002, side[1] + 0.002, side[2] + 0.014], r: [0.05, 0.4, -0.3] }) }
  if (L.head === 'glasses') { const zf = Math.sqrt(Math.max(0, 1 - (F.ex / rx) ** 2)) * rz + 0.009, gr = F.ry * 1.45; for (const q of [1, -1]) { add(new THREE.TorusGeometry(gr, 0.0014, 8, 34), L.headC, 'head', { p: [q * F.ex, F.ey, zf], r: [0, q * 0.22, 0] }); add(new THREE.CylinderGeometry(0.0012, 0.0012, 0.05, 8).rotateX(PI / 2), L.headC, 'head', { p: [q * (F.ex + gr + 0.003), F.ey + 0.002, zf - 0.028], r: [0, q * 0.16, 0] }) } add(new THREE.TorusGeometry(Math.max(0.003, F.ex - gr), 0.0013, 8, 14, PI), L.headC, 'head', { p: [0, F.ey, zf + 0.003] }) }
  if (L.head === 'hat') { const r = rx + 0.004; add(new THREE.SphereGeometry(r, 36, 14, 0, PI * 2, 0, PI / 2).scale(1, 0.95, 0.95), L.headC, 'head', { p: [0, ry * 0.42, -0.004], r: [-0.16, 0, 0] }); add(new THREE.TorusGeometry(r, 0.0078, 12, 40).rotateX(PI / 2).scale(1, 1.25, 0.95), white, 'head', { p: [0, ry * 0.42, -0.004], r: [-0.16, 0, 0] }); add(ball(0.0175), white, 'head', { p: [0, ry * 0.42 + r * 0.95 + 0.008, -0.004 - r * 0.16] }) }
  return out
}
