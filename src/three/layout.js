// Where the camera goes for a close look, where you can sit, and where things stand until you move them.
// All in a room's own coordinates; `zone` is for pieces drawn against another wall.
import { clamp } from './geo'
import { ROOMS, WINDOWS, far, SWAP, OUT, SWING, seated, ALONG, HALL, LOFT, START, DRAWN } from './plan'
import { TABLE as T } from './living'
import { DECOR } from './props'

const X0 = ROOMS.living.size[0], [, , L, D] = ROOMS.living.size, [, , KW, KD] = ROOMS.kitchen.size, win = WINDOWS.living
/* subject, size, the direction the camera looks from */
export const SHOTS = {
  pet: { room: 'living', eye: [0, 0, 0], look: [0, 0, 0], fov: 34 }, // wherever the one you are dressing is: Pets.pose sets it
  // what you are changing, while you change it
  'see-bed': { room: 'living', eye: [3.6, 2.9, 2.0], look: [6.0, 2.5, 4.6], fov: 50 },
  'see-sofa': { room: 'living', eye: [6.33, 1.7, 5.2], look: [5.25, 0.4, 3.5], fov: 52 },
  'see-wood': { room: 'living', eye: [3.2, 1.6, 2.9], look: [6.4, 0.9, 4.6], fov: 56 },
  'see-window': { room: 'living', eye: [3.75, 1.55, 3.1], look: [3.75, 1.35, 0], fov: 52 },
  'see-door': { room: 'hall', eye: [1.0, 1.6, 2.0], look: [1.02, 1.2, 5.4], fov: 58 },
  'see-walls': { room: 'living', eye: [1.2, 1.65, 4.4], look: [4.5, 1.3, 0], fov: 62 },
  'see-floor': { room: 'living', eye: [0.2, 1.7, 4.4], look: [3.2, 0, 2.0], fov: 60 },
  'see-fire': { room: 'living', eye: [2.4, 1.45, 3.6], look: [1.7, 1.15, 0], fov: 56 },
  'see-kitchen': { room: 'kitchen', eye: [4.3, 1.65, 3.2], look: [1.9, 0.85, 0.4], fov: 60 },
  'see-bath': { room: 'bath', eye: [4.7, 1.65, 3.0], look: [1.5, 0.9, 0.6], fov: 62 },
  'see-garden': { room: 'garden', eye: [-1.4, 1.5, 2.6], look: [-2.9, 0.3, 8.6], fov: 58 },
  home: { room: 'garden', eye: [-1.5, 1.95, 11.6], look: [0.35, 1.75, 0], fov: 50, mid: true },
  alarm: { room: 'living', zone: 'bed', c: [0.4, 0.66, 1.72], r: 0.13, dir: [1, 0.42, 0.14], panel: true },
  window: { room: 'living', c: [3.75, 1.5, -0.15], r: 0.83, dir: [0, 0, 1], fov: 34 },
  desk: { room: 'living', zone: 'desk', c: [5.78, 0.75, 0.42], r: 0.62, dir: [0, 0.55, 0.83], low: 1.15, panel: true, fov: 32, key: [[5.0, 2.3, 1.7], 1.6], up: 1 },
  focus: { room: 'living', zone: 'desk', c: [5.4, 0.85, 0.34], r: 0.17, dir: [0.18, 0.2, 1], panel: true },
  bowl: { room: 'living', zone: 'fire', c: [11.83, 0.55, 0.65], r: 0.185, dir: [-0.38, 0.62, 0.8], panel: true, key: [[11.3, 1.9, 1.7], 2.6] },
  books: { room: 'living', zone: 'books', reach: 1.85, c: [7.31, 1.385, 0.2], r: 0.3, dir: [0.12, 0.05, 1], panel: true, key: [[7.5, 2.1, 1.7], 3.2] },
  kitchen: { room: 'kitchen', c: [3.5, 1.03, 0.36], r: 0.33, dir: [-0.1, 0.3, 1], fov: 28, key: [[2.64, 2.2, 1.7], 2.2] },
  sink: { room: 'kitchen', c: [3.22, 1.03, 0.36], r: 0.5, dir: [-0.06, 0.3, 1], fov: 30, key: [[2.64, 2.2, 1.7], 2.2] },
  knit: { room: 'living', zone: 'nook', c: [3.75, 0.925, OUT + 0.98], r: 0.15, dir: [0, 0.42, -1], fov: 40, key: [[3.2, 1.9, OUT + 0.6], 2.4] },
  'knit-bed': { room: 'living', c: [0.68, 0.805 + LOFT.top, 0.74], r: 0.15, dir: [-1, 0.42, 0], fov: 40, key: [[0.6, 1.3 + LOFT.top, 1.6], 2.4] }, 'knit-sofa': { room: 'living', c: [5.71, 0.805, 3.42], r: 0.15, dir: [-1, 0.42, 0], fov: 40, key: [[5.25, 1.9, 2.6], 2.4] },
  game: { room: 'living', c: [T.x, 0.84, T.z], r: 0.066, dir: [-0.85, 0.42, 0.1], key: [[T.x - 0.9, 1.9, T.z + 0.8], 2.4] },
}
/* places to stop and stay: your eye, then what you face. top: how high the seat is under you */
export const SEATS = {
  sofa: { room: 'living', top: 0.475, eye: [5.17, 1.1, 3.42], look: [8.8, 1.02, 3.55], watch: 52 },
  deskchair: { room: 'living', top: 0.53, eye: [7.28, 1.14, 4.36], look: [7.5, 1.08, 5.5], pull: 'deskchair' },
  windowseat: { room: 'living', top: 0.49, eye: [3.3, 1.14, 0.45], look: [4.1, 1.3, -0.62], lap: [4.4, 1, 0.31], along: true },
  bed: { room: 'living', eye: [0.1, 1.1 + LOFT.top, 0.74], look: [8.7, 2.3, 3.45], watch: 34 },
  tub: { room: 'bath', eye: [2.02, 0.95, 0.56], look: [0.7, 0.72, 0.5], lap: [0.6, 1, 0.56], along: true },
  toilet: { room: 'bath', top: 0.442, eye: [5.9, 1.08, 2.12], look: [4.1, 0.98, 2.0] },
  table: { room: 'kitchen', top: 0.49, eye: [3.9, 1.13, 4.5], look: [3.97, 0.78, 3.7], chair: 'chair', side: 1 },
  table2: { room: 'kitchen', top: 0.49, eye: [3.9, 1.13, 3.2], look: [3.83, 0.78, 4.0], chair: 'chair2', side: -1 },
  swing: { room: 'garden', top: SWING.seat, eye: [SWING.x, SWING.seat + 0.66, SWING.z + 0.02], look: [-0.6, 0.85, 8] },
  bench: { room: 'garden', top: 0.46, eye: [-3.52, 1.12, 4.72], look: [-2.9, 0.5, 8.6] },
  mat: { room: 'garden', eye: [-4.25, 0.86, 13.37], look: [-3.6, 0.5, 8.4], top: 0.053, cross: true },
  pond: { room: 'garden', eye: [-4.3, 0.36, 10.02], look: [0.4, 0.75, 4.4], foot: -0.92 },
  charpai: { room: 'garden', top: 0.41, eye: [3.52, 1.02, 10.25], look: [-2.6, 0.75, 8.9], lap: [1, 0.9, 10.25], along: true },
}

