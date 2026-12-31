// The furniture that can stand somewhere else: the house's own pieces, and what you bought.
// The house's own were drawn where they first stood, and everything about them (where you sit, where your feet go, what the
// camera looks at, what you bump into) is written down for that place. Moving one turns all of that by the same amount,
// always from the first place and never from the last, so nothing drifts however often it is moved.
import * as THREE from 'three'
import { START, ROOMS, DOORS, T as WALL, rect, toWorld, LOFT } from './plan'
import { SEATS, SHOTS, TOPS } from './layout'
import { THINGS, SHUT } from './things'
import { DECOR } from './props'
import { TV as SCREEN } from './tv'
import { zoned, zdir, LAMP } from './living'
import { MATTRESS } from './set'
import { Kit } from './geo'

/** at: the middle of it. size: how much floor it takes, wide and deep. tall: how high you could stand something on it. flat: you walk over it.
 *  carve: it was drawn as part of its room, so it is cut out of the drawing while the room is built. high: how far up the cut goes. inside: what is kept in it goes along. */
export const SETS = {
  sofa: { room: 'living', start: START.sofa, name: 'sofa', at: [4.93, 3.5], size: [0.86, 1.82], tall: 0.9, things: ['sofa'], seats: ['sofa'], shots: ['see-sofa', 'knit-sofa'] },
  rug: { room: 'living', start: { x: 2.25, z: 1.85, rot: 0 }, name: 'red rug', at: [5.9, 3.5], size: [4.04, 2.2], tall: 0.03, flat: true },
  low: { room: 'living', start: START.low, name: 'low table', at: [6.13, 3.5], size: [0.92, 0.92], tall: 0.4, things: ['handheld', 'tv-next'], shots: ['game'] },
  lamp: { room: 'living', name: 'floor lamp', at: [LAMP.x, LAMP.z], size: [0.36, 0.36], tall: 1.5, things: ['stand-light'] },
  bunk: { carve: true, from: 'bed', fixed: true, start: { x: 6.07, z: 4.69, rot: 180 }, base: LOFT.top - 0.005, room: 'living', name: 'bed', at: [0.73, 0.71], size: [2.28, 1.44], tall: 0.62, high: 1.5 + LOFT.top, things: ['bed', 'ladder-down', 'lie', 'covers'], seats: ['bed'], shots: ['knit-bed'] },
  night: { carve: true, from: 'bed', fixed: true, start: { x: 6.78, z: 3.68, rot: 180 }, base: LOFT.top - 0.005, inside: true, room: 'living', name: 'bedside table', at: [0.02, 1.72], size: [0.56, 0.5], tall: 0.61, high: 0.85 + LOFT.top, things: ['bedside', 'alarm'], shots: ['alarm'] },
  board: { carve: true, inside: true, room: 'living', name: 'sideboard', at: [1.32, 5.18], size: [1.5, 0.43], tall: 0.64, high: 1.35, things: ['side-left', 'side-right', 'side-drawer'] },
  study: { carve: true, from: 'desk', start: START.study, room: 'living', name: 'desk', at: [7.28, 4.86], size: [1.66, 1.1], tall: 0.77, high: 1.25, things: ['desk', 'deskchair', 'lamp-light', 'desk-left', 'desk-right'], seats: ['deskchair'], shots: ['desk', 'focus', 'page'] },
  case: { carve: true, whole: 'books', inside: true, room: 'living', name: 'bookcase', at: [5.35, 5.22], size: [1.08, 0.36], tall: 1.98, high: 2.0, things: ['books'], shots: ['books'] },
  wool: { carve: true, inside: true, room: 'living', name: 'wool basket', at: [4.73, 0.31], size: [0.4, 0.4], tall: 0.44, high: 0.7, things: ['knit'] },
  stand: { carve: true, inside: true, room: 'hall', name: 'umbrella stand', at: [0.16, 4.72], size: [0.28, 0.28], tall: 0.37, high: 1.1 },
  dresser: { carve: true, inside: true, room: 'kitchen', name: 'dresser', at: [0.95, 5.17], size: [0.98, 0.47], tall: 0.9, high: 2.5, things: ['pantry', 'hotpot'] },
  fruits: { carve: true, inside: true, room: 'kitchen', name: 'fruit stand', at: [2.05, 5.19], size: [0.94, 0.42], tall: 0.94, high: 1.4 },
  cooler: { carve: true, inside: true, room: 'kitchen', name: 'water cooler', at: [0.18, 3.5], size: [0.37, 0.37], tall: 1.1, high: 1.6, things: ['dispenser'] },
  brooms: { carve: true, inside: true, room: 'hall', name: 'broom cupboard', at: [1.25, 0.22], size: [0.92, 0.45], tall: 2.02, high: 2.1, things: ['cleaning'] },
  step: { carve: true, room: 'bath', name: 'laundry basket', at: [5.17, 0.26], size: [0.36, 0.36], tall: 0.44, high: 0.8 },
  seat: { carve: true, room: 'garden', name: 'garden bench', at: [-3.62, 4.55], size: [1.3, 0.95], tall: 0.46, high: 1.1, things: ['bench'], seats: ['bench'] },
  khat: { carve: true, room: 'garden', name: 'charpai', at: [3, 10.25], size: [2, 1.02], tall: 0.41, high: 0.85, things: ['charpai'], seats: ['charpai'] },
  dine: { room: 'kitchen', name: 'kitchen table', at: [3.9, 3.855], size: [1.5, 1.66], tall: 0.75, things: ['table', 'table2'], seats: ['table', 'table2'] },
}
const TV = { x: SCREEN.x, z: SCREEN.z }
/** How high and how low something can be and still go where a piece goes. */
const atHeight = (P, y) => { const S = P.set && SETS[P.set]; return y > (S?.base ?? (P.inside ? 0.01 : P.tall * 0.4)) && (!S || y < (S.high ?? P.tall + 0.6)) }
const copy = (v) => structuredClone(v), in0 = (S, x, z, more = 0.02) => Math.abs(x - S.at[0]) < S.size[0] / 2 + more && Math.abs(z - S.at[1]) < S.size[1] / 2 + more
/** Turns are always a quarter of the way round, so what was square to the walls stays square to them. */
export const quarter = (deg) => ((Math.round((deg || 0) / 90) % 4) + 4) % 4
const COS = [1, 0, -1, 0], SIN = [0, 1, 0, -1]
const spun = (k, x, z) => [x * COS[k] + z * SIN[k], -x * SIN[k] + z * COS[k]]
const homeOf = (S) => ({ x: S.at[0], z: S.at[1], k: 0 })
for (const S of Object.values(SETS)) {
  S.now = homeOf(S)
  for (const s of (S.shots ?? []).map((id) => SHOTS[id])) if (s.zone) { const z = s.zone; s.c = zoned(z, s.c).toArray(); s.dir = zdir(z, s.dir).toArray(); if (s.key) s.key = [zoned(z, s.key[0]).toArray(), s.key[1]]; delete s.zone } // one way of saying where: the room's own
  const things = THINGS.filter((t) => t.room === S.room && S.things?.includes(t.id))
  S.was = { shut: S.flat ? [] : (SHUT[S.room] ?? []).filter((q) => in0(S, (q[1][0] + q[2][0]) / 2, (q[1][2] + q[2][2]) / 2)).map((q) => [q, copy(q)]), things: things.map((t) => [t, copy({ stand: t.stand, box: t.box, wide: t.wide })]), seats: (S.seats ?? []).map((id) => [SEATS[id], copy(SEATS[id])]), shots: (S.shots ?? []).map((id) => [SHOTS[id], copy(SHOTS[id])]), tops: (TOPS[S.room] ?? []).filter((t) => t[0] > 0 && !S.flat && in0(S, (t[1] + t[2]) / 2, (t[3] + t[4]) / 2)).map((t) => [t, [...t]]), solids: S.flat || S.fixed ? [] : ROOMS[S.room].solids.map((q, i) => [q, i]).filter(([q]) => !q.still && (q[4] === 'o' ? in0(S, q[0], q[1]) : in0(S, (q[0] + q[2]) / 2, (q[1] + q[3]) / 2))) }
}
/** Where a point in the room was, before the piece it is on was moved. */
export function unstood(id, [x, y, z]) { const S = SETS[id], to = S.now, [a, b] = spun((4 - to.k) % 4, x - to.x, z - to.z); return [S.at[0] + a, y, S.at[1] + b] }
/** Where a point of a piece is, now that the piece stands at `to`. */
export function stood(id, [x, y, z], to = SETS[id].now) { const S = SETS[id], [a, b] = spun(to.k, x - S.at[0], z - S.at[1]); return [to.x + a, y, to.z + b] }
export const boxed = (id, [a, b], to) => { const p = stood(id, a, to), q = stood(id, b, to); return [p.map((v, i) => Math.min(v, q[i])), p.map((v, i) => Math.max(v, q[i]))] }
/** The floor a piece covers: [x0, z0, x1, z1] in its room's own metres. */
export const cover = ([w, d], { x, z, k }) => { const [a, b] = k % 2 ? [d, w] : [w, d]; return [x - a / 2, z - b / 2, x + a / 2, z + b / 2] }
const solidAt = (id, q, to) => { if (q[4] !== 'o') { const [a, b] = boxed(id, [[q[0], 0, q[1]], [q[2], 0, q[3]]], to); return [a[0], a[2], b[0], b[2]] } const p = stood(id, [q[0], 0, q[1]], to); return [p[0], p[2], ...(to.k % 2 ? [q[3], q[2]] : [q[2], q[3]]), 'o'] }

