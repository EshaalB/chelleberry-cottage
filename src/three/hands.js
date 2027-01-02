// Picking things up, carrying them about the house and putting them down where they fit.
// One thing at a time. Everything remembers its own place, so it can always go back.
import { ease, clamp, glide, damp } from './geo'
import * as THREE from 'three'
import { Space } from './space'
import { inWay, shoulders, shut } from './ajar'
import { HOB, TOWEL_HOOK, ROOMS, DOORS, toWorld, toLocal, vector, point, side , worldBox } from './plan'
import { GARDEN, ICE as FROZEN, pondAt, pondQ } from './garden'
import { BATH } from './bath'
import { SINK } from './kitchen'
import { SETS as HOUSE, stood } from './sets'
import { SHUT } from './things'
import { unstood } from './sets'
import { spill } from './fittings'
import { ripple } from './weather'
import { DISP, RACK, SERVED, slot, soil, holds } from './dishes'
import { solidBox } from './aim'
import { tasty } from './materials'
import * as P from './props'
import { edible, bitable, peeled } from './eat'
import { jet } from './water'
import { COOK, bakes, MOST as FULL, becomes, broth, cooks, ready, named, pieces, eater, shell } from './cook'
import { single } from './plants'
import { ONE as GROWN } from '../services/growth'
import { flame, steam, time } from './fx'
import { halo } from './cosy'
import { USES, GEL } from '../content/uses'

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V3(0, 1, 0)
const ONE = { ...GROWN, banana: 'banana', peel: 'banana peel', shell: 'eggshell' }
/** What a thing is made of, by its name, for the sound it makes when it is taken up or put down. */
const stuff = (it) => { const n = `${it.id} ${it.name}`; return it.soft || /towel|cloth|cushion|pillow|blanket|yarn|wool|sock|shirt/.test(n) ? 'cloth' : /glass|jar|bottle|vase/.test(n) ? 'glass' : /\bpan\b|\bpot\b|kettle|\btin\b|\bcan\b|spoon|fork|knife|trowel|whisk|scissors|bucket|tray-m|\bkeys\b/.test(n) && !/wooden|teapot|sugar|clay|plant/.test(n) ? 'metal' : it.dish || /cup|mug|plate|bowl|saucer|teapot|jug|sugar|soap/.test(n) && !/wooden/.test(n) ? 'china' : /book|card|letter|paper|page/.test(n) ? 'paper' : food(it) ? 'food' : 'wood' }
const REACH = 1.85, MOST = 24, SETS = 6, NAME = { tea: 'cup', cocoa: 'cup', milk: 'cup', matcha: 'cup', ramen: 'bowl', soup: 'bowl', yogurt: 'bowl', salad: 'bowl', lemon: 'glass', toast: 'plate' }
const STALK = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, Math.PI / 2 - 0.12)) // on end in your hand
const VERB = { yogurt: 'Eat some yogurt', salad: 'Eat some salad', soup: 'Eat some soup', ramen: 'Eat some ramen', toast: 'Eat some toast' }, today = () => new Date().toLocaleDateString('en-CA')
const OVEN = SHUT.kitchen.find((q) => q[0] === 'oven'), SHELF = [1.22, 1.48], TAN = ['#ffffff', '#f4dab0', '#4a3324'].map((c) => new THREE.Color(c)), GOLD = new THREE.Color(1.9, 1.75, 1.2) // the two places on the oven's rack, along the wall
const inOven = (it) => it.oven && it.room === 'kitchen' && !it.gone && !it.fly // not in your hand, on the way out
const within = ([, a, b], x, y, z) => x > a[0] && x < b[0] && y > a[1] && y < b[1] && z > a[2] && z < b[2]

// arranged things and the cake are kept the right way up
// what your hands do in the world: filling and pouring stop short when you walk off, moving about just finishes
/** Where a glass stands under the panel in the freezer door. */
const ICE = [0.676, 1.044, 2.958]
const HALF = new Set(['draw', 'wash', 'pour', 'milk', 'empty', 'fill', 'stir']), WHOLE = new Set(['hand', 'level', 'tip', 'back', 'lie', 'tap', 'over', 'drip', 'fall', 'slide'])
const ONEWAY = (it) => Boolean(it.decor) || /cake$/.test(it.id)
/** What things can lie in or on: how wide it is inside, how high its floor, and how far a heap may stand above the brim. */
const hollow = (o) => {
  const flat = ['plate', 'saucer', 'board', 'chopping board'].includes(o.dish ?? '') || /plate|saucer|board|baking tray/.test(o.name), deep = ['bowl', 'mug', 'glass', 'cup', 'pan'].includes(o.dish) || o.id === 'bowl' || o.deep
  if ((!flat && !deep) || !o.size || o.id === 'cup' || (o.in?.length && !flat) || o.full > 0.02 || o.tip) return null
  return flat ? { r: Math.min(o.size.x, o.size.z) / 2, y: o.size.y * 0.75, heap: 0.09, on: true } : { r: Math.min(o.size.x, o.size.z) / 2 * 0.84, y: 0.014, heap: o.dish === 'bowl' || o.id === 'bowl' ? 0.05 : 0.01 }
}
/** What is in your hand, and the hand itself, always stands in front of the room: walls and furniture never cut into them. Among themselves they still cover each other as they should. */
export function near(g, w, on = true) {
  g.traverse((m) => {
    if (!m.isMesh || (m.onBeforeRender !== THREE.Object3D.prototype.onBeforeRender && !m.userData.near)) return
    m.userData.near = on; m.receiveShadow = !on // so near the eye, the shadow map's own squares would show
    if (on) { m.onBeforeRender = (r, s, c) => { if (c === w.cam && !w.body.close) r.getContext().depthRange(0, 0.12) }; m.onAfterRender = (r) => r.getContext().depthRange(0, 1) } else { delete m.onBeforeRender; delete m.onAfterRender }
  })
}
const inHand = (it, g) => ({ it, k: 0, p: g.position.clone(), q: g.quaternion.clone(), pour: 0, sweep: 0, sway: 0, lift: 0, pull: 1 })
/** How high a thing's top is over any point of the floor, below y: its faces sorted into squares of 8 mm once, so that asking hundreds of times costs nothing. */
const CELL = 0.008
function topOf(g) {
  const cells = new Map(), T = [], a = V3(), b = V3(), c = V3(), key = (i, j) => i * 100003 + j
  g.traverse((m) => {
    if (!m.isMesh || m.isInstancedMesh) return; const { index: I, attributes: { position: P } } = m.geometry, two = [m.material].flat()[0].side === THREE.DoubleSide
    for (let i = 0, n = I ? I.count : P.count; i + 2 < n; i += 3) {
      for (const [k, q] of [[0, a], [1, b], [2, c]]) q.fromBufferAttribute(P, I ? I.getX(i + k) : i + k).applyMatrix4(m.matrixWorld)
      const up = (b.z - a.z) * (c.x - a.x) - (b.x - a.x) * (c.z - a.z); if (Math.abs(up) < 1e-12 || (up < 0 && !two)) continue
      const t = T.length; T.push([a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z, up]); const lo = (k) => Math.floor(Math.min(a[k], b[k], c[k]) / CELL), hi = (k) => Math.floor(Math.max(a[k], b[k], c[k]) / CELL)
      for (let x = lo('x'); x <= hi('x'); x++) for (let z = lo('z'); z <= hi('z'); z++) { const k = key(x, z), l = cells.get(k); l ? l.push(t) : cells.set(k, [t]) }
    }
  })
  return (x, z, under) => { let y = -Infinity; for (const i of cells.get(key(Math.floor(x / CELL), Math.floor(z / CELL))) ?? []) { const [ax, ay, az, bx, by, bz, cx, cy, cz, up] = T[i], u = ((bz - z) * (cx - x) - (bx - x) * (cz - z)) / up, v = ((cz - z) * (ax - x) - (cx - x) * (az - z)) / up, w = 1 - u - v; if (u < 0 || v < 0 || w < 0) continue; const h = u * ay + v * by + w * cy; if (h <= under && h > y) y = h } return y }
}
export class Hands {
  constructor(world) { this.w = world; this.items = new Map(); this.held = null; this.spaces = {}; this.saved = {}; this.eaten = {}; this.grime = {}; this.food = {}; this.told = new Set(); this.spot = null; this.tan = new THREE.Color() }
  get full() { return Boolean(this.held) }
  /** Something you could throw, turn or tip over. */
  get movable() { const it = this.held?.it; return Boolean(it && !this.busy && !it.aim && it.id !== 'can') }
  has(id) { return this.held?.it.id === id }

