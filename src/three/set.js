// Furniture that never moves, each piece drawn against the wall it was made for. Units are metres.
import * as THREE from 'three'
import { V, rng, box, cyl, lathe, tube, sheet, pillow, fbm, noise, leaf, xf, Kit, knob } from './geo'
import { WINDOWS, SWAP, OUT, LOFT } from './plan'
import { drawer, tray } from './fittings'

const OAK = '@wood', OAKD = '@wood*0.74', WALNUT = '@wood*0.55', DARK = '#45372c'
const CREAM = '#ddd3c0', LINEN = '#e6dcc9', WOOL = '#8d8894', ROSE = '#b98f80'

/* ---------------------------------------------------------------- bed */
const BED = { x0: 0.78, x1: 2.86, z0: 0.06, z1: 1.36, top: 0.56 }
const wrinkle = (x, z, k = 1) => {
  // long soft creases that wander across the bed, over a slow swell of feathers
  const w = fbm(x * 0.9, z * 0.9, 4, 2) * 1.6
  const a = 1 - Math.abs(fbm(x * 1.5 + w, z * 3.4 - x * 1.1 + w, 2.2, 3)) * 2.6
  const b = 1 - Math.abs(fbm(x * 4.6 - z * 2 + w, z * 5.2 + w, 9.1, 2)) * 2.8
  return (Math.max(-0.6, a) * 0.019 + Math.max(-0.5, b) * 0.006) * k + fbm(x * 1.1, z * 1.3, 7, 2) * 0.05
}
const SHIFT = -0.65 // the bed is modelled out in the room, then pushed back until the headboard meets the wall
const IN = SHIFT - 0.4 // the same, in the room's own metres: the bed end is drawn that much further west (ZONE.bed)
export const bed = (K) => K.at({ p: [SHIFT, 0, 0] }, () => bedParts(K))
export const bedFrame = (K, style) => K.at({ p: [SHIFT, 0, 0] }, () => frameParts(K, style))

function bedParts(K) {
  const { x0, x1, z0, z1, top } = BED
  const mid = (z0 + z1) / 2, d = z1 - z0
  K.add(box(x1 - x0 + 0.04, 0.34, d, { r: 0.13, seg: 6 }), 'linen', '#cdb593', { p: [(x0 + x1) / 2, 0.19, mid] }) // a thick soft under-mattress down to the boards: no legs, no hard rails
  // mattress and the fitted sheet
  K.add(box(x1 - x0, 0.22, d - 0.02, { r: 0.05, seg: 4 }), 'linen', LINEN, { p: [(x0 + x1) / 2, top - 0.11 + 0.01, mid] })

}

