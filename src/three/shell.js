// Walls, ceilings, windows and doors. The openings come from the floor plan, so nothing can drift out of line.
import * as THREE from 'three'
import { V, box, cyl, tube, sheet, fbm, Kit } from './geo'
import { ROOMS, DOORS, WINDOWS, SCREEN, T, toLocal } from './plan'

export const FRAME = '#c08a52' // the timber round every door and window
const PI = Math.PI, OAK = '#d8b083'
const wallUV = (g, dx = 0) => { const p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, p.getX(i) + dx, p.getY(i)); return g }

/** Plaster above, boards below, any number of openings. Local frame: x along the wall, faces +z. */
export function wall(K, len, h, holes = [], { boards = true, tall = 0.86, skip = [], dx = 0, mat = 'plaster', col = '@wall', bcol = '@boards', trimCol = '@boards', bmat = 'boarded' } = {}) {
  const s = new THREE.Shape([[0, 0], [len, 0], [len, h], [0, h]].map(([x, y]) => new THREE.Vector2(x, y)))
  for (const o of holes) s.holes.push(new THREE.Path([[o.x0, Math.max(0.001, o.y0)], [o.x0, o.y1], [o.x1, o.y1], [o.x1, Math.max(0.001, o.y0)]].map(([x, y]) => new THREE.Vector2(x, y))))
  K.add(wallUV(new THREE.ShapeGeometry(s), dx), mat, col)
  if (!boards) return
  for (const [p, q] of spansOf(len, [...holes, ...skip], 0.09)) {
    // one flat sheet; the grooves between the boards are drawn by the material, which blurs them away with distance instead of breaking them into dashes
    const g = new THREE.PlaneGeometry(q - p, tall), u = g.attributes.uv, at = g.attributes.position, pine = bmat !== 'boarded'
    for (let i = 0; i < u.count; i++) { const y = at.getY(i) + tall / 2 + 0.01, x = at.getX(i) + (p + q) / 2 + dx * 0.94; pine ? u.setXY(i, x, y) : u.setXY(i, y, x) }
    K.add(g, bmat, bcol, { p: [(p + q) / 2, tall / 2 + 0.01, 0.02] })
    for (const [y, hh, dd] of [[0.06, 0.12, 0.034], [tall + 0.019, 0.03, 0.046]]) /* the rail ends just under worktop height */ K.add(box(q - p, hh, dd, { r: 0.006 }), bmat === 'pine' ? 'wood' : 'painted', trimCol, { p: [(p + q) / 2, y, dd / 2] })
  }
}
/** The outer skin of a wall. You never see it; it gives the wall a thickness that daylight can't slip past at the corners. */
const skin = (K, len, h, holes) => {
  const D = 0.1, s = new THREE.Shape([[-D, -D], [len + D, -D], [len + D, h + D], [-D, h + D]].map(([x, y]) => new THREE.Vector2(x, y)))
  for (const o of holes) s.holes.push(new THREE.Path([[o.x0, Math.max(0, o.y0)], [o.x0, o.y1], [o.x1, o.y1], [o.x1, Math.max(0, o.y0)]].map(([x, y]) => new THREE.Vector2(x, y))))
  K.add(new THREE.ShapeGeometry(s), 'plaster', '#fff', { p: [0, 0, -D] })
}
const spansOf = (len, holes, m) => {
  const out = []; let a = 0
  for (const o of holes.filter((q) => q.y0 < 0.5).sort((p, q) => p.x0 - q.x0)) { out.push([a, o.x0 - m]); a = o.x1 + m }
  out.push([a, len])
  return out.filter(([p, q]) => q - p > 0.05)
}
const tiled = (K, len, h, holes, to = 1.2) => {
  wall(K, len, h, holes, { boards: false, col: '#f0e7d8' })
  for (const [a, b] of spansOf(len, holes, 0.09)) K.add(sheet(1, 1, (u, v) => V(b - u * (b - a), v * to, 0.013), { lu: b - a, lv: to }), 'tile', '@tiles').add(box(b - a, 0.022, 0.04, { r: 0.006 }), 'ceramic', '@tiles*0.8', { p: [(a + b) / 2, to + 0.01, 0.005] })
}