export class Sets {
  constructor(world) { this.w = world; for (const id in SETS) { SETS[id].done = null; this.#write(id, homeOf(SETS[id])) } }
  /** Everything known about a piece, for where it stands now. */
  #write(id, to) {
    const S = SETS[id], at = (p) => stood(id, p, to); S.now = to
    for (const [t, o] of S.was.things) { t.b = null; const s = at([o.stand[0], 0, o.stand[1]]); t.stand = [s[0], s[2]]; if (o.box) t.box = boxed(id, o.box, to); if (o.wide) t.wide = boxed(id, o.wide, to) }
    for (const [q, o] of S.was.shut) [q[1], q[2]] = boxed(id, [o[1], o[2]], to)
    if (id === 'bunk') { MATTRESS.home ??= copy(MATTRESS.box); const [a, , c, d] = MATTRESS.home, [p, q] = boxed(id, [[a, 0, MATTRESS.home[1]], [c, 0, d]], to); MATTRESS.box = [p[0], p[2], q[0], q[2]]; SEATS.bed.k = to.k }
    for (const [s, o] of S.was.seats) {
      s.eye = at(o.eye); s.look = at(o.look); if (o.lap) s.lap = at(o.lap)
      if (o.watch) { const a = s.look[0] - s.eye[0], b = s.look[2] - s.eye[2], c = TV.x - s.eye[0], d = TV.z - s.eye[2], sees = (a * c + b * d) / (Math.hypot(a, b) * Math.hypot(c, d) || 1) > 0.8; s.watch = sees ? o.watch : undefined; if (sees) s.look = [TV.x, o.look[1], TV.z] }
    }
    for (const [s, o] of S.was.shots) { for (const k of ['eye', 'look', 'c']) if (o[k]) s[k] = at(o[k]); if (o.dir) { const [a, b] = spun(to.k, o.dir[0], o.dir[2]); s.dir = [a, o.dir[1], b] } if (o.key) s.key = [at(o.key[0]), o.key[1]] }
    for (const [t, o] of S.was.tops) { const [a, b] = boxed(id, [[o[1], 0, o[3]], [o[2], 0, o[4]]], to); t.splice(1, 4, a[0], b[0], a[2], b[2]) }
    S.was.solids.forEach(([q, i]) => this.w.house?.put(`${S.room}${i}`, S.room, solidAt(id, q, to)))
  }
  /** What a piece is, however it came into the house. `id` is the one it is saved under. */
  piece(id) {
    if (id.startsWith('set-')) { const k = id.slice(4), S = SETS[k]; return S && { id, set: k, inside: S.inside, room: S.room, name: S.name, size: S.size, tall: S.tall, flat: S.flat, at: S.now, g: this.w.rooms[S.room]?.zone[k] } }
    const e = this.w.decor.get(id), D = DECOR[e?.d?.preset]; return D?.size ? { id, room: e.room, name: D.name.toLowerCase(), size: D.size, tall: D.tall, flat: D.flat, bought: true, price: D.price, where: D.where, seat: D.seat, at: e.pose ?? { x: e.d.x, z: e.d.z, k: quarter(e.d.rot) }, g: e.g } : null
  }
  all() { return [...Object.keys(SETS).filter((k) => !SETS[k].fixed).map((k) => `set-${k}`), ...this.w.decor.keys()].map((id) => this.piece(id)).filter((p) => p?.g && this.w.rooms[p.room]?.ready) }
  /** What stands on a piece, and goes where it goes. */
  riders(P) {
    if (P.flat) return []; const [x0, z0, x1, z1] = cover(P.size, P.at)
    return [...this.w.hands.items.values()].filter((i) => { const p = i.g.position; return i.room === P.room && !i.gone && !i.fly && p.x > x0 - 0.02 && p.x < x1 + 0.02 && p.z > z0 - 0.02 && p.z < z1 + 0.02 && atHeight(P, p.y) })
  }
  /** Puts a piece somewhere, with `list` on top of it. Only the look of it: see `settle`. */
  shift(P, to, list = []) {
    const w = this.w, was = P.at, k = (to.k - was.k + 4) % 4, q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), (k * Math.PI) / 2), go = (p) => { const [a, b] = spun(k, p.x - was.x, p.z - was.z); p.x = to.x + a; p.z = to.z + b }
    if (P.set) { const S = SETS[P.set], [a, b] = spun(to.k, S.at[0], S.at[1]); P.g.position.set(to.x - a, 0, to.z - b); P.g.rotation.y = (to.k * Math.PI) / 2; S.now = to } else { P.g.position.set(to.x, 0, to.z); P.g.rotation.set(0, (to.k * Math.PI) / 2, 0); const e = w.decor.get(P.id); if (e) e.pose = to }
    for (const i of list) { go(i.g.position); i.g.quaternion.premultiply(q) }
    P.at = to; w.dirty.add(P.room); w.wake()
  }
  /** The house's own pieces, as they were left. What had been carried off is already where it was put, so only what belongs on them comes along. */
  place(d) {
    const P = this.piece(d.id); if (!P?.g || !P.set || (SETS[P.set].fixed && !SETS[P.set].start)) return; const to = { x: d.x, z: d.z, k: quarter(d.rot) }, S = SETS[P.set]
    if (S.done && S.done.x === to.x && S.done.z === to.z && S.done.k === to.k && P.g.userData.stood) return
    const from = P.g.userData.stood ?? homeOf(S), list = this.riders({ ...P, at: S.now }).filter((i) => !i.away && !i.decor); this.shift(P, to, list); this.settle(P, from, list)
  }
  /** It stays there: what you bump into, where you sit, the light, and where the things on it belong. */
  settle(P, from, list = []) {
    const w = this.w, to = P.at, k = (to.k - from.k + 4) % 4, q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), (k * Math.PI) / 2), [x0, z0, x1, z1] = cover(P.size, from), go = (p) => { const [a, b] = spun(k, p.x - from.x, p.z - from.z); p.x = to.x + a; p.z = to.z + b }, on = (p) => !P.flat && p.x > x0 - 0.02 && p.x < x1 + 0.02 && p.z > z0 - 0.02 && p.z < z1 + 0.02 && atHeight(P, p.y)
    for (const i of w.hands.items.values()) if (i.home?.room === P.room && !i.decor && on(i.home.p)) { go(i.home.p); i.home.q.premultiply(q); if (i.base) { go(i.base); i.baseQ.premultiply(q) } }
    for (const i of list) { w.hands.moved(i); if (i.decor) { const g = i.g; w.hooks.moved?.(i.decor, { room: P.room, x: g.position.x, y: g.position.y, z: g.position.z, rot: (new THREE.Euler().setFromQuaternion(g.quaternion, 'YXZ').y * 180) / Math.PI }) } }
    w.grub.carry(P.room, on, go)
    for (const id of (P.set && SETS[P.set].things) || []) { const p = w.parts[id]; if (!p?.travel) continue; p.travel0 ??= p.travel; const [a, b] = spun(to.k, p.travel0[0], p.travel0[2]); p.travel = [a, p.travel0[1], b] } // a drawer pulls out the way its piece now faces
    if (P.set) { this.#write(P.set, to); SETS[P.set].done = to; P.g.userData.stood = to; this.#lights(P.set) } else if (!P.flat) w.house.put(P.id, P.room, cover(P.size, to))
    w.pets.clear(P.room, cover(P.size, to), P.flat); this.#floor(P.room)
  }
  /** While a room is built: takes the parts of a drawing that lie inside a piece's outline, and gives them to that piece. `turn`: how the drawing itself is stood in the room. */
  carve(room, K, turn, zone) {
    const o = this.w.rooms[room], b = new THREE.Box3(), list = Object.entries(SETS).filter(([, S]) => S.carve && S.room === room); if (!list.length) return
    const cuts = list.map(([k, S]) => [k, outline(S), new Kit(K.M)])
    for (const [bin, all] of Object.entries(K.bins)) {
      K.bins[bin] = all.filter((g) => { g.computeBoundingBox(); b.copy(g.boundingBox); if (turn) b.applyMatrix4(turn); const c = cuts.find((q) => (!SETS[q[0]].from || SETS[q[0]].from === zone) && q[1].containsBox(b)); /* the bed and the desk are cut only out of their own drawings */ if (!c) return true; if (turn) g.applyMatrix4(turn); (c[2].bins[bin] ??= []).push(g); return false })
      if (!K.bins[bin].length) delete K.bins[bin]
    }
    for (const [k, , kit] of cuts) if (Object.keys(kit.bins).length) o.zone[k].add(kit.build())
  }
  /** And whatever was put there separately: doors, drawers, a lamp. What can be picked up isn't fixed to it, and stays out. */
  gather(room) {
    const o = this.w.rooms[room], b = new THREE.Box3(), b2 = new THREE.Box3(), list = Object.entries(SETS).filter(([, S]) => S.carve && S.room === room), own = new Set(Object.keys(SETS).map((k) => o.zone[k])); if (!list.length) return
    o.scene.updateMatrixWorld(true); const back = o.root.matrixWorld.clone().invert()
    for (const [k, S] of list) if (S.whole) o.zone[k].attach(o.zone[S.whole])
    const from = [...o.root.children, ...['bed', 'desk'].flatMap((z) => o.zone[z]?.children ?? [])]
    for (const g of from) {
      if (own.has(g) || Object.values(o.zone).includes(g) || g.isLight || g.userData.loose || g.userData.air || !(g.isMesh || g.isGroup)) continue
      if (g === this.w.deskThings) { o.zone.study.attach(g); continue } // what is set out on the desk goes where the desk goes
      b.makeEmpty(); g.traverseVisible((m) => m.geometry && !m.isInstancedMesh && (m.geometry.boundingBox ?? m.geometry.computeBoundingBox(), b.union(b2.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld)))); b.applyMatrix4(back); if (b.isEmpty()) continue
      const hit = list.find(([, S]) => outline(S, 0.1).containsBox(b)); if (hit) o.zone[hit[0]].attach(g)
    }
  }
  onRug(room, x, z) { for (const P of this.all()) if (P.flat && P.room === room) { const [a, b, c, d] = cover(P.size, P.at); if (x > a && x < c && z > b && z < d) return true } return false }
  first(k) { const S = SETS[k]; return S.start ? { x: S.start.x, z: S.start.z, k: quarter(S.start.rot) } : homeOf(S) }
  gone(id, room) { this.w.house.put(id, room, null); this.#floor(room) }
  /** The soft shade on the floor, the surfaces things can be put on, and the light in the room. */
  #floor(room) { const w = this.w, o = w.rooms[room]; if (!o) return; o.foot?.map.dispose(); o.foot = null; w.hands.forget(room); w.refresh(room, true) }
  #lights(id) {
    const w = this.w, l = w.rooms[SETS[id].room].L, at = (p) => stood(id, p)
    if (id === 'lamp' && l.lamp) { l.lamp.position.set(...at([LAMP.x, 1.46, LAMP.z])); l.lamp.target.position.set(l.lamp.position.x, 0, l.lamp.position.z).lerp(new THREE.Vector3(1.7, 0, 2.3), 0.25) }
    if (id === 'study') w.setDesk(w.want.desk)
    if (id === 'dine' && l.main) { l.main.position.set(...at([3.6, 1.71, 3.5])); w.lampT = null }
  }
  /* ------------------------------------------------------------ may it stand here? */
  /** Everywhere you could walk to in the house from the front door, and what in this room you could not get at. */
  #cut(room, own) {
    const h = this.w.house, W = h.w, seen = new Uint8Array(h.g.length), c0 = h.near(...toWorld('hall', 1.02, 2.8)); if (!c0) return new Set(['hall'])
    const stack = [c0[1] * W + c0[0]]; seen[stack[0]] = 1
    while (stack.length) { const i = stack.pop(); for (const j of [i % W ? i - 1 : -1, i % W < W - 1 ? i + 1 : -1, i - W, i + W]) if (j >= 0 && j < seen.length && !seen[j] && !h.g[j]) { seen[j] = 1; stack.push(j) } }
    const out = new Set(), ask = (id, x, z, far) => { const c = h.near(x, z), p = c && h.at(...c); if (!c || !seen[c[1] * W + c[0]] || Math.hypot(p[0] - x, p[1] - z) > far) out.add(id) }
    for (const d of Object.values(DOORS)) for (const s of [-1, 1]) if ((s < 0 ? d.a : d.b) === room) ask(d.name, d.mid[0] + d.n[0] * s * 0.6, d.mid[1] + d.n[1] * s * 0.6, 0.35)
    for (const t of THINGS) if (t.room === room && t.stand && !own?.includes(t.id)) ask(t.id, ...toWorld(room, ...t.stand), 0.62)
    return out
  }
  /** Nothing if a piece can stand at `to` in this room, and otherwise why not. */
  bad(P, room, to) {
    const h = this.w.house, [x0, z0, x1, z1] = cover(P.size, to), [a, b, c, d] = ROOMS[room].size, r = rect(room, [x0, z0, x1, z1]), e = 0.015
    if (P.set && P.room !== room) return 'It belongs in its own room'; if (P.where && !P.where.includes(room)) return P.where.includes('garden') ? 'That one goes outside' : 'That one goes inside'
    if (x0 < a - e || z0 < b - e || x1 > c + e || z1 > d + e) return 'Too close to the wall'; if (P.flat) return null
    const own = P.set ? SETS[P.set].was.solids.map(([, i]) => `${P.room}${i}`) : [P.id], m = h.rooms.find((q) => q.id === room)
    const hit = (q) => (q[4] === 'o' ? r[2] > q[0] - q[2] + e && r[0] < q[0] + q[2] - e && r[3] > q[1] - q[3] + e && r[1] < q[1] + q[3] - e : r[2] > q[0] + e && r[0] < q[2] - e && r[3] > q[1] + e && r[1] < q[3] - e)
    if ([...m.s, ...m.soft].some((q) => !own.includes(q.key) && hit(q))) return 'Something is in the way'
    if (room === 'living' && this.w.pets.beds?.some((q) => { const s = q.visible && toWorld(room, q.position.x, q.position.z); return s && s[0] > r[0] - 0.2 && s[0] < r[2] + 0.2 && s[1] > r[1] - 0.2 && s[1] < r[3] + 0.2 })) return 'A pet sleeps there'
    if (h.leaf.some((l) => l.room === room && hit(l.r)) || Object.values(DOORS).some((o) => (o.a === room || o.b === room) && hit([o.mid[0] - (o.along[0] * o.w) / 2 - o.n[0] ** 2 * (WALL + 0.62), o.mid[1] - (o.along[1] * o.w) / 2 - o.n[1] ** 2 * (WALL + 0.62), o.mid[0] + (o.along[0] * o.w) / 2 + o.n[0] ** 2 * (WALL + 0.62), o.mid[1] + (o.along[1] * o.w) / 2 + o.n[1] ** 2 * (WALL + 0.62)]))) return 'A door opens there'
    // stand it there for a moment, and see whether you could still get about
    const feet = P.set ? SETS[P.set].was.things.map(([, o]) => { const s = stood(P.set, [o.stand[0], 0, o.stand[1]], to); return [s[0], s[2]] }) : [front(P, to)]
    const things = P.set ? SETS[P.set].things : null, back = own.map((k) => m.s.find((q) => q.key === k)).filter(Boolean), try1 = (on) => { for (const k of own) h.put(k, room, null); if (on) h.put('trial', room, [x0, z0, x1, z1]); const l = this.#cut(room, things); if (on && P.set !== 'low' && (P.seat || things) && !feet.some((f) => { const q = toWorld(room, ...f), c = h.near(...q), p = c && h.at(...c); return p && h.room(...p) === room && Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.35 })) l.add('feet'); h.put('trial', room, null); return l }
    const before = try1(false), after = try1(true); for (const q of back) h.back(room, q)
    if (after.has('feet')) return 'You couldn’t get to it there'
    if ([...after].some((id) => !before.has(id))) return 'You couldn’t get past'
    return null
  }
  /** The nearest free place to a point, or nothing if the room is full. */
  find(P, room, x, z) {
    for (let r = 0; r < 6; r += 0.3) for (let i = 0; i < (r ? 12 : 1); i++) { const to = { x: snap(x + Math.cos(i * 0.5236) * r), z: snap(z + Math.sin(i * 0.5236) * r), k: 0 }; for (const k of P.flat ? [0] : [0, 1, 2, 3]) if (!this.bad(P, room, { ...to, k })) return { ...to, k } }
    return null
  }
  /** Somewhere to sit that you bought: what the eye sees, and where your feet go to get in. */
  seats(room) {
    const out = []; for (const [id, e] of this.w.decor) {
      const D = DECOR[e.d?.preset]; if (e.room !== room || !D?.seat || !e.pose) continue; const to = e.pose, key = `seat-${id}`, p = ([x, y, z]) => { const [a, b] = spun(to.k, x, z); return [to.x + a, y, to.z + b] }
      if (e.seatAt !== to) { e.seatAt = to; const [x0, z0, x1, z1] = cover(D.size, to); SEATS[key] = { room, top: D.seat.top, eye: p([0, D.seat.top + 0.625, D.seat.z ?? 0]), look: p([0, D.seat.top + 0.5, 4]) }; e.T = { id: key, room, scene: key, label: 'Sit down', name: D.name, box: [[x0, 0.05, z0], [x1, D.tall, z1]], stand: front({ size: D.size }, to), look0: e.g } }
      out.push(e.T)
    } return out
  }
}
const outline = (S, more = 0.012) => new THREE.Box3(new THREE.Vector3(S.at[0] - S.size[0] / 2 - more, S.base ?? -0.02, S.at[1] - S.size[1] / 2 - more), new THREE.Vector3(S.at[0] + S.size[0] / 2 + more, (S.high ?? S.tall + 0.03), S.at[1] + S.size[1] / 2 + more))
/** In front of a seat. */
const front = (P, to) => { const [a, b] = spun(to.k, 0, P.size[1] / 2 + 0.32); return [to.x + a, to.z + b] }
export const STEP = 0.1, snap = (v) => Math.round(v / STEP) / 10