/** What you sleep under: the duvet, the throw and the book you left on it. k: 0 spread over the bed, 1 thrown back to the foot. */
const FAR = 0.22 /* rolled tight at the very foot, clear of your feet */, folds = (x) => { const far = BED.x1 - x; return { x: BED.x1 - far * FAR, y: Math.min(1, Math.max(0, far * 5)) * (0.03 + 0.05 * Math.abs(Math.sin(far * 13))) } }
/** How far something lying on it is carried along, in the room's own metres. */
export const carried = (x, k0, k1) => { const l = x - IN, x0 = k0 ? BED.x1 - (BED.x1 - l) / FAR : l; return x0 < 1.42 || x0 > BED.x1 ? null : [(folds(x0).x - x0) * (k1 - k0), 0.07 * (k1 - k0)] }
/** How high you lie under it, here: hips, then two legs, then toes. */
const you = (x, z) => { const s = (a, b, q) => { const t = Math.min(1, Math.max(0, (q - a) / (b - a))); return t * t * (3 - 2 * t) }, d = Math.abs(z - 0.74), hips = 0.09 * (1 - s(1.5, 2.1, x)), legs = (0.055 + 0.03 * Math.exp(-(((x - 2.02) / 0.2) ** 2))) * s(1.4, 1.8, x) * (1 - s(2.5, 2.72, x)), feet = 0.035 * Math.exp(-(((x - 2.48) / 0.07) ** 2)); return Math.max(hips * (1 - s(0.1, 0.36, d)), (legs + feet) * (1 - s(0.05, 0.27, Math.abs(d - 0.09)))) }
export function covers(M) {
  const { x1, z0, z1, top } = BED, d = z1 - z0, K = new Kit(M)
  // duvet: one sheet that lies on the bed, rolls over the edge and hangs in folds
  const dx0 = 1.42, dx1 = x1 + 0.0
  const drape = (dx, lift, seed, hang, over = 0) => (u, v) => {
    const x = dx[0] + (dx[1] - dx[0]) * u
    const flat = d - 0.03, total = flat + hang * (1 + 0.05 * fbm(u * 5, seed, 0, 2))
    const t = v * total
    const roll = 0.06
    let z, y
    if (t < flat) {
      z = z0 + 0.015 + t
      const e = Math.min(1, (flat - t) / 0.16)
      y = top + lift + (wrinkle(x + seed, z) + 0.026 * Math.sqrt(Math.abs(Math.sin(x * 12) * Math.sin(z * 12)))) * e - (1 - e) * (1 - e) * 0.018 // quilted: soft puffs between the stitching
    } else {
      const s = t - flat
      const a = Math.min(1, s / (roll * 1.57))
      z = z1 - 0.015 + Math.sin(a * 1.57) * roll + over
      y = top + lift - 0.018 - (1 - Math.cos(a * 1.57)) * roll - Math.max(0, s - roll * 1.57)
      const h = Math.min(1, s / 0.33)
      const fold = Math.sin(x * 13 + fbm(x * 1.7, seed, 1, 2) * 7) * 0.5 + 0.5
      z += (fold * 0.045 + fbm(x * 5, h * 2, seed, 3) * 0.028) * Math.pow(h, 0.8)
    }
    return V(x + fbm(t * 2, x * 3, 4, 2) * 0.012, y, z)
  }
  K.add(sheet(170, 130, drape([dx0, dx1], 0.055, 0, 0.33), { lu: 1.45, lv: 1.7 }), 'linen', '@bedding')
  K.add(sheet(170, 90, (u, v) => drape([dx0, dx1], 0.02, 0, 0.3)(u, v).add(V(0, 0, -0.004)), { lu: 1.45, lv: 1.7 }), 'linen', '@bedding')
  // turned-back top edge
  K.add(sheet(26, 120, (u, v) => {
    const f = drape([dx0 - 0.015, dx0 + 0.27], 0.068, 0, 0.31, 0.012)(u, v)
    const roll = Math.pow(Math.max(0, 1 - u * 5), 2)
    f.y -= roll * 0.03 * (f.y > top ? 1 : 0)
    if (f.y > top) f.y += Math.sin(Math.min(1, u * 1.1) * Math.PI) * 0.008
    return f
  }, { lu: 0.29, lv: 1.7 }), 'linen', LINEN)
  // knitted throw across the foot, one side slipping lower
  K.add(sheet(60, 130, (u, v) => {
    const f = drape([2.3, 2.76], 0.071, 0, 0.42 - u * 0.09, 0.017)(u, v)
    f.x += Math.sin(v * 5) * 0.02 - v * v * 0.05
    return f
  }, { lu: 0.5, lv: 1.75 }), 'knit', '@throw')
  const r = rng(9)
  for (let i = 0; i < 26; i++) {
    const u = i / 25, f = drape([2.3, 2.76], 0.071, 0, 0.42 - u * 0.09, 0.017)(u, 1)
    const x = f.x + Math.sin(5) * 0.02 - 0.05
    K.add(tube([[x, f.y + 0.006, f.z], [x + r(-0.006, 0.006), f.y - 0.03, f.z + r(-0.004, 0.006)], [x + r(-0.012, 0.012), f.y - 0.065, f.z + r(-0.006, 0.01)]], 0.0028, { seg: 6, rs: 5 }), 'knit', '@throw')
  }
  const g = K.build(), all = []; g.userData.under = 0; g.position.x = IN
  g.traverse((m) => { if (!m.isMesh) return
    m.userData.whole = true
    const p = m.geometry.attributes.position, n = m.geometry.attributes.normal, a = { p: p.array.slice(), n: n.array.slice() }, b = m.geometry.clone(), q = b.attributes.position
    for (let i = 0; i < q.count; i++) { const f = folds(q.getX(i)), on = q.getY(i) > top - 0.03; q.setXYZ(i, f.x, q.getY(i) + (on ? f.y : 0), q.getZ(i) + (on ? 0 : f.y * 0.4)) }
    b.computeVertexNormals(); all.push({ p0: m.geometry, p, n, a, b: { p: q.array, n: b.attributes.normal.array } }) })
  const set = (k) => {
    const changed = k !== set.last || g.userData.under !== set.under; set.last = k; set.under = g.userData.under
    for (const { p, n, a, b, p0 } of all) {
      for (let i = 0; i < p.array.length; i++) p.array[i] = a.p[i] + (b.p[i] - a.p[i]) * k // always from the start again, or the bed climbs every frame
      if (changed) for (let i = 0; i < n.array.length; i++) n.array[i] = a.n[i] + (b.n[i] - a.n[i]) * k
      const up = Math.sin(k * Math.PI) * 0.07, lump = g.userData.under * (1 - k)
      if (lump > 0.001) { for (let i = 0; i < p.array.length; i += 3) if (a.p[i + 1] > top - 0.02) p.array[i + 1] += lump * you(a.p[i], a.p[i + 2]); if (changed) p0.computeVertexNormals() }
      if (up > 0.001) for (let i = 0; i < p.array.length; i += 3) if (p.array[i + 1] > top - 0.02) p.array[i + 1] += up * Math.min(1, (x1 - a.p[i]) * 1.2)
      p.needsUpdate = true; n.needsUpdate = changed
    }
    g.userData.ride?.(k)
  }
  return { g, set, sec: 0.95, on: 'rustle', off: 'rustle', k: 0 }
}
/** Three pillows, each its own thing, so you can have them the way you like. */
export function pillows(M) {
  const t = BED.top, one = (id, name, w, h, o, c, p, r) => {
    const K = new Kit(M)
    K.add(pillow(w, h, o.t, o), 'linen', c)
    const g = K.build()
    g.position.set(p[0] + IN, p[1], p[2])
    g.rotation.set(...r)
    g.userData.loose = { id, name, up: 'rustle', down: 'soft', soft: true, level: true }
    return g
  }
  return [one('pillow-1', 'pillow', 0.42, 0.6, { t: 0.17, seed: 2 }, LINEN, [0.955, t + 0.2, 0.4], [0, 0, -1.12]), one('pillow-2', 'other pillow', 0.42, 0.6, { t: 0.17, seed: 5 }, LINEN, [0.955, t + 0.2, 1.02], [0, 0, -1.12]), one('pillow-3', 'small cushion', 0.34, 0.34, { t: 0.13, seed: 8, wrinkle: 0.012 }, '#8fae9a', [1.13, t + 0.165, 0.71], [0, 0, -1.0])]
}
/** The mattress, for standing and jumping on: [x0, z0, x1, z1] and how high. */
export const MATTRESS = { box: [BED.x0 + IN, BED.z0, BED.x1 + IN, BED.z1], y: BED.top + LOFT.top }