export function floorPlane(K, [x0, z0, x1, z1], mat, col, k = 1) {
  const w = x1 - x0, d = z1 - z0, g = new THREE.PlaneGeometry(w, d, Math.ceil(w * 1.5), Math.ceil(d * 1.5)), u = g.attributes.uv // in squares: the lightest setting works light out at corners, and a floor with four of them stays dark
  for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * w * k, u.getY(i) * d * k)
  K.add(g, mat, col, { p: [(x0 + x1) / 2, 0, (z0 + z1) / 2], r: [-PI / 2, 0, 0] })
}
const plaster = (K, w, h, t, c = '#eceae2', mat = 'plaster') => {
  const q = new THREE.PlaneGeometry(w, h), u = q.attributes.uv
  for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * w + 0.7, u.getY(i) * h + 0.3)
  K.add(q, mat, c, t)
}

const casing = (K, x0, x1, h) => {
  for (const x of [x0 - 0.045, x1 + 0.045]) K.add(box(0.09, h + 0.09, 0.028, { r: 0.0015, seg: 1, grain: 'y' }), 'wood', FRAME, { p: [x, (h + 0.09) / 2, 0.014] })
  K.add(box(x1 - x0 + 0.2, 0.1, 0.034, { r: 0.0015, seg: 1 }), 'wood', FRAME, { p: [(x0 + x1) / 2, h + 0.05, 0.017] })
}
/**
 * What you walk between: two posts, a head and a worn sill. Both rooms are drawn when a door stands open, so each
 * builds only its own part of the depth, and they meet behind the shut door. Built twice, the two copies would flicker.
 * part: 'near' the side the door swings to, 'far' the other, 'all' where there is only garden or street beyond.
 */
const lining = (K, x0, x1, h, part, near) => {
  // the far part runs on a little behind the near one, a millimetre deeper, so there is no crack of light where they meet; both come forward under the frame round the door
  const far = part === 'far', d = part === 'near' ? 0.045 : far ? T - 0.039 : T, e = far ? 0.0012 : 0, F = 0.022, mid = (F - d) / 2
  for (const [x, s] of [[x0, 1], [x1, -1]]) K.add(box(0.03, h, d + F, { r: 0 }), 'wood', FRAME, { p: [x - s * (0.003 + e), h / 2, mid] })
  // no stop bead: the doors swing both ways
  K.add(box(x1 - x0 - 0.02, 0.03, d + F, { r: 0 }), 'wood', FRAME, { p: [(x0 + x1) / 2, h + 0.003 + e, mid] })
  const past = part === 'all' ? 0.01 : 0
  K.add(box(x1 - x0, 0.012, d + 0.01 + past, { r: 0.001 }), 'wood', '@wood*0.7', { p: [(x0 + x1) / 2, 0.002 - e, (0.01 - d - past) / 2] })
}