export const DESK_DEFAULT = {
  lamp: { x: 0.88, y: 0.22, r: 0 }, mug: { x: 0.74, y: 0.52, r: 20 }, succulent: { x: 0.06, y: 0.2, r: 0 }, pens: { x: 0.17, y: 0.18, r: 0 },
  candle: { x: 0.26, y: 0.42, r: 0 }, care: { x: 0.52, y: 0.75, r: -4 }, pencil: { x: 0.34, y: 0.78, r: 12 }, tape: { x: 0.7, y: 0.82, r: 0 },
}
export const DECOR_VERSION = 16
const dp = (id, room, preset, x, y, z, face, scale = 1) => ({ id, room, kind: 'preset', preset, x, y, z, face, rot: 0, scale, v: DECOR_VERSION })
export const DECOR_DEFAULT = [
  dp('d-lights', 'living', 'fairy-lights', 5.95, 1.98, 0, 'n'), dp('d-frame1', 'living', 'frame-landscape', X0, 1.5, 0.75, 'w'), dp('d-frame2', 'living', 'frame-portrait', X0, 1.46, 1.2, 'w'),
  dp('d-poster', 'living', 'poster-moon', X0, 1.62, 1.72, 'w'), dp('d-candles', 'living', 'candle-trio', 1.41, 0.647, 5.2), dp('d-plant', 'living', 'small-plant', 1.87, 0.647, 5.2),
  dp('d-quilt', 'living', 'quilt', 2.75, 1.7, 5.4, 's'), dp('d-hall2', 'hall', 'frame-portrait', 0, 1.52, 4.36, 'w'),
]
// flat places a thing can stand: [height, x0, x1, z0, z1]; the floor comes first
export const TOPS = {
  hall: [[0, 0.1, 2.4, 0.05, 5.3]],
  living: [[0, X0 + 0.1, L - 0.1, 0.05, D - 0.1], [win.y0, 2.95, 4.55, -0.12, 0.16], [0.51, 2.98, 4.52, 0.08, 0.52], [T.y, T.x - 0.4, T.x + 0.4, T.z - 0.4, T.z + 0.4], [0.647, 0.57, 2.07, D - 0.4, D - 0.05],
    [0.613 + LOFT.top, -0.2, 0.24, 1.52, 1.92], [0.62 + LOFT.top, 0.35, 1.75, 0.1, 1.33], [LOFT.top, -0.38, 2.1, 0.05, 2.3], [0.75, 6.52, 8.04, D - 0.75, D - 0.05], [1.631, 0.4, 0.87, D - 0.15, D - 0.02]],
  bath: [[0, 0.1, 6.3, 0.05, 3.74], [1.32, 0.98, 2.02, -0.14, 0.02]],
  kitchen: [[0, 0.1, KW - 0.1, 0.05, KD - 0.1], [0.9, 3.04, 3.96, 0.05, 0.58], [0.9, 0.05, 2.34, 0.08, 0.58], [0.745, 3.2, 4.6, 3.48, 4.22], [0.89, 0.53, 1.37, KD - 0.4, KD - 0.06], [1.14, 2.19, 3.19, -0.12, 0.08]],
}
export const FACE = { n: 0, e: -Math.PI / 2, s: Math.PI, w: Math.PI / 2 }
/** The television hangs on the chimney breast, so nothing else does. */
export const onBreast = (room, x, y) => room === 'living' && x > 0.93 && x < 2.47 && y > 0.96
// the chimney stood on the end wall of the longer room: what old arrangements are judged by
const LONG = 9, oldBreast = (room, z, y) => room === 'living' && z > 2.8 && z < 4.3 && y > 0.96
const GONE = ['plush-bear']
export const onOldBed = (room, [x, y, z]) => room === 'living' && y < 1.5 && ((y > 0.38 && x < 1.86 && z < 1.42) || (y > 0.1 && x < 0.3 && z > 1.4 && z < 1.96))