/** The part of the bed you can swap: headboard and foot. */
function frameParts(K, style = 'spindle') {
  const { x0, x1, z0, z1 } = BED, mid = (z0 + z1) / 2, d = z1 - z0, B = '@bed'
  if (style === 'spindle') { // the soft nest: fat padded rolls at your head and along the wall, and nothing to knock a knee on
    const roll = (len, r, col, p, rot) => K.add(new THREE.CapsuleGeometry(r, len, 8, 24), 'knit', col, { p, r: rot })
    roll(d - 0.22, 0.15, '#c7896a', [x0 - 0.02, 0.6, mid], [Math.PI / 2, 0, 0])
    roll(x1 - x0 - 0.3, 0.1, '#9fae8d', [(x0 + x1) / 2 - 0.08, 0.58, z0 + 0.05], [0, 0, Math.PI / 2])
    for (const [i, z] of [z0 + 0.3, mid, z1 - 0.3].entries()) K.add(pillow(0.4, 0.4, 0.15, { seed: 61 + i, wrinkle: 0.014 }), 'linen', ['#e9d9bd', '#d9b08c', '#b9c4a6'][i], { p: [x0 + 0.03, 0.85, z], r: [0, 0, -1.3] })
    return
  }
  for (const z of [z0 + 0.03, z1 - 0.03]) K.add(box(0.06, 0.52, 0.06, { r: 0.01 }), 'wood', B, { p: [x1 + 0.05, 0.26, z] })
  K.add(box(0.036, 0.16, d - 0.1, { r: 0.01 }), 'wood', B, { p: [x1 + 0.05, 0.38, mid] })
  if (style === 'padded') {
    // buttoned headboard in the sofa's cloth
    const f = (s) => sheet(60, 40, (u, v) => {
      const e = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u * 2 - 1), 10)) * Math.max(0, 1 - Math.pow(Math.abs(v * 2 - 1), 10)), 0.5)
      let q = 0.05 * e
      for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) q -= 0.028 * Math.exp(-(((u - (i + 0.5) / 5) * d) ** 2 + ((v - (j + 0.5) / 3) * 0.72) ** 2) / 0.0016)
      return V(x0 - 0.05 + s * (0.02 + q), 0.46 + v * 0.72, s > 0 ? z1 - u * d : z0 + u * d)
    }, { lu: d, lv: 0.72 })
    K.add(f(1), 'linen', '@sofa'); K.add(f(-1), 'linen', '@sofa')
    for (const z of [z0 + 0.1, z1 - 0.1]) K.add(box(0.05, 0.5, 0.05, { r: 0.006 }), 'wood', B, { p: [x0 - 0.05, 0.25, z] })
    return
  }
  for (const z of [z0 + 0.03, z1 - 0.03]) {
    K.add(box(0.07, 1.12, 0.07, { r: 0.01 }), 'wood', B, { p: [x0 - 0.05, 0.56, z] })
    K.add(lathe([[0, 0], [0.03, 0.004], [0.022, 0.018], [0.036, 0.045], [0.026, 0.075], [0, 0.085]], { smooth: 24, seg: 20 }), 'wood', B, { p: [x0 - 0.05, 1.12, z] })
  }
  K.add(box(0.036, 0.1, d - 0.1, { r: 0.012 }), 'wood', B, { p: [x0 - 0.05, 1.05, mid] })
  K.add(box(0.036, 0.1, d - 0.1, { r: 0.008 }), 'wood', B, { p: [x0 - 0.05, 0.6, mid] })
  if (style === 'panel') for (let i = 0; i < 3; i++) K.add(box(0.02, 0.4, (d - 0.14) / 3 - 0.012, { r: 0.004, grain: 'y' }), 'wood', '@bed*0.94', { p: [x0 - 0.05, 0.82, z0 + 0.07 + ((i + 0.5) * (d - 0.14)) / 3] })
  else for (let i = 0; i < 9; i++) K.add(cyl(0.011, 0.011, 0.4, 12), 'wood', B, { p: [x0 - 0.05, 0.82, z0 + 0.15 + (i * (d - 0.3)) / 8] })
}

const STAND = [0.42, 1.72]
export function bedside(K) {
  K.at({ p: [STAND[0], 0, STAND[1]], r: [0, Math.PI / 2, 0] }, () => { // its back to the wall behind the bed, like the bed
    K.add(box(0.46, 0.026, 0.42, { r: 0.007 }), 'wood', OAK, { p: [0, 0.6, 0] })
    for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) K.add(cyl(0.017, 0.011, 0.6, 14), 'wood', OAK, { p: [a * 0.19, 0.3, b * 0.17], r: [b * 0.03, 0, -a * 0.03] })
    for (const s of [-1, 1]) K.add(box(0.014, 0.14, 0.37, { r: 0.002 }), 'wood', OAK, { p: [s * 0.198, 0.52, 0] }); K.add(box(0.41, 0.14, 0.014, { r: 0.002 }), 'wood', OAK, { p: [0, 0.52, -0.178] }); K.add(box(0.41, 0.01, 0.37, { r: 0.002 }), 'wood', OAK, { p: [0, 0.455, 0] })
    K.add(box(0.38, 0.016, 0.33, { r: 0.004 }), 'wood', OAK, { p: [0, 0.2, 0] })
  })
}
export function bedsideDrawer(M) {
  const g = new THREE.Group(); g.position.set(STAND[0] - 0.4, LOFT.top, STAND[1]); g.rotation.y = Math.PI / 2
  const d = drawer(M, [0, 0.522, 0.188], 0.2, (K) => { K.add(box(0.37, 0.115, 0.016, { r: 0.004 }), 'wood', '@wood*1.08'); tray(K, 0.36, 0.09, 0.33); K.add(knob(), 'brass', '#a98652', { p: [0, 0, 0.008], r: [Math.PI / 2, 0, 0] }) })
  g.add(d.g); return { ...d, g, travel: [0.2, 0, 0] }
}

/* ---------------------------------------------------------------- books */
export function book(K, p, { w, h, t, c, flat, ry = 0, rz = 0, band }) {
  // upright: spine faces +z. w = depth, h = height, t = thickness
  K.at({ p, r: flat ? [Math.PI / 2, 0, Math.PI / 2 + ry] : [0, ry, rz] }, () => {
    const cy = flat ? 0 : h / 2, cx = flat ? 0 : t / 2, cz = flat ? -t / 2 : -w / 2
    const place = flat ? { p: [0, 0, -t / 2], r: [0, Math.PI / 2, 0] } : { p: [cx, cy, cz] }
    K.at(place, () => {
      const b = 0.0022
      K.add(box(b, h, w - t * 0.2, { r: 0.0008, seg: 1 }), 'linen', c, { p: [-t / 2 + b / 2, 0, -t * 0.1] })
      K.add(box(b, h, w - t * 0.2, { r: 0.0008, seg: 1 }), 'linen', c, { p: [t / 2 - b / 2, 0, -t * 0.1] })
      const sp = new THREE.CylinderGeometry(t / 2, t / 2, h, 10, 1, true, -Math.PI / 2, Math.PI)
      const u = sp.attributes.uv
      for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * t * 1.5, u.getY(i) * h)
      K.add(sp, 'linen', c, { p: [0, 0, w / 2 - t * 0.2], s: [1, 1, 0.42] })
      if (band) for (const yy of band) {
        const f = new THREE.CylinderGeometry(t / 2 + 0.0004, t / 2 + 0.0004, 0.0035, 10, 1, true, -Math.PI / 2, Math.PI)
        K.add(f, 'brass', '#c2a05c', { p: [0, yy * h, w / 2 - t * 0.2], s: [1, 1, 0.42] })
      }
      K.add(box(t - b * 2, h - 0.008, w - t * 0.35, { r: 0, grain: 'y' }), 'paper', '#dccfb4', { p: [0, 0, -t * 0.06 - 0.002] })
    })
  })
}
const CLOTH = ['#5d6b5a', '#7a4b40', '#3e4652', '#8a7a5e', '#54414a', '#9b8468', '#2f3a38', '#6d5a46', '#a08d7a', '#4d5a68', '#7d3f36', '#c0b096']