/** The sides and the top of a window opening. */
function reveal(K, win, finish, mat) {
  const w = win.x1 - win.x0, hh = win.y1 - win.y0, c = finish === 'tiles' ? '#f0e7d8' : '@wall'
  for (const x of [win.x0 - 0.01, win.x1 + 0.01]) K.add(box(0.02, hh + 0.04, 0.2, { r: 0 }), mat, c, { p: [x, win.y0 + hh / 2, -0.1] })
  K.add(box(w + 0.04, 0.02, 0.2, { r: 0 }), mat, c, { p: [win.x0 + w / 2, win.y1 + 0.01, -0.1] })
}
/** The four walls of a room and its flat ceiling, with every door and window cut where the plan says. */
/** clad: which walls are boarded up to the rail when not all of them are, each with the stretches it leaves out, as [from, to] along that wall. */
export function shellOf(K, room, { finish = 'boards', ceiling = true, clad = {}, bcol, mat = 'plaster', bmat } = {}) {
  const { size: [x0, z0, x1, z1], h } = ROOMS[room], win = [WINDOWS[room]].filter(Boolean)
  const walls = { n: { p: [x0, 0, z0], r: 0, len: x1 - x0, u: (x) => x - x0 }, e: { p: [x1, 0, z0], r: -PI / 2, len: z1 - z0, u: (_, z) => z - z0 }, s: { p: [x1, 0, z1], r: PI, len: x1 - x0, u: (x) => x1 - x }, w: { p: [x0, 0, z1], r: PI / 2, len: z1 - z0, u: (_, z) => z1 - z } }
  const far = room === 'living' ? [WINDOWS.desk].map((w) => ({ ...w })) : [], cuts = { n: win.map((w) => ({ ...w, x0: w.x0 - x0, x1: w.x1 - x0 })), e: far, s: [], w: [] }
  for (const d of Object.values(DOORS)) {
    if (d.a !== room && d.b !== room) continue
    const [x, z] = toLocal(room, ...d.mid), k = z < z0 ? 'n' : z > z1 ? 's' : x < x0 ? 'w' : 'e', u = walls[k].u(x, z)
    cuts[k].push({ x0: u - d.w / 2, x1: u + d.w / 2, y0: 0, y1: d.h, door: d })
  }
  for (const [k, w] of Object.entries(walls)) K.at({ p: w.p, r: [0, w.r, 0] }, () => {
    const tall = room === 'living' && k === 'n' ? 2.72 : room === 'living' ? 3.62 : h
    const dx = { n: 0, e: 3, s: 7, w: 1 }[k]
    finish === 'tiles' ? tiled(K, w.len, tall, cuts[k]) : wall(K, w.len, tall, cuts[k], { dx, mat, bmat, boards: finish === 'boards' || Boolean(clad[k]), bcol, trimCol: bcol, skip: (clad[k] ?? []).map(([a, b]) => ({ x0: a + 0.09, x1: b - 0.09, y0: 0 })), tall: room === 'hall' ? 1.04 : undefined })
    if (finish === 'oak' && !clad[k]) for (const [a, b] of spansOf(w.len, cuts[k], 0.09)) K.add(box(b - a, 0.11, 0.022, { r: 0.004 }), 'wood', OAK, { p: [(a + b) / 2, 0.055, 0.011] })
    skin(K, w.len, tall, cuts[k])
    for (const c of cuts[k]) if (c.door) {
      casing(K, c.x0, c.x1, c.y1)
      const near = c.door.b === room
      lining(K, c.x0, c.x1, c.y1, ROOMS[near ? c.door.a : c.door.b].out ? 'all' : near ? 'near' : 'far', near)
    } else reveal(K, c, finish, mat)
  })
  if (ceiling) {
    plaster(K, x1 - x0, z1 - z0, { p: [(x0 + x1) / 2, h, (z0 + z1) / 2], r: [PI / 2, 0, 0] })
    for (const [p, r, l] of [[[(x0 + x1) / 2, h - 0.03, z0 + 0.02], 0, x1 - x0], [[(x0 + x1) / 2, h - 0.03, z1 - 0.02], 0, x1 - x0], [[x0 + 0.02, h - 0.03, (z0 + z1) / 2], PI / 2, z1 - z0], [[x1 - 0.02, h - 0.03, (z0 + z1) / 2], PI / 2, z1 - z0]]) K.add(box(l, 0.06, 0.04, { r: 0.012 }), 'plaster', '#d8d0c2', { p, r: [0, r, 0] })
  }
}
const CEIL = '#ecd6b4'
/** The living room goes up into the roof, boarded in the same pine as its walls. */
export function vault(K, x0, x1) {
  const sl = Math.atan2(1.0, 2.6), H = 3.62, w = x1 - x0, cx = (x0 + x1) / 2
  plaster(K, w, 2.8, { p: [cx, 3.12, 1.3], r: [PI / 2 - sl, 0, 0] }, CEIL, 'pine')
  plaster(K, w, 2.9, { p: [cx, H, 4.02], r: [PI / 2, 0, 0] }, CEIL, 'pine')
  // the frame of the roof: a rafter up the slope and its tie across the flat, and a purlin where they meet
  const xs = [-1, 0, 1, 2, 3, 4].map((i) => SCREEN.x + i * 1.55) // evenly set out
  for (const x of xs.filter((v) => v < x1 - 0.05)) K.add(box(0.12, 0.15, 2.8, { r: 0.012, grain: 'z' }), 'wood', OAK, { p: [x, 3.055, 1.3], r: [-sl, 0, 0] })
  beams(K, xs.filter((v) => v < x1 - 0.05), 2.58, 5.4, H, 0.15)
  K.add(box(w, 0.2, 0.15, { r: 0.014 }), 'wood', OAK, { p: [cx, H - 0.09, 2.62] })
  // never seen: the outside of the eaves. The soft shadows let sun through where the roof boards lie close over a rafter; this stops it further back
  K.add(box(w, 0.9, 0.04, { r: 0 }), 'wood', OAK, { p: [cx, 3.1, -0.16] })
}