  /* ------------------------------------------------------------ what there is */
  /** Finds what can be lifted in a room that has just been built. */
  async learn(o) { const all = []; let t = performance.now(); o.root.traverse((g) => { if (g.userData.loose) all.push(g) }); for (const g of all) { this.add(g, o.id, g.userData.loose); if (performance.now() - t > 6) { await new Promise((ok) => setTimeout(ok)); t = performance.now() } } const still = []; for (const it of all.map((g) => this.items.get(g.userData.loose.id)).sort((a, b) => a.home.p.y - b.home.p.y)) { if (it.on.length) { const y = this.#lie(it, it.home.p, it.home.q, o.id, still.filter((k) => Math.hypot(k.home.p.x - it.home.p.x, k.home.p.z - it.home.p.z) < 0.35)); if (Math.abs(y - it.home.p.y) < 0.09) { it.home.p.y = it.g.position.y = y; it.base.copy(it.home.p); this.#box(it) } } still.push(it); if (performance.now() - t > 6) { await new Promise((ok) => setTimeout(ok)); t = performance.now() } } // each fruit settles on the bowl and on the ones below it
    for (const p of Object.values(this.w.parts)) if ((p.travel || p.swing) && p.room === o.id) this.slide(p.id, p.k); this.settle() }
  /** What lies in a drawer goes in and out with it, and so does the place it belongs. */
  slide(id, k) {
    const part = this.w.parts[id], { travel: t, swing: s, stow: S } = part ?? {}; if (!t && !s) return
    if (S) { // a drawer you fill yourself: whatever is lying in it rides along. S is where it was drawn; the desk may stand elsewhere
      const was = part.at ?? (k || 1), by = k - was, z = S.T * was; part.at = k
      if (by) for (const it of this.items.values()) {
        const q = it.g.position; if (it.room !== part.room || it.fly || it === this.held?.it || Math.abs(q.y + it.low - S.y) > 0.025) continue
        const [x, , a] = unstood(S.set, q.toArray()); if (x < S.x0 || x > S.x1 || a < S.z0 + z - 0.02 || a > S.z1 + z || (!k && a >= S.z0)) continue
        q.x += t[0] * by; q.z += t[2] * by; this.moved(it)
      }
    }
    const turn = s && new THREE.Quaternion().setFromAxisAngle(UP, s.max * k), pin = s && V3(s.at[0], 0, s.at[1]) // on a door it goes round the hinge
    for (const it of this.items.values()) if (it.drawer === id) {
      if (s) { it.home.p.copy(it.base).sub(pin).applyQuaternion(turn).add(pin); it.home.q.copy(turn).multiply(it.baseQ) } else it.home.p.copy(it.base).add(V3(...t).multiplyScalar(k))
      if (!it.away && it.room) { it.g.position.copy(it.home.p); if (s) it.g.quaternion.copy(it.home.q); this.moved(it) }
    }
  }
  add(g, room, { id, name, on = [], ...rest }) {
    const it = { id, name, on, g, room, away: false, ...(USES[id] ?? USES[id.replace(/-s?\d+$/, '')]), ...rest }; if (!it.list) tasty(g, food(it)?.airy ? 'bread' : Boolean(food(it) || cooks(it)))
    this.#lift(g, this.w.rooms[room].root); it.home = { room, p: g.position.clone(), q: g.quaternion.clone() }; it.base = it.home.p.clone(); it.baseQ = it.home.q.clone()
    g.traverse((m) => { if (m.isMesh) m.userData.cast = m.castShadow })
    this.#measure(it); this.items.set(id, it); this.#box(it)
    if (it.dish) this.#soil(it, this.grime[id] ?? it.mess ?? 0)
    return it
  }
  // from one parent to another without moving
  #lift(g, to) { this.lifted = this.items.get([...this.items].find(([, i]) => i.g === g)?.[0]) ?? null; if (g.parent !== to) to.attach(g) }
  /** Something just picked: a new loose thing, straight into your hand. False if there are too many about already. */
  pickUp(c, p, s, ry) {
    const mine = [...this.items.values()].filter((i) => i.crop); if (this.held || this.busy) return false
    if (mine.length >= MOST) { this.w.hooks.say?.(`There are ${MOST} picked things about the house already. Eat a few first`); return false }
    let n = 0; while (this.items.has(`crop-${c}-${n}`)) n++
    this.#crop(`crop-${c}-${n}`, 'garden', s, (g) => { g.position.set(...p); g.rotation.y = ry }); this.take(`crop-${c}-${n}`); return true
  }
  #crop(id, room, s, pose) {
    const c = id.split('-')[1], M = this.w.wear, g = c === 'shell' ? shell(M) : c === 'banana' ? this.w.bananas.userData.one(+id.split('-')[2]).g : c === 'peel' ? peeled(M) : single(M, c, s)
    if (c === 'peel') g.userData.flesh.visible = false
    pose(g)
    this.w.rooms[room].root.add(g)
    return this.add(g, room, { id, name: ONE[c], crop: c, up: 'pluck', away: true, hold: c === 'carrots' ? 1.2 : 0.35, ...(c === 'banana' || c === 'peel' ? { up: 'pick', stand: STALK } : c === 'shell' ? { up: 'pick', level: true } : {}) })
  }
  /** One off the bunch, the very one that was hanging there. */
  async #pull(it) {
    const i = it.done ?? 0, w = this.w; let n = i; while (this.items.has(`crop-banana-${n}`)) n += 5
    if (this.held || this.busy || i >= 5) return
    it.g.updateWorldMatrix(true, false); const root = w.rooms[it.room].root, p = root.worldToLocal(it.g.localToWorld(w.bananas.userData.one(n).at))
    it.done = i + 1; it.g.userData.left(5 - it.done)
    this.#crop(`crop-banana-${n}`, it.room, 1, (g) => g.position.copy(p)); this.#finish(it)
    return this.take(`crop-banana-${n}`)
  }
  /** Skin first. The banana in your hand is changed for the same one opened. */
  async #peel(h) {
    const w = this.w, { it } = h, old = it.g, g = peeled(w.wear); this.busy = true
    g.userData.peel(0); g.position.copy(old.position); g.quaternion.copy(old.quaternion); old.parent.add(g); old.removeFromParent()
    it.g = g; it.open = true; g.traverse((m) => { if (m.isMesh) m.userData.cast = m.castShadow }); this.#shade(it, false); this.ahead(g); w.hooks.sound?.('paper')
    await w.animate(0.9, (k) => { h.lift = Math.sin(k * Math.PI) * 0.35; g.userData.peel(ease(k)); w.wake() }, 'peel')
    this.busy = false; w.emit()
  }
  atHome(id) { const it = this.items.get(id); return Boolean(it && !it.away && it.room) }
  #measure(it) {
    const b = new THREE.Box3(), g = it.g, p = g.position.clone(), q = g.quaternion.clone(), up = g.parent
    up.remove(g); it.riders?.forEach((k) => g.remove(k.it.g))
    g.position.set(0, 0, 0); const seen = g.visible; g.visible = true // something hidden still has a size; without one it came to rest nowhere at all
    g.quaternion.copy(this.#base(it))
    g.updateMatrixWorld(true)
    solidBox(b, g); g.visible = seen
    it.riders?.forEach((k) => g.add(k.it.g)); up.add(g)
    g.position.copy(p)
    g.quaternion.copy(q)
    g.updateMatrixWorld(true)
    const s = b.getSize(V3()); it.c = b.getCenter(V3()); it.size = s; it.low = b.min.y; it.tall = s.y; it.r = Math.max(0.018, Math.max(s.x, s.z) / 2 * 0.92)
  }
  /** How it is held or stands before it is turned to face anywhere: its own pose, and whatever you have done to it since. */
  #base(it) { const q = it.level ? new THREE.Quaternion() : it.home.q.clone(); return it.tip ? q.premultiply(it.tip) : q }
  #straight(it) { if (it?.tip) { it.tip = null; this.#measure(it) } }
  /** Turning what you hold: a is round, b is over. Things that only stand one way only go round. */
  turn(a, b) {
    const it = this.held?.it; if (!it || this.busy || it.aim || it.id === 'can') return
    const q = new THREE.Quaternion(); it.tip = (it.tip ?? new THREE.Quaternion()).clone().premultiply(q.setFromAxisAngle(UP, a))
    if (!ONEWAY(it)) it.tip.premultiply(q.setFromAxisAngle(V3(1, 0, 0), b)).normalize()
    this.#measure(it); this.#spill(it); this.w.wake()
  }
  /** Over it goes, or back again. */
  async flip() {
    const w = this.w, it = this.held?.it; if (!it || this.busy || it.aim || it.id === 'can') return
    if (ONEWAY(it)) return w.hooks.say?.('That only stands one way')
    const a = (it.tip ?? new THREE.Quaternion()).clone(), q = new THREE.Quaternion(); this.busy = true
    await w.animate(0.55, (k) => { it.tip = q.setFromAxisAngle(V3(0, 0, 1), Math.PI * ease(k)).multiply(a).clone(); this.#measure(it); if (k > 0.6) this.#spill(it); w.wake() }, 'flip')
    if (Math.abs(it.tip.w) > 0.9999) this.#straight(it)
    this.busy = false; w.emit()
  }
  /** A quarter of a quarter turn, for when you press the key instead of holding it. */
  async nudge() { const w = this.w; if (!this.held || this.busy) return; let was = 0; await w.animate(0.22, (k) => { this.turn((ease(k) - was) * Math.PI / 4, 0); was = ease(k) }, 'nudge') }
  /** What was in it runs out once it is far enough over. sure: whatever the angle. */
  #spill(it, sure) {
    if (it.riders && (sure || V3(0, 1, 0).applyQuaternion(this.#base(it)).y < 0.5)) this.#scatter(it)
    const w = this.w, made = it.id === 'cup' && it.left > 0, wet = it.full > 0.02 || made || (it.id === 'kettle' && w.kettleFull); if (!wet && !it.in?.length) return
    if (!sure && V3(0, 1, 0).applyQuaternion(this.#base(it)).y > 0.2) return
    const p = it.g.getWorldPosition(V3()), col = made ? P.DRINKS[it.kind].liquid ?? '#7f9a4a' : typeof it.white === 'string' ? it.white : it.white ? '#f3eee2' : '#d3e4e6'
    if (it.in?.length) { this.#dish(it, []); if (it.dish) this.#soil(it, 1) }
    if (it.full > 0.02) this.#level(it, 0)
    if (it.id === 'kettle') { w.kettleFull = false; w.kettleHot = 0 }
    if (made) { it.left = 0; it.g.userData.set(0, 0); w.hooks.served?.({ kind: it.kind, left: 0, at: 'hand', made: it.born }) }
    if (!this.drops) this.drops = spill(70)
    const scene = w.rooms[w.eyeRoom].scene; if (this.drops.parent !== scene) scene.add(this.drops)
    this.drops.userData.burst(p.toArray(), 40, col, 0.35, 0.01 + (w.foot ?? 0)); w.hooks.sound?.('pour', { dur: 0.7, gain: 0.7 }); w.spilt?.(p.x, p.z, col)
  }

  /* ------------------------------------------------------------ throwing */
  /** What the thing in your hand would hit if you threw it now. Near enough to something open, it is meant to go in. */
  #target() {
    const w = this.w, room = w.place, { it } = this.held, s = this.space(room), l = w.sightline, [x, z] = toLocal(room, l.origin.x, l.origin.z), o = V3(x, l.origin.y, z), d = vector(room, l.direction.toArray()).normalize()
    let hit = s?.ray(o, d, 16, (a, b, c) => this.#closed(room, a, b, c))
    // through an open door, and on into the next room
    for (let at = room, i = 0; hit && !hit.top && i < 2; i++) {
      const out = this.#gate(at, ...toWorld(room, hit.x, hit.z), hit.y, 0.05); if (!out) break
      const n = out.a === at ? out.b : out.a, t0 = hit.t + 0.05, q = V3(...toWorld(room, o.x + d.x * t0, o.z + d.z * t0).toSpliced(1, 0, o.y + d.y * t0)), [a, b] = toLocal(n, q.x, q.z), h = this.space(n)?.ray(V3(a, q.y, b), vector(n, l.direction.toArray()).normalize(), 12, (e, f, c) => this.#closed(n, e, f, c)), t = t0 + (h?.t ?? 4)
      hit = { t, x: o.x + d.x * t, y: h?.y ?? o.y + d.y * t, z: o.z + d.z * t, top: h?.top }; at = n; if (!h) break
    }
    const far = hit?.t ?? 9, m = V3(); let best = null
    const holes = [w.bin.mouth(it, room), ...w.laundry.mouths(it, room), ...[...this.items.values()].filter((q) => q.room === room && this.#fits(it, q)).map((q) => ({ x: q.g.position.x, y: q.box.max.y, z: q.g.position.z, r: hollow(q).r }))]
    for (const h of holes) if (h) {
      m.set(h.x, h.y, h.z).sub(o); const t = m.dot(d), off = m.addScaledVector(d, -t).length()
      if (t > 0.3 && t < far + 0.7 && off < h.r + 0.07 && !(off / t > best?.off)) best = { off: off / t, x: h.x, y: h.y + 0.03, z: h.z, hole: true, top: true }
    }
    return best ?? (hit ? { x: hit.x, y: hit.y, z: hit.z, top: hit.top } : { x: o.x + d.x * far, y: o.y + d.y * far, z: o.z + d.z * far, top: false })
  }
  /** The open doorway this point is in, if it is in one. Everything in the world's metres. */
  #gate(room, x, z, y, r = 0) { return Object.values(DOORS).find((d) => (d.a === room || d.b === room) && this.w.doors[d.id]?.k > 0.5 && y > -0.05 && y < d.h - r && Math.abs(side(d, x, z)) < 0.5 && Math.abs((x - d.mid[0]) * d.along[0] + (z - d.mid[1]) * d.along[1]) < d.w / 2 - r) }
  /** Out of one room and into the next, still flying. */
  #hop(it, to) {
    const f = it.fly, turn = ROOMS[f.room].r !== ROOMS[to].r, [x, z] = toLocal(to, ...toWorld(f.room, f.p.x, f.p.z)); f.p.set(x, f.p.y, z)
    if (turn) { f.v.x *= -1; f.v.z *= -1; f.axis.x *= -1; f.axis.z *= -1 }
    this.#lift(it.g, this.w.rooms[to].root); f.room = to; this.space(to); this.ahead(it.g)
  }
  /** Away it goes, to the very thing you are looking at. k: how hard, 0 to 1: harder is faster and flatter, not further. */
  throw(k = 0.4) {
    const w = this.w, h = this.held; if (!h || this.busy) return
    const { it } = h
    if (it.decor || (ONEWAY(it) || ['can', 'hose'].includes(it.id))) return w.hooks.say?.('That’s one to put down gently')
    const to = this.#target(), loads = it.riders; this.held = null; this.spot = null; this.back = false; this.ring(null)
    this.#launch(it, (p) => {
      const q = V3(to.x, to.y + (to.top ? Math.min(it.r, it.tall / 2) : 0), to.z).sub(p), l = q.length(), t = clamp(l / (4.5 + 8 * k), 0.14, 1.8), T = to.hole ? Math.max(t, 0.36 + 0.07 * l) : t
      return q.divideScalar(T).setY(q.y + 4.9 * T)
    }, 2.5 + 5 * k)
    if (loads) this.#scatter(it, it.fly.v)
    this.thrown = it; it.when = performance.now()
    this.#spill(it, true); w.hooks.sound?.('toss'); w.emit(); w.wake()
  }
  /** Out of your hand and into the air. aim(from): its speed. */
  #launch(it, aim, rate, room = this.w.place) {
    const w = this.w, g = it.g; this.#lift(g, w.rooms[room].root); this.#shade(it, true); this.space(room)
    const q0 = this.#base(it), p = g.position.clone().add(it.c.clone().applyQuaternion(g.quaternion.clone().multiply(q0.clone().invert())))
    it.fly = { room, v: aim(p), q0, p, axis: V3(Math.random() - 0.5, Math.random() * 0.4, Math.random() - 0.5).normalize(), rate, hits: 0, t: 0 }
  }
  /** A pet takes it in its mouth, and gives it a push or lets it go again. v: which way, in the world. */
  carry(it, room) { if (it.fly || it.gone || it.room !== room || this.held?.it === it) return false; it.last ??= { room, p: it.g.position.clone(), q: it.g.quaternion.clone(), away: it.away }; it.g.visible = true; this.#shade(it, false); it.room = null; it.away = true; this.w.dirty.add(room); this.w.emit(); return true }
  bat(it, v, room) {
    const w = this.w; it.last ??= { room, p: it.g.position.clone(), q: it.g.quaternion.clone(), away: it.away }; it.g.visible = true; w.dirty.add(room)
    const was = it.room; it.room = null; this.#launch(it, () => vector(room, v.toArray()), was ? 7 : 1, room); if (was) w.hooks.sound?.('pat')
  }
  /** One bite of what you hold goes to somebody else. */
  give() {
    const it = this.held?.it, f = it && food(it); if (!f || this.busy || it.keep || f.wedge || f.bunch) return false
    const { u } = this.#open(it); it.done++; if (it.done < f.n) u.uEnd.value = it.half * (0.92 - (it.done * 1.6) / f.n); else it.g.visible = false
    this.#finish(it, true); this.w.emit(); return true
  }
  /* what lies in a bowl or on a tray goes where it goes */
  #riders(o) {
    const out = [], [x, z] = [o.g.position.x, o.g.position.z], all = [...this.items.values()].filter((k) => k !== o && k.room === o.room && !k.gone && !k.fly && k.box && Math.hypot(k.g.position.x - x, k.g.position.z - z) < o.r / 0.92 && k.r < o.r * 1.15)
    for (let more = true; more;) { more = false; for (const k of all) if (!out.includes(k) && [o, ...out].some((u) => k.box.min.y > u.box.min.y + 0.003 && k.box.min.y < u.box.max.y + 0.012)) { out.push(k); more = true } }
    return out
  }
  #unload(it, room) {
    const list = it.riders; it.riders = null; if (!list) return
    for (const { it: k, home } of list) { this.#lift(k.g, this.w.rooms[room].root); k.room = room; k.away = it.away || !home; this.#shade(k, true); this.#box(k) }
  }
  #scatter(it, v) { const list = it.riders; it.riders = null; for (const { it: k } of list ?? []) this.#launch(k, () => V3(Math.random() - 0.5, 0.3 + Math.random() * 0.5, Math.random() - 0.5).multiplyScalar(0.9).add(v ?? V3()), 5) }
  /** Would this lie in that? */
  #fits(it, o) { const h = o !== it && !o.gone && !o.fly && !it.tool && !it.decor && !it.riders && !['can', 'hose', 'kettle', 'cake', 'bucket'].includes(it.id) && hollow(o); return h && (h.on ? it.r < h.r * 1.2 : it.r < h.r * 0.98) && !(it.soft && it.list) }
  /** The lowest place left in it, or null when it is full. */
  #inside(it, o) {
    const h = hollow(o), { x, z } = o.g.position, all = this.#riders(o).filter((k) => k !== it), base = o.box.min.y + h.y, most = Math.max(0, h.r - it.r * (h.on ? 0.8 : 1)); let best = null
    for (const q of o.in?.length ? [1] : [0, 0.5, 1]) for (let i = 0; i < (q ? 10 : 1); i++) {
      const a = i * 0.628 + q, p = x + Math.cos(a) * most * q, n = z + Math.sin(a) * most * q; let y = base + (h.on ? 0 : it.r * 0.12 * q)
      for (const k of all) { const d = Math.hypot(k.g.position.x - p, k.g.position.z - n) / (it.r + k.r); if (d < 0.92) y = Math.max(y, k.box.max.y - (k.box.max.y - k.box.min.y) * 0.45 * d) }
      if (!best || y < best.y - 0.004) best = { x: p, y, z: n }
    }
    return best.y < (h.on ? base : o.box.max.y) + h.heap ? { room: o.room, ...best, o } : null
  }
  /** Lets it down, turned as it is, until its own skin touches what it is laid in or whatever already lies there. Answers how high it then stands. */
  #lie(it, p, q, room, list) {
    const root = this.w.rooms[room].root, on = list.filter((k) => k !== it).map((k) => k.g), v = V3(), n = V3(), at = []
    root.updateWorldMatrix(true, false); it.g.updateWorldMatrix(true, true); if (!on.length) return p.y; const tops = on.map((g) => (g.updateWorldMatrix(true, true), topOf(g)))
    const to = new THREE.Matrix4().multiplyMatrices(root.matrixWorld, new THREE.Matrix4().compose(p, q, it.g.scale)).multiply(it.g.matrixWorld.clone().invert()), m = new THREE.Matrix4()
    it.g.traverse((k) => { if (!k.isMesh || k.isInstancedMesh || !k.geometry.attributes.normal) return; m.multiplyMatrices(to, k.matrixWorld); const P = k.geometry.attributes.position, N = k.geometry.attributes.normal, few = Math.max(1, Math.floor(P.count / 260)); for (let i = 0; i < P.count; i += few) if (n.fromBufferAttribute(N, i).transformDirection(m).y < -0.1) at.push(v.fromBufferAttribute(P, i).applyMatrix4(m).clone()) })
    let gap = Infinity; for (const a of at) for (const top of tops) gap = Math.min(gap, a.y - top(a.x, a.z, a.y + 0.25))
    return Number.isFinite(gap) ? p.y - gap + 0.0006 : p.y
  }
  /** It has come down over something open. */
  #into_(it, o) {
    if (o.stove && cooks(it) && !this.held && !this.busy) { it.fly = null; it.room = null; it.away = true; it.last ??= { room: o.room, p: it.g.position.clone(), q: it.g.quaternion.clone(), away: true }; this.held = inHand(it, it.g); this.held.k = 1; this.#into(o); return true }
    const s = this.#inside(it, o); if (!s) return false
    this.#knock(it, 2.4); this.w.hooks.did?.('basketed'); this.#rest(it, [s.x, s.y + 0.0008, s.z], o); return true
  }
  /** A tool goes down on its side in front of your feet. */
  lay() { const it = this.held?.it; if (it) { this.throw(0); if (it.fly) it.fly.v.multiplyScalar(0.35) } }
  #fly(dt) {
    const w = this.w; if (this.drops?.userData.step(dt)) w.wake()
    for (const it of this.items.values()) {
      const f = it.fly; if (!f) continue
      const holes = [...this.items.values()].filter((o) => o.room === f.room && this.#fits(it, o))
      w.wake(); f.t += dt; const half = Math.max(0.012, Math.min(it.r, it.tall / 2)), g = it.g, p = f.p, n = Math.min(24, Math.max(3, Math.ceil((f.v.length() * Math.min(dt, 0.05)) / 0.025)))
      // short steps, so nothing is fast enough to jump over the front of a cupboard
      for (let i = 0, d = Math.min(dt, 0.05) / n; i < n; i++) {
        const s = this.spaces[f.room], { size: [x0, z0, x1, z1], out } = ROOMS[f.room], solid = (x, y, z) => this.#closed(f.room, x, y, z) || (s?.ready && s.hits(x, z, y - half + 0.03, y + half))
        f.v.y -= 9.8 * d
        for (const [a, lo, hi] of [['x', x0, x1], ['z', z0, z1]]) {
          const to = p[a] + f.v[a] * d, q = a === 'x' ? [to, p.y, p.z] : [p.x, p.y, to]
          const [wx, wz] = toWorld(f.room, q[0], q[2]), door = this.#gate(f.room, wx, wz, p.y, 0.02)
          if (door) { // it left your hand a little to one side of where you looked: the frame lets it by
            p[a] = to; const off = (wx - door.mid[0]) * door.along[0] + (wz - door.mid[1]) * door.along[1], in_ = off - clamp(off, half - door.w / 2, door.w / 2 - half)
            if (in_) { const [cx, cz] = toLocal(f.room, wx - door.along[0] * in_, wz - door.along[1] * in_); if (door.along[0]) p.x += (cx - p.x) * 0.3; else p.z += (cz - p.z) * 0.3 }
            const n = side(door, wx, wz) < 0 ? door.a : door.b; if (n !== f.room && this.w.rooms[n]?.ready) { this.#hop(it, n); break } continue }
          // over the fence at the end of the garden
          if (out && p.y > 1.95 && !(a === 'z' && to < lo + it.r)) { p[a] = to; continue }
          if (((to < lo + it.r && f.v[a] < 0) || (to > hi - it.r && f.v[a] > 0)) || solid(a === 'x' ? to + Math.sign(f.v.x) * it.r * 0.7 : q[0], p.y, a === 'z' ? to + Math.sign(f.v.z) * it.r * 0.7 : q[2])) { if (Math.abs(f.v[a]) > 0.7) this.#knock(it, Math.abs(f.v[a])); if (!it.fly) break; f.v[a] *= -0.38 } else p[a] = to
        }
        if (!it.fly) break; p.y += f.v.y * d; const off = out && (p.x < x0 || p.x > x1 || p.z < z0 || p.z > z1), S = this.spaces[f.room], ground = off ? 0 : Math.max((S?.ready ? S.under(p.x, p.z, p.y + 0.06) : 0) ?? -9, this.#earth(f.room, p.x, p.z))
        if (p.y - half < ground) {
          const hit = -f.v.y; p.y = ground + half
          if (f.room === 'garden' && this.#never('garden', p.x, 0, p.z) && ground < 0) { this.#plop(it); break }
          if (hit > 0.5) this.#knock(it, hit); if (!it.fly) break
          f.v.y = hit > 0.9 ? hit * (it.soft ? 0.05 : 0.26) : 0; f.v.x *= it.soft ? 0.12 : 0.3; f.v.z *= it.soft ? 0.12 : 0.3; f.rate *= 0.55; f.hits++; { const l = Math.hypot(f.v.x, f.v.z) / 1.5; if (l > 1) { f.v.x /= l; f.v.z /= l } }
        }
        if (w.caught?.(it, f.room, p)) break
        const o = f.v.y < 0 && f.t < 4 && holes.find((q) => p.y > q.box.min.y && p.y - half < q.box.max.y + 0.03 && Math.hypot(q.g.position.x - p.x, q.g.position.z - p.z) < Math.max(hollow(q)?.r ?? 0, 0.045))
        if (o && this.#into_(it, o)) break
      }
      if (!it.fly) continue
      g.quaternion.premultiply((this.fq ??= new THREE.Quaternion()).setFromAxisAngle(f.axis, f.rate * dt))
      g.position.copy(it.c).applyQuaternion(this.fq.copy(f.q0).invert().premultiply(g.quaternion)).negate().add(p)
      if ((f.hits && f.v.length() < 0.35) || f.t > 5 || p.y < -3) this.#rest(it)
    }
  }
  #earth(room, x, z) { return room === 'garden' ? this.w.earth(x, z) : 0 }
  /** It hits something. China and glass break if they hit hard, indoors; the grass and the deck are kinder. */
  #knock(it, v) {
    const w = this.w, f = it.fly, china = /mug|glass|cup|plate|bowl|saucer/.test(it.name); w.heard(...toWorld(f.room, f.p.x, f.p.z), it.soft ? 0.1 : clamp(v / 9))
    if (china && !it.soft && !it.decor && !it.tool && !it.crop && !it.made && v > 3.2 && !ROOMS[f.room].out) return this.#smash(it, f)
    w.hooks.sound?.('set-down', { of: stuff(it), gain: Math.min(1.4, v / 2.6) })
  }
  #smash(it, f) {
    const w = this.w, { room } = f, { x, z } = f.p; let col = '#e2dccd'; it.g.traverse((m) => { if (m.name === 'glass') col = '#cfe0de' }); w.hooks.sound?.('smash'); w.heard(...toWorld(room, x, z), 1); w.hooks.did?.('broke')
    if (it.id === 'cup') { this.shed(it); w.hooks.served?.(null) } else { this.#unload(it, room); this.shelve(it, 'bin'); w.bin.ids.push(it.id) }
    const [x0, z0, x1, z1] = ROOMS[room].size; w.grub.broke(it.id === 'cup' ? '' : it.id, room, Math.min(x1 - 0.3, Math.max(x0 + 0.3, x)), Math.min(z1 - 0.3, Math.max(z0 + 0.3, z)), col)
  }
  /** Into the pond, and it floats back to the edge. */
  #plop(it) {
    const f = it.fly, w = this.w, [cx, cz, a, b] = GARDEN.pond, t = Math.atan2((f.p.z - cz) / b, (f.p.x - cx) / a), [ex, ez] = pondAt(t, 1.4); ripple(...toWorld('garden', f.p.x, f.p.z), 1); w.hooks.sound?.('splash')
    f.p.set(ex, 0.05, ez); w.hooks.say?.('It floats back to the edge'); this.#rest(it)
  }
  /** It comes to lie on whichever side it was nearest to, the flat ones first, in the nearest clear place. */
  #rest(it, inside, o) {
    const f = it.fly, g = it.g, w = this.w; it.fly = null
    const D = g.quaternion.clone().multiply(f.q0.clone().invert()), big = Math.max(...it.size.toArray()); let best = null
    for (const [a, i] of [['x', 0], ['y', 1], ['z', 2]]) for (const s of [1, -1]) { const u = V3().setComponent(i, s).applyQuaternion(D), n = (u.y + 1) * (1 + 1.4 * (1 - it.size[a] / big)); if (!best || n > best.n) best = { n, u } }
    const q = new THREE.Quaternion().setFromUnitVectors(best.u, UP).multiply(g.quaternion).normalize(), own = it.level ? new THREE.Quaternion() : it.home.q.clone(); it.tip = q.clone().multiply(own.invert()); g.quaternion.copy(q); this.#measure(it)
    const [mx, mz] = toLocal(f.room, w.me.x, w.me.z), low = (x, z, far) => this.clear(f.room, [x, this.#earth(f.room, x, z), z], it, far)
    // where it fell, on the floor below, or in the end at your feet: it never goes where you couldn't find it
    const at = inside ?? this.clear(f.room, [f.p.x, f.p.y - Math.min(it.r, it.tall / 2), f.p.z], it) ?? low(f.p.x, f.p.z, 1.5) ?? low(mx, mz, 2.5) ?? this.clear(f.room, [mx, this.#earth(f.room, mx, mz), mz], it, 2.5, true) /* behind you is better than nowhere */, a = g.position.clone(), to = at && V3(at[0] - it.c.x, at[1] - it.low, at[2] - it.c.z)
    if (!to) { it.tip = null; this.#measure(it); it.fly = f; return this.drop(it.id, !it.last) } // still in the air as far as drop() knows, or it stays nowhere for good
    if (o) to.y = this.#lie(it, to, g.quaternion, f.room, [o, ...this.#riders(o)]); it.room = f.room; it.away = true; g.position.copy(to); this.#box(it); g.position.copy(a)
    w.animate(0.16, (k) => { if (it.room !== f.room) return; g.position.lerpVectors(a, to, ease(k)); w.wake() }, `rest-${it.id}`).then(() => { if (it.room === f.room) { this.#box(it); w.dirty.add(f.room) } w.keep(); w.emit() })
  }
  #onHook(it) {
    if (it.room !== 'bath' || !it.g.userData.towel) return false
    const p = it.g.position
    return Math.abs(p.x - TOWEL_HOOK[0]) < 0.005 && Math.abs(p.y - TOWEL_HOOK[1]) < 0.005 && Math.abs(p.z - TOWEL_HOOK[2]) < 0.005
  }
  #towelPose(it, hung) {
    const towel = it.g.userData.towel
    if (towel) { towel.fold.visible = !hung; towel.drape.visible = hung }
  }
  #box(it) { this.#towelPose(it, this.#onHook(it)); it.g.updateWorldMatrix(true, true); it.box = solidBox(new THREE.Box3(), it.g); it.mid = it.box.getCenter(V3())
    const p = it.g.position, c = it.room === 'kitchen' && SHUT.kitchen.find((q) => q[0] && q[0] !== 'oven' && within(q, p.x, p.y + 0.02, p.z)); it.shut = c ? c[0] : null; it.oven = it.room === 'kitchen' && within(OVEN, p.x, p.y + 0.02, p.z); if (!c && !it.gone && !it.g.visible) it.g.visible = true }
  /** What is behind a shut door is not drawn at all. */
  #hide() { if (this.w.rooms.kitchen?.ready) for (const it of this.items.values()) if (it.shut && it.room === 'kitchen' && !it.fly) { const on = !it.gone && this.w.parts[it.shut.startsWith('crisper') ? 'fridge' : it.shut]?.k > 0.002; /* those drawers are clear */ if (it.g.visible !== on) it.g.visible = on } }
  /** Something else shifted it: remember where it is now. */
  moved(it) { this.#box(it); const p = it.g.position.clone(); if (it.away) it.last = { ...(it.last ?? { room: it.room, q: it.g.quaternion.clone(), away: true }), p }; else it.home.p = p }
  /** Arranged things you can carry too: plants, candles, a letter. */
  decor() {
    const seen = new Set()
    for (const [id, e] of this.w.decor) {
      const d = e.d; if (!d || P.DECOR[d.preset]?.on !== 'stand' || !this.w.rooms[d.room]?.ready) continue
      const key = `decor:${id}`; seen.add(key); const old = this.items.get(key)
      if (this.held?.it.id === key) continue
      if (old?.g === e.g) { old.room = d.room; old.home = { room: d.room, p: e.g.position.clone(), q: e.g.quaternion.clone() }; this.#box(old); continue }
      this.add(e.g, d.room, { id: key, name: P.DECOR[d.preset].name.toLowerCase(), decor: id }); if (this.w.on_[`out:${key}`]) this.w.flames0(key)
    }
    for (const k of [...this.items.keys()]) if (k.startsWith('decor:') && !seen.has(k)) { if (this.has(k)) this.held = null; this.items.delete(k) }
  }
  /** What you made, if you are carrying it round instead of sitting down with it. */
  cup(s) {
    const old = this.items.get('cup')
    if (!s || s.at !== 'hand') {
      if (old) { if (this.has('cup')) this.held = null; old.g.removeFromParent(); old.g.userData.dispose?.(); this.items.delete('cup'); if (old.room) this.w.dirty.add(old.room) }
      if (!s || s.at !== 'hand') delete this.saved.cup
      return
    }
    const o = this.w.rooms.kitchen; if (!o?.ready) return
    if (this.next) delete this.saved.cup // a new one, not one left somewhere last time
    let it = old
    if (it && s.made && it.born && it.born !== s.made) { if (this.has('cup')) this.drop('cup'); this.#kept(it, 1); it = null } // the last one is left where it stood, to be washed
    if (!it || it.kind !== s.kind) {
      if (it) { it.g.removeFromParent(); it.g.userData.dispose?.() }
      const g = P.vessel(o.M, s.kind), at = this.leave ?? [2.18, 0.9, 0.4]
      this.leave = null
      g.position.set(...at)
      o.root.add(g)
      it = this.add(g, 'kitchen', { id: 'cup', name: NAME[s.kind], kind: s.kind })
      it.away = true
      if (!this.saved.cup) { const c = this.clear('kitchen', at, it); if (c) { g.position.set(...c); this.#box(it) } this.w.dirty.add('kitchen') }
      this.settle()
      if (this.next === s.kind) { this.next = null; this.take('cup') }
    }
    it.born = s.made ?? it.born; it.left = s.left ?? 1; it.g.userData.set(it.left > 0 ? 0.15 + 0.7 * it.left : 0, it.left > 0 ? 3 : 0); this.w.wake()
  }

  /** Turns what you made into a dish like any other: empty, and in need of a wash. */
  #kept(it, dirt) {
    const s = SERVED[it.kind], mine = [...this.items.values()].filter((i) => i.made && !this.has(i.id)); let n = 0; while (this.items.has(`made-${it.kind}-${n}`)) n++
    if (mine.length >= SETS) {
      const o = mine[0]
      o.g.removeFromParent()
      this.items.delete(o.id)
      delete this.saved[o.id]
      delete this.grime[o.id]
      if (o.room) this.w.dirty.add(o.room)
    } // the oldest goes back in the cupboard
    this.items.delete(it.id); delete this.saved[it.id]; it.g.userData.set(0, 0)
    if (s.dirt && !it.g.userData.soil) soil(it.g, ...s.dirt); if (s.hold && !it.g.userData.level) holds(it.g, s.hold, s.dish === 'glass')
    Object.assign(it, { id: `made-${it.kind}-${n}`, made: it.kind, dish: s.dish, level: true, away: true, thing: null, kind: null, left: 0 })
    this.items.set(it.id, it)
    this.#measure(it)
    if (it.room) this.#box(it)
    this.#soil(it, dirt)
    return it
  }
  /** One of those, standing somewhere. */
  made(kind, room, at, dirt, id) {
    const o = this.w.rooms[room], g = P.vessel(o.M, kind)
    g.position.set(...at)
    o.root.add(g)
    const it = this.#kept(this.add(g, room, { id: 'cup0', name: NAME[kind], kind }), dirt)
    if (id) { this.items.delete(it.id); it.id = id; this.items.set(id, it) }
    this.w.dirty.add(room)
    return it
  }
  #soil(it, k) { it.dirt = k; it.g.userData.soil?.(k); if (k !== (it.mess ?? 0) || it.made) this.grime[it.id] = +k.toFixed(2); else delete this.grime[it.id] }
  /** The water in it has the colour of what is in there. */
  #tint(it) { const b = it.stove ? broth(it.in, it.full > 0.02) : null; if (b) { it.brew = b; it.white = b.col } else if (it.stove && it.brew) { it.brew = null; it.white = false } }
  #level(it, k) { it.full = k; if (k < 0.01) { it.white = false; it.brew = null } it.g.userData.level?.(k, it.white); this.#look(it) }
  /** Food in a pan, or on a plate. left: how much of a helping there still is. */
  #dish(it, list, left = 1) {
    it.in = list; it.portion = left
    if (list.length && !it.pieces) { it.pieces = pieces(it.inner ? it.inner : it.id === 'pan' ? 0.06 : it.id === 'pot' ? 0.085 : list.some(([k]) => COOK[k].dish) || it.holds ? (it.dish === 'bowl' ? it.r * 0.87 : it.id === 'pot' ? 0.1 : it.id === 'pan' ? 0.085 : it.inner * 1.15 || it.r * 0.6) : list[0][0] === 'ice' ? it.r * 0.5 : it.dish === 'bowl' ? it.r * 0.55 : it.r * 0.62); it.g.add(it.pieces) }
    if (list.length) this.food[it.id] = [...list.flat(), +left.toFixed(2)]; else if (it.holds) this.food[it.id] = [+today().replace(/-/g, '')]; else delete this.food[it.id] // finished today: it is filled again tomorrow
    if (it.holds) { it.name = list.length && list.every(([k]) => it.holds.includes(k)) ? it.full0 : it.dish; it.thing = null }
    if (it.stove) { this.#tint(it); it.g.userData.level?.(it.full ?? 0, it.white) } else if (it.brew && !it.brew.tea) { if (list.length) { it.full = 0.12 + 0.5 * left; it.g.userData.level?.(it.full, it.white) } else this.#level(it, 0) }
    this.#look(it)
  }
  #look(it) {
    if (it.pieces) { it.pieces.set ??= it.pieces.userData.set; it.pieces.set(it.in ?? [], it.portion); it.pieces.position.y = it.floor ? it.floor : it.id === 'pot' ? 0.0135 + 0.084 * (it.full ?? 0) : it.id === 'pan' ? 0.0095 : frosty(it) ? 0.004 + (it.full ?? 0) * it.tall * 0.72 : it.dish === 'bowl' ? (it.in?.some(([k]) => COOK[k].dish) ? it.tall - 0.011 : 0.02) + (it.full ?? 0) * it.tall * 0.6 : 0.0112 }
    // the lid comes off by itself when something goes in; after that it is yours to put on and take off
    if (it.stove && it.g.userData.lid) { const has = (it.in?.length ?? 0) + (it.full > 0.02 ? 1 : 0); if (has > (it.had ?? 0) && this.held?.it !== it) this.lidOff(it, true); it.had = has }
  }
  lidOff(it, off) {
    if (off === Boolean(it.off)) return
    it.off = off; this.w.hooks.sound?.(off ? 'pop' : 'lid-down'); const from = it.lidAt ?? 0; this.w.animate(0.45, (k) => { it.g.userData.lid((it.lidAt = from + ((off ? 1 : 0) - from) * ease(k))); this.w.wake() }, 'pot-lid'); this.w.emit()
  }
  /** The knob of a lid, or the lid where it leans: a small thing of its own, so the pot under it can still be picked up and its ring lit. */
  #lidThing(it) {
    const { x, y, z } = it.g.position, r = it.g.rotation.y, at = it.off ? [x - Math.sin(r) * 0.125, y + 0.165, z - Math.cos(r) * 0.125] : [x, y + 0.175, z], half = it.off ? [0.06, 0.05, 0.06] : [0.04, 0.035, 0.04]
    const wide = [at.map((v, i) => v - half[i]), at.map((v, i) => v + half[i])], t = (it.lidT ??= { id: `lid-${it.id}` })
    return Object.assign(t, { room: it.room, box: wide, wide, wideBox: null, target: worldBox(it.room, ...wide), label: it.off ? `Put the lid on the ${it.name}` : `Take the lid off the ${it.name}`, do: () => this.lidOff(it, !it.off) })
  }
  /** Degrees: what it has come to where it stands. 4 in the fridge, -18 in the freezer, 21 in the house. */
  #air(it) { return it.shut === 'fridge' ? 4 : it.shut === 'freezer' ? -18 : 21 }
  warmth(it) { return it.stove ? Math.round(21 + (it.hot ?? 0) * 78) : (it.temp ??= this.#air(it)) }
  #eaten(it) { return Boolean(it.in?.length || it.full > 0.02 || (it.keep ? (it.done ?? 0) < it.keep : food(it) && !it.gone)) }
  /** A word for it, for anything you would eat or drink. */
  feel(it) { if (!this.#eaten(it) || it.id === 'cup') return ''; const t = this.warmth(it); return t < -3 ? 'frozen' : t < 12 ? 'cold' : t > 56 ? 'hot' : t > 34 ? 'warm' : '' }
  /** Everything drifts toward the air it is in: about three minutes for a hot plate to cool. */
  #drift(dt) {
    if ((this.dT = (this.dT ?? 0) + dt) < 0.5) return; const s = Math.min(60, this.dT); this.dT = 0
    for (const it of this.items.values()) { if (it.stove || it.temp === undefined || it.fly || (inOven(it) && this.oven > 30)) continue; const air = this.#air(it); if (Math.abs(it.temp - air) < 0.4) { it.temp = air; continue } it.temp += (air - it.temp) * (1 - Math.exp(-s / (air < 21 ? 70 : 170))); if (it.vapour && it.temp < 46) this.#clear(it) }
  }
  #clear(it) { const s = it.vapour; it.vapour = null; if (!s) return; s.removeFromParent(); s.geometry?.dispose(); s.material?.dispose(); this.w.wake() }
  /** Which place on the oven's rack is free, or -1. */
  #shelf() { return SHELF.findIndex((z) => ![...this.items.values()].some((o) => inOven(o) && Math.abs(o.g.position.z - z) < 0.12)) }
  /** What is in your hand could go in the oven. */
  get bakeable() { const it = this.held?.it; return Boolean(it && !it.riders && it.r < 0.13 && it.tall < 0.28 && bakes(it) && this.#shelf() >= 0) }
  async bake() {
    const w = this.w, { it } = this.held; if (this.busy || !this.bakeable) return
    if (!(w.parts.oven.k > 0.9)) await w.toggle('oven', true); if (this.held?.it !== it || this.busy) return
    await this.put({ room: 'kitchen', x: 0.29, y: 0.405, z: SHELF[this.#shelf()] }); if (!this.told.has('oven')) { this.told.add('oven'); w.hooks.say?.(`Shut the door${w.on_['oven-heat'] ? '' : ' and turn the oven on'}. You’ll hear it when it’s ready`) }
  }
  /** Air warms toward the elements, food toward the air, each by a share of what is still between them; and the crust browns once both are hot. */
  #bake(dt) {
    const w = this.w, door = w.parts.oven, here = w.place === 'kitchen', on = w.on_['oven-heat']; if (!door) return; this.oven ??= 21
    const was = this.oven, shut = 1 - door.k; if (!on && was < 21.5) { this.oven = 21; if (was !== 21) w.parts['oven-heat'].glow(0) } else {
      this.oven += ((on ? 21 + 179 * (0.3 + 0.7 * shut) : 21) - was) * (1 - Math.exp(-dt / (on ? 7 : 12 + 40 * shut))); w.parts['oven-heat'].glow((this.oven - 21) / 179); if (here && Math.abs(this.oven - was) > 0.02) w.wake()
    }
    let low = null; if (this.oven > 30) for (const it of this.items.values()) {
      if (!inOven(it)) continue
      it.temp = this.warmth(it) + (Math.min(this.oven, 97) - this.warmth(it)) * (1 - Math.exp(-dt / 6)) // there is water in it: it never gets hotter than that boils
      const b = bakes(it), k = it.baked ?? 0, top = here ? 2 : 1.2; if (!b) continue
      if (this.oven > 110 && it.temp > 55 && k < top) {
        it.baked = Math.min(top, k + (dt * (this.oven - 90)) / 100 / b[0] / (k > 1 ? 5 : 1)); this.#crust(it); w.wake()
        if (k < 1 && it.baked >= 1) { if (b[1]) { it.name = b[1]; it.thing = null; if (/^potato/.test(it.id)) it.as = 'baked-potato' } this.#steam(it, it.temp); w.hooks.did?.('baked'); if (here) { w.hooks.say?.(`The ${it.name} is ready`, 'good'); w.hooks.sound?.('done') } w.emit() }
        if (here && k < 1.5 && it.baked >= 1.5) w.hooks.say?.('It’s starting to burn. Take it out, or turn the oven off', 'bad')
      }
      if (on && (!low || (it.baked ?? 0) < low.baked)) low = { baked: it.baked ?? 0 }
    }
    if (low || this.clock) { const p = (this.clock ??= { mid: point('kitchen', [0.7, 0, 1.35]), room: 'kitchen', box: { max: { y: 0.62 } } }); if (low) w.recipe.dial(p, low.baked, low.baked); else p.dial.visible = false }
  }
  /** How the oven has coloured it. On a plate only the food takes colour, not the plate. */
  #crust(it) {
    const k = it.baked; if (it.dish) { for (const q of it.in) q[1] = Math.max(q[1], k); return this.#dish(it, it.in, it.portion) }
    it.g.traverse((m) => {
      if (!m.isMesh || !m.material.isMeshStandardMaterial) return
      if (!m.userData.crust) { const a = m.material, q = a.clone(); q.onBeforeCompile = a.onBeforeCompile; q.customProgramCacheKey = a.customProgramCacheKey; m.userData.crust = q.color.clone(); m.material = q }
      m.material.color.copy(m.userData.crust).multiply(this.tan.copy(TAN[0]).lerp(/^potato/.test(it.id) ? GOLD : TAN[1], Math.min(1, k)).lerp(TAN[2], clamp(k - 1, 0, 1)))
    })
  }
  /** The hob does its work, a little every frame. Nothing burns while you are out of the kitchen. */
  heat(dt) {
    const w = this.w, here = w.place === 'kitchen'; this.#drift(dt); this.#bake(dt)
    for (const it of this.items.values()) {
      if (!it.stove) continue
      const i = it.room === 'kitchen' ? HOB.findIndex((_, q) => this.#on(q) === it) : -1, lit = i >= 0 && w.on_[`hob-${i}`], was = it.hot ?? 0, wet = it.full > 0.02
      if (!lit && !was) { if (it.fry) { w.loops.delete(`fry-${it.id}`); it.fry = false } continue }
      it.hot = Math.min(1, Math.max(0, was + (lit ? dt / (wet ? 12 : 5) : -dt / 25))); it.g.userData.warm?.(wet || it.in?.length ? Math.max(0, it.hot - 0.3) / 0.7 : 0)
      const fry = it.hot > (wet ? 0.7 : 0.3) && Boolean(it.in?.length || wet)
      if (fry !== Boolean(it.fry)) { it.fry = fry; if (fry) w.loops.set(`fry-${it.id}`, { name: wet ? 'simmer' : 'sizzle', at: it.mid.clone(), room: 'kitchen' }); else w.loops.delete(`fry-${it.id}`) }
      if (!it.in?.length || !fry) { if (lit && here && it.hot < 1) w.wake(); continue }
      const top = !here ? 1.25 : it.brew?.tea ? 1.1 : wet ? 1.3 : 2, before = Math.min(...it.in.map((q) => q[1])), worst = Math.max(...it.in.map((q) => q[1]))
      for (const q of it.in) if (q[1] < top) q[1] = Math.min(top, q[1] + (dt * it.hot) / COOK[q[0]].sec / (q[1] > 1 ? 1.8 : 1))
      this.#dish(it, it.in); if (here) w.recipe.dial(it, Math.min(...it.in.map((q) => q[1])), Math.max(...it.in.map((q) => q[1])))
      const low = Math.min(...it.in.map((q) => q[1])), high = Math.max(...it.in.map((q) => q[1]))
      { const b = before < 0.75 && low >= 0.75 && becomes(it.in, wet); if (b) { if (wet) this.#level(it, 0); this.#dish(it, [[b, 1]]); if (here) { w.hooks.say?.(`${named(it.in)}, ready. Bring a clean bowl to it`, 'good'); w.hooks.sound?.('done'); w.recipe.cheer(it.mid) } w.keep(); w.emit(); continue } }
      if (here && before < 1 && low >= 1 && it.brew?.tea) { w.hooks.say?.(`The ${it.brew.name} is ready. Bring a mug to it`, 'good'); w.hooks.sound?.('done'); w.keep(); w.emit() } else if (here && before < 1 && low >= 1) { w.hooks.say?.('That’s ready. Bring a plate or a bowl to it', 'good'); w.hooks.sound?.('done'); w.keep(); w.emit() } else if (before < 0.75 && low >= 0.75) w.emit()
      if (here && worst < 1.5 && high >= 1.5 && !it.brew?.tea) w.hooks.say?.('It’s starting to burn. Serve it, or turn the ring off', 'bad')
      if (here && !w.calm) it.pieces.position.y += Math.random() * 0.0007
      w.wake()
    }
  }
  /** What is in your hand goes into the pan; or what is cooked goes from pan to plate; or the spoon goes round. */
  async #into(o) {
    const w = this.w, h = this.held, { it } = h, raw = o.stove ? cooks(it) : it.cold, root = w.rooms[o.room].root, over = o.g.position.clone(); if (this.busy) return
    this.busy = true; this.held = null; this.ring(null); this.#lift(it.g, root); w.emit()
    const top = o.stove ? 0.05 : 0.02, you = V3(...(() => { const [x, z] = toLocal(o.room, w.me.x, w.me.z); return [x - over.x, 0, z - over.z] })()).normalize()
    try {
      if (raw) {
        if (raw === 'egg') await this.#crack(it, o, over, top, you); else {
          await this.#along(it.g, [[over.x + (it.keep ? you.x * 0.07 : 0), over.y + top + 0.17, over.z + (it.keep ? you.z * 0.07 : 0)]], [0.5]); w.hooks.sound?.(it.keep ? it.up ?? 'pick' : 'chop')
          if (it.keep) { const q = it.g.quaternion.clone(), over_ = new THREE.Quaternion().setFromAxisAngle(V3(-you.z, 0, you.x), 1.9).multiply(q); await w.animate(0.4, (k) => { it.g.quaternion.slerpQuaternions(q, over_, ease(k)); w.wake() }, 'tip'); w.animate(0.9, (k) => { if (k > 0.45) it.g.quaternion.slerpQuaternions(over_, q, ease((k - 0.45) / 0.55)); w.wake() }, 'back') } else await w.wait(0.7)
        }
        this.#dish(o, [...(o.in ?? []), [raw, o.stove ? 0 : 1]])
        if (it.keep) it.done = (it.done ?? 0) + 1; else { it.done = food(it).n; it.open = false }
        this.#finish(it, true); if (!it.keep) it.g.visible = false
        if (raw === 'ice') o.temp = 3; if (['rice', 'pasta', 'noodles', 'lentils', 'oats'].includes(raw) && !(o.full > 0.02) && !this.told.has('dry')) { this.told.add('dry'); w.hooks.say?.('That wants water with it. Fill the pot at the tap') }
        await w.animate(0.28, (k) => { o.pieces.position.y = 0.012 + 0.11 * (1 - k * k); w.wake() }, 'fall'); this.#look(o); w.hooks.sound?.(o.hot > 0.3 ? 'hiss' : 'set-down')
        if (o.stove && !w.on_['hob-0'] && !w.on_['hob-1'] && !w.on_['hob-2'] && !w.on_['hob-3'] && !this.told.has('hob')) { this.told.add('hob'); w.hooks.say?.('Light the ring under it when you’re ready') }
        return
      }
      if (it.id === 'spoon') {
        await this.#along(it.g, [[over.x + you.x * 0.1, over.y + top + 0.12, over.z + you.z * 0.1]], [0.4]); w.hooks.sound?.('stir')
        const p = it.g.position.clone(); await w.animate(1.5, (k) => { it.g.position.set(p.x + Math.sin(k * 19) * 0.025, p.y - 0.03 * Math.min(1, k * 5, (1 - k) * 5), p.z + Math.cos(k * 19) * 0.025); if (o.pieces) o.pieces.rotation.y = k * 3; w.wake() }, 'stir')
        return
      }
      const [pan, to] = it.stove ? [it, o] : [o, it], q = it.g.quaternion.clone(), tip = new THREE.Quaternion().setFromAxisAngle(V3(you.z, 0, -you.x), it.stove ? -0.7 : 0).multiply(q)
      await this.#along(it.g, [[over.x + you.x * (it.stove ? 0.1 : 0.17), over.y + 0.15, over.z + you.z * (it.stove ? 0.1 : 0.17)]], [0.55])
      await w.animate(0.45, (k) => { it.g.quaternion.slerpQuaternions(q, tip, ease(k)); w.wake() }, 'tip')
      const list = pan.in, wet = pan.full > 0.02, b = pan.brew; this.#dish(pan, []); if (wet) this.#level(pan, 0); this.#soil(pan, 1); if (b && to.dish === 'bowl') { to.brew = b; to.white = b.col } this.#dish(to, list); to.wet = b ? 'soup' : wet; w.hooks.sound?.('set-down')
      await w.animate(0.35, (k) => { it.g.quaternion.slerpQuaternions(tip, q, ease(k)); w.wake() }, 'tip')
      w.recipe.served(list, to); if (!list.every(([k]) => COOK[k].cold)) this.#steam(to, this.warmth(pan) > 50 ? 84 : 40)
    } finally { this.busy = false; w.dirty.add(o.room); w.keep(); w.emit();
      if (it.g.parent === root && !it.gone && this.items.has(it.id)) this.#again(it)
    }
  }
  /** Tap, tap on the rim. Thumbs in, the two halves come apart, and it drops. */
  async #crack(it, o, over, top, you) {
    const w = this.w, g = it.g, M = w.rooms.kitchen.M, rim = [over.x + you.x * (o.r + 0.012), o.box.max.y + 0.034, over.z + you.z * (o.r + 0.012)], q = g.quaternion.clone(), lie = new THREE.Quaternion().setFromAxisAngle(V3(you.z, 0, -you.x), Math.PI / 2)
    await Promise.all([this.#along(g, [[rim[0], rim[1] + 0.05, rim[2]]], [0.5]), w.animate(0.45, (k) => g.quaternion.slerpQuaternions(q, lie, ease(k)), 'lie')])
    for (const [h, s] of [[0.034, 'clink'], [0.046, 'crack']]) { let hit = false; await w.animate(0.34, (k) => { const d = k < 0.5 ? Math.sin(k * Math.PI) * 0.35 : 1 - (k - 0.5) * 2; g.position.y = rim[1] + (k < 0.5 ? 0.014 + h * d : (0.014 + h * 0.35) * d * d); if (!hit && k > 0.94) { hit = true; w.hooks.sound?.(s, { gain: 0.5 }) } w.wake() }, 'tap') }
    const s = shell(M), root = g.parent, drop = [over.x, over.y + top + 0.1, over.z]; s.userData.open(0); s.position.copy(g.position); s.quaternion.copy(lie); root.add(s); g.visible = false
    const a = s.position.clone(), b = V3(...drop), flat = new THREE.Quaternion().setFromAxisAngle(UP, Math.atan2(you.x, you.z))
    await w.animate(0.42, (k) => { s.position.lerpVectors(a, b, ease(k)); s.position.y += Math.sin(k * Math.PI) * 0.03; s.quaternion.slerpQuaternions(lie, flat, ease(k)); g.position.copy(s.position); g.quaternion.copy(s.quaternion); w.wake() }, 'over')
    // what was in it: clear white that stretches as it falls, with the yolk in it
    const drip = new THREE.Group(), white = new THREE.Mesh(new THREE.SphereGeometry(0.017, 24, 16), new THREE.MeshStandardMaterial({ color: '#f6f1df', roughness: 0.08, transparent: true, opacity: 0.55, depthWrite: false })), yolk = new THREE.Mesh(new THREE.SphereGeometry(0.0115, 24, 16), new THREE.MeshStandardMaterial({ color: '#ee9a14', roughness: 0.16 })); drip.add(yolk, white); drip.position.copy(b); drip.scale.setScalar(0.01); root.add(drip)
    const low = o.g.position.y + 0.014
    await w.animate(0.75, (k) => {
      s.userData.open(ease(Math.min(1, k * 1.7))); const f = Math.max(0, (k - 0.4) / 0.6); drip.scale.set(Math.min(1, k * 3) * (1 - f * 0.18), Math.min(1, k * 3) * (1 + Math.sin(f * Math.PI) * 0.9), Math.min(1, k * 3) * (1 - f * 0.18))
      drip.position.y = b.y + (low - b.y) * f * f; w.wake()
    }, 'drip')
    w.hooks.sound?.(o.hot > 0.3 ? 'hiss' : 'set-down', { gain: 0.6 }); drip.removeFromParent(); s.removeFromParent(); this.lifted = null; drip.traverse((m) => { m.geometry?.dispose(); m.material?.dispose() })
    w.animate(0.5, (k) => { if (o.pieces) o.pieces.scale.setScalar(0.72 + 0.28 * ease(k)); w.wake() }, 'spread')
    return drop
  }
  /** Out of the pot in a thin stream, from a little height, until the mug is full. Four to a pot. */
  async #pourTea(o) {
    const w = this.w, h = this.held, { it } = h, pot = it.stove ? it : o, cup = pot === it ? o : it, root = w.rooms[o.room].root; if (this.busy) return; const b = pot.brew
    this.busy = true; this.held = null; this.ring(null); this.#lift(it.g, root); w.emit()
    const [mx, mz] = toLocal(o.room, w.me.x, w.me.z), at = o.g.position.clone(), you = V3(mx - at.x, 0, mz - at.z).normalize(), side = V3(you.z, 0, -you.x), q = it.g.quaternion.clone(), level = pot === it ? this.#base(it) : q
    const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.0042, 0.003, 1, 12).translate(0, -0.5, 0), new THREE.MeshStandardMaterial({ color: b.col, roughness: 0.25 })); stream.visible = false; root.add(stream)
    try {
      // the pot leans over the mug; or, with the pot on its ring, the mug comes to the rim and the pot leans to it
      const spot = pot === it ? at : V3(at.x + you.x * 0.2, at.y + 0.02, at.z + you.z * 0.2), axis = pot === it ? side : you, top = spot.y + cup.tall, tip = new THREE.Quaternion().setFromAxisAngle(V3(axis.z, 0, -axis.x), pot === it ? -0.95 : 0.6)
      if (pot === it) { const to = V3(at.x + side.x * 0.165, top + 0.1, at.z + side.z * 0.165); w.animate(0.5, (k) => it.g.quaternion.slerpQuaternions(q, level, ease(k)), 'level'); await this.#along(it.g, [to.toArray()], [0.6]) } else await this.#along(it.g, [spot.toArray()], [0.55])
      const g = pot.g, p0 = g.position.clone(), q0 = g.quaternion.clone(), q1 = tip.clone().multiply(q0), up = pot === it ? 0 : 0.16, high = pot.tall * 0.92
      await w.animate(0.55, (k) => { g.quaternion.slerpQuaternions(q0, q1, ease(k)); g.position.set(p0.x, p0.y + up * ease(k), p0.z); w.wake() }, 'tip')
      stream.position.set(spot.x, spot.y + Math.max(cup.tall + 0.05, up ? up + 0.04 : high * 0.55 + 0.05), spot.z); stream.visible = true; w.hooks.sound?.('pour', { dur: 1.6, gain: 0.6 }); const f = pot.full; cup.brew = b; cup.white = b.col
      await w.animate(1.7, (k) => { const n = 0.88 * k; cup.white = b.col; cup.full = Math.max(0.011, n); cup.brew = b; cup.g.userData.level(cup.full, b.col); stream.scale.y = Math.max(0.01, stream.position.y - spot.y - cup.tall * (0.12 + 0.75 * n)); pot.full = Math.max(0.03, f - 0.24 * k); pot.g.userData.level(pot.full, b.col); this.#look(pot); w.wake() }, 'milk')
      stream.visible = false; if (pot.full < 0.06) { this.#dish(pot, []); this.#level(pot, 0); this.#soil(pot, 1) }
      await w.animate(0.45, (k) => { g.quaternion.slerpQuaternions(q1, q0, ease(k)); g.position.set(p0.x, p0.y + up * (1 - ease(k)), p0.z); w.wake() }, 'tip')
      if (pot === o) { g.position.copy(at); g.quaternion.copy(q0) } this.#steam(cup, this.warmth(pot) > 50 ? 84 : 40); w.recipe.served([[b.name === 'chai' ? 'milk' : 'tea', 1], ['tea', 1], ['sugar', 1], ['cardamom', 1]], cup)
    } finally { stream.removeFromParent(); stream.geometry.dispose(); stream.material.dispose(); this.busy = false; w.dirty.add(o.room); w.keep(); w.emit(); this.#again(it) }
  }
  /** Milk, from the bottle, into whatever will hold it. */
  async milk(o) {
    const w = this.w, h = this.held, { it } = h, root = w.rooms[o.room].root; if (this.busy) return
    this.busy = true; this.held = null; this.ring(null); this.#lift(it.g, root); w.emit()
    const [mx, mz] = toLocal(o.room, w.me.x, w.me.z), you = V3(mx - o.g.position.x, 0, mz - o.g.position.z).normalize(), side = V3(you.z, 0, -you.x), top = o.box.max.y, q = it.g.quaternion.clone(), tip = new THREE.Quaternion().setFromAxisAngle(V3(side.z, 0, -side.x).negate(), 1.72).multiply(new THREE.Quaternion())
    const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.0036, 0.0028, 1, 12).translate(0, -0.5, 0), new THREE.MeshStandardMaterial({ color: '#f6f1e6', roughness: 0.3 })); stream.visible = false; root.add(stream)
    try {
      const at = V3(o.g.position.x + side.x * 0.21, top + 0.045, o.g.position.z + side.z * 0.21)
      await this.#along(it.g, [[at.x, at.y + 0.05, at.z]], [0.5]); await w.animate(0.45, (k) => { it.g.quaternion.slerpQuaternions(q, tip, ease(k)); w.wake() }, 'tip')
      const f = o.full ?? 0, lip = it.g.localToWorld(V3(0, 0.196, 0)), l = root.worldToLocal(lip); stream.position.set(o.g.position.x + (l.x - o.g.position.x) * 0.35, l.y, o.g.position.z + (l.z - o.g.position.z) * 0.35)
      it.g.position.x += stream.position.x - l.x; it.g.position.z += stream.position.z - l.z; stream.visible = true; w.hooks.sound?.('pour', { dur: 1.5, gain: 0.6 })
      await w.animate(1.6, (k) => { o.white = true; this.#level(o, Math.max(0.011, f + (0.85 - f) * k)); stream.scale.set(1, Math.max(0.01, stream.position.y - o.g.position.y - o.tall * (0.15 + 0.7 * o.full)), 1); w.wake() }, 'milk')
      stream.visible = false; it.done = (it.done ?? 0) + 1; this.#finish(it, true)
      await w.animate(0.4, (k) => { it.g.quaternion.slerpQuaternions(tip, q, ease(k)); w.wake() }, 'tip')
    } finally { stream.removeFromParent(); this.busy = false; w.dirty.add(o.room); w.emit(); this.#again(it) }
  }
  /** Anything that is food or china goes in the microwave, round and round, and comes out steaming. */
  async warm() {
    const w = this.w, { it } = this.held, p = w.parts.microwave
    if (it.metal || it.stove) return w.hooks.say?.('Not metal. It would throw sparks')
    if (cooks(it) === 'egg') return w.hooks.say?.('An egg in its shell would burst in there. Crack it first')
    if (this.busy || this.apart || w.busyWith?.('milk')) return
    this.busy = true; this.held = null; this.ring(null); w.emit(); this.#lift(it.g, w.rooms.kitchen.root); const g = it.g, q = g.quaternion.clone(), flat = this.#base(it)
    try {
      await w.toggle('microwave', true); p.turn.attach(g); const from = g.position.clone(), q0 = g.quaternion.clone(), y = 0.0035 - it.low, door = V3(0, y + 0.012, 0.34), mid = V3(-it.c.x, y, -it.c.z)
      const go = (a, b, s) => w.animate(s, (k) => { g.position.lerpVectors(a, b, ease(k)); w.wake() }, 'slide')
      w.animate(0.45, (k) => g.quaternion.slerpQuaternions(q0, flat, ease(k)), 'level'); await go(from, door, 0.5); await go(door, mid, 0.45); w.hooks.sound?.('set-down'); await w.toggle('microwave', false); let here = true; here = await this.#alone(it, async () => {
      const at = p.g.getWorldPosition(V3()); w.loops.set('microwave', { name: 'microwave', at, room: 'kitchen' }); p.light(0.8)
      const t0 = this.warmth(it), t1 = Math.min(92, t0 + 74), m = { mid: at, room: 'kitchen', box: { max: { y: at.y + 0.17 } } }; await w.animate(5, (k) => { p.turn.rotation.y = k * 12.566; it.temp = t0 + (t1 - t0) * k; w.recipe.dial(m, Math.min(1, it.temp / 70), 0, `${Math.round(it.temp)}°`); if (k >= 1) setTimeout(() => { m.dial.removeFromParent(); m.dial.material.map.dispose(); m.dial.material.dispose() }, 1600); w.wake() }, 'turntable'); p.turn.rotation.y = 0; p.light(0); w.loops.delete('microwave'); w.hooks.sound?.('beep') })
      if (it.in?.length) { for (const c of it.in) if (!COOK[c[0]].cold && !COOK[c[0]].dish) c[1] = Math.max(c[1], Math.min(1, c[1] + 0.7)); this.#dish(it, it.in, it.portion) }
      if (!here) { w.hooks.did?.('warmed'); this.#leave(it, 'kitchen', [0.36, 0.9, 1.86]); return this.#steam(it, it.temp) }
      await w.toggle('microwave', true); await go(mid, door, 0.45); this.#lift(g, w.rooms.kitchen.root); w.toggle('microwave', false); this.#steam(it, it.temp); w.hooks.did?.('warmed'); w.hooks.say?.(it.temp > 56 ? `Hot now, ${Math.round(it.temp)}°` : `Only ${Math.round(it.temp)}° yet. Once more would do it`)
    } finally { w.loops.delete('microwave'); p.light(0); if (it.room === null) { this.busy = false; g.quaternion.copy(q); this.#again(it) } w.emit() }
  }
  /** Hot, and it steams until it has cooled, wherever you take it. */
  #steam(it, t = 84) {
    it.temp = t; this.#clear(it); if (t < 46) return; const s = (it.vapour = steam(Math.max(0.07, it.r * 1.4), 0.2, 0.3)); s.position.y = it.low + it.tall; s.userData.air = true; it.g.add(s)
  }
  /** Bread down into the slot, the lever, and up it comes brown. */
  async brown() {
    const w = this.w, { it } = this.held; if (this.busy || this.apart || w.busyWith?.('toast')) return
    this.busy = true; this.held = null; this.ring(null); w.emit(); const g = it.g, root = w.rooms.kitchen.root; this.#lift(g, root)
    const q = g.quaternion.clone(), up = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, Math.PI / 2)).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI / 2, 0))).premultiply(new THREE.Quaternion().setFromAxisAngle(UP, -Math.PI / 2)), x = 1.63, z = 0.285, Y = 1.082
    try {
      await Promise.all([this.#along(g, [[x, 1.2, z], [x, Y, z]], [0.5, 0.3]), w.animate(0.45, (k) => g.quaternion.slerpQuaternions(q, up, ease(k)), 'level')])
      await w.toggle('toaster', true); this.#shade(it, true); await this.#along(g, [[x, Y - 0.055, z]], [0.18])
      const here = await this.#alone(it, () => w.animate(5, (k) => { it.g.userData.toast(ease(k)); w.wake() }, 'brown'))
      w.toggle('toaster', false); await this.#along(g, [[x, Y + 0.02, z], [x, Y, z]], [0.1, 0.12]); it.toasted = true; it.name = 'slice of toast'; it.thing = null; this.#steam(it); if (!here) return this.#leave(it, 'kitchen', [0.36, 0.9, 1.86]); await this.#along(g, [[x, 1.2, z]], [0.3])
    } finally { if (it.room === null) { this.busy = false; this.#again(it) } w.emit() }
  }
  /** Straight from the bottle, or a few of them in your fingers. */
  async #handful(h, e) {
    const w = this.w, { it } = h; this.busy = true
    if (e.sip) {
      await w.animate(0.55, (k) => { h.lift = ease(k); w.wake() }, 'sip'); w.hooks.sound?.('sip'); w.signs.pop('drop', 2); await w.wait(0.7); w.hooks.sound?.('gulp'); it.done = (it.done ?? 0) + 1; this.#finish(it)
      await w.animate(0.5, (k) => { h.lift = 1 - ease(k); w.wake() }, 'sip'); w.hooks.did?.('drank')
    } else {
      const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color: e.pick, roughness: 0.5 }), geo = COOK[it.cold]?.piece((a, b) => (a + b) / 2) ?? new THREE.SphereGeometry(0.009, 14, 8).scale(1.3, 0.6, 1), n = it.cold === 'dates' || it.cold === 'olives' ? 1 : 3, a = V3(), b = V3(); for (let i = 0; i < n; i++) { const o = new THREE.Mesh(geo, m); o.position.set((i - (n - 1) / 2) * 0.012, (i % 2) * 0.006, (i % 2) * 0.008); o.rotation.y = i * 2; g.add(o) }
      w.rooms[w.eyeRoom].scene.add(g); g.visible = false; w.hooks.sound?.(it.up ?? 'pick', { of: stuff(it) })
      await w.animate(0.35, (k) => { h.lift = ease(k) * 0.3; w.wake() }, 'sip'); g.visible = true; it.done = (it.done ?? 0) + 1; this.#finish(it)
      await w.animate(0.6, (k) => { a.copy(it.c).setY(it.low + it.tall); it.g.localToWorld(a); this.#mouth(b); g.position.lerpVectors(a, b, ease(k)); g.position.y += Math.sin(k * Math.PI) * 0.03; w.wake() }, 'pick'); g.removeFromParent(); geo.dispose(); m.dispose(); chomp(w, e, null); w.hooks.did?.('ate')
      await w.animate(0.35, (k) => { h.lift = 0.3 * (1 - ease(k)); w.wake() }, 'sip')
    }
    this.busy = false; w.emit()
  }
  async #shake(it) {
    const w = this.w, p = it.g.position.clone(); this.busy = true; w.hooks.sound?.(it.hot > 0.3 ? 'hiss' : 'stir')
    await w.animate(0.9, (k) => { const s = Math.sin(k * 25) * (1 - k); it.g.position.set(p.x + s * 0.018, p.y, p.z); if (it.pieces) { it.pieces.rotation.y = s * 0.5; it.pieces.position.y += Math.abs(s) * 0.002 } w.wake() }, 'shake')
    it.g.position.copy(p); this.#look(it); this.busy = false; w.emit()
  }
  /** A helping goes down a forkful at a time. */
  async #forkful(h) {
    const w = this.w, { it } = h, words = named(it.in, it.wet); this.busy = true
    if (!this.told.has(words)) { this.told.add(words); w.hooks.say?.(words) }
    const fork = eater(w.rooms.kitchen.M, it.g, 'plate', { food: it.in[0][0], R: it.dish === 'bowl' ? it.r : it.r * 0.8, rim: it.dish === 'bowl' ? it.tall : 0.017, tool: it.dish === 'bowl' ? 'spoon' : 'fork' }); near(it.g, w); this.ahead(it.g); this.utensil = fork.tool
    try {
      await this.#spoon(h, (k, m) => fork.eat(k, m, it.dish === 'bowl' ? 0.03 : 0.018), () => { const left = it.portion - 0.25; if (left > 0.05) this.#dish(it, it.in, left); else { this.#dish(it, []); if (!(it.full > 0.02)) this.#soil(it, 1); w.hooks.did?.('ate') } })
    } finally { fork.off(); this.utensil = null; this.busy = false; w.keep(); w.emit() }
  }
  /** What a fork, a spoon or a knife can do with that, in words. */
  #eats(it, o) {
    if (o === it || o.gone || o.stove || o.pail) return null
    if (o.in?.length) return it.eats === 'knife' || ['mug', 'glass'].includes(o.dish) || (it.eats === 'fork' && o.wet) ? null : `Eat some with the ${it.name}`
    const e = food(o); if (!e || e.sip || cooks(o)) return null
    if (it.eats === 'knife') return o.id === 'loaf' ? 'Cut a slice of bread' : e.keep || o.keep || e.pick || e.thin || e.bunch ? null : `Cut a piece of the ${o.name}`
    if (o.keep) return (o.done ?? 0) < o.keep && it.eats === 'spoon' && !e.crisp ? `Eat some ${/yogurt/.test(o.id) ? 'yogurt' : o.name.replace(/^(bowl|jar|tub|pot|box) of /, '')} with the spoon` : null
    return e.wedge || e.stack || it.eats === 'fork' ? (e.bunch ? null : `Eat some ${o.name} with the ${it.name}`) : null
  }
  /** From where it stands, with what is in your hand: down into it, and up to your mouth. */
  async #dine(o) {
    const w = this.w, h = this.held, { it } = h, e = food(o), full = o.in?.length; if (this.busy || !this.#eats(it, o)) return
    if (it.eats === 'knife' && o.id === 'loaf') return this.#cutBread(o)
    this.busy = true; const words = full ? named(o.in, o.wet) : e.with; if (words && !this.told.has(words)) { this.told.add(words); w.hooks.say?.(words) }
    const deep = o.keep || o.dish === 'bowl', R = deep ? o.r : o.r * 0.8, level = full ? (deep ? 0.03 : 0.018) : o.low + o.tall * (deep ? 0.6 : 0.8)
    const T = eater(w.rooms.kitchen.M, o.g, /yogurt/.test(o.id) ? 'yogurt' : 'plate', { food: full ? o.in[0][0] : undefined, R, rim: level, tool: it.eats, col: e?.pick ?? e?.crumb }), m = V3(); this.utensil = T.tool; it.g.visible = false
    let had = false
    const bite = () => {
      if (full) { const left = o.portion - 0.25; if (left > 0.05) this.#dish(o, o.in, left); else { this.#dish(o, []); this.#soil(o, 1); w.hooks.did?.('ate') } return w.keep() }
      if (o.keep) { o.done = (o.done ?? 0) + 1; return this.#finish(o) }
      const { u } = this.#open(o), { n } = e; if (!o.done && e.wedge) { const d = V3().copy(w.cam.position).sub(o.mid).applyQuaternion(o.g.getWorldQuaternion(new THREE.Quaternion()).invert()); o.from = Math.atan2(d.z, d.x) - 3.1416 / n; u.uFrom.value = o.from }
      o.done++; if (e.wedge) u.uLo.value = (o.done / n) * 6.2832; else u.uEnd.value = o.half * (0.92 - (o.done * 1.6) / n); w.dirty.add(w.place); this.#finish(o)
    }
    try {
      await w.animate(2.6, (k) => { if (!had && k > 0.64) { had = true; chomp(w, null, null); bite() } o.g.updateWorldMatrix(true, false); T.eat(Math.max(0.001, Math.min(0.999, k)), o.g.worldToLocal(this.#mouth(m)), level); w.wake() }, 'eat')
    } finally { T.off(); this.utensil = null; it.g.visible = true; this.busy = false; w.keep(); w.emit() }
  }
  /** The loaf gets shorter and a slice you had eaten is there again, on top of the others. */
  async #cutBread(o) {
    const w = this.w, s = [1, 2, 3, 4].map((i) => this.items.get(`slice-${i}`)).find((i) => i?.gone); if (!s) return w.hooks.say?.('There are four slices cut already')
    this.busy = true; w.hooks.sound?.('slice'); await w.animate(1.1, (k) => { this.held.over = Math.sin(k * Math.PI) * 0.6 + Math.sin(k * 38) * 0.05; w.wake() }, 'over'); this.held.over = 0; this.busy = false
    o.done = Math.min(food(o).n - 1, (o.done ?? 0) + 1); this.#open(o); delete this.eaten[s.id]; s.done = null; s.cut = null; s.toasted = false; this.#dish(s, []); s.gone = false; s.g.visible = true; this.drop(s.id, true); w.keep(); w.emit()
  }
  /** The bowl comes up level, the cutlery does the travelling. */
  async #spoon(h, eat, then) {
    const w = this.w, g = h.it.g, m = V3(); let had = false
    await w.animate(0.45, (k) => { h.lift = ease(k) * 0.74; w.wake() }, 'sip')
    await w.animate(2.7, (k) => { if (!had && k > 0.68) { had = true; chomp(w, null, null); then() } g.updateWorldMatrix(true, false); eat(k, g.worldToLocal(this.#mouth(m))); w.wake() }, 'eat')
    await w.animate(0.45, (k) => { h.lift = 0.74 * (1 - ease(k)); w.wake() }, 'sip')
  }
  /** The nearest clean, empty one of these kinds that you could reach for. */
  clean(kinds, plastic) {
    const m = this.w.me, near = (i) => (plastic && i.plastic ? 0 : 1)
    return [...this.items.values()].filter((i) => kinds.includes(i.dish) && i.g.userData.level && i.room === this.w.place && !(i.dirt > 0.02) && !this.#closed(i.room, i.g.position.x, i.g.position.y + i.low + 0.01, i.g.position.z)).sort((a, b) => near(a) - near(b) || kinds.indexOf(a.dish) - kinds.indexOf(b.dish) || Math.hypot(a.mid.x - m.x, a.mid.z - m.z) - Math.hypot(b.mid.x - m.x, b.mid.z - m.z))[0] ?? null
  }
  /** The first free place in the rack for what is in your hand. */
  #slot(it) {
    for (let i = 0; i < 6; i++) {
      const s = slot(it, i)
      if (s && ![...this.items.values()].some((o) => o !== it && o.room === 'kitchen' && Math.hypot(o.g.position.x - s.p.x, o.g.position.z - s.p.z) < 0.025 && Math.abs(o.g.position.y - s.p.y) < 0.12)) return s
    }
    return null
  }

  /** The nearest free place to a point, at the same height. Never inside anything shut, and on the floor never where you couldn't see it. */
  clear(room, [x, y, z], it, far = 0.6, anyway) {
    const s = this.spaces[room]; if (!s?.ready) return null
    const near = this.#others(room).filter((o) => Math.hypot(o[0] - it.g.position.x, o[1] - it.g.position.z) > 0.001)
    for (let r = 0; r < far; r += r < 0.6 ? 0.035 : 0.09) for (let i = 0; i < (r ? 14 : 1); i++) {
      const a = (i / 14) * 6.2832, p = x + Math.cos(a) * r, q = z + Math.sin(a) * r, h = s.under(p, q, y + 0.04)
      if (h === null || Math.abs(h - y) > (it.soft ? 0.07 : 0.03) || this.#closed(room, p, h + 0.01, q) || this.#never(room, p, h, q) || !s.fits(p, h, q, it.soft ? it.r * 0.6 : Math.min(it.r, it.thin ?? 9), it.tall, it.soft ? 0.05 : 0.008) || near.some(([m, n, t, lo, hi]) => Math.hypot(p - m, q - n) < t + Math.min(it.r, it.thin ?? 9) && h < hi - 0.004 && h + it.tall > lo)) continue
      if (!anyway && room === this.w.place && !this.w.doll.out && h < 0.5 && !this.#seen(room, p, h + it.tall, q)) continue
      return [p, h + 0.0008, q]
    }
    return null
  }
  /** Could you see this point from where you stand, or is there furniture in the way? */
  #seen(room, x, y, z) {
    const m = this.w.me, [a, b] = toLocal(room, m.x, m.z), o = V3(a, this.w.eyeAt, b), d = V3(x, y, z).sub(o), l = d.length(), hit = this.spaces[room].ray(o, d.divideScalar(l), l, (i, j, k) => this.#closed(room, i, j, k))
    return !hit || hit.t > l - 0.15
  }
  /** Is what you made in your hand, or standing on the kitchen table? */
  get atTable() {
    const it = this.items.get('cup')
    return Boolean(it && (this.has('cup') || (it.room === 'kitchen' && Math.hypot(it.g.position.x - HOUSE.dine.now.x, it.g.position.z - HOUSE.dine.now.z) < 0.55 && it.g.position.y > 0.6)))
  }

  /* ------------------------------------------------------------ where it can go */
  #closed(room, x, y, z) { return (SHUT[room] ?? []).find((c) => within(c, x, y, z) && !(c[0] === 'shower-door' && this.w.inShower) && !(c[0] && this.w.parts[c[0]]?.k > 0.6)) }
  #never(room, x, y, z) {
    const w = this.w
    if (room === 'garden') return !FROZEN.on && pondQ(x, z) < 1.1
    if (room === 'bath') return y > 0.1 && y < 0.6 && x > 0.45 && x < 2.4 && z < 1 && w.bathful > 0.02
    if (room === 'kitchen') return (x < 0.62 && z > 1.05 && z < 1.65 && y > 0.88 && y < 1) || (y < 1.3 && y > 0.88 && Math.abs(x - RACK.x) < 0.25 && z < 0.54) // the hob, and the rack: those have places of their own
    if (room === 'living') return x > 1.05 && x < 2.35 && z < 0.65 && y < 0.95 && (w.fireK > 0.02 || z < 0.35)
    return false
  }
  /** A room's surfaces, once they have been read. They are read ahead in quiet moments, or as soon as you carry something in. */
  space(id) { const s = this.spaces[id]; if (s?.ready) return s; if (!s?.asked) { this.read(id); if (this.spaces[id]) this.spaces[id].asked = true } return null }
  read(id, rest) {
    const o = this.w.rooms[id]; if (!o?.ready || !o.root) return null
    if (this.spaces[id]?.ready || this.spaces[id]?.asked) return null
    const q = (this.spaces[id] = new Space(ROOMS[id].size, ROOMS[id].out ? 0.05 : 0.025)), leave = new Set([...this.items.values()].map((i) => i.g)), w = this.w
    for (const e of w.decor.values()) if (!P.DECOR[e.d?.preset]?.size) leave.add(e.g) // furniture is as solid as the rest
    for (const c of SHUT[id] ?? []) if (c[0] && w.parts[c[0]]) leave.add(w.parts[c[0]].g)
    for (const p of ['chair', 'chair2', 'deskchair', 'dispenser', 'cutlery', 'hall-drawer', 'robe-drawer', 'robe-under', 'robe-socks', 'bedside', 'shower-door']) if (w.parts[p]) leave.add(w.parts[p].g)
    if (w.deskThings) leave.add(w.deskThings); if (w.meal) leave.add(w.meal)
    return q.read(o.root, (g) => leave.has(g) || g.userData.air, () => (this.held ? new Promise((ok) => setTimeout(ok)) : rest?.() ?? new Promise((ok) => setTimeout(ok)))).catch((e) => {
      console.error(e)
      delete this.spaces[id]
    })
  }
  forget(id) { delete this.spaces[id] }
  /** Other loose things in the room, as upright rounds: [x, z, r, low, high]. */
  #others(room) {
    const out = [], w = this.w, b = new THREE.Box3(), add = (g, box) => {
      box ??= b.setFromObject(g)
      if (box.isEmpty()) return
      const [x, z] = toLocal(room, (box.min.x + box.max.x) / 2, (box.min.z + box.max.z) / 2)
      out.push([x, z, Math.max(box.max.x - box.min.x, box.max.z - box.min.z) / 2 * 0.88, box.min.y, box.max.y])
    }
    for (const it of this.items.values()) if (it.room === room && !it.gone && it !== this.held?.it) add(it.g, it.box)
    for (const e of w.decor.values()) if (e.room === room && P.DECOR[e.d?.preset]?.on === 'floor' && !P.DECOR[e.d.preset].size) add(e.g)
    if (room === 'living') w.deskThings?.children.forEach((g) => add(g)); if (room === 'kitchen' && w.meal) add(w.meal)
    return out
  }
  /** Where would it go, from where you are looking? direct: you are looking right at the place. */
  #aim(dir) {
    const w = this.w, room = w.place, s = this.space(room), it = this.held.it; if (!s) return null
    const eye = w.cam.position, [ox, oz] = toLocal(room, eye.x, eye.z), o = V3(ox, eye.y, oz), d = vector(room, (dir ?? w.cam.getWorldDirection(V3())).toArray())
    if (this.oRoom !== room) { this.oRoom = room; this.near = this.#others(room) }
    // an open desk drawer takes what you point into the part of it that shows
    for (const p of Object.values(w.parts)) if (p.stow && p.room === room && p.k > 0.9 && d.y < -0.05 && it.tall < p.stow.h) {
      const S = p.stow, from = unstood(S.set, o.toArray()), along = unstood(S.set, o.clone().add(d).toArray()).map((v, i) => v - from[i]), t = (S.y - from[1]) / d.y, a = from[0] + along[0] * t, b = from[2] + along[2] * t
      if (t > 0 && t < REACH && a > S.x0 && a < S.x1 && b > S.z0 + S.T && b < S.lip) { const [x, y, z] = stood(S.set, [Math.max(S.x0 + it.r, Math.min(S.x1 - it.r, a)), S.y, b]); return { room, x, y, z, direct: true } }
    }
    const wall = (x, y, z) => this.#closed(room, x, y, z), hit = s.ray(o, d, REACH, wall)
    let x, y, z, direct = false
    if (dir && !hit?.top) return null
    if (hit?.top) { ({ x, y, z } = hit); direct = true } else { // in front of a wall, or into thin air: let it down from there
      const t = Math.max(0.35, Math.min(hit ? hit.t - it.r - 0.03 : 1, 1.1)); x = o.x + d.x * t; z = o.z + d.z * t; y = s.under(x, z, Math.min(o.y + d.y * t, 1.35)); if (y === null) return null
    }
    const ok = (a, b) => {
      const yy = s.under(a, b, y + 0.02)
      return yy !== null && Math.abs(yy - y) < (it.soft ? 0.07 : 0.03) && Math.hypot(a - o.x, b - o.z) > it.r + 0.12 && !this.#closed(room, a, yy + 0.01, b) && !this.#never(room, a, yy, b) && s.fits(a, yy, b, it.soft ? it.r * 0.6 : it.r, it.tall, it.soft || ROOMS[room].out ? 0.05 : 0.008) && !this.near.some(([p, q, r, lo, hi]) => Math.hypot(a - p, b - q) < r + it.r && yy < hi - 0.004 && yy + it.tall > lo) ? yy : null
    }
    let yy = ok(x, z)
    // close to an edge or another thing: slide to where it fits
    for (let r = 0.03; yy === null && r < 0.16; r += 0.03) for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4, p = x + Math.cos(a) * r, q = z + Math.sin(a) * r
      if ((yy = ok(p, q)) !== null) { x = p; z = q; break }
    }
    return yy === null ? null : { room, x, y: yy, z, direct }
  }
  /** Put it where a finger or the mouse is pointing. False if that is not a place for it. */
  tap(dir) { if (!this.held || this.busy) return false; if (this.held.it.tool) { this.w.grub.use(); return true } const s = this.#aim(dir); if (!s || s.y < 0.2) return false; this.put(s); return true }
  // its own place, when nothing it rests on is missing and you are looking at it
  #homeward() {
    const { it } = this.held, h = it.home, w = this.w
    if (it.id === 'cup' || it.decor || it.crop || it.list || h.room !== w.place || it.on.some((id) => this.items.get(id)?.away || this.items.get(id)?.room !== h.room)) return false
    // pointing at any part of where it stands will do, and the wide berth grows as you come closer
    const [x, z] = toWorld(h.room, h.p.x, h.p.z), look = w.cam.getWorldDirection(V3()), wide = it.tool || it.id === 'hose' ? 0.5 : 0.18
    return !this.#closed(h.room, h.p.x, h.p.y + 0.01, h.p.z) && [0.03, it.tall / 2, it.tall].some((y) => { const d = V3(x, h.p.y + y, z).sub(w.cam.position), l = d.length(); return l < REACH + (it.tool ? 0.4 : 0) && d.angleTo(look) < Math.max(wide, 0.3 / l) })
  }

  /** The three buttons in the freezer door, and the place under them, which gives what you had last. With nothing in your hand it fetches a glass first. */
  #panel(it) {
    if (this.w.parts.freezer?.k > 0.01 || (it && !(it.dish && !it.stove && !(it.dirt > 0.02) && it.g.userData.level && it.tall < 0.165))) return []
    const T = (this.panelT ??= [['chill', [[0.6, 1.0, 2.83], [0.71, 1.285, 3.08]]], ...[0, 1, 2].map((i) => [`ice-key-${i}`, [[0.62, 1.285, ICE[2] + 0.03 - i * 0.06], [0.71, 1.38, ICE[2] + 0.09 - i * 0.06]]])].map(([id, box], i) => ({ id, room: 'kitchen', bin: true, box, wide: box, stand: [1.35, ICE[2]], i: i - 1 })))
    const last = this.icy ?? 0, can = (k) => (k ? !it || ((it.in?.length ?? 0) < 2 && (!it.in?.length || frosty(it))) : !it || !(it.full > 0.98)), say = (k) => (it ? [`Fill the ${it.name} with cold water`, `Drop some ice in the ${it.name}`, `Drop some crushed ice in the ${it.name}`][k] : ['A glass of cold water', 'A glass of ice cubes', 'A glass of crushed ice'][k])
    const on = T.map((t) => ({ t, k: t.i < 0 ? last : t.i })).filter(({ k }) => can(k)).map(({ t, k }) => Object.assign(t, { label: say(k), do: () => this.chill(k) }))
    const k = [1, 2].map((d) => (last + d) % 3).find(can); if (this.w.prompt === 'chill' && k !== undefined) on.push({ id: 'sip', now: true, extra: true, label: ['Change to cold water', 'Change to ice cubes', 'Change to crushed ice'][k], do: () => this.#key(k) })
    return on
  }
  #key(k) { this.icy = k; this.w.hooks.sound?.('switch', { gain: 0.6 }); this.w.parts.freezer.pick(k); this.w.wake(); this.w.emit() }
  /* ------------------------------------------------------------ what you could do now */
  /** Loose things you could lift, or, with something in your hand, what you could do with it. */
  things() {
    const w = this.w, out = []
    if (this.busy) return out
    if (!this.held) {
      for (const it of this.items.values()) {
        if (it.room !== w.place || it.gone || (it.id === 'kettle' && w.on_['kettle-switch'])) continue
        if (it.soft && w.seat && w.upstairs) continue // lying down, the pillows are for your head: nothing asks to be picked up
        if (this.#closed(it.room, it.g.position.x, it.g.position.y + it.low + 0.01, it.g.position.z)) continue
        if (it.stove && it.g.userData.lid) out.push(this.#lidThing(it))
        it.thing ??= { id: `item-${it.id}`, item: it.id, label: `Pick up the ${it.name}`, go: it.id === 'can' ? 1 : 0 }; it.thing.room = it.room; { const f = this.feel(it); it.thing.label = `Pick up the ${it.name}${f && `, ${f}`}` } out.push(it.thing)
        if (w.prompt === it.thing.id && it.stove) { const i = this.ringOf(it); if (i >= 0) out.push({ id: 'sip', now: true, extra: true, label: w.on_[`hob-${i}`] ? 'Turn the ring off' : 'Light the ring under it', do: () => w.toggle(`hob-${i}`) }) }
        if (w.prompt === it.thing.id && this.#edible(it)) out.push({ id: 'sip', act: 'sip', now: true, extra: true, label: this.#edible(it) })
        if (w.prompt === it.thing.id && it.name === 'candles') out.push(w.wick(it.id, 'candles'))
      }
      return out.concat(w.place === 'kitchen' ? this.#panel() : [])
    }
    const { it } = this.held, room = w.place, tap = { box: [[2.44, 0.72, 0.02], [2.94, 1.24, 0.56]], stand: [2.69, 0.98] }
    for (const o of this.items.values()) if (o.room === room && !it.on.includes(o.id) && !this.#mix(it, o) && this.#fits(it, o) && !this.#closed(room, o.g.position.x, o.g.position.y + o.low + 0.01, o.g.position.z)) out.push(Object.assign((o.nestT ??= { id: `nest-${o.id}`, act: `nest-${o.id}` }), { room, label: `Put the ${it.name} ${hollow(o).on ? 'on' : 'in'} the ${o.name}`, target: o.box }))
    if (it.riders) { /* both hands full: it can only be put down, or thrown */ } else {
    if (room === 'kitchen' && it.id === 'kettle') out.push((this.fillT ??= { id: 'fill', room, act: 'fill', label: 'Fill the kettle', ...tap }))
    if (room === 'kitchen') {
      const sink = (key, act, label) => out.push(Object.assign((this[key] ??= { id: key, room, act, ...tap }), { label }))
      if (it.in?.length || ((it.dish || it.pail) && it.full > 0.02)) sink('emptyT', 'empty', `Empty the ${it.name}`)
      else if (it.id === 'cup' || it.dirt > 0.02 || (it.wash && !it.g.userData.level) || (it.dish && !it.g.userData.level)) sink('washT', 'wash', `Wash the ${it.name}`)
      else if ((it.dish || it.pail) && it.g.userData.level) sink('wetT', 'draw', `Fill the ${it.name}`)
      if ((it.dish || it.eats) && !(it.dirt > 0.02) && !(it.full > 0.02) && !it.in?.length && this.#slot(it)) out.push(Object.assign((this.rackT ??= { id: 'rack', room, act: 'rack', box: [[RACK.x - 0.25, 0.89, 0.12], [RACK.x + 0.25, 1.2, 0.53]], stand: [RACK.x, 0.98] }), { label: `Put the ${it.name} in the rack` }))
      if (it.dish && !it.stove && !(it.dirt > 0.02) && it.g.userData.level && !(it.full > 0.98)) out.push(Object.assign((this.pourT ??= { id: 'pour', room, act: 'pour', box: [[0, 0.55, 3.34], [0.36, 1.36, 3.66]], stand: [0.95, DISP.z] }), { label: `Fill the ${it.name} with water` }))
      out.push(...this.#panel(it))
    }
    if (it.eats) for (const o of this.items.values()) if (o.room === room && this.#eats(it, o) && !this.#closed(room, o.g.position.x, o.g.position.y + o.low + 0.01, o.g.position.z)) out.push(Object.assign((o.dineT ??= { id: `dine-${o.id}` }), { act: `dine-${o.id}`, room, label: this.#eats(it, o), target: o.box }))
    // food goes into a pan, and from the pan onto a plate, whichever of the two you are holding
    for (const o of this.items.values()) {
      if (o.room !== room || o === it || this.#closed(room, o.g.position.x, o.g.position.y + o.low + 0.01, o.g.position.z)) continue
      const m = this.#mix(it, o); if (m) out.push(Object.assign((o.intoT ??= { id: `into-${o.id}` }), { act: `${m[0]}-${o.id}`, room, label: m[1], target: o.box }))
    }
    if (room === 'kitchen' && it.r < 0.125 && it.tall < 0.19 && !it.decor && !it.tool && !it.stove && (it.dish || food(it) || it.keep || it.id === 'cup')) out.push(Object.assign((this.waveT ??= { id: 'warm', room, act: 'warm', look: 'microwave', box: [[0.84, 0.9, 0.04], [1.32, 1.16, 0.4]], stand: [1.08, 1.0] }), { label: `Warm the ${it.name}, ${Math.round(this.warmth(it))}° now` }))
    if (room === 'kitchen' && this.bakeable) out.push(Object.assign((this.bakeT ??= { id: 'bake', room, act: 'bake', look: 'oven', box: [[0.56, 0.12, 1.08], [0.62, 0.72, 1.62]], stand: [1.35, 1.35] }), { label: `Put the ${it.name} in the oven` }))
    if (room === 'kitchen' && it.slice && !it.toasted && !it.done && !it.in?.length) out.push((this.toastT ??= { id: 'brown', room, act: 'brown', box: [[1.48, 0.9, 0.16], [1.78, 1.1, 0.34]], stand: [1.62, 1.0], label: 'Toast it' }))
    if (room === 'kitchen' && it.stove) HOB.forEach(([n, x, z], i) => !this.#on(i) && out.push(Object.assign(((this.ringT ??= [])[i] ??= { id: `on-${i}`, room, act: `on-${i}`, box: [[z - 0.12, 0.9, -x - 0.12], [z + 0.12, 0.96, -x + 0.12]], stand: [1.0, 1.4] }), { label: `Put the ${it.name} on the ${n} ring` })))
    }
    if (it.pail && room === 'bath' && !(it.full > 0.95)) out.push({ ...(this.runT ??= { id: 'run', act: 'run', box: [[0.46, 0.6, 0.42], [1.0, 1.0, 0.7]], stand: [0.9, 1.3] }), room, label: `Fill the ${it.name}` })
    if (it.id === 'bubblebath' && room === 'bath') out.push({ ...(this.foamT ??= { id: 'bubbles', act: 'bubbles', box: [[0.7, 0.15, 0.2], [2.25, 0.62, 0.95]], stand: [1.4, 1.3] }), room, label: 'Pour some into the bath' })
    if (it.id === 'soapbox-2' && room === 'bath') out.push({ ...(this.soapT ??= { id: 'refill', act: 'refill', look: 'soap', box: [[0.05, 0.8, 2.08], [0.24, 1.0, 2.26]], stand: [0.78, 2.0] }), room, label: 'Fill the handwash' })
    if (it.pail && it.full > 0.02 && room === 'garden') out.push({ id: 'sip', now: true, extra: true, label: this.#overBed() >= 0 ? 'Pour it on the bed' : 'Pour it out', do: () => this.tip() })
    if (it.pail && it.full > 0.02 && room === 'bath') out.push({ ...(this.tipT ??= { id: 'tipin', act: 'tipin', box: [[0.7, 0.15, 0.2], [2.25, 0.62, 0.95]], stand: [1.4, 1.3] }), room, label: 'Tip it into the bath' })
    if (it.id === 'hose') out.push({ id: 'sip', act: 'spray', now: true, extra: true, label: w.spraying ? 'Turn the water off' : 'Turn the water on' })
    if (this.#edible(it)) out.push({ id: 'sip', act: 'sip', now: true, extra: true, label: `${this.#edible(it)}${this.feel(it) && `, ${this.feel(it)}`}` })
    if (it.tool) out.push({ id: 'sip', now: true, extra: true, label: 'Lay it down', do: () => this.lay() })
    if (this.back) out.push({ id: 'back', act: 'back', now: true, label: it.id === 'kettle' ? 'Put the kettle back' : `Put the ${it.name} back`, room, target: this.#at(it.home) })
    else if (this.spot && !it.tool) out.push({ id: 'place', act: 'place', now: true, label: `Put the ${it.name} down`, room, target: this.#at({ room, p: this.spot }) })
    return out
  }
  #edible(it) {
    if (it.use) return it.use
    if (it.in?.length && !(frosty(it) && it.full > 0.02)) return frosty(it) && ['glass', 'mug'].includes(it.dish) ? false : it.stove ? !this.held && 'Give it a shake' : it.slice ? `Eat the ${COOK[it.in[0][0]].name} on ${it.toasted ? 'toast' : 'bread'}` : 'Eat some'
    if (it.keep && (it.done ?? 0) >= it.keep) return false
    if (it.stove) return false
    if (it.full > 0.02 && !it.pail) return it.brew?.tea ? `Drink the ${it.brew.name}` : it.white ? 'Drink the milk' : frosty(it) ? 'Drink some iced water' : 'Drink some water'
    if (it.id === 'bananas') return !this.held && !it.gone && food(it).verb
    if (it.crop === 'banana' && !it.open) return this.held?.it === it && 'Peel the banana'
    return it.id === 'cup' ? it.left > 0 && (VERB[it.kind] ?? 'Take a sip') : food(it) && !it.gone && food(it).verb
  }
  /** What you could have a mouthful of without putting anything down, for when you are sitting. */
  get mouthful() { return this.held && !this.busy ? this.#edible(this.held.it) || null : null }
  #at({ room, p }) {
    const { it } = this.held, b = (this.atBox ??= new THREE.Box3()), [x, z] = toWorld(room, p.x, p.z), r = Math.max(0.04, it.r)
    return b.set(V3(x - r, p.y, z - r), V3(x + r, p.y + Math.max(0.05, it.tall), z + r))
  }
  /** With something in your hand, this comes before whatever else you are near. */
  first(best) {
    if (!this.held || this.busy) return best
    if (this.held.it.tool) return this.back ? { id: 'back', q: 0 } : best && (best.t.door || best.t.part || best.t.bin) ? best : { id: 'tool', q: 0 }
    if (best?.t?.bin) return best
    if (best?.t?.act) return best
    if (best && /^(water|plot)-/.test(best.id)) return best
    if (this.back) return { id: 'back', q: 0 }
    if (this.spot?.direct) return { id: 'place', q: 0 }
    return best ?? (this.spot ? { id: 'place', q: 0 } : null)
  }
  // clean, empty, and something you would eat from
  #takes(o) { return (o.slice && !o.done && !o.in?.length) || ['plate', 'bowl'].includes(o.dish) && !(o.dirt > 0.02) && !o.in?.length && !(o.full > 0.02) && !o.kind }
  /** What the thing in your hand does to that one: into the pan, onto the plate, over the cornflakes. [act, label] */
  #mix(it, o) {
    const raw = cooks(it), n = o.in?.length ?? 0, some = !it.keep || (it.done ?? 0) < it.keep
    if (o.stove && raw && COOK[raw].brew && (o.dish === 'pan' || !(o.full > 0.02))) return null
    if (o.stove && it.stove) return null
    { const pot = o.stove ? o : it.stove ? it : null, cup = pot === o ? it : o; if (pot?.brew?.tea && ready(pot.in) && cup.g.userData.level && ['mug', 'glass', 'cup'].includes(cup.dish) && !cup.in?.length && !cup.kind) return cup.dirt > 0.02 || cup.full > 0.02 ? null : ['chai', `Pour ${pot.brew.name} into the ${cup.name}`] }
    if (o.stove && raw && n < FULL && !o.in?.some(([k]) => COOK[k].dish)) return ['into', `${raw === 'egg' ? 'Crack' : it.way ?? 'Slice'} the ${it.name} into the ${o.name}`]
    if (o.stove && this.#takes(it) && ready(o.in) && !o.brew?.tea) return ['into', it.slice ? 'Put it on the bread' : `Serve it onto the ${it.name}`]
    if (it.stove && this.#takes(o) && ready(it.in) && !it.brew?.tea) return ['into', `Tip it ${o.dish === 'plate' ? 'onto' : 'into'} the ${o.name}`]
    if (o.stove && it.id === 'spoon' && n) return ['into', `Stir the ${o.name}`]
    if (it.cold === 'ice' && some && ['glass', 'mug'].includes(o.dish) && !(o.dirt > 0.02) && n < 2) return ['into', `Drop some ice in the ${o.name}`]
    if (it.cold && some && it.cold !== 'ice' && ['bowl', 'plate'].includes(o.dish) && !o.kind && !(o.dirt > 0.02) && n < FULL && (!n || o.in.every(([k]) => COOK[k].cold))) return ['into', `Put some ${it.cold} ${o.dish === 'bowl' ? 'in' : 'on'} the ${o.name}`]
    if (it.milk && some && o.dish && !o.stove && !o.kind && o.g.userData.level && !(o.dirt > 0.02) && !(o.full > 0.75)) return ['milk', n ? `Pour milk over the ${COOK[o.in[0][0]].name}` : `Pour milk into the ${o.name}`]
    return null
  }
  /** Which ring this stands on, or -1. */
  ringOf(it) { return it.room === 'kitchen' ? HOB.findIndex((_, i) => this.#on(i) === it) : -1 }
  onRing(i) { return this.#on(i) }
  mixes(o) { return Boolean(this.held && this.#mix(this.held.it, o)) }
  /** What stands on ring i. */
  #on(i) { const [, x, z] = HOB[i]; return [...this.items.values()].find((o) => o.stove && o.room === 'kitchen' && Math.hypot(o.g.position.x - z, o.g.position.z + x) < 0.06) }
  do(act) {
    if (!['sip', 'spray', 'place', 'lift'].includes(act)) this.#straight(this.held?.it)
    if (act === 'hang-towel') return this.hangTowel()
    if (/^milk-/.test(act)) return this.milk(this.items.get(act.slice(5)))
    if (/^chai-/.test(act)) return this.#pourTea(this.items.get(act.slice(5)))
    if (/^dine-/.test(act)) return this.#dine(this.items.get(act.slice(5)))
    if (/^into-/.test(act)) return this.#into(this.items.get(act.slice(5)))
    if (/^nest-/.test(act)) { const s = this.#inside(this.held.it, this.items.get(act.slice(5))); return s ? this.put(s) : this.w.hooks.say?.('It’s full') }
    if (/^on-/.test(act)) { const i = +act.at(-1), [, x, z] = HOB[i]; return this.#down('kitchen', V3(z, 0.9365, -x), new THREE.Quaternion().setFromAxisAngle(UP, this.held.it.id === 'pan' ? -Math.PI / 2 - (i % 2 ? 0.5 : 0.2) : Math.PI / 2), true) }
    return { warm: () => this.warm(), bake: () => this.bake(), brown: () => this.brown(), sip: () => this.sip(), spray: () => this.w.spray(), fill: () => this.fill(), wash: () => this.wash(), draw: () => this.draw(), run: () => this.run(), tipin: () => this.tip(), bubbles: () => this.bubbles(), refill: () => this.refill(), empty: () => this.empty(), pour: () => this.pour(), rack: () => {
      const s = this.#slot(this.held.it)
      return s && this.#down('kitchen', s.p, s.q, true)
    }, back: () => this.back0(), place: () => this.put(this.spot) }[act]?.()
  }

  /* ------------------------------------------------------------ doing it */
  #shade(it, on) { it.g.traverse((m) => { if (m.isMesh) m.castShadow = on && m.userData.cast }); near(it.g, this.w, !on) }
  /** From outside, with the house in front of you like a doll's house: you hold it by the pointer, not in your hand. */
  grasp(it) {
    const w = this.w; if (this.held || this.busy || it.fly || !it.room) return false
    const g = it.g; it.last = { room: it.room, p: g.position.clone(), q: g.quaternion.clone(), away: it.away }
    const on = this.#riders(it); if (on.length) { it.riders = on.map((k) => ({ it: k, home: !k.away })); for (const k of on) { g.attach(k.g); k.room = null; k.away = true; k.last = null } }
    const at = g.getWorldPosition(V3()); it.off = V3((it.box.min.x + it.box.max.x) / 2, it.box.min.y, (it.box.min.z + it.box.max.z) / 2).sub(at); w.dirty.add(it.room); it.room = null; it.away = true; this.#shade(it, false); this.ahead(g); return true
  }
  hover(it, room, p) { const root = this.w.rooms[room].root; this.#lift(it.g, root); it.g.position.copy(root.worldToLocal(point(room, p).sub(it.off))) }
  release(it, to) {
    const w = this.w, l = it.last; if (to) this.hover(it, to.room, [to.x, to.y, to.z]); else { this.#lift(it.g, w.rooms[l.room].root); it.g.position.copy(l.p); it.g.quaternion.copy(l.q); it.away = l.away }
    const room = (it.room = to?.room ?? l.room), g = it.g; this.#unload(it, room); this.#shade(it, true); this.#box(it); w.dirty.add(room)
    if (it.decor && to) w.hooks.moved?.(it.decor, { room, x: g.position.x, y: g.position.y, z: g.position.z, rot: (new THREE.Euler().setFromQuaternion(g.quaternion, 'YXZ').y * 180) / Math.PI })
  }
  take(id) {
    const w = this.w, it = this.items.get(id); if (!it || this.held || this.busy || it.fly) return
    if (it.off) this.lidOff(it, false) // a lifted pot has its lid on
    if (cooks(it) && !it.keep) { const over = this.#riders(it).at(-1); if (over) return this.take(over.id) } // from the top of the heap
    const g = it.g; g.visible = true; it.last = { room: it.room, p: g.position.clone(), q: g.quaternion.clone(), away: it.away }
    const on = this.#riders(it); if (food(it) && !it.holds && !hollow(it)) for (const k of on.splice(0)) if (k.box.min.y > it.mid.y) this.bat(k, V3(0, -0.1, 0), it.room) // an apple is no tray: what lay on it drops into the bowl
    if (on.length) { it.riders = on.map((k) => ({ it: k, home: !k.away })); for (const k of on) { it.g.attach(k.g); k.room = null; k.away = true; k.last = null } }
    w.touch(it.mid.toArray()); w.hooks.sound?.(it.up ?? 'pick', { of: stuff(it) })
    const scene = w.rooms[w.eyeRoom]?.scene ?? w.rooms[w.place].scene; this.#lift(g, scene); this.#shade(it, false)
    this.#towelPose(it, false)
    this.held = inHand(it, g)
    w.dirty.add(it.room); it.room = null; it.away = true; this.ahead(g); this.oRoom = null; this.back = false; this.spot = null; this.space(w.place)
    w.emit()
    // your hand gets there first, closes, and then it comes up
    return w.animate(0.78, (k) => { if (this.held?.it === it) this.held.k = glide((k - 0.34) / 0.66); w.wake() }, 'hand')
  }
  // rooms are lit differently, so get the thing ready for the light next door before you carry it there
  ahead(g) {
    const w = this.w, r = w.r, was = r.getRenderTarget()
    r.setRenderTarget(w.ao?.beautyRenderTarget ?? w.crisp)
    const all = Object.values(w.rooms).filter((o) => o.ready).map((o) => r.compileAsync(g, w.cam, o.scene).catch(() => {}))
    r.setRenderTarget(was); return Promise.race([Promise.all(all), new Promise((ok) => setTimeout(ok, 5000))]) // three never answers if a material goes away while it waits
  }
  /** Down it goes, onto a surface in this room. */
  put(s) {
    if (!s || !this.held || this.busy) return
    this.spot = null
    const { it } = this.held, y = s.y - it.low, turn = this.w.me.yaw + ROOMS[s.room].r + (it.face ?? 0), q = new THREE.Quaternion().setFromAxisAngle(UP, turn - (it.turn0 ??= 0))
    q.multiply(this.#base(it))
    const c = it.c.clone().applyQuaternion(new THREE.Quaternion().setFromAxisAngle(UP, turn))
    const p = V3(s.x - c.x, y + 0.0008, s.z - c.z); if (s.o) p.y = this.#lie(it, p, q, s.room, [s.o, ...this.#riders(s.o)])
    return this.#down(s.room, p, q, true)
  }
  back0() { const h = this.held?.it.home; if (h) return this.#down(h.room, h.p.clone(), h.q.clone(), false) }
  canHangTowel() {
    return !this.busy && Boolean(this.held?.it.g.userData.towel) && !this.#riders(this.held.it).length && ![...this.items.values()].some((it) => this.#onHook(it))
  }
  hangTowel() {
    if (this.w.place === 'bath' && this.canHangTowel()) return this.#down('bath', V3(...TOWEL_HOOK), new THREE.Quaternion(0, 1, 0, 0), true)
  }
  async #down(room, p, q, away) {
    const w = this.w, it = this.held.it, g = it.g; this.held = null; this.busy = true; this.ring(null); this.#lift(g, w.rooms[room].root)
    const a = g.position.clone(), b = g.quaternion.clone(); this.wrist = new THREE.Quaternion().setFromAxisAngle(UP, ROOMS[room].r).multiply(b); w.touch(V3(...toWorld(room, p.x, p.z).toSpliced(1, 0, p.y)).toArray())
    try {
      await w.animate(0.52, (k) => { // over the place first, then straight down the last of the way
        const e = glide(k / 0.74), low = glide((k - 0.2) / 0.8)
        g.position.lerpVectors(a, p, e); g.position.y = a.y + (p.y - a.y) * low + Math.sin(Math.min(1, k * 1.15) * Math.PI) * 0.045
        g.quaternion.slerpQuaternions(b, q, Math.min(1, e * 1.3))
        w.wake()
      }, 'hand')
      g.position.copy(p); g.quaternion.copy(q)
      it.room = room; it.away = away; this.#unload(it, room); this.#shade(it, true); this.#box(it); w.hooks.sound?.(it.down ?? 'set-down', { of: stuff(it) }); w.dirty.add(room)
      if (it.decor) w.hooks.moved?.(it.decor, { room, x: p.x, y: p.y, z: p.z, rot: (new THREE.Euler().setFromQuaternion(q, 'YXZ').y * 180) / Math.PI })
      else w.keep()
    } finally { this.wrist = null; this.busy = false; w.emit() }
  }
  /** At once, without a fuss: when you leave, or something else needs it. */
  drop(id = this.held?.it.id, home) {
    const it = this.items.get(id), w = this.w; if (!it) return
    if (home) this.#straight(it); if (it.fly) { it.fly = null; home ||= !it.last } else if (this.held?.it === it) this.held = null; else if (!home) return
    const to = home || !it.last ? { ...it.home, away: false } : it.last
    this.#lift(it.g, w.rooms[to.room].root); it.g.position.copy(to.p); it.g.quaternion.copy(to.q); if (it.room) w.dirty.add(it.room)
    it.room = to.room; it.away = to.away; this.#unload(it, to.room); this.#shade(it, true); this.#box(it); w.dirty.add(to.room); this.ring(null); w.emit()
  }
  /** Over to a point in this room and out of your hands for good: into a basket, onto a rail. */
  async away(room, p) {
    const w = this.w, { it } = this.held; this.busy = true; this.held = null; this.ring(null); this.#lift(it.g, w.rooms[room].root); w.emit(); w.touch(point(room, p).toArray())
    try { await this.#along(it.g, [p], [0.4]) } finally { this.busy = false; w.hooks.sound?.(it.down ?? 'set-down', { of: stuff(it) }); this.shed(it) }
  }
  /** Up over your eyes and on. */
  async over() {
    const w = this.w, h = this.held; this.busy = true; w.hooks.sound?.('cloth')
    try { await w.animate(0.75, (k) => { h.lift = ease(k) * 1.35; w.wake() }, 'over') } finally { this.busy = false; this.shed(h.it) }
  }
  /** Gone for good: something picked, or a dish you made something in. */
  lose(it) { this.shed(it); for (const m of [this.saved, this.grime, this.food, this.eaten]) delete m[it.id] }
  /** Out of sight, but not forgotten. eaten: back tomorrow, like anything else you finish. */
  shelve(it, how) { if (this.held?.it === it) this.held = null; it.fly = null; if (it.in?.length) this.#dish(it, []); this.drop(it.id, true); it.gone = true; it.g.visible = false; if (how === 'eaten') { it.away = true; this.eaten[it.id] = [food(it).n, today(), 0] } }
  unshelve(id) { const it = this.items.get(id); if (it) { it.gone = false; it.g.visible = true; this.#box(it); this.w.dirty.add(it.room) } }
  /** Out of your hand and along a few points, and then it is somebody else's business. */
  async over_(it, room, pts) { const w = this.w; this.busy = true; this.held = null; this.ring(null); this.#lift(it.g, w.rooms[room].root); w.emit(); try { await this.#along(it.g, pts, [0.4, 0.16]) } finally { this.busy = false } }
  shed(it) { if (it.riders) this.#unload(it, this.w.place); if (this.held?.it === it) this.held = null; it.fly = null; it.g.removeFromParent(); this.items.delete(it.id); this.ring(null); if (it.room) this.w.dirty.add(it.room); this.w.emit() }
  tidy() { for (const it of this.items.values()) if (!it.decor && !it.crop && !it.made && !it.gone && !it.list && it.id !== 'cup' && (it.away || this.has(it.id))) this.drop(it.id, true); this.w.keep() }

  // along a few points in a room, in the room's own metres
  async #along(g, pts, sec) {
    let a = g.position.clone()
    { const w = this.w, way = [a, ...pts.map((p) => V3(...p))].map((p) => g.parent.localToWorld(p.clone())), hit = inWay(w, [way, ...shoulders(w).map((s) => [s, way.at(-1)])]); if (hit.length) await shut(w, hit) } // nothing is carried through an open door
    for (const [i, p] of pts.entries()) {
      const b = V3(...p), s = a.clone()
      await this.w.animate(sec[i] ?? sec.at(-1), (k) => { g.position.lerpVectors(s, b, ease(k)); this.w.wake() }, 'hand')
      a = b
    }
  }
  async #atTap(path, drop, work, ahead) {
    const w = this.w, h = this.held, { it } = h, o = w.rooms.kitchen, jet = w.parts['kitchen-tap'].jet; this.busy = true; this.held = null; this.ring(null); w.emit()
    this.#lift(it.g, o.root)
    const b = it.g.quaternion.clone()
    const flat = it.level ? new THREE.Quaternion() : it.home.q
    w.animate(0.5, (k) => it.g.quaternion.slerpQuaternions(b, flat, ease(k)), 'level')
    try {
      await this.#along(it.g, path, [0.55, 0.4]); jet.userData.drop = drop - 0.058; await ahead?.(it)
      await w.toggle('kitchen-tap', true); await work(it); await w.toggle('kitchen-tap', false); jet.userData.drop = 0.352
    } finally { this.busy = false }
    return { it, h }
  }
  #again(it) {
    const g = it.g, w = this.w
    this.#lift(g, w.rooms[w.eyeRoom].scene); this.#shade(it, false)
    this.held = inHand(it, g); { const p = this.held.p, c = w.cam.position, d = p.distanceTo(c); if (d > 0.9) p.lerp(c, 1 - 0.9 / d) } // never across the room to you
    w.emit()
    return w.animate(0.5, (k) => { if (this.held?.it === it) this.held.k = ease(k); w.wake() }, 'hand')
  }
  async fill() {
    const w = this.w, { it } = await this.#atTap(FILL, 0.26, () => w.animate(1.7, () => {}, 'fill'), () => w.lid(1)); if (this.gone) { w.lid(0); w.hooks.say?.('You left before it was full'); return this.#again(it) } w.kettleFull = true; w.kettleHot = 0
    this.busy = true; await w.lid(0); await this.#along(it.g, [...FILL].reverse(), [0.3]); this.busy = false; w.hooks.say?.('The kettle’s full'); return this.#again(it)
  }
  /** Under the tap, round and round with plenty of suds, a rinse, and it is back in your hand clean. */
  async wash() {
    const w = this.w, X = SINK.x, was = this.held.it, mine = was.id === 'cup', q = new THREE.Quaternion(), e = new THREE.Euler()
    if (mine) { this.#kept(was, was.left > 0 ? 0.6 : 1); w.hooks.served?.(null) }
    const { it } = await this.#atTap([[X, 1.02, 0.46], [X, 0.87, 0.36]], 0.2, async (c) => {
      const d = c.dirt, a = [X, 0.88, 0.38]; w.hooks.sound?.('lather', { dur: 2.2 }); this.washing = c
      await w.animate(2.6, (k) => {
        const on = Math.min(1, k * 8, (1 - k) * 8), t = k * 17
        c.g.quaternion.copy(q.setFromEuler(e.set((0.3 + Math.sin(t * 0.4) * 0.05) * on, 0, Math.cos(t * 0.4) * 0.05 * on)))
        this.#soil(c, d * (1 - ease(Math.min(1, k * 1.25))))
        if (Math.floor(k * 9) !== this.rub) { this.rub = Math.floor(k * 9); if (k < 0.75) { w.suds.userData.burst(a, 5, 0.12); w.drops0.userData.burst([X, 0.82, 0.34], 6, '#f4f8f7', 0.35) } }
        w.wake()
      }, 'wash'); this.washing = null
      if (!this.gone) this.#soil(c, 0)
    })
    if (!this.gone) w.hooks.did?.('washed'); w.keep(); return this.#again(it)
  }
  /** A glass of it from the tap. */
  async draw() {
    const w = this.w, X = SINK.x, h = this.held.it.tall, big = this.held.it.stove, { it } = await this.#atTap([[X, 1.04, 0.48], [X, 1 - h, big ? 0.32 : 0.35]], 0.07 + h, (c) => w.animate(big ? 3 : 1.3, (k) => { this.#level(c, k); w.wake() }, 'draw'))
    if (!this.gone) this.#level(it, 1); w.keep()
    return this.#again(it)
  }
  /** Under the bath tap. */
  async run() {
    const w = this.w, { it } = this.held, T = BATH.tub, x = T.x - 0.6, f = it.full ?? 0, o = w.rooms.bath; this.busy = true; this.held = null; this.ring(null); this.#lift(it.g, o.root); w.emit()
    const b = it.g.quaternion.clone(), flat = new THREE.Quaternion(); w.animate(0.5, (k) => it.g.quaternion.slerpQuaternions(b, flat, ease(k)), 'level')
    try {
      await this.#along(it.g, [[x, 0.64, 0.98], [x, 0.75 - it.tall, T.z]], [0.55, 0.45]); await w.toggle('bath-tap', true)
      await w.animate(3.2 * (1 - f) + 0.3, (k) => { this.#level(it, f + (1 - f) * k); w.wake() }, 'draw'); await w.toggle('bath-tap', false); await this.#along(it.g, [[x, 0.64, T.z], [x, 0.64, 0.98]], [0.35, 0.4])
    } finally { this.busy = false }
    if (!this.gone) w.hooks.did?.('filled'); return this.#again(it)
  }
  /** Which bed is in front of you, or -1. */
  #overBed() { const m = this.w.me, [x, z] = toLocal('garden', m.x + Math.sin(m.yaw) * 0.75, m.z + Math.cos(m.yaw) * 0.75); return GARDEN.beds.findIndex(([a, b]) => Math.abs(x - a) < 1 && Math.abs(z - b) < 0.62) }
  /** Tipped out in front of you: over a bed, on the grass, or into the bath. */
  async tip() {
    const w = this.w, h = this.held, { it } = h, f = it.full, bed = w.place === 'garden' ? this.#overBed() : -1, was = bed >= 0 ? w.sky.can[bed] : 0, wet = w.bathful; if (this.busy) return; this.busy = true; w.hooks.sound?.('pour', { dur: 1.4 }); let n = 0
    try {
      await w.animate(1.9, (k) => {
        const u = clamp((k - 0.15) / 0.6, 0, 1); h.over = 0.72 * Math.sin(Math.min(1, k * 1.25) * Math.PI) ** 0.6; this.#level(it, f * (1 - u)); if (bed >= 0) w.sky.can[bed] = Math.min(1, was + f * u); if (w.place === 'bath') w.bathful = Math.min(1, wet + 0.09 * f * u)
        if (u > 0 && u < 1 && k * 30 > n) { n++; const m = w.me, [x, z] = toLocal(w.place, m.x + Math.sin(m.yaw) * 0.62, m.z + Math.cos(m.yaw) * 0.62), s = w.place === 'bath' ? w.tub.suds : w.spill; s.userData.burst([x, (w.foot ?? 0) + (bed >= 0 || w.place === 'bath' ? 0.5 : 0.25), z], 6, '#dcebec', 0.35) } w.wake()
      }, 'tip')
    } finally { this.busy = false; h.over = 0 }
    this.#level(it, 0); if (bed >= 0) { w.hooks.did?.('water', bed); if (w.sky.can[bed] > 0.9) w.hooks.watered?.(bed) } w.emit()
  }
  /** Everything standing in a room that water could run into: where its rim is, and how wide. */
  cups(room) { return [...this.items.values()].filter((i) => i.room === room && !i.fly && i.g.userData.level && !i.in?.length && !i.brew && !(i.dirt > 0.02) && (i.full ?? 0) < 1).map((it) => ({ it, x: it.g.position.x, z: it.g.position.z, y: it.g.position.y + it.tall * (it.pail ? 0.62 : 0.95), r: Math.max(0.035, it.pail ? 0.12 : it.r * 0.9) })) }
  cupAt(x, z, more = 0.03) { const [a, b] = toLocal(this.w.place, x, z); return this.cups(this.w.place).find((c) => Math.hypot(c.x - a, c.z - b) < c.r + more)?.it }
  /** Some more water in it, from whatever is running. */
  catch(it, k) { const f = it.full ?? 0; if (f >= 1) return; this.#level(it, Math.min(1, f + k * (it.pail ? 1 : 4))); this.w.wake(); if (it.full >= 1) { this.w.hooks.say?.(`The ${it.name} is full`); this.w.hooks.did?.('filled'); this.w.dirty.add(it.room ?? this.w.place); this.w.emit() } }
  async empty() {
    const w = this.w, { it } = this.held, X = SINK.x; this.busy = true; this.held = null; this.ring(null); this.#lift(it.g, w.rooms.kitchen.root); w.emit()
    const f = it.full ?? 0
    try {
      await this.#along(it.g, [[X, 0.98, 0.42]], [0.45])
      const q = it.g.quaternion.clone(), to = new THREE.Quaternion().setFromEuler(new THREE.Euler(-1.9, 0, 0))
      if (f) w.hooks.sound?.('pour', { dur: 0.7, gain: 0.6 })
      await w.animate(0.8, (k) => { it.g.quaternion.slerpQuaternions(q, to, ease(k)); if (f) this.#level(it, f * (1 - k)); if (k > 0.6 && it.in?.length) { this.#dish(it, []); this.#soil(it, 1); w.hooks.sound?.('set-down') } w.wake() }, 'empty')
    } finally { this.busy = false }
    if (f) this.#level(it, 0); w.keep(); return this.#again(it)
  }
  /** Under the dispenser: the lever goes down, air goes up the bottle, and the glass fills. */
  async pour() {
    const w = this.w, { it } = this.held, D = w.parts.dispenser, [x, y, z] = stood('cooler', DISP.cup), front = stood('cooler', [DISP.cup[0] + 0.24, DISP.cup[1] + 0.06, DISP.cup[2]]); this.busy = true; this.held = null; this.ring(null); this.#lift(it.g, w.rooms.kitchen.root); w.emit()
    const b = it.g.quaternion.clone(), flat = new THREE.Quaternion().setFromAxisAngle(UP, Math.PI / 2); w.animate(0.5, (k) => it.g.quaternion.slerpQuaternions(b, flat, ease(k)), 'level')
    try {
      await this.#along(it.g, [front, [x, y - it.low, z]], [0.55, 0.4]); const f = it.full ?? 0, F = D.full; w.toggle('dispenser', true)
      await w.animate(2.4 * (1 - f) + 0.3, (k) => {
        this.#level(it, f + (1 - f) * k)
        D.jet.userData.drop = 0.19 - it.tall * 0.85 * (f + (1 - f) * k)
        D.full = Math.max(0.2, F - 0.03 * k)
        D.level()
        D.glug(k * 2.2)
        w.wake()
      }, 'pour')
      await w.toggle('dispenser', false); D.glug(-1); await this.#along(it.g, [front], [0.4])
    } finally { this.busy = false }
    return this.#again(it)
  }
  /** What you hold goes under something that fills it, and back into your hand. go(level): level(k, brew) says how full and of what. */
  async under(it, [front, at], go) {
    const w = this.w; this.busy = true; this.held = null; this.ring(null); this.#lift(it.g, w.rooms.kitchen.root); w.emit(); const b = it.g.quaternion.clone(), flat = new THREE.Quaternion().setFromAxisAngle(UP, Math.PI / 2); w.animate(0.5, (k) => it.g.quaternion.slerpQuaternions(b, flat, ease(k)), 'level')
    try { await this.#along(it.g, [front, [at[0], at[1] - it.low, at[2]]], [0.55, 0.4]); await go((k, { name, col }) => { it.brew = { tea: true, name, col }; it.white = col; this.#level(it, k) }); await this.#along(it.g, [front], [0.4]) } finally { this.busy = false }
    return this.#again(it)
  }
  /** The panel in the freezer door. kind: 0 cold water, 1 ice cubes, 2 the same ice, crushed. */
  async chill(kind = 0) {
    const w = this.w; if (this.busy) return
    if (!this.held) { const g = this.clean(['glass', 'mug'], true); if (!g) return w.hooks.say?.('Every glass needs washing first'); await this.take(g.id); if (!this.held) return }
    const { it } = this.held, root = w.rooms.kitchen.root, [x, y, z] = ICE, front = [x + 0.22, y + 0.03, z], f = it.full ?? 0; this.#key(kind)
    const J = (this.spout ??= jet([x, y + 0.182, z], 0.15, 0.004)); if (!J.parent) root.add(J)
    this.busy = true; this.held = null; this.ring(null); this.#lift(it.g, root); w.emit(); const b = it.g.quaternion.clone(); w.animate(0.5, (k) => it.g.quaternion.slerpQuaternions(b, new THREE.Quaternion().setFromAxisAngle(UP, Math.PI / 2), ease(k)), 'level')
    try {
      await this.#along(it.g, [front, [x, y - it.low, z]], [0.55, 0.35])
      if (kind) {
        if (kind === 2) { w.hooks.sound?.('crush'); await w.animate(1.1, () => { it.g.position.x = x + (Math.random() - 0.5) * 0.0016; w.wake() }, 'crush') }
        w.hooks.sound?.(kind === 2 ? 'crushed' : 'cubes'); this.#dish(it, [...(it.in ?? []), [kind === 2 ? 'crushed' : 'ice', 1]]); const to = it.pieces.position.y; await w.animate(0.32, (k) => { it.pieces.position.y = to + 0.09 * (1 - k * k); w.wake() }, 'fall'); this.#look(it)
      } else {
        const sec = 1.8 * (1 - f) + 0.2; w.hooks.sound?.('pour', { dur: sec, gain: 0.4 })
        await w.animate(sec, (k) => { const u = f + (1 - f) * k; J.userData.run(Math.min(1, k * 12, (1 - k) * 12)); J.userData.drop = 0.178 - it.tall * 0.85 * u; this.#level(it, u); w.wake() }, 'pour')
      }
      it.temp = 3; await this.#along(it.g, [front], [0.35])
    } finally { J.userData.run(0); this.busy = false }
    return this.#again(it)
  }
  /** A mouthful of what you are carrying. */
  async sip() {
    const w = this.w; if (this.busy) return
    const it = this.held?.it ?? this.items.get((w.prompt ?? '').replace(/^item-/, '')); if (!it || !this.#edible(it)) return
    if (it.use) return this.#lather(it)
    if (it.stove) return this.#shake(it)
    const e = food(it); if (e?.with && !this.told.has(e.with)) { this.told.add(e.with); w.hooks.say?.(e.with) }
    if (['cold', 'frozen'].includes(this.feel(it)) && (it.holds || /^(burger|tender|strip|drumstick|samosa|pizza|roti)/.test(it.id)) && !this.told.has('cold')) { this.told.add('cold'); w.hooks.say?.('That’s cold from the fridge. The microwave warms it in a few seconds') }
    if (e?.wedge) return this.#slice(it)
    if (e?.bunch) return this.#pull(it)
    if (!this.held) await this.take(it.id)
    const h = this.held; if (h?.it !== it || this.busy) return
    if (it.crop === 'banana' && !it.open) return this.#peel(h)
    if (it.in?.length && !it.slice && !frosty(it)) return this.#forkful(h)
    if (it.keep) return this.#handful(h, e)
    if (e) return this.#bite(h)
    this.busy = true
    if (it.full > 0.02) {
      const f = it.full, to = f < 0.3 ? 0 : f - 0.25, brewed = it.brew?.tea; if (brewed && !to) setTimeout(() => { if (!it.full) this.#soil(it, 0.6) }, 1500); await w.animate(0.55, (k) => { h.lift = ease(k); w.wake() }, 'sip'); w.hooks.sound?.('sip'); w.signs.pop('drop', 2); setTimeout(() => w.hooks.sound?.('gulp'), 620)
      await w.animate(0.6, (k) => { this.#level(it, f + (to - f) * k); w.wake() }, 'drink')
      await w.animate(0.5, (k) => { h.lift = 1 - ease(k); w.wake() }, 'sip')
      this.busy = false; if (frosty(it)) { it.temp = 3; if (!to) this.#dish(it, []) }
      if (!to) w.hooks.did?.('drank')
      return w.emit()
    }
    if (it.g.userData.eat) {
      const left = Math.max(0, it.left - 0.2); await this.#spoon(h, it.g.userData.eat, () => { it.g.userData.set(0.15 + 0.7 * left, 3) })
      this.busy = false; w.hooks.served?.({ kind: it.kind, left: left < 0.05 ? 0 : left, at: 'hand', made: it.born }); return w.emit()
    }
    await w.animate(0.55, (k) => { h.lift = ease(k); w.wake() }, 'sip')
    w.hooks.sound?.('sip')
    const left = Math.max(0, h.it.left - 0.2)
    w.hooks.served?.({ kind: h.it.kind, left: left < 0.05 ? 0 : left, at: 'hand', made: h.it.born })
    await w.wait(0.5)
    await w.animate(0.55, (k) => { h.lift = 1 - ease(k); w.wake() }, 'sip'); this.busy = false; w.emit()
  }

  /** A candle you can carry about: lit, or not. */
  async #wick(it) {
    const w = this.w; if (!it.flame) { it.flame = new THREE.Group(); it.flame.add(flame(0.045), halo(0.5, 0.9)); it.flame.position.y = it.tall + 0.002; it.flame.visible = false; it.g.add(it.flame) }
    w.hooks.sound?.(it.flame.visible ? 'puff' : 'match'); await w.wait(it.flame.visible ? 0.15 : 0.5); it.flame.visible = !it.flame.visible; it.use = it.flame.visible ? 'Blow it out' : 'Light it'; w.dirty.add(w.place); w.emit(); w.wake()
  }
  /** Back where it lives, if that is within reach. */
  async #away(it) { const w = this.w, H = it.home, [x, z] = toWorld(H.room, H.p.x, H.p.z); if (H.room === w.place && Math.hypot(x - w.me.x, z - w.me.z) < 1.3) await this.back0() }
  /** Some of what is in the bottle in your hand, into something in front of you. to: where it lands. */
  async #tipOut(sec, look, to, each) {
    const w = this.w, h = this.held, b = w.body; this.busy = true; w.emit(); w.glance(to)
    try { await w.animate(sec, (k) => { h.over = ease(clamp(Math.min(k * 4, (1 - k) * 4), 0, 1)); const on = k > 0.2 && k < 0.82; b.stream = on && look ? { ...look, to } : null; each(clamp((k - 0.2) / 0.62, 0, 1), on); w.wake() }, 'over') } finally { h.over = 0; b.stream = null; this.busy = false; w.emit() }
  }
  /** Bubble bath, from the bottle in your hand. If it still stands on its shelf you fetch it first. */
  async bubbles() {
    const w = this.w; if (this.held?.it.id !== 'bubblebath') { if (this.held || this.busy) return; await this.take('bubblebath'); if (this.held?.it.id !== 'bubblebath') return }
    if (w.bathful < 0.12) return w.hooks.say?.('Put the plug in and run some water first')
    const a = w.foam, p = [1.5, w.tub.level, 0.62]; let n = 0; w.hooks.sound?.('pour', { dur: 1.8, gain: 0.5 })
    await this.#tipOut(3.2, GEL.bubblebath, point('bath', p), (k, on) => { w.foam = Math.min(1, a + (1 - a) * k * 0.6 + 0.08 * k); w.tub.foam(w.foam); if (on && k * 12 > n) { n++; w.tub.bubbles.userData.burst([p[0] + Math.random() * 0.3 - 0.15, p[1] + 0.05, p[2]], 1, 0.1) } })
    w.hooks.did?.('bubbles')
  }
  async refill() {
    const w = this.w, a = w.soapful; if (this.busy) return; if (a > 0.95) return w.hooks.say?.('The handwash is full already')
    w.hooks.sound?.('pour', { dur: 1.6, gain: 0.45 }); await this.#tipOut(3, GEL.soap, point('bath', [0.14, 0.92, 2.16]), (k) => w.setSoap(a + (1 - a) * k)); w.keep()
  }
  /** Some of what you carry, or all that is in the dish, goes down into something at your feet. */
  /** A splash from the little can: the can itself holds no tally of water. */
  async sprinkle(to) { await this.#tipOut(1.8, { c: '#cfe3e4', a: 0.6, w: 0.01, h: 0.01, thick: true }, to, () => {}) }
  async tipInto(to) {
    const { it } = this.held, f = it.full ?? 0, wet = f > 0.02 || food(it)?.sip
    await this.#tipOut(1.8, wet ? { c: it.white || food(it)?.sip ? '#f3eee2' : '#cfe3e4', a: it.white || food(it)?.sip ? 1 : 0.6, w: 0.01, h: 0.01, thick: true } : null, to, (k) => f && this.#level(it, f * (1 - k)))
    if (it.in?.length) { this.#dish(it, []); this.#soil(it, 1) } else if (it.keep) { it.done = (it.done ?? 0) + 1; this.#finish(it, true) } else if (f) this.#level(it, 0)
  }
  /** A squeeze into your palm and the bottle goes back; or the sponge itself. Then you wash with it. */
  async #lather(it) {
    const w = this.w, b = w.body; if (!this.held) await this.take(it.id)
    const h = this.held; if (h?.it !== it || this.busy) return
    const kind = /shampoo|conditioner/.test(it.id) ? 'hair' : 'body', { how } = it
    if (how === 'light') return this.#wick(it)
    if (how === 'read') { w.hooks.sound?.(it.id.startsWith('book') ? 'book' : 'paper'); it.at = ((it.at ?? -1) + 1) % it.lines.length; w.hooks.say?.(it.lines[it.at]); return w.groom('read', 3.4, null, h) }
    if (how === 'shake') { let n = 0; return (await w.groom('shake', 1.3, (t) => { if (t > n * 0.24) { n++; w.hooks.sound?.(it.sound ?? 'pat', { gain: 0.5 }) } }, h)) && it.say && w.hooks.say?.(it.say) }
    if (how === 'hug') { w.hooks.sound?.('cloth'); return w.groom('hug', 2.6, null, h) }
    if (['comb', 'plaster', 'smell'].includes(how)) {
      await w.groom(how, how === 'comb' ? 4 : how === 'smell' ? 2.4 : 1.6, null, h)
      if (this.held === h) await this.#away(it)
      return
    }
    if (how === 'dry') return w.run('dry', it)
    if (how === 'teeth') { await this.#away(it); return w.run('brush') }
    if (how === 'bubbles') return w.place === 'bath' ? this.bubbles() : w.hooks.say?.('This goes in the bath')
    if (how === 'mist') return this.#mist(it, h)
    if (!['sponge', 'soapbar'].includes(it.id)) {
      this.busy = true; const palm = b.act = { kind: 'palm', t: 0 }; w.emit()
      try { await w.animate(0.5, (k) => { h.over = ease(k); w.wake() }, 'over'); b.gelOf = GEL[it.id] ?? GEL.soap; w.hooks.sound?.(b.gelOf.drops ? 'drip' : 'pump'); await w.animate(b.gelOf.drops ? 1.5 : 1, (k) => { b.gel = k; b.stream = k < 0.86 ? { ...b.gelOf, palm: true } : null; w.wake() }, 'gel')
      await w.animate(0.4, (k) => { h.over = 1 - ease(k); w.wake() }, 'over') }
      finally { this.busy = false; if (b.act === palm) b.act = null; b.gel = 0; b.stream = null; w.emit() }
      await this.#away(it)
    }
    if (how === 'face') return w.run('face', true); if (how === 'cream') return w.groom('body', 3.2); if (how === 'oil') return w.groom('hair', 3.2)
    await w.scrub(kind, it.id === 'conditioner'); w.emit() // conditioner does not lather
  }
  /** Perfume on the inside of your wrist, three small clouds of it; or the deodorant, a few strokes under your arm. */
  async #mist(it, h) {
    const w = this.w, b = w.body, roll = it.id === 'deodorant', act = b.act = { kind: roll ? 'armup' : 'palm', t: 0 }; let n = 0; this.busy = true; h.upright = !roll; w.emit()
    try {
      const on = (k, a, b) => ease(clamp((k - a) / (b - a), 0, 1))
      await w.animate(roll ? 6 : 2.4, (k) => {
        if (roll) { // under one arm, over into the other hand, under the other arm, and back again
          const a = on(k, 0.04, 0.14) * (1 - on(k, 0.36, 0.45)), b = on(k, 0.54, 0.64) * (1 - on(k, 0.84, 0.92))
          act.other = k > 0.5 && k < 0.96; act.up = act.other ? b : a; h.under = act.other ? b : -a; h.mid = on(k, 0.36, 0.45) * (1 - on(k, 0.54, 0.64)) + on(k, 0.84, 0.92) * (1 - on(k, 0.96, 1))
        } else h.over = ease(clamp(Math.min(k * 5, (1 - k) * 5), 0, 1)) * 0.8
        if (roll ? k > [0.16, 0.25, 0.66, 0.75][n] : k > 0.25 + n * 0.22 && n < 3) { n++; w.hooks.sound?.(roll ? 'cloth' : 'puff', { gain: roll ? 0.25 : 0.5 }); if (!roll) b.puff() }
        w.wake()
      }, 'over'); w.hooks.did?.('scent')
    } finally { this.busy = false; h.over = h.under = h.mid = 0; h.upright = false; if (b.act === act) b.act = null; w.emit() }
  }

  // made ready to be bitten, showing what has gone so far
  #open(it) {
    const flesh = it.g.userData.flesh
    if (!it.cut) { it.cut = bitable(flesh ?? it.g, flesh ? V3() : it.c, food(it)); it.done ??= 0 }
    const { n, wedge } = food(it), u = it.cut.u
    if (wedge) { u.uFrom.value = it.from ?? 0; u.uLo.value = (it.done / n) * 6.2832; u.uHi.value = 7 }
    else {
      const s = flesh ? V3(0.17, 0.04, 0.04) : it.size, long = Math.max(s.x, s.z) > Math.min(s.x, s.z) * 1.35
      if (long) u.uAx.value.set(s.x > s.z ? 1 : 0, 0, s.x > s.z ? 0 : 1)
      it.half = (long ? Math.max(s.x, s.z) : Math.max(s.x, s.y, s.z)) / 2
      it.long = long
      u.uBow.value = (long ? 0.35 : 0.8) / it.half
      u.uEnd.value = it.done ? it.half * (0.92 - (it.done * 1.6) / n) : 9
    }
    return it.cut
  }
  /** A jar, bottle or box shows how much is left in it, and is only a jar, bottle or box once it is empty. */
  #portion(it) { it.g.userData.left?.(1 - it.done / it.keep); if (it.done >= it.keep) { it.name = it.was; it.thing = null } }
  #finish(it, cooked) {
    const w = this.w
    if (it.crop) {
      if (it.done >= food(it).n && it.open) { // the skin is still in your hand
        this.items.delete(it.id); delete this.saved[it.id]; let n = 0; while (this.items.has(`crop-peel-${n}`)) n++
        Object.assign(it, { id: `crop-peel-${n}`, crop: 'peel', name: ONE.peel, done: null, thing: null }); this.items.set(it.id, it); it.g.visible = true; it.g.userData.flesh.visible = false
      } else if (it.done >= food(it).n) {
        if (this.held?.it === it) this.held = null
        it.g.removeFromParent()
        this.items.delete(it.id)
        delete this.saved[it.id]
        this.ring(null)
        if (it.room) w.dirty.add(it.room)
        if (!cooked) w.hooks.did?.('eat', 'garden')
      }
      w.keep()
      return w.emit()
    }
    this.eaten[it.id] = [it.done, today(), +(it.from ?? 0).toFixed(2)]
    if (it.keep) { this.#portion(it); w.keep(); return w.emit() }
    if (it.done >= food(it).n && it.in) this.#dish(it, [])
    if (it.done >= food(it).n) {
      it.gone = true
      it.away = true
      it.g.visible = false
      if (this.held?.it === it) this.held = null
      if (it.room) w.dirty.add(it.room)
      it.room ??= it.last?.room ?? it.home.room
      this.ring(null)
    }
    w.keep(); w.emit()
  }
  /** Looking down, "below the eyes" on the screen is back towards your own chest: what goes to your mouth is held that much higher. */
  get #stoop() { return Math.max(0, -this.w.me.pitch) * 0.17 }
  #mouth(v) { return this.w.cam.localToWorld(v.set(-0.03, -0.17 + this.#stoop, -0.235)) }
  /** Up to your mouth, a bite out of it, and down again. */
  async #bite(h) {
    const w = this.w, { it } = h, { n } = food(it); this.busy = true
    const { u } = this.#open(it); this.ahead(it.g)
    if (!it.done && !it.long) u.uAx.value.copy(V3(-0.8, 0.42, 0.5).applyQuaternion(w.cam.quaternion).applyQuaternion(it.g.getWorldQuaternion(new THREE.Quaternion()).invert())).normalize()
    await w.animate(0.62, (k) => { h.lift = glide(k); w.wake() }, 'sip'); chomp(w, food(it))
    it.done++; const a = Math.min(it.half * 1.02, u.uEnd.value), b = it.half * (0.92 - (it.done * 1.6) / n)
    if (it.done < n) await w.animate(0.2, (k) => { u.uEnd.value = a + (b - a) * k; h.lift = 1 - Math.sin(k * Math.PI) * 0.05; w.wake() }, 'bite'); else it.g.visible = false
    this.#finish(it); await w.wait(0.45)
    if (this.held === h) await w.animate(0.5, (k) => { h.lift = 1 - ease(k); w.wake() }, 'sip')
    this.busy = false; w.emit()
  }
  /** A slice lifts out of the cake, wherever it stands, and is gone in three bites. */
  async #slice(it) {
    const w = this.w, { n } = food(it), g = it.g, s = g.clone(true), step = 6.2832 / n, was = (it.done ??= 0); this.busy = true; w.emit()
    if (!was) {
      const d = V3().copy(w.cam.position).sub(it.mid).applyQuaternion(g.getWorldQuaternion(new THREE.Quaternion()).invert())
      it.from = Math.atan2(d.z, d.x) - step / 2
    } // the first cut is on your side
    const cut = this.#open(it), scene = w.rooms[w.eyeRoom].scene
    g.parent.add(s); this.lifted = null
    const A = (w.body.act = { kind: 'slice', t: 0, at: V3() })
    s.traverse((m) => { if (m.isMesh) m.castShadow = false })
    const src = []
    g.traverse((m) => m.isMesh && src.push(m.userData.uncut))
    let i = 0
    s.traverse((m) => { if (m.isMesh) m.userData = { uncut: src[i++] } })
    const part = bitable(s, it.c, food(it)), lo = was * step; part.u.uFrom.value = it.from; part.u.uLo.value = lo; part.u.uHi.value = lo + step; scene.attach(s); near(s, w)
    await w.r.compileAsync(s, w.cam, scene).catch(() => {})
    try {
      cut.u.uLo.value = lo + step; it.done = was + 1; w.hooks.sound?.('pick'); if (it.room) w.dirty.add(it.room)
      const m = it.from + lo + step / 2, mid = V3(Math.cos(m), 0, Math.sin(m)).multiplyScalar(it.r * 0.7).add(it.c), q0 = s.quaternion.clone(), a = mid.clone().applyQuaternion(q0).add(s.position), q1 = new THREE.Quaternion(), end = V3(), tilt = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.55, w.me.yaw + 0.85, 0, 'YXZ'))
      const pose = (k, pull = 0) => {
        q1.setFromAxisAngle(UP, -Math.atan2(Math.cos(m), Math.sin(m)) ).premultiply(tilt)
        s.quaternion.slerpQuaternions(q0, q1, k)
        w.cam.localToWorld(end.set(0, -0.1 - pull * 0.03, -0.32 + pull * 0.05))
        s.position.lerpVectors(a, end, k)
        s.position.y += Math.sin(k * Math.PI) * 0.05; A.at.copy(s.position)
        s.position.sub(mid.clone().applyQuaternion(s.quaternion))
        w.wake()
      }
      await w.animate(0.75, (k) => pose(ease(k)), 'slice')
      for (const cutIn of [0.56, 0.84, 2]) { chomp(w, food(it)); part.u.uCore.value = it.r * cutIn; await w.animate(0.5, (k) => pose(1, Math.sin(k * Math.PI) * 0.4), 'slice') }
      this.#finish(it)
    } finally { s.removeFromParent(); part.off(); if (w.body.act === A) w.body.act = null; this.busy = false; w.emit() }
  }

  /* ------------------------------------------------------------ every frame */
  /** You walked off in the middle of it: what your hands were at stops where it had got to, and the thing comes with you. */
  #left() {
    if (!this.busy) this.lifted = this.held?.it ?? null // what was put down is let go of
    const w = this.w, m = w.me, it = this.lifted; if (!this.busy || this.held || !it?.g.parent) { this.stood = null; this.gone = false; return }
    this.stood ??= [m.x, m.z]; const p = it.g.getWorldPosition((this.far ??= V3())); if (!this.gone && (Math.hypot(m.x - this.stood[0], m.z - this.stood[1]) < 0.55 || Math.hypot(p.x - m.x, p.z - m.z) < 1.05)) return
    this.gone = true; for (const t of [...w.tweens]) if (HALF.has(t.key)) { w.tweens.delete(t); t.ok() } else if (WHOLE.has(t.key)) t.t = t.sec
  }
  /** Set down by itself on a counter, for when you have gone or your hands are full. */
  #leave(it, room, p) {
    const s = this.clear(room, p, it, 1.2); if (!s) return this.drop(it.id, true); const g = it.g; this.#lift(g, this.w.rooms[room].root); g.quaternion.copy(this.#base(it)); g.position.set(s[0] - it.c.x, s[1] - it.low, s[2] - it.c.z)
    it.room = room; it.away = true; this.#shade(it, true); this.#box(it); this.w.hooks.sound?.(it.down ?? 'set-down', { of: stuff(it) }); this.w.dirty.add(room); this.w.keep(); this.w.emit()
  }
  /** It is in a machine and wants nothing from you: your hands are your own till it is done. True if you are there to take it out. */
  async #alone(it, work) {
    const w = this.w, p = it.g.getWorldPosition(V3()); this.apart = it; this.busy = false; w.emit()
    try { await work() } finally { this.apart = null }
    const here = !this.held && !this.busy && Math.hypot(p.x - w.me.x, p.z - w.me.z) < 1.5; if (here) { this.busy = true; this.lifted = it } return here
  }
  step(dt) {
    this.#fly(dt); this.#hide(); this.#left()
    const w = this.w, h = this.held; if (!h) return
    const { it } = h, g = it.g, cam = w.cam, scene = w.rooms[w.eyeRoom]?.scene, narrow = w.portrait ? 0.62 : 1, off = w.coarse ? (w.portrait ? 1.35 : 1.15) : 1
    if (scene && g.parent !== scene) scene.add(g) // both are the whole house's own coordinates
    h.sway = damp(h.sway, w.vel, 4, dt)
    const size = it.tall > 0.75 ? 0.3 /* a long shaft is held close in, or your arms never reach it */ : Math.max(it.r * 2, it.tall), can = it.id === 'can', t = (this.v ??= V3())
    // low on the right, further off the bigger it is, and a little behind your steps
    t.set((can ? 0.3 : 0.15 + size * 0.42) * narrow, (can ? -0.36 : -0.14 - it.tall * 0.28) /* high enough to see the hands that have it */ + (w.bob ?? 0) * 0.7 - h.sway * 0.012 + h.pour * 0.1, can ? -0.66 : -(0.4 + size * 0.62) * off)
    h.down = damp(h.down ?? 0, w.shot ? 1 : 0, 6, dt); t.y -= h.down * 0.7 // out of the way of a close look
    if (w.coarse && w.portrait && !can) { t.x *= 0.45; t.y += 0.05 } // clear of the thumb
    if (h.lift) {
      const fingerFood = it.cut && !it.dish
      t.lerp((this.m ??= V3()).set(fingerFood ? 0.065 : 0, -0.09 - it.tall * 0.42 + this.#stoop, -0.27 - it.r), h.lift)
    }
    if (h.over) t.lerp((this.m ??= V3()).set(h.upright ? 0.09 : 0.03, h.upright ? -0.07 : 0.025, -0.42), h.over) // over your other palm
    if (h.mid) t.lerp((this.m ??= V3()).set(0, -0.15, -0.4), h.mid) // from one hand to the other
    if (h.under) t.lerp((this.m ??= V3()).set(0.2 * Math.sign(h.under), -0.14 + Math.sin(time.value * 9) * 0.03, -0.32), Math.abs(h.under)) // under the left arm, or under the right
    // near a wall your arm comes in, so nothing goes through it
    const s = this.spaces[w.place]
    if (s?.ready && !can) {
      const dir = t.clone().applyQuaternion(cam.quaternion), l = dir.length(), [x, z] = toLocal(w.place, cam.position.x, cam.position.z), hit = s.ray(V3(x, cam.position.y, z), vector(w.place, dir.divideScalar(l).toArray()), l + it.r + 0.04)
      h.pull = damp(h.pull, hit ? Math.max(0.42, (hit.t - it.r - 0.04) / l) : 1, 12, dt)
    }
    t.multiplyScalar(h.pull); cam.localToWorld(t)
    const yaw = w.me.yaw + (can ? -Math.PI / 2 + 0.28 : it.hold ?? 0.35) + h.sweep, step = w.calm ? 0 : Math.sin((w.stride / 1.36) * 6.283) * 0.03 * Math.min(1, h.sway), idle = w.calm ? 0 : Math.sin(time.value * 1.3) * 0.006
    const q = (this.q ??= new THREE.Quaternion())
    const y = (this.y ??= new THREE.Quaternion())
    if (it.aim) {
      q.copy(cam.quaternion)
      t.sub((this.o ??= V3()).copy(it.c).applyQuaternion(q))
    } else if (can) q.setFromEuler((this.e ??= new THREE.Euler()).set(0, yaw, -0.62 * h.pour + idle + step, 'YXZ'))
    else {
      y.setFromEuler((this.e ??= new THREE.Euler()).set(idle - h.lift * (it.g.userData.eat || it.in?.length ? 0 : it.milk ? 0.75 : it.full > 0.02 || it.id === 'cup' ? 0.5 + 0.45 * (1 - (it.full || it.left || 0)) : 0.3), yaw, step * 0.7 - (h.upright ? 0 : h.over ?? 0) * 2.1 + (h.under ?? 0) * -0.9, 'YXZ')) // the rim comes down towards you
      q.copy(y)
      q.multiply(it.stand && !it.tip ? it.stand : this.#base(it))
      t.sub((this.o ??= V3()).copy(it.c).applyQuaternion(y))
    }
    if (it.tool) this.w.grub.pose(h, t, q, dt)
    { const p = w.body.spongeAt((this.sp ??= V3())); if (p && w.body.act.kind === 'comb' && w.body.toolQ) q.copy(w.body.toolQ); if (p) t.copy(p).sub((this.o ??= V3()).copy(it.c).applyQuaternion(q)) }
    { const p = w.body.nudge((this.sp ??= V3())); if (p) t.add(p.applyQuaternion(w.cam.quaternion)) }
    if (h.k >= 1 && !w.calm) { // the weight of it: a dip as your arm takes it, and it comes round a moment after you turn
      h.t = (h.t ?? 0) + dt; if (h.t < 1.2) { t.y -= Math.sin(h.t * 11) * Math.exp(-h.t * 5) * Math.min(0.03, 0.01 + size * 0.06); w.wake() }
      const turn = Math.atan2(Math.sin(w.me.yaw - (h.yaw ?? w.me.yaw)), Math.cos(w.me.yaw - (h.yaw ?? w.me.yaw))); h.yaw = w.me.yaw; h.lag = damp(h.lag ?? 0, Math.max(-1, Math.min(1, turn / Math.max(dt, 0.008) / 4)) * (h.lift ? 0 : 0.035), 9, dt); t.x += Math.cos(w.me.yaw) * h.lag; t.z -= Math.sin(w.me.yaw) * h.lag
    }
    g.position.lerpVectors(h.p, t, h.k); if (h.k < 1) g.position.y += (t.y - h.p.y) * (glide(h.k * 1.4) - h.k) * 0.6 + Math.sin(h.k * Math.PI) * 0.03 // up off the table first, and then towards you
    g.quaternion.slerpQuaternions(h.q, q, h.k); this.wrist = h.k < 1 ? q : null // your hand takes it the way you will hold it, and it turns in your hand on its way
    if (h.k >= 1 && it.tip && !it.aim && !can) { // turned or tipped: it goes round in your fingers, and your wrist follows only as far as a wrist can
      const up = (this.up_ ??= new THREE.Quaternion()).copy(y).multiply(it.stand ?? (it.level ? this.flat_ ??= new THREE.Quaternion() : it.home.q)), a = up.angleTo(q)
      this.wrist = a > 0.01 ? up.slerp(q, (0.55 * Math.abs(Math.sin(a))) / a) : null
    }
    if (can) g.userData.aim.set(Math.sin(w.me.yaw), 0, Math.cos(w.me.yaw)).multiplyScalar(0.8)
    if (this.busy || w.shot || (w.seat && !w.handy) || w.path) { if (this.spot || this.back) { this.spot = null; this.back = false; w.emit() } return this.ring(null) }
    const was = `${this.back}${this.spot ? 1 : 0}`
    this.back = this.#homeward(); this.spot = this.back || it.tool ? null : this.#aim(); if (w.seat && this.spot && !w.inReach(point(w.place, [this.spot.x, this.spot.y, this.spot.z]))) this.spot = null
    if (w.winding && !it.decor) { const s = this.#target(); this.ring(s.top ? { ...s, room: w.place } : null) } else this.ring(this.spot)
    if (was !== `${this.back}${this.spot ? 1 : 0}`) w.emit()
  }
  /** A thin ring of light on the surface where it would go. */
  ring(s, wide = this.held?.it.r) {
    const w = this.w; if (!s && !this.r) return
    this.r ??= (() => {
      const m = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(1.5, 1.35, 1.05), transparent: true, opacity: 0.7, depthWrite: false }))
      m.renderOrder = 2
      return m
    })()
    if (!s) { this.r.visible = false; return }
    const root = w.rooms[s.room].root; if (this.r.parent !== root) root.add(this.r)
    if (this.held) this.#at({ room: s.room, p: s }); this.r.visible = true; this.r.position.set(s.x, s.y + 0.004, s.z); this.r.scale.setScalar(Math.max(0.045, wide * 1.08))
  }

  /* ------------------------------------------------------------ remembering */
  save() {
    const out = { ...this.saved }
    for (const it of this.items.values()) {
      if (it.decor || !it.room || it.gone || it.list) continue
      if (it.away) {
        const q = it.g.quaternion
        out[it.id] = [it.room, ...it.g.position.toArray().map((v) => Math.round(v * 1e4) / 1e4), ...[q.x, q.y, q.z, q.w].map((v) => Math.round(v * 1e4) / 1e4)]
      } else delete out[it.id]
    }
    return (this.saved = out)
  }
  restore(s, eaten, grime, food) {
    this.food = Object.fromEntries(Object.entries(food ?? {}).filter(([, a]) => Array.isArray(a) && a.length % 2 && a.length <= FULL * 2 + 1 && (a.length === 1 ? Number.isInteger(a[0]) : true) && a.every((v, i) => (a.length === 1 || (i % 2 || i === a.length - 1 ? v >= 0 && v <= 2 : COOK[v])))))
    this.grime = Object.fromEntries(Object.entries(grime ?? {}).filter(([, v]) => v >= 0 && v <= 1))
    for (const it of this.items.values()) if (it.holds) it.in = null
    for (const it of this.items.values()) if (it.dish) this.#soil(it, this.grime[it.id] ?? it.mess ?? 0)
    this.saved = Object.fromEntries(Object.entries(s ?? {}).filter(([, a]) => a && a[0] !== 'porch' && !(a[0] === 'living' && a[1] > 2.5 && a[1] < 4.1 && a[3] > 4.9 && a[2] > 0.5) && !(a[0] === 'living' && a[1] < 0.3 && a[3] > 4.6 && a[2] > 0.3))) // the wardrobe is narrower than it was
    this.eaten = Object.fromEntries(Object.entries(eaten ?? {}).filter(([k, v]) => edible(k) && Array.isArray(v) && v[1] === today() && v[0] > 0))
    for (const k of Object.keys(eaten ?? {})) if (!this.eaten[k]) delete this.saved[k]
    this.settle() } // baked and picked again overnight
  /** Puts what was left somewhere else back there, as soon as both it and the room exist. */
  settle() {
    for (const it of this.items.values()) if (it.holds && !it.in) {
      const a = this.food[it.id]; if (a?.length > 1) continue
      if (a?.[0] === +today().replace(/-/g, '')) { this.#dish(it, []); continue }
      if (a) { delete this.saved[it.id]; delete this.grime[it.id]; this.#soil(it, 0) } // washed and back in the fridge overnight
      this.#dish(it, it.holds.map((k) => [k, 1]))
    }
    for (const [id, a] of Object.entries(this.food)) { const it = this.items.get(id); if (it && !it.in && a.length > 1) { const list = []; for (let i = 0; i + 1 < a.length; i += 2) list.push([a[i], a[i + 1]]); this.#dish(it, list, a.at(-1)) } }
    for (const [id, [n, , from]] of Object.entries(this.eaten)) {
      const it = this.items.get(id)
      if (!it || it.done != null) continue
      const e = food(it); it.from = from ?? 0; it.done = Math.min(e.n, n)
      if (it.keep) { this.#portion(it); continue }
      if (e.bunch) it.g.userData.left(5 - it.done)
      if (it.done === e.n) { it.gone = it.away = true; it.g.visible = false } else if (!e.bunch) this.#open(it)
    }
    for (const [id, a] of Object.entries(this.saved)) {
      if (id.startsWith('crop-') && !this.items.has(id) && ONE[id.split('-')[1]] && this.w.rooms[a[0]]?.root && this.w.rooms.hall?.M && (this.w.bananas || !id.startsWith('crop-banana'))) this.#crop(id, a[0], 1, () => {})
      {
        const k = /^made-([a-z]+)-\d$/.exec(id)?.[1]
        if (SERVED[k] && !this.items.has(id) && this.w.rooms[a[0]]?.root && this.w.rooms.kitchen?.M) this.made(k, a[0], [0, 0, 0], this.grime[id] ?? 0, id)
      }
      const it = this.items.get(id), o = this.w.rooms[a[0]]
      if (!it || !o?.root || it.set || it.gone || this.has(id) || !ROOMS[a[0]] || a.length !== 8 || !a.slice(1).every(Number.isFinite)) continue
      it.set = true
      this.#lift(it.g, o.root)
      it.g.position.set(a[1], a[2], a[3])
      it.g.quaternion.set(a[4], a[5], a[6], a[7]).normalize()
      it.room = a[0]
      it.away = true
      this.#box(it)
      if (this.#closed(a[0], a[1], a[2] + it.low + 0.01, a[3])?.[0] === null && !it.crop && !it.made) { this.drop(id, true); continue } // lost inside the furniture by an older version
      this.w.dirty.add(a[0])
    }
  }
}
/** Is there ice in it? Whole or crushed. */
const frosty = (it) => ['ice', 'crushed'].includes(it.in?.[0]?.[0])
const food = (it) => edible(it.as ?? it.crop ?? it.id)
/** The first bite of it: a crunch or a soft one; then you chew, and what is crumbly drops a few crumbs. */
function chomp(w, e, crumbs = e?.crumb) {
  w.signs.pop('heart'); w.chew = 2.6 // as CHEW in world.js: your head dips to it, and your jaw goes on working for a while
  w.hooks.sound?.(e?.crisp ? 'bite' : 'nibble'); setTimeout(() => w.hooks.sound?.(e?.crisp ? 'crunch' : 'chew', { gain: 0.8 }), 420); setTimeout(() => w.chew > 0 && w.hooks.sound?.('chew', { gain: 0.45 }), 1500)
  if (!crumbs || w.calm) return; const H = w.hands, sc = w.rooms[w.eyeRoom]?.scene; H.bits ??= spill(24); if (H.bits.parent !== sc) { sc.add(H.bits); H.bits.scale.setScalar(1) }
  H.bits.userData.burst(w.cam.localToWorld(new THREE.Vector3(0, -0.15, -0.27)).toArray(), e?.crisp || e?.airy ? 16 : 6, crumbs, 0.07, 0.006 + (w.foot ?? 0))
}
/** Over the near edge of the sink, down in front of the tap, then in under it with the lid open. */
export const FILL = [[SINK.x, 1.03, 0.52], [SINK.x, 0.712, 0.41], [SINK.x, 0.712, 0.262]]
// pressed again while it was already leaving your hand: there is nothing left to do it with
for (const k of ['warm', 'brown', 'milk', 'away', 'over', 'fill', 'wash', 'draw', 'run', 'tip', 'empty', 'pour']) { const f = Hands.prototype[k]; Hands.prototype[k] = async function (...a) { if (this.held) return f.apply(this, a) } }