/* ---------------------------------------------------------------- window */
export function windowSet(K) {
  const { x0, x1, y0, y1 } = WINDOWS.living
  const w = x1 - x0, cx = (x0 + x1) / 2, z = -0.15, P = '#d6ccb8'
  const f = 0.05
  for (const x of [x0 + f / 2, x1 - f / 2]) K.add(box(f, y1 - y0, 0.06, { r: 0.006 }), 'painted', P, { p: [x, (y0 + y1) / 2, z] })
  for (const y of [y0 + f / 2, y1 - f / 2]) K.add(box(w, f, 0.06, { r: 0.006 }), 'painted', P, { p: [cx, y, z] })
  // top lights: three small panes over one broad one
  const ty = y1 - 0.36
  K.add(box(w, 0.045, 0.055, { r: 0.006 }), 'painted', P, { p: [cx, ty, z] })
  for (const k of [-1, 1]) K.add(box(0.026, 0.33, 0.04, { r: 0.005 }), 'painted', P, { p: [cx + (k * w) / 6, y1 - 0.19, z] })
  // architrave and an oak sill, water-marked by years of plants
  for (const x of [x0 - 0.045, x1 + 0.045]) K.add(box(0.09, y1 - y0 + 0.05, 0.026, { r: 0.007 }), 'painted', P, { p: [x, (y0 + y1) / 2 + 0.02, 0.013] })
  K.add(box(w + 0.2, 0.1, 0.03, { r: 0.007 }), 'painted', P, { p: [cx, y1 + 0.05, 0.015] })
  K.add(box(w + 0.24, 0.034, 0.34, { r: 0.01 }), 'wood', OAK, { p: [cx, y0 - 0.017, 0.0] })
  K.add(box(0.012, 0.09, 0.02, { r: 0.004 }), 'brass', '#8f7448', { p: [cx, ty - 0.02, z + 0.04] })

}
/** The window seat, drawn under the garden window and stood against the far wall (living.js): panelled in front, an arm at each end to lean on. */
export function windowSeat(K) {
  const { x0, x1 } = WINDOWS.living, cx = (x0 + x1) / 2, P = '#d6ccb8'
  K.at({ p: [0, 0, OUT] }, () => {
  const bw = 1.56, bz = 0.3
  K.add(box(bw, 0.03, 0.5, { r: 0.008 }), 'wood', OAK, { p: [cx, 0.42, bz] })
  K.add(box(bw, 0.03, 0.06, { r: 0.004 }), 'wood', OAK, { p: [cx, 0.42, 0.028] }); K.add(box(bw, 0.34, 0.012, { r: 0 }), 'painted', P, { p: [cx, 0.235, 0.046] }); K.add(box(bw, 0.012, 0.47, { r: 0 }), 'painted', '#b8ae9c', { p: [cx, 0.071, 0.285] }) // its back and floor
  for (const y of [0.0725, 0.3975]) K.add(box(bw, 0.015, 0.03, { r: 0.002 }), 'painted', P, { p: [cx, y, 0.515] }) // the frame round the drawers (living.js makes them)
  for (const x of [-0.755, -0.25, 0.25, 0.755]) K.add(box(Math.abs(x) > 0.5 ? 0.05 : 0.03, 0.31, 0.03, { r: 0.002 }), 'painted', P, { p: [cx + x, 0.235, 0.515] })
  K.add(box(bw - 0.06, 0.065, 0.03, { r: 0.003 }), 'painted', '#b8ae9c', { p: [cx, 0.0325, 0.49] })
  for (const s of [-1, 1]) { K.add(box(0.045, 0.74, 0.54, { r: 0.012 }), 'painted', P, { p: [cx + s * (bw / 2 + 0.02), 0.37, 0.28] }); K.add(box(0.07, 0.026, 0.56, { r: 0.01 }), 'wood', OAK, { p: [cx + s * (bw / 2 + 0.02), 0.752, 0.285] }) }
  // seat pad with piping and buttons pulled in
  const pad = sheet(110, 44, (u, v) => {
    const x = (u - 0.5) * 1.5, zz = (v - 0.5) * 0.47
    const e = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u * 2 - 1), 14)) * Math.max(0, 1 - Math.pow(Math.abs(v * 2 - 1), 7)), 0.5)
    let y = 0.075 * e + fbm(x * 4, zz * 5, 3, 3) * 0.007 * e
    for (const bx of [-0.5, 0, 0.5]) y -= 0.028 * Math.exp(-((x - bx) ** 2 + zz ** 2) / 0.0035)
    return V(x, y, zz)
  }, { lu: 1.5, lv: 0.47 })
  K.add(pad, 'linen', '#8b8068', { p: [cx, 0.436, bz + 0.0] })
  for (const bx of [-0.5, 0, 0.5]) K.add(new THREE.SphereGeometry(0.011, 14, 8), 'linen', '#6d6450', { p: [cx + bx, 0.481, bz], s: [1, 0.5, 1] })
  // a cushion and two books left on the seat
  book(K, [cx - 0.52, 0.51, 0.3], { w: 0.15, h: 0.22, t: 0.032, c: '#3e4652', flat: true, ry: 0.35 })
  book(K, [cx - 0.5, 0.542, 0.3], { w: 0.135, h: 0.2, t: 0.024, c: '#a08d7a', flat: true, ry: 0.1 })
  // yarn basket, on the floor at the end of the bench
  K.at({ p: [1.36, 0, -0.31] }, () => {
  basket(K, [cx - 0.38, 0, 0.62], 0.17, 0.2)
  const yr = rng(3)
  for (const [x, y, zz, c, rr] of [[-0.43, 0.2, 0.6, '#75846f', 0.075], [-0.31, 0.205, 0.65, '#b98f80', 0.068], [-0.38, 0.26, 0.55, '#d3c5ab', 0.06]]) {
    K.add(new THREE.SphereGeometry(rr * 0.95, 20, 14), 'knit', c, { p: [cx + x, y, zz] })
    for (let i = 0; i < 22; i++) K.add(new THREE.TorusGeometry(rr * yr(0.94, 1.0), 0.0032, 5, 34), 'knit', c, { p: [cx + x, y, zz], r: [yr(3), yr(3), yr(3)] })
  }
  for (const s of [-1, 1]) K.add(cyl(0.003, 0.003, 0.3, 8), 'wood', OAK, { p: [cx - 0.36 + s * 0.02, 0.33, 0.6], r: [0.3 * s, 0, 0.4 + s * 0.2] })
  })
  })
}
export function basket(K, p, r, h) {
  K.add(lathe([[0, 0.004], [r * 0.8, 0.004], [r * 0.84, 0.02], [r, h * 0.6], [r * 0.98, h], [r * 0.93, h], [r * 0.95, h * 0.6], [r * 0.78, 0.03], [0, 0.03]], { seg: 40, wobble: 0.03 }), 'wicker', '#fff', { p })
  K.add(new THREE.TorusGeometry(r * 0.965, 0.0095, 8, 48), 'wicker', '#e8d8c0', { p: [p[0], p[1] + h, p[2]], r: [Math.PI / 2, 0, 0] })
}
export function mug(K, p, c, ry = 0, liquid) {
  K.at({ p, r: [0, ry, 0] }, () => {
    K.add(lathe([[0, 0.002], [0.029, 0.002], [0.032, 0.0], [0.036, 0.006], [0.04, 0.03], [0.0405, 0.088], [0.0395, 0.0915], [0.0375, 0.09], [0.037, 0.03], [0.031, 0.009], [0, 0.008]], { seg: 44, wobble: 0.012 }), 'ceramic', c)
    K.add(tube([[0.038, 0.074, 0], [0.058, 0.077, 0], [0.069, 0.058, 0], [0.062, 0.034, 0], [0.038, 0.022, 0]], 0.0056, { seg: 26, rs: 10, taper: (t) => 1.25 - Math.sin(t * Math.PI) * 0.35 }), 'ceramic', c, { s: [1, 1, 1.25] })
    if (liquid) K.add(new THREE.CircleGeometry(0.0368, 36), 'liquid', liquid, { p: [0, 0.074, 0], r: [-Math.PI / 2, 0, 0] })
  })
}