/* ---- the living room was turned about: the fire and the television by the door, the bed up in the far corner ---- */
// a quarter turn at a time, about where a piece was drawn, then set down where it starts now
const QUARTER = [(a, b) => [a, b], (a, b) => [b, -a], (a, b) => [-a, -b], (a, b) => [-b, a]]
const carried = (S, [ax, az], [x, y, z]) => { const k = S.rot / 90, [a, b] = QUARTER[k](x - ax, z - az); return [S.x + a, y, S.z + b, k] }
/** Where the floor is taken up now, turned furniture included. */
const taken = () => [...ROOMS.living.solids.slice(0, -Object.values(DRAWN).flat().length), ...Object.entries(DRAWN).flatMap(([k, list]) => list.map((s) => {
  const S = START[k], at = AT[k], [x, , z] = carried(S, at, [s[0], 0, s[1]])
  if (s[4] === 'o') return [x, z, s[2], s[3], 'o']
  const [c, , d] = carried(S, at, [s[2], 0, s[3]])
  return [Math.min(x, c), Math.min(z, d), Math.max(x, c), Math.max(z, d)]
}))]
const AT = { sofa: [4.93, 3.5], low: [6.13, 3.5], study: [7.28, 4.86] }
const blocked = (x, z, m = 0.08) => taken().some(([a, b, c, d, o]) => (o ? ((x - a) / (c + m)) ** 2 + ((z - b) / (d + m)) ** 2 < 1 : x > a - m && x < c + m && z > b - m && z < d + m))
/** The nearest bit of open floor. */
export function open(x, z) {
  const [x0, z0, x1, z1] = ROOMS.living.size
  x = clamp(x, x0 + 0.1, x1 - 0.1); z = clamp(z, z0 + 0.1, z1 - 0.1)
  for (let r = 0; r < 2.5; r += 0.1) for (let i = 0; i < (r ? 16 : 1); i++) {
    const p = x + Math.cos((i / 16) * 6.2832) * r, q = z + Math.sin((i / 16) * 6.2832) * r
    if (p > x0 + 0.05 && p < x1 - 0.05 && q > z0 + 0.05 && q < z1 - 0.05 && !blocked(p, q)) return [p, q]
  }
  return [x, z]
}
/** Where a point in the room as it was is now: [x, y, z, quarter turns], or null if what it rested on is not there any more. */
export function resettle(room, [x, y, z], from = 14) {
  if (room !== 'living') return [x, y, z, 0]
  let turned = 0
  if (from === 15) { // the first try at the loft: the bed had gone up, and the desk stood under it
    if (y >= LOFT.top && onOldBed(room, [x, y - LOFT.top, z])) y -= LOFT.top
    else if (y > 0.4 && y < 1.3 && x > -0.27 && x < 1.39 && z > 0.03 && z < 1.13) { [x, z] = [7.28 - (x - 0.56), 4.86 - (z - 0.58)]; turned = 2 }
  }
  const within = (x0, x1, z0, z1, y0, y1 = 9) => x > x0 && x < x1 && z > z0 && z < z1 && y > y0 && y < y1
  const as = (p) => [p[0], p[1], p[2], (p[3] + turned) % 4]
  if (onOldBed(room, [x, y, z])) return as([6.8 - x, y + LOFT.top, 5.4 - z, 2])
  if (within(4.5, 5.36, 2.59, 4.41, 0.2, 1.5)) return as(carried(START.sofa, AT.sofa, [x, y, z]))
  if (within(5.66, 6.6, 3.03, 3.97, 0.2, 1.0)) return as(carried(START.low, AT.low, [x, y, z]))
  if (within(6.45, 8.11, 4.31, 5.41, 0.4, 1.25)) return as(carried(START.study, AT.study, [x, y, z]))
  if (within(8.6, 9.1, 1.2, 2.3, 0.05)) return as([7.1 - z, y, x - 3.6, 3]) // the bookcase
  if (within(8.1, 9.1, 2.4, 4.6, -1)) return as([z - 1.85, y, 9 - x, 1]) // the fire, its mantel and what stood round it
  if (within(2.45, 4.65, -0.2, 0.65, -1)) return as([7.2 - z, y, x - 1.65, 3]) // the window seat
  // higher up, only the sideboard has not moved: anything else would be left in mid air, so it goes home
  if (y > 0.2) return within(0.5, 2.15, 4.9, 5.45, 0.2) ? as([x, y, z, 0]) : null
  const [p, q] = open(x > 4.2 ? 4.2 + (x - 4.2) * 0.6 : x, z)
  return as([p, y, q, 0])
}
const turnedBy = (k, [a, b, c, d]) => { const s = Math.sin((k * Math.PI) / 4), w = Math.cos((k * Math.PI) / 4); return [w * a + s * c, w * b + s * d, w * c - s * a, w * d - s * b] }
/** What a saved home had lying about, moved with the room. Food you made or picked is never lost: it goes on the floor. */
export function movedIn({ loose, clothes, grub }, from) {
  const things = Object.entries(loose ?? {}).flatMap(([id, a]) => {
    if (!Array.isArray(a) || a[0] !== 'living') return [[id, a]]
    let p = resettle(a[0], a.slice(1, 4), from)
    if (!p && /^(made|crop)-/.test(id)) { const [x, z] = open(4.2 + (a[1] - 4.2) * 0.6, a[3]); p = [x, 0.05, z, 0] }
    return p ? [[id, [a[0], p[0], p[1], p[2], ...(a.length === 8 ? turnedBy(p[3], a.slice(4)) : a.slice(4))]]] : []
  })
  const lying = Array.isArray(clothes?.loose) ? clothes.loose.flatMap((l) => {
    if (!Array.isArray(l) || l[1] !== 'living' || !Array.isArray(l[2])) return [l]
    const p = resettle(l[1], l[2], from)
    return p ? [[l[0], l[1], p.slice(0, 3), Array.isArray(l[3]) ? turnedBy(p[3], l[3]) : l[3]]] : []
  }) : clothes?.loose
  const spills = Array.isArray(grub?.spills) ? grub.spills.flatMap((q) => {
    if (q?.room !== 'living' || !Array.isArray(q.p)) return [q]
    const p = resettle(q.room, q.p, from)
    return p ? [{ ...q, p: p.slice(0, 3) }] : []
  }) : grub?.spills
  return { loose: Object.fromEntries(things), clothes: clothes && { ...clothes, loose: lying }, grub: grub && { ...grub, spills } }
}
// where the house itself had hung and stood things before the move: still there, they take their new places
const WAS = { 'd-lights': [0.8, 1.98, 0], 'd-frame1': [0.58, 1.5, 0], 'd-frame2': [1.02, 1.46, 0], 'd-poster': [X0, 1.62, 1.72], 'd-candles': [1.41, 0.647, 5.2], 'd-plant': [1.87, 0.647, 5.2], 'd-quilt': [6.45, 1.78, 0] }
// free wall, for a picture whose wall now has a window, the television or the bookcase
const SLOTS = [['s', 0.9], ['s', 1.7], ['w', 4.2], ['w', 4.8], ['n', 5.5], ['n', 6.2]] // never the window and its curtains, 2.5 to 4.95 on the n wall
const fits = (d) => (d.face === 'w' ? true : d.face === 'n' ? d.x < 6.8 && !(d.x > 2.5 && d.x < 4.95 && d.y < 2.4) && !onBreast(d.room, d.x, d.y) : d.face === 's' ? d.x < 4.6 : false)
// judged by what was saved: things the steps before this one add are new already, and are left where they are put
function rehoused(was, l) {
  if (!Array.isArray(was) || was.some((d) => d?.v >= 16)) return l
  const saved = new Set(was.map((d) => d?.id)), from = was.some((d) => d?.v >= 15) ? 15 : 14, hung = []
  const out = l.flatMap((d) => {
    if (!saved.has(d.id)) return [d] // the steps before this stamp everything, so go by what was saved
    if (d.id.startsWith('d-nook-') || (d.kind === 'set' && d.room === 'living' && d.id !== 'set-board')) return []
    if (d.room !== 'living' || d.kind === 'set') return [{ ...d, v: 16 }]
    const home = WAS[d.id], now = home && DECOR_DEFAULT.find((q) => q.id === d.id), by = (p) => Math.hypot(d.x - p[0], d.y - p[1], d.z - p[2]) < 0.05
    if (now && by([now.x, now.y, now.z])) return [d] // a very old home is given the new one as it is
    if (now && by(home)) return [now]
    if (d.face) { if (fits(d)) return [{ ...d, v: 16 }]; hung.push(d); return [] }
    const p = resettle(d.room, [d.x, d.y, d.z], from)
    if (!p && d.x < 4.2) return [{ ...d, v: 16 }] // on something you bought, at the end of the room that did not move
    const [x, z] = p ? [p[0], p[2]] : open(4.2 + (d.x - 4.2) * 0.6, d.z)
    return [{ ...d, x, y: p ? p[1] : 0, z, rot: ((d.rot || 0) + (p?.[3] ?? 0) * 90) % 360, v: 16 }]
  })
  for (const d of hung) { // one at a time, each on wall that nothing has taken
    const [face, at] = SLOTS.find(([f, a]) => !out.some((q) => q.room === 'living' && q.face === f && Math.abs((f === 'w' ? q.z : q.x) - a) < 0.45)) ?? SLOTS[0]
    out.push({ ...d, face, x: face === 'w' ? X0 : at, z: face === 'w' ? at : face === 's' ? D : 0, y: clamp(d.y, 1.3, 1.9), v: 16 })
  }
  return out
}