/** Oak beams under a ceiling. Along z from z0 to z1, one at each x. */
export const beams = (K, xs, z0, z1, y, d = 0.13) => { for (const x of xs) K.add(box(0.12, d, z1 - z0, { r: 0.012, grain: 'z' }), 'wood', OAK, { p: [x, y - d / 2 + 0.01, (z0 + z1) / 2] }) }
/** A plain casement with an oak sill, and curtains if asked. Faces +z, in the wall at z = 0. */
export function casement(K, win, { curtains = false, sill = 0.24, mullions = 1, architrave = true } = {}) {
  const { x0, x1, y0, y1 } = win, w = x1 - x0, h = y1 - y0, cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, z = -0.12, f = 0.042
  for (const x of [x0 + f / 2, x1 - f / 2]) K.add(box(f, h, 0.055, { r: 0.005 }), 'wood', FRAME, { p: [x, cy, z] })
  for (const y of [y0 + f / 2, y1 - f / 2]) K.add(box(w - f * 2 + 0.004, f, 0.053, { r: 0.005 }), 'wood', FRAME, { p: [cx, y, z] })
  for (let i = 1; i <= mullions; i++) K.add(box(f, h - f * 2 + 0.004, 0.05, { r: 0.005 }), 'wood', FRAME, { p: [x0 + (w * i) / (mullions + 1), cy, z] })
  K.add(box(0.1, 0.012, 0.014, { r: 0.004 }), 'brass', '#96764a', { p: [cx - 0.036, y0 + h * 0.42, z + 0.038], r: [0, 0, 0.35] })
  K.add(box(0.026, 0.06, 0.008, { r: 0.003 }), 'brass', '#96764a', { p: [cx, y0 + h * 0.42, z + 0.028] })
  if (architrave) {
    for (const x of [x0 - 0.04, x1 + 0.04]) K.add(box(0.08, h + 0.05, 0.024, { r: 0.006 }), 'wood', FRAME, { p: [x, cy + 0.02, 0.012] })
    K.add(box(w + 0.18, 0.09, 0.028, { r: 0.006 }), 'wood', FRAME, { p: [cx, y1 + 0.045, 0.014] })
  }
  K.add(box(w + (architrave ? 0.2 : 0.02), 0.03, 0.16 + sill - 0.1, { r: 0.009 }), 'wood', '@wood', { p: [cx, y0 - 0.015, (sill - 0.1) / 2 - 0.08] })
  if (!curtains) return
  K.add(cyl(0.01, 0.01, w + 0.7, 14), 'iron', '#56504a', { p: [cx, y1 + 0.15, 0.08], r: [0, 0, PI / 2] })
  for (const s of [-1, 1]) {
    K.add(new THREE.SphereGeometry(0.019, 18, 14), 'iron', '#56504a', { p: [cx + s * (w / 2 + 0.36), y1 + 0.15, 0.08] })
    const edge = cx + s * (w / 2 + 0.31), inner = cx + s * (w / 2 - 0.05)
    K.add(sheet(110, 40, (u, v) => {
      const x = edge + (inner - edge) * u * (1 - 0.14 * Math.sin(v * PI) * u), ph = u * 38 + fbm(u * 5, v * 0.7, s * 4, 2) * 2.4
      return V(x + Math.cos(ph) * 0.006, y1 + 0.135 - v * 1.75, 0.085 + Math.sin(ph) * (0.02 + v * 0.013) + fbm(u * 3, v * 2, s, 3) * 0.016)
    }, { lu: 1.0, lv: 1.75 }), 'linen', '@curtain')
  }
}