/* ---------------------------------------------------------------- desk */
const BOARD = 6.64
const SHELF_AT = 6.5 + SWAP // over the sideboard
export const DESK = { x0: 5.0, x1: 6.56, z0: 0.05, z1: 0.75, y: 0.75 }
export function desk(K) {
  const { x0, x1, z0, z1, y } = DESK, cx = (x0 + x1) / 2, w = x1 - x0, d = z1 - z0
  // one top with soft corners, scooped where you sit so your arms rest on wood and not on an edge
  const t = 0.032, R = 0.05, dip = 0.06, half = 0.36, top = new THREE.Shape()
  top.moveTo(x0 + R, z0); top.lineTo(x1 - R, z0); top.quadraticCurveTo(x1, z0, x1, z0 + R); top.lineTo(x1, z1 - R); top.quadraticCurveTo(x1, z1, x1 - R, z1)
  top.lineTo(cx + half, z1); top.bezierCurveTo(cx + half * 0.5, z1, cx + half * 0.45, z1 - dip, cx, z1 - dip); top.bezierCurveTo(cx - half * 0.45, z1 - dip, cx - half * 0.5, z1, cx - half, z1)
  top.lineTo(x0 + R, z1); top.quadraticCurveTo(x0, z1, x0, z1 - R); top.lineTo(x0, z0 + R); top.quadraticCurveTo(x0, z0, x0 + R, z0)
  K.add(new THREE.ExtrudeGeometry(top, { depth: t - 0.008, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelOffset: -0.004, bevelSegments: 2, curveSegments: 16 }).rotateX(Math.PI / 2), 'wood', '@wood', { p: [0, y - 0.004, 0] })
  K.add(box(w - 0.12, 0.09, 0.022, { r: 0.004 }), 'wood', OAK, { p: [cx, y - 0.08, z0 + 0.04] })
  for (const s of [-1, 1]) K.add(box(0.022, 0.09, d - 0.12, { r: 0.004 }), 'wood', OAK, { p: [cx + s * (w / 2 - 0.07), y - 0.08, (z0 + z1) / 2] })
  for (const a of [-1, 1]) for (const zz of [z0 + 0.05, z1 - 0.05]) {
    const g = box(0.056, y - 0.032, 0.056, { r: 0.006 })
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) { const k = 0.62 + 0.38 * Math.min(1, (p.getY(i) + y / 2) / (y * 0.8)); p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k) }
    K.add(g, 'wood', OAK, { p: [cx + a * (w / 2 - 0.05), (y - 0.032) / 2, zz] })
  }
  // cork board
  const bx = BOARD, by = 1.52
  K.add(box(0.94, 0.62, 0.012, { r: 0 }), 'cork', '#fff', { p: [bx, by, 0.02] })
  for (const s of [-1, 1]) {
    K.add(box(1.0, 0.032, 0.028, { r: 0.004 }), 'wood', OAKD, { p: [bx, by + s * 0.325, 0.02] })
    K.add(box(0.032, 0.65, 0.028, { r: 0.004 }), 'wood', OAKD, { p: [bx + s * 0.485, by, 0.02] })
  }
  // little shelf above the lamp
  K.add(box(0.5, 0.022, 0.15, { r: 0.004 }), 'wood', OAKD, { p: [SHELF_AT, 1.62, 0.08] })
  for (const s of [-1, 1]) K.add(tube([[SHELF_AT + s * 0.19, 1.5, 0.008], [SHELF_AT + s * 0.19, 1.6, 0.012], [SHELF_AT + s * 0.19, 1.607, 0.05], [SHELF_AT + s * 0.19, 1.608, 0.13]], 0.004, { seg: 18, rs: 6 }), 'iron', '#4a4540')
  const r = rng(21)
  let x = SHELF_AT - 0.21
  for (let i = 0; i < 6; i++) {
    const t = r(0.016, 0.034)
    book(K, [x, 1.631, 0.145], { w: r(0.11, 0.13), h: r(0.16, 0.22), t, c: CLOTH[(i * 5) % 12], band: i % 2 ? [0.3, -0.3] : null, rz: i === 5 ? -0.16 : 0 })
    x += t + 0.001
  }
  plantPot(K, [SHELF_AT + 0.16, 1.631, 0.08], 0.045, 0.075, '#a8674a')
  trailing(K, [SHELF_AT + 0.16, 1.7, 0.08], 4, 8, 0.32)
}
/** The chair at the desk: a back that follows yours, with a cushion where it dips in. It faces +z. */
export function deskChair(K) {
  const spine = [[0, -0.22], [0.44, -0.175], [0.62, -0.15], [0.78, -0.19], [0.99, -0.265]] // [height, how far back]
  for (const a of [-1, 1]) {
    K.add(cyl(0.02, 0.015, 0.45, 14), 'wood', WALNUT, { p: [a * 0.185, 0.225, 0.17], r: [0.05, 0, a * 0.04] })
    K.add(tube(spine.map(([h, z]) => [a * 0.182, h, z]), 0.018, { seg: 36, rs: 12, taper: (v) => 1 - v * 0.22 }), 'wood', WALNUT)
    K.add(cyl(0.008, 0.008, 0.34, 10), 'wood', WALNUT, { p: [a * 0.182, 0.2, -0.02], r: [Math.PI / 2, 0, 0] })
  }
  K.add(cyl(0.008, 0.008, 0.36, 10), 'wood', WALNUT, { p: [0, 0.26, 0.17], r: [0, 0, Math.PI / 2] })
  // shaped boards across the back, curved round you: a broad one for the shoulders, a low one behind the small of the back
  for (const [yy, zz, hh, bend] of [[0.91, -0.232, 0.13, 0.05], [0.63, -0.148, 0.07, 0.035]]) for (const [side, dz] of [[1, 0.007], [-1, -0.007]]) {
    const board = sheet(24, 6, (u, v) => V(side * (u - 0.5) * 0.37, (v - 0.5) * hh * (1 - Math.pow(Math.abs(u - 0.5) * 2, 4) * 0.45), -bend * Math.cos((u - 0.5) * Math.PI)), { lu: 0.37, lv: hh })
    K.add(board, 'wood', WALNUT, { p: [0, yy, zz + bend + dz] })
  }
  for (const a of [-1, 0, 1]) K.add(tube([[a * 0.07, 0.62, -0.148], [a * 0.074, 0.75, -0.176], [a * 0.078, 0.9, -0.228]], 0.009, { seg: 16, rs: 8 }), 'wood', WALNUT)
  K.add(pillow(0.29, 0.13, 0.055, { seed: 7 }), 'linen', '#75846f', { p: [0, 0.63, -0.125], r: [Math.PI / 2, 0, 0] })
  K.add(box(0.43, 0.032, 0.41, { r: 0.014 }), 'wood', WALNUT, { p: [0, 0.445, -0.002] })
  K.add(pillow(0.4, 0.39, 0.085, { seed: 31 }), 'linen', '#75846f', { p: [0, 0.495, 0.008] })
}