/** Bring a saved arrangement up to date, whichever version of the house it came from. */
/** The living room and the kitchen were smaller once. Where a point in the old rooms is now. */
export function grown(room, [x, y, z]) {
  if (room === 'living') return x > 3.2 && !(z < 0.7 && x < 4.6) ? [x + 0.8, y, z] : [x, y, z]
  if (room !== 'kitchen') return [x, y, z]
  if (Math.hypot(x - 3.2, z - 2.75) < 0.5 && y > 0.7) return [x + 0.4, y, z + 0.4]
  return [x > 4.1 ? x + 0.6 : x, y, z > 3.6 ? z + 0.5 : z]
}
/** And again: the living room is longer, and the kitchen table stands further from the garden doors. */
export const moved = (room, [x, y, z]) => (room === 'living' ? [far(x), y, z] : room === 'kitchen' && y > 0.7 && Math.hypot(x - 3.6, z - 3.15) < 0.5 ? [x, y, z + 0.35] : [x, y, z])
const widened = (d) => { if (d.v >= 3) return d; const [x, y, z] = moved(d.room, d.v === 2 ? [d.x, d.y, d.z] : grown(d.room, [d.x, d.y, d.z])); return { ...d, x, y, z, v: 3 } }
// the mantelpiece is lower now, with the television close over it: what stood on it stands on the sideboard
const lowered = (d) => (d.room === 'living' && !d.face && Math.abs(d.y - 1.23) < 0.03 && d.z > 2.7 && d.z < 4.4 ? { ...d, x: clamp(7.34 + (d.z - 3.19) * 0.58, 6.95, 7.9), y: 0.647, z: 5.2 } : d)
const current = (all) => { const list = Array.isArray(all) ? all.filter((d) => d && typeof d === 'object') : all, l = Array.isArray(list) && list.some((d) => d.v >= 4) ? list : hung(settled(list).map(widened).map(lowered)); return l.map((d) => (d.v >= 5 ? d : turned(d))).map(drawnOut).filter(evened).map(across).map(windowed).map((d) => (d.v >= 9 ? d : { ...d, z: d.face ? d.z : flush(d.room, [d.x, d.y, d.z])[2], v: 9 })).map(turnedRound).map((d) => { if (d.v >= 11) return d; const [x, y, z] = d.face ? [d.x, d.y, d.z] : seated(d.room, [d.x, d.y, d.z]); return { ...d, x, y, z, v: 11 } }).filter((d) => !(d.v < 12 && d.id === 'd-monstera' && Math.hypot(d.x - 4.9, d.z - 0.72) < 0.3)).map((d) => (d.v < 13 && d.room === 'hall' && d.face === 's' && Math.abs(d.x - 1.02) < 0.8 ? { ...d, x: 0, z: 4.3, face: 'w' } : d)).filter((d) => d.v >= 14 || !OLD_SETS.includes(d.id)).map(widerStill).map((d) => ({ ...d, v: DECOR_VERSION })) } // v13: the back door is where the end wall's picture was // v12: the big plant went, to leave the lounge room to breathe
export const upgradeDecor = (all) => rehoused(all, current(all))
/** Doors moved when the lounge and the kitchen changed sides. What hung where one is now hangs at the end of the hall, or further along in the kitchen. */
const turnedRound = (d) => (d.v >= 10 ? d : { ...d, ...(d.room === 'hall' && d.face === 'w' && Math.abs(d.z - 2.35) < 0.8 ? { x: 1.02, z: 5.4, face: 's' } : d.room === 'kitchen' && d.face === 'e' && Math.abs(d.z - 2.35) < 0.8 ? { z: 3.7 } : null), v: 10 })
/** The kitchen and the hall are wider (29 → 30 December). Where a point in the old ones is now; null if what was there is gone. */
export function wider(room, [x, y, z]) {
  if (room === 'hall') return x < 0.5 && z < 1.7 ? null : [x > 1.6 ? x + HALL : x, y, z]
  if (room !== 'kitchen') return [x, y, z]
  if (y < 0.88 && y > 0.02 && (z < 0.64 || x < 0.68 || z > 4.35)) return null // in a cupboard, the fridge or the dresser: all of that has places of its own now
  if (y > 1.3 && (z < 0.45 || x < 0.45)) return null // or on a wall
  if (Math.hypot(x - 3.6, z - 3.5) < 0.6 && y > 0.6) return [x + 0.3, y, z + 0.35]
  return z < 0.64 && x > 0.62 ? [x + ALONG, y, z] : x < 0.68 && z > 2 ? null : [x > 4.1 ? x + 0.78 : x, y, z > 4.1 ? z + 0.6 : z]
}
const OLD_SETS = ['set-dresser', 'set-cooler', 'set-brooms', 'set-dine', 'set-console'] // moved about in a room of another shape: each goes back to where it lives
const widerStill = (d) => {
  if (d.v >= 14) return d
  if (!d.face) { const p = wider(d.room, [d.x, d.y, d.z]); return p ? { ...d, x: p[0], y: p[1], z: p[2] } : { ...d, x: d.room === 'hall' ? 1.3 : 2.6, y: 0, z: 1.6 } }
  if (d.room === 'hall') return d.face === 'e' ? { ...d, x: d.x + HALL } : d.face === 'w' && (d.z < 1.7 || (d.z > 2.9 && d.z < 4.15)) ? { ...d, x: 2.5, z: d.z < 1.7 ? 1.475 : 4.3, face: 'e' } : d
  if (d.room === 'kitchen') return d.face === 'e' ? { ...d, x: 5.6 } : d.face === 's' ? { ...d, z: 5.4 } : d.face === 'n' && d.x > 0.62 ? { ...d, x: d.x + ALONG } : d
  return d
}
/** The bench went back to the window, and the plant beside it. */
const windowed = (d) => (d.v >= 8 ? d : d.id === 'd-monstera' && Math.hypot(d.x - 4.88, d.z - 1.62) < 0.05 ? { ...d, x: 4.9, z: 0.72, v: 8 } : { ...d, v: 8 })
/** The fire's side of the room held everything: desk, window, board, quilt, lamp, photographs. The quilt hangs across from them now, and the photographs are down. Only what was still where the house had put it. */
const evened = (d) => !(d.v < 7 && d.id === 'd-photos' && d.face === 'e' && Math.abs(d.z - 4.86) < 0.05), across = (d) => (d.v >= 7 ? d : d.id === 'd-quilt' && d.face === 's' && Math.abs(d.x - 5.2) < 0.05 ? { ...d, x: 6.45, y: 1.78, z: 0, face: 'n', v: 7 } : { ...d, v: 7 })
/** Last: the bench came away from the window. What lay on it, or stood in its place, went along. */
export const outward = (room, [x, y, z]) => (room === 'living' && z < 0.6 && x > 2.95 && x < 4.55 && y < 0.9 ? [x, y, z + 1.25] : [x, y, z])
/** And back to it, near enough. What lay on the bench goes along. */
export const inward = (room, [x, y, z]) => (room === 'living' && z > 1.3 && z < 1.8 && x > 2.95 && x < 4.55 && y > 0.35 && y < 0.9 ? [x, y, z - 1.25 + OUT] : [x, y, z])
/** And right up to it: the bench is a window seat now. */
export const flush = (room, [x, y, z]) => (room === 'living' && z > 0.55 && z < 1.1 && x > 2.95 && x < 4.55 && y > 0.35 && y < 0.9 ? [x, y, z - 0.5] : [x, y, z])
const drawnOut = (d) => { if (d.v >= 6) return d; if (d.id === 'd-monstera' && Math.hypot(d.x - 2.42, d.z - 0.42) < 0.3) return { ...d, x: 4.88, z: 1.62, v: 6 }; const [x, y, z] = d.face ? [d.x, d.y, d.z] : outward(d.room, [d.x, d.y, d.z]); return { ...d, x, y, z, v: 6 } }
/** And once more: the desk and the sideboard changed places, and what stood on them went along. What hung where the window is now hangs over the sideboard. */
export const swapped = (room, [x, y, z]) => (room === 'living' && z > 4.55 ? [x > 6.4 && x < 8.1 ? x - SWAP : x > 0.45 && x < 2.15 ? x + SWAP : x, y, z] : [x, y, z])
const turned = (d) => { const wall = d.face === 's'; if (wall && !(d.room === 'living' && d.x > 5.9 && d.x < 8.4)) return { ...d, v: 5 }; const [x, y, z] = wall ? [clamp(d.x - SWAP, 0.4, 2.5), d.y, d.z] : swapped(d.room, [d.x, d.y, d.z]); return { ...d, x, y, z, v: 5 } }
/** The long wall was bare. A home from before the quilt gets one, once; taken down, it stays down. */
const hung = (l) => (l.some((d) => d.v >= 4) ? l : [...l.map((d) => ({ ...d, v: 4 })), DECOR_DEFAULT.find((d) => d.id === 'd-quilt')])
const settled = (list) => { const l = older(list); return l.some((d) => d.room === 'bedroom' || (d.face === 'e' && oldBreast(d.room, d.z, d.y))) ? l.map(together) : l }
/** The bedroom and the living room became one. Everything that hung or stood in either keeps its place, or the nearest there is. */
function together(d) {
  const wall = d.kind === 'photo' || DECOR[d.preset]?.on === 'wall'
  if (d.room === 'living') {
    if (d.face === 'e' && oldBreast(d.room, d.z, d.y)) return { ...d, z: 4.86 }
    if (d.id === 'd-monstera' && d.x < 2.2) return { ...d, x: 2.42 }
    return !wall && d.z > 4.9 && d.x > 2.4 && d.x < 4.2 ? { ...d, x: d.x + 2.05 } : d
  }
  if (d.room !== 'bedroom') return d
  const o = { ...d, room: 'living' }
  if (wall) return d.face === 'w' ? { ...o, x: X0, z: clamp(d.z, 0.3, 2.2) } : d.face === 's' ? { ...o, x: 2.42, z: D } : { ...o, face: 'n', x: d.face === 'e' ? 2.4 : clamp(d.x - 0.4, 0, 2.5), z: 0 }
  if (d.x > 3.8 && d.z < 0.85 && d.y > 0.6) return { ...o, x: 6.07 - d.x, z: D - d.z }
  return d.y > 1.9 ? { ...o, x: X0 + 0.28, z: clamp(D - 2.9 + d.x * 0.9, 3.85, 4.5) } : { ...o, x: clamp(d.x - 0.4, X0 + 0.2, 2.6) }
}
function older(list) {
  if (!Array.isArray(list)) return DECOR_DEFAULT
  list = list.filter((d) => !GONE.includes(d.preset))
  if (list.every((d) => ROOMS[d.room] || d.room === 'bedroom')) return list
  const wallish = (d) => d.kind === 'photo' || DECOR[d.preset]?.on === 'wall'
  // the very first version was a flat picture; its things have no wall to hang on
  const flat = list.some((d) => !d.room && wallish(d) && !d.face)
  if (flat) list = list.filter((d) => !DECOR_DEFAULT.some((q) => q.id === d.id) && !['d-smallplant', 'd-polaroids'].includes(d.id)).map((d) => wallish(d) ? { ...d, x: clamp((d.x > 13 ? d.x / 4200 : d.x / 12.1) * LONG, 1.9, LONG - 0.4), y: d.y > 13 ? clamp((830 - d.y) / 320, 1.15, 2.3) : d.y, z: 0, face: 'n', rot: d.x > 13 ? -(d.rot || 0) : d.rot || 0, scale: clamp(d.scale ?? 1, 0.5, 1.6) } : { ...d, x: 2.5, y: 0, z: 2.2, scale: 1 })
  // then it was one big room; the bed end is the bedroom now, and the desk went with it
  const out = list.map((d) => {
    if (d.room) return d
    if (d.face === 'w') return { ...d, room: 'bedroom', z: clamp(d.z, 0.3, 4) }
    if (d.x < 2.45 && d.z < 2.4) return { ...d, room: 'bedroom' }
    if (d.x > 4.75 && d.z < 0.85) return { ...d, room: 'bedroom', x: clamp(d.x - 1.06, 3.9, 5.6) }
    if (d.id === 'd-monstera') return { ...d, room: 'living', x: 1.96, z: 0.42 }
    return { ...d, room: 'living', x: clamp(d.x, 1.8, LONG) }
  })
  return flat ? [...DECOR_DEFAULT, ...out.filter((d) => !DECOR_DEFAULT.some((q) => q.id === d.id))] : out
}