/** The raised field of a door panel: one flat face and four wide slopes. Broad planes hold together at a distance where thin mouldings sparkle. */
const raised = (w, h, up, slope) => {
  const a = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], b = a.map(([x, y]) => [x - Math.sign(x) * slope, y - Math.sign(y) * slope]), pos = [], uv = []
  const quad = (...q) => { for (const i of [0, 1, 2, 0, 2, 3]) { pos.push(...q[i]); uv.push(q[i][1], q[i][0]) } }
  quad(...b.map(([x, y]) => [x, y, up])); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; quad([...a[i], 0], [...a[j], 0], [...b[j], up], [...b[i], up]) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals()
  return g
}
/** One door leaf. x runs from the hinge to the latch, thickness is centred on z = 0. */
export function doorLeaf(M, { w, h }, style) {
  const g = new THREE.Group(), K = new Kit(M), c = { front: '@door', panelled: '@boards*0.8' }[style] ?? FRAME, t = 0.038
  // a hair of space all round, so the leaf never sits inside its own frame
  const e0 = 0.014, W = w - e0 - (style === 'glazed' ? 0.003 : 0.014), H = h - 0.026
  const y0 = 0.01, st = 0.105 // stiles and rails
  const bar = (x, y, bw, bh, k = 1) => K.add(box(bw, bh, t, { r: 0.0015, seg: 1, grain: bh > bw ? 'y' : 'x' }), 'painted', k === 1 ? c : c[0] === '@' ? `${c}*${k}` : c, { p: [x, y0 + y, 0] })
  const panel = (x, y, bw, bh) => {
    K.add(box(bw, bh, t * 0.42, { r: 0.002, grain: 'y' }), 'painted', c, { p: [x, y0 + y, 0] })
    for (const s of [-1, 1]) K.add(raised(bw, bh, 0.0085, 0.045), 'painted', c, { p: [x, y0 + y, s * t * 0.21], r: [0, s < 0 ? PI : 0, 0] })
  }
  const s = style === 'glazed' ? 0.075 : st, low = 0.22
  bar(e0 + s / 2, H / 2, s, H); bar(e0 + W - s / 2, H / 2, s, H)
  const iw = W - s * 2, cx = e0 + W / 2
  bar(cx, low / 2, iw, low); bar(cx, H - s / 2, iw, s)
  const panes = []
  if (style === 'glazed') {
    for (const y of [0.76, 1.2, 1.64]) K.add(box(iw, 0.022, 0.03, { r: 0.004 }), 'painted', c, { p: [cx, y0 + y, 0] })
    panes.push([cx, y0 + (low + H - s) / 2, iw, H - s - low])
  } else {
    bar(cx, 0.98, iw, 0.14)
    if (style === 'front') {
      panel(cx, (low + 0.91) / 2, iw, 0.91 - low)
      for (const y of [1.48]) K.add(box(iw, 0.02, 0.03, { r: 0.004 }), 'painted', c, { p: [cx, y0 + y, 0] })
      K.add(box(0.02, H - s - 1.05, 0.03, { r: 0.004 }), 'painted', c, { p: [cx, y0 + (1.05 + H - s) / 2, 0] })
      panes.push([cx, y0 + (1.05 + H - s) / 2, iw, H - s - 1.05])
    }
    else {
      K.add(box(0.09, H - 0.05, t - 0.003, { r: 0.004, grain: 'y' }), 'painted', c, { p: [cx, y0 + H / 2, 0] })
      for (const e of [-1, 1]) for (const [a, b] of [[low, 0.91], [1.05, H - s]]) panel(cx + e * (iw / 4 + 0.0225), (a + b) / 2, iw / 2 - 0.045, b - a)
    }
  }
  for (const y of [0.24, H - 0.24]) K.add(cyl(0.008, 0.008, 0.09, 12), 'brass', '#8f7448', { p: [0.0, y0 + y, 0] })
  g.add(K.build())
  // the lever, on both sides, turning about its own spindle
  const hx = w - 0.058, handle = new THREE.Group(), KH = new Kit(M), KP = new Kit(M)
  for (const e of [-1, 1]) {
    KP.add(box(0.036, 0.19, 0.005, { r: 0.002 }), 'brass', '#96764a', { p: [hx, 0.97, e * (t / 2 + 0.002)] })
    KP.add(cyl(0.004, 0.004, 0.004, 12), 'iron', '#1d1a17', { p: [hx, 0.92, e * (t / 2 + 0.004)], r: [PI / 2, 0, 0] })
    KH.add(cyl(0.0085, 0.0085, 0.045, 16), 'brass', '#a98652', { p: [0, 0, e * (t / 2 + 0.024)], r: [PI / 2, 0, 0] })
    KH.add(tube([[0.004, 0, e * (t / 2 + 0.046)], [-0.03, 0.002, e * (t / 2 + 0.05)], [-0.08, -0.002, e * (t / 2 + 0.048)], [-0.112, 0.004, e * (t / 2 + 0.043)]], 0.0082, { seg: 22, rs: 12, taper: (q) => 1.1 - q * 0.25 }), 'brass', '#a98652')
  }
  g.add(KP.build()); handle.add(KH.build()); handle.position.set(hx, 1.0, 0); g.add(handle)
  g.userData = { handle, panes }
  return g
}