/* ---------------------------------------------------------------- plants */
export function plantPot(K, p, r, h, c) {
  K.add(lathe([[0, 0.003], [r * 0.72, 0.003], [r * 0.74, 0], [r * 0.94, h * 0.78], [r * 1.05, h * 0.79], [r * 1.07, h], [r * 0.96, h], [r * 0.92, h * 0.86], [0, h * 0.86]], { seg: 36, wobble: 0.01 }), 'ceramic', c, { p })
  K.add(new THREE.CircleGeometry(r * 0.94, 24), 'soil', '#33261d', { p: [p[0], p[1] + h * 0.88, p[2]], r: [-Math.PI / 2, 0, 0] })
}
/** A spider plant: arching straps, green with a cream stripe, and one runner with a young plant on the end. */
export function spider(K, p, seed) {
  const r = rng(seed), strap = (at, a, L, W, up, bend) => {
    const go = (t) => { const e = up - bend * t; return [L * (Math.sin(up) - Math.sin(e)) / bend, L * (Math.cos(e) - Math.cos(up)) / bend] }, green = new THREE.Color('#5f8a45').lerp(new THREE.Color('#7fa35a'), r(1))
    for (const [from, to, c] of [[-1, -0.38, green], [-0.38, 0.38, '#dfe3bd'], [0.38, 1, green]]) K.add(sheet(1, 12, (u, v) => { const s = from + (to - from) * u, [o, y] = go(v), w = W * 0.5 * Math.min(1, 0.55 + v * 2) * (1 - v ** 3); return V(at[0] + Math.cos(a) * o - Math.sin(a) * s * w, at[1] + y + Math.abs(s) * w * 0.35, at[2] + Math.sin(a) * o + Math.cos(a) * s * w) }, { lu: W, lv: L }), 'leaf', c)
  }
  for (let i = 0; i < 30; i++) { const a = r(-0.25, Math.PI + 0.25), front = Math.sin(a); strap(p, a, r(0.13, 0.19) + 0.05 * front, r(0.014, 0.02), r(1.1, 1.5), r(1.5, 2.7)) }
  const end = [p[0] - 0.05, p[1] - 0.17, p[2] + 0.14]; K.add(tube([p, [p[0] - 0.02, p[1] + 0.07, p[2] + 0.07], [end[0], p[1] - 0.03, p[2] + 0.14], end], 0.0013, { seg: 20, rs: 5 }), 'leaf', '#a9b36c')
  for (let i = 0; i < 9; i++) strap(end, i * 0.7, r(0.035, 0.055), 0.006, r(0.9, 1.4), r(1.2, 2.2))
}
export function trailing(K, p, seed, stems, reach) {
  const r = rng(seed)
  for (let i = 0; i < stems; i++) {
    const a = r(-0.4, Math.PI + 0.4), out = r(0.05, 0.1), drop = r(0.3, 1) * reach
    const pts = [[0, 0, 0], [Math.cos(a) * out * 0.6, 0.035, Math.sin(a) * out * 0.6], [Math.cos(a) * out, -drop * 0.35, Math.sin(a) * out], [Math.cos(a) * out * 1.1 + r(-0.03, 0.03), -drop, Math.sin(a) * out * 1.05]].map((q) => [q[0] + p[0], q[1] + p[1], q[2] + p[2]])
    K.add(tube(pts, 0.0016, { seg: 16, rs: 5 }), 'leaf', '#55663f')
    const cur = new THREE.CatmullRomCurve3(pts.map((q) => V(...q)))
    const n = 3 + Math.round(drop * 22)
    for (let k = 1; k <= n; k++) {
      const c = cur.getPoint(k / n)
      const L = r(0.034, 0.058)
      K.add(leaf(L, L * 0.72, { prof: (t) => Math.pow(Math.sin(Math.PI * Math.pow(t, 0.55)), 0.8), droop: r(0.3, 0.9), nu: 4, nv: 6 }), 'leaf', new THREE.Color('#5d7a48').lerp(new THREE.Color('#90a264'), r(0.7)), { p: [c.x, c.y, c.z], r: [r(-0.2, 1.1), a * -1 + Math.PI / 2 + r(-1.2, 1.2), r(-0.5, 0.5)] })
    }
  }
}

/* ---------------------------------------------------------------- bookshelf */
export const SHELF = { x0: 7.0, x1: 8.0, z: 0.3, ys: [0.12, 0.52, 0.92, 1.3, 1.68], top: 1.96 }
export function bookshelf(K) {
  const { x0, x1, z, ys, top } = SHELF, cx = (x0 + x1) / 2, w = x1 - x0
  for (const x of [x0 + 0.014, x1 - 0.014]) K.add(box(0.028, top, z, { r: 0.004 }), 'wood', WALNUT, { p: [x, top / 2, z / 2] })
  K.add(box(w + 0.06, 0.034, z + 0.03, { r: 0.008 }), 'wood', WALNUT, { p: [cx, top + 0.017, z / 2 + 0.01] })
  for (const y of ys) K.add(box(w - 0.05, 0.024, z - 0.02, { r: 0.003 }), 'wood', WALNUT, { p: [cx, y - 0.012, z / 2] })
  K.add(box(w - 0.04, 0.1, 0.02, { r: 0.003 }), 'wood', WALNUT, { p: [cx, 0.05, z - 0.03] })
  K.add(box(w - 0.05, top - 0.004, 0.003, { r: 0 }), 'wood', '@wood*0.2', { p: [cx, top / 2, 0.0025] })
  for (let i = 0; i < 9; i++) K.add(box((w - 0.05) / 9 - 0.002, top - 0.004, 0.01, { r: 0.002, seg: 1, grain: 'y' }), 'wood', '@wood*0.45', { p: [x0 + 0.025 + ((i + 0.5) * (w - 0.05)) / 9, top / 2, 0.008] })
  const r = rng(12)
  const run = (y, a, b, lean = false) => {
    let x = a
    while (true) {
      const t = r(0.015, 0.042)
      if (x + t > b) break
      const h = r(0.17, 0.27)
      book(K, [x, y, z - 0.035 - r(0.03)], { w: r(0.12, 0.17), h, t, c: CLOTH[Math.floor(r(12))], band: r() > 0.55 ? (r() > 0.5 ? [0.32, 0.25, -0.34] : [0.36, -0.36]) : null })
      x += t + 0.0008
    }
    if (lean) book(K, [x + 0.034, y, z - 0.05], { w: 0.14, h: 0.21, t: 0.024, c: '#8a7a5e', rz: 0.2 })
  }
  // a few books on each of the upper shelves; the rest of the room is left for things you can take down (cosy.js)
  run(ys[4], x0 + 0.04, x0 + 0.3, true)
  run(ys[3], x1 - 0.28, x1 - 0.04)
  run(ys[2], x0 + 0.04, x0 + 0.22)
}

/* ---------------------------------------------------------------- bowls */
export const bowlGeo = (r, h) => lathe([[0, 0.004], [r * 0.42, 0.004], [r * 0.46, 0], [r * 0.5, 0.004], [r * 0.82, h * 0.42], [r, h], [r * 0.965, h * 1.005], [r * 0.77, h * 0.46], [r * 0.44, 0.012], [0, 0.01]], { seg: 48, wobble: 0.012 })

/* ---------------------------------------------------------------- hearth */
export const HEARTH = { cx: 10.98, w: 1.24, d: 0.36, open: { w: 0.66, h: 0.5, y: 0.09 }, brick: 0.84 } // low, so that the television over it hangs where you look from the sofa
export function hearth(K) {
  const { cx, w, d, open, brick: T } = HEARTH, ox = open.w / 2
  // breast: brick surround below the mantel, limewashed plaster above
  const side = (w - open.w) / 2
  for (const s of [-1, 1]) K.add(box(side, T, d, { r: 0.004, grain: 'x' }), 'plaster', '#a99d8a', { p: [cx + s * (ox + side / 2), T / 2, d / 2] })
  const top = open.y + open.h
  K.add(box(open.w + 0.002, T - top - 0.13, d, { r: 0.002 }), 'plaster', '#a99d8a', { p: [cx, top + 0.13 + (T - top - 0.13) / 2, d / 2] })
  // one long stone carries the wall over the opening
  K.add(box(open.w + 0.3, 0.13, 0.06, { r: 0.018, seg: 2 }), 'stone', '#b8ac98', { p: [cx, top + 0.068, d - 0.004] })
  K.add(box(open.w, 0.12, d - 0.03, { r: 0 }), 'paper', '#6b6357', { p: [cx, top + 0.0625, d / 2 - 0.01] })
  K.add(box(w - 0.12, 3.64 - T, d - 0.05, { r: 0.004 }), 'plaster', '#b5a996', { p: [cx, (3.64 + T) / 2, (d - 0.05) / 2] })
  // field stone, laid in rough courses from the hearth to the roof, and round the corner on both sides
  {
    const r = rng(17), face = (a, b, at, far) => {
      for (let y = 0.055; y < 3.6;) {
        const h = r(0.1, 0.23), low = y + h / 2 < T; let x = a - (far ? 0 : r(0.1))
        while (x < b - 0.02) {
          const l = Math.min(r(0.13, 0.42), b - x), q = Math.min(h, 3.62 - y)
          if (l > 0.05 && !(y < T + 0.12 && y + h > T - 0.005) && !(!far && low && y < top + 0.14 && x + l > cx - ox && x < cx + ox)) at(Math.max(a, x), Math.min(b, x + l), y, q, low, new THREE.Color('#efe0c4').lerp(new THREE.Color('#b9a78c'), r(1)).multiplyScalar(r(0.92, 1.1)))
          x += l
        }
        y += h
      }
    }
    face(cx - w / 2 + 0.06, cx + w / 2 - 0.06, (a, b, y, h, low, c) => K.add(box(b - a - 0.014, h - 0.014, 0.05, { r: 0.024, seg: 2 }), 'stone', c, { p: [(a + b) / 2, y + h / 2, (low ? d : d - 0.05) - 0.012 + r(0.008)], r: [0, 0, r(-0.018, 0.018)] }))
    for (const s of [-1, 1]) face(0.02, d - 0.07, (a, b, y, h, low, c) => K.add(box(0.05, h - 0.014, b - a - 0.014, { r: 0.016, seg: 2 }), 'stone', c, { p: [cx + s * (low ? w / 2 - 0.008 : w / 2 - 0.068), y + h / 2, (a + b) / 2] }), true)
  }
  // firebox, sooted
  K.add(box(open.w, open.h + 0.1, 0.02, { r: 0 }), 'brick', '#3a302b', { p: [cx, open.y + open.h / 2, 0.03] })
  for (const s of [-1, 1]) K.add(box(0.012, open.h + 0.1, d - 0.03, { r: 0, grain: 'z' }), 'brick', '#3d332d', { p: [cx + s * (ox - 0.004), open.y + open.h / 2, d / 2 - 0.02] })
  K.add(box(open.w, 0.012, d - 0.02, { r: 0 }), 'brick', '#2a2421', { p: [cx, open.y + open.h - 0.002, d / 2 - 0.02] })
  // mantel: a single beam
  const beam = box(w + 0.3, 0.11, d + 0.1, { r: 0.014 })
  const bp = beam.attributes.position
  for (let i = 0; i < bp.count; i++) { bp.setY(i, bp.getY(i) + noise(bp.getX(i) * 3, bp.getZ(i) * 4, 1) * 0.006); bp.setZ(i, bp.getZ(i) + noise(bp.getX(i) * 4, bp.getY(i) * 5, 5) * 0.008) }
  beam.computeVertexNormals()
  K.add(beam, 'wood', '#9a7a5a', { p: [cx, T + 0.055, (d + 0.1) / 2] })
  // slate hearth
  K.add(box(w + 0.16, 0.055, 0.78, { r: 0.008 }), 'plaster', '#4c4d4d', { p: [cx, 0.027, 0.39] })
  K.add(box(open.w, 0.04, d, { r: 0 }), 'plaster', '#3b3633', { p: [cx, 0.07, d / 2] })
  // grate
  for (let i = 0; i < 7; i++) K.add(tube([[cx - 0.2 + i * 0.066, 0.15, 0.09], [cx - 0.2 + i * 0.066, 0.135, 0.2], [cx - 0.2 + i * 0.066, 0.15, 0.31], [cx - 0.2 + i * 0.066, 0.2, 0.325]], 0.006, { seg: 14, rs: 6 }), 'iron', '#25211f')
  for (const zz of [0.12, 0.29]) K.add(cyl(0.007, 0.007, 0.46, 8), 'iron', '#25211f', { p: [cx, 0.13, zz], r: [0, 0, Math.PI / 2] })
  for (const s of [-1, 1]) for (const zz of [0.12, 0.29]) K.add(cyl(0.007, 0.007, 0.05, 8), 'iron', '#25211f', { p: [cx + s * 0.2, 0.108, zz] })

  // basket of split logs
  basket(K, [10.05, 0, 0.36], 0.18, 0.24)
  const r = rng(8)
  for (const [x, y, z, a, b] of [[-0.07, 0.22, -0.03, 0.1, 0.12], [0.05, 0.24, 0.05, -0.15, -0.1], [0.07, 0.2, -0.07, 0.2, -0.2], [-0.05, 0.25, 0.07, -0.2, 0.2]]) log(K, [10.05 + x, y, 0.36 + z], [a, r(3), b], 0.36, r(0.034, 0.046))
}
export function log(K, p, r, len, rad) {
  const g = cyl(rad, rad * 1.06, len, 18)
  const q = g.attributes.position
  for (let i = 0; i < q.count; i++) {
    const a = Math.atan2(q.getZ(i), q.getX(i))
    const k = 1 + noise(Math.cos(a) * 1.6, Math.sin(a) * 1.6, q.getY(i) * 5 + rad * 90) * 0.13
    q.setX(i, q.getX(i) * k)
    q.setZ(i, q.getZ(i) * k)
  }
  g.computeVertexNormals()
  K.add(g, 'bark', '#fff', { p, r })
  for (const s of [-1, 1]) K.at({ p, r }, () => K.add(new THREE.CircleGeometry(rad * 0.95, 18), 'wood', '#d3a874', { p: [0, s * (len / 2 + 0.0006), 0], r: [-s * Math.PI / 2, 0, 0] }))
}

/* ---------------------------------------------------------------- rugs */
export function rug(K, cx, cz, w, d, bands, ry, seed) {
    // woven stripes: one strip of cloth per colour, all following the same buckles
    const y = (x, z) => 0.012 + Math.max(0, fbm(x * 1.4 + seed, z * 1.8, 3, 3)) * 0.016
    let a = 0
    K.at({ p: [cx, 0, cz], r: [0, ry, 0] }, () => {
      for (const [f, c] of bands) {
        const n = Math.max(1, Math.round(f * 60))
        const s = a
        K.add(sheet(n, 34, (u, v) => { const x = (s + u * f - 0.5) * w, z = (v - 0.5) * d + fbm(x * 2, seed, 0, 2) * 0.012; return V(x, y(x, z), z) }, { lu: f * w, lv: d }), 'rug', c)
        a += f
      }
      for (const e of [-1, 1]) K.add(sheet(1, 34, (u, v) => {
        const x = (e * w) / 2, z = (v - 0.5) * d + fbm(x * 2, seed, 0, 2) * 0.012
        return V(x, y(x, z) * (e > 0 ? 1 - u : u), z)
      }, { lu: 0.01, lv: d }), 'rug', bands[0][1])
      for (const e of [-1, 1]) K.add(sheet(60, 1, (u, v) => {
        const x = (u - 0.5) * w, z = (e * d) / 2 + fbm(x * 2, seed, 0, 2) * 0.012
        return V(x, y(x, z) * (e > 0 ? 1 - v : v), z)
      }, { lu: w, lv: 0.01 }), 'rug', bands[0][1])
      fringe(K, w, d, seed)
    })
  }
/** The loose ends of the warp, at both ends of a rug. */
function fringe(K, w, d, seed) {
      const r = rng(seed)
      for (const e of [-1, 1]) for (let i = 0; i < d * 58; i++) {
        const z = ((i + 0.5) / (d * 58) - 0.5) * d, x = (e * w) / 2
        K.add(tube([[x, 0.012, z], [x + e * 0.03, 0.006, z + r(-0.005, 0.005)], [x + e * r(0.055, 0.075), 0.003, z + r(-0.012, 0.012)]], 0.0022, { seg: 4, rs: 4 }), 'rug', '#cbbda3')
      }
}
const N = '#5a5661', C = '#c4b698', RR = '#8b5648'
export const runner = (K) => rug(K, 1.02, 3.0, 0.78, 2.5, [[0.06, RR], [0.03, C], [0.08, N], [0.03, C], [0.6, RR], [0.03, C], [0.08, N], [0.03, C], [0.06, RR]], 0, 9)
const RUG = { x: 5.9, z: 3.5, w: 2.8, d: 2.1 }
/** The big red one by the fire, knotted in diamonds. */
export function sofaRug(K) {
  const { x, z, w, d } = RUG
  K.at({ p: [x, 0, z] }, () => { K.add(sheet(56, 42, (u, v) => { const X = (u - 0.5) * w, Z = (v - 0.5) * d, e = Math.min(1, 9 * Math.min(u, 1 - u, v, 1 - v)); return V(X, 0.004 + e * (0.01 + Math.max(0, fbm(X * 1.4 + 11, Z * 1.8, 3, 3)) * 0.012), Z) }, { lu: 1, lv: 1 }), 'kilim', '@rug'); fringe(K, w, d, 11) })
}
export { OAK, OAKD, WALNUT, DARK, CREAM, LINEN, WOOL, ROSE, CLOTH }
