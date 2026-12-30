// Six things to wear and the way they go round: the rail, you, the basket, the machine in the garden, the line, the rail.
// Outer layers can be worn, set aside or put in the laundry basket.
import * as THREE from 'three'
import { V, sheet, noise, box, cyl, lathe, tube, folded, mesh, ell, cap, sm, clamp } from './geo'
import { kit, garment, hinged, part } from './fittings'
import { BATH_BASKET as BASKET, point, worldBox, toLocal } from './plan'
import { ROBE, inRobe } from './closet'
import { SHOES, shoes } from './hall'
import { wx } from './weather'
import { time } from './fx'
import { KNITS, options } from '../services/options'

const PI = Math.PI
export const CLOTHES = [['grey jumper', '#8d8894', 'knit', 0.74], ['green shirt', '#5d6b5a', 'linen', 1.0], ['oat shirt', '#c4b698', 'linen', 0.7], ['rust jumper', '#7a4b40', 'knit', 1.05], ['blue shirt', '#54616b', 'linen', 0.72], ['white shirt', '#b8af9f', 'linen', 0.72], ['bath towel', '#cfc2a6', 'rug', 0.8]], HOME = 5, TOWEL = 6 // what you have on when you first arrive, and what you wrap round you after a bath
const PEG = (i) => -0.7 + i * 0.13 // where each one hangs along the rail
const home = (i) => (i === TOWEL ? 'hook' : 'rail')
const MACHINE = [-3.75, 0.36], DRUM = [-3.75, 0.47, 0.42], DRYER = [-4.7, 0.36], HOT = [-4.7, 0.47, 0.42], CYCLE = 45, TUMBLE = 30, DRY = 75 // seconds
const A = V(-4.95, 1.92, 11.9), B = V(-4.95, 1.9, 9.3), along = (t) => A.clone().lerp(B, t).add(V(0, -0.16 * 4 * t * (1 - t), 0))
/** What you can put on your feet: where it stands, and how it looks once it is on. The last pair is by the bed. */
export const FEET = [...SHOES.map(([name, c, x, boot]) => ({ name, c, boot, room: 'hall', p: [0.165, 0.14, 3.55 - x], ry: PI / 2 })), { name: 'slippers', c: '#b98f86', room: 'living', p: [1.15, 0, 1.68], ry: 0.1, soft: true }]
const PLACES = ['rail', 'hook', 'worn', 'basket', 'drum', 'dryer', 'line', 'loose']
const say = (list) => (list.length > 1 ? 'washing' : CLOTHES[list[0]][0])

/** Let fall: a crumpled heap. What you wore over it lies on top. */
const heap = (M, list) => kit(M, (K) => list.flatMap((i) => [[CLOTHES[i][2], CLOTHES[i][1]], ...(i === HOME ? [['knit', (KNITS[options.s.knit] ?? KNITS.honey)[1]]] : [])]).forEach(([mat, c], n) => K.add(sheet(44, 20, (u, v) => {
  const a = u * PI * 2, x = Math.cos(a), z = Math.sin(a), R = Math.max(0.1, 0.19 - n * 0.035) * (1 + noise(x * 1.7 + n * 5, z * 1.7, 3) * 0.3), fold = Math.abs(noise(x * v * 3.1 + n * 7, z * v * 3.1, 8 + n)) * 0.055 + noise(x * v * 8, z * v * 8, n) * 0.012
  return V(x * v * R + n * 0.035, 0.004 + n * 0.028 + (1 - v ** 3) * (0.035 + fold), z * v * R * 0.85)
}, { lu: 0.8, lv: 0.25 }), mat, c)))
/** A folded armful, as big as what is in it. */
const bundle = (M, list) => kit(M, (K) => list.forEach((i, n) => K.add(folded(0.25, 0.28, 0.058, 40 + i, 3), CLOTHES[i][2], CLOTHES[i][1], { p: [(n % 2 ? 0.014 : -0.01) * (n > 0), n * 0.057, (n % 3) * 0.01 - 0.01], r: [0, (i % 2 ? 0.12 : -0.09), 0] }) && i === HOME && K.add(folded(0.23, 0.26, 0.05, 47, 3), 'knit', (KNITS[options.s.knit] ?? KNITS.honey)[1], { p: [0.02, n * 0.057 + 0.05, 0.012], r: [0, 0.3, 0] })))

const slipper = () => mesh((p) => {
  const body = sm(ell(p, [0, 0.025, 0.03], [0.045, 0.035, 0.12]), ell(p, [0, 0.045, 0.07], [0.046, 0.04, 0.07]), 0.03), hole = cap(p, [0, 0.075, -0.09], [0, 0.07, 0.02], 0.037)
  return Math.max(Math.max(body, -hole), 0.004 - p[1])
}, [-0.07, -0.01, -0.12], [0.07, 0.11, 0.18], 0.0065)

export class Laundry {
  constructor(world) { this.w = world; this.at = CLOTHES.map((_, i) => (i === HOME ? 'worn' : home(i))); this.bare = false; this.dirt = CLOTHES.map(() => 0); this.wet = CLOTHES.map(() => 0); this.left = 0; this.dleft = 0; this.show = {}; this.boxes = {}; this.feet = null; this.coat = false }
  in(place) { return this.at.flatMap((p, i) => (p === place ? [i] : [])) }
  get worn() { const i = this.at.indexOf('worn'); return i < 0 ? null : i }
  get held() { const it = this.w.hands.held?.it; return it?.list ? it : null }

  /* -------------------------------------------------- what can be seen */
  build(room, o) {
    const { M } = o, S = (this.show[room] = {})
    const hang = (i) => { const [, c, mat, len] = CLOTHES[i]; return kit(M, (K) => garment(K, 0, 0, 0, c, { len, mat, seed: i * 2, w: 0.38 })) }
    FEET.forEach((f, i) => {
      if (f.room !== room) return
      const g = ((this.pairs ??= [])[i] = kit(M, (K) => (f.soft ? [-1, 1].forEach((s) => K.add(slipper(), 'fur', f.c, { p: [s * 0.075, 0, 0], r: [0, s * -0.12, 0] })) : shoes(K, SHOES[i])))); g.position.set(...f.p); g.rotation.y = f.ry; g.userData.air = true; o.root.add(g)
    })
    if (room === 'bath') {
      const g = new THREE.Group(); g.position.set(ROBE.x, 0, ROBE.z); o.root.add(g)
      S.rail = CLOTHES.map((_, i) => { const m = hang(i); m.position.set(PEG(i), ROBE.rail, 0.27); g.add(m); return m })
      S.pile = new THREE.Group(); S.pile.position.set(BASKET[0], 0.3, BASKET[1]); S.pile.scale.set(0.6, 1, 0.68); o.root.add(S.pile) }
    if (room === 'garden') { this.#machine(o, S, MACHINE, 'washer-door', '#cdc8bc'); this.#machine(o, (S.dry = {}), DRYER, 'dryer-door', '#d8d3c6'); this.#line(o, S, hang) }
    this.#look()
  }
  /** A washer or a dryer: the same box, told apart by the colour of its front strip. */
  #machine(o, S, [x, z], id, strip) {
    const { M } = o, dry = id === 'dryer-door', white = dry ? '#6f8f86' : '#e4e0d6', /* the dryer is sage green all over, with a dark door and slats below */ g = new THREE.Group(); g.position.set(x, 0, z); o.root.add(g)
    g.add(kit(M, (K) => {
      K.add(box(0.68, 0.05, 0.76, { r: 0.008 }), 'slab', '#cfc8ba', { p: [0, 0.02, 0] })
      for (const s of [-1, 1]) { K.add(box(0.018, 0.83, 0.56, { r: 0.004 }), 'enamel', white, { p: [s * 0.291, 0.47, 0] }) }
      K.add(box(0.6, 0.022, 0.58, { r: 0.006 }), 'enamel', white, { p: [0, 0.891, 0] }); K.add(box(0.58, 0.82, 0.016, { r: 0 }), 'enamel', white, { p: [0, 0.47, -0.27] }); K.add(box(0.58, 0.02, 0.54, { r: 0 }), 'iron', '#3a3a39', { p: [0, 0.07, 0] })
      // the front, with a round hole in it
      const f = new THREE.Shape(); f.moveTo(-0.3, 0.06); f.lineTo(0.3, 0.06); f.lineTo(0.3, 0.88); f.lineTo(-0.3, 0.88); f.closePath(); const h = new THREE.Path(); h.absarc(0, 0.45, 0.178, 0, PI * 2, true); f.holes.push(h)
      K.add(new THREE.ExtrudeGeometry(f, { depth: 0.014, bevelSize: 0.003, bevelThickness: 0.003, bevelSegments: 2, curveSegments: 40 }), 'enamel', white, { p: [0, 0, 0.274] })
      K.add(new THREE.TorusGeometry(0.182, 0.011, 12, 48), 'iron', '#8f8f8b', { p: [0, 0.45, 0.292] })
      K.add(box(0.56, 0.085, 0.006, { r: 0.003 }), 'enamel', strip, { p: [0, 0.815, 0.292] })
      if (dry) for (let i = 0; i < 4; i++) K.add(box(0.3, 0.012, 0.008, { r: 0.002 }), 'iron', '#2f3335', { p: [0, 0.11 + i * 0.032, 0.293] })
      else K.add(box(0.15, 0.06, 0.01, { r: 0.005 }), 'enamel', white, { p: [-0.19, 0.815, 0.295] }).add(box(0.05, 0.008, 0.008, { r: 0.002 }), 'iron', '#4a4a48', { p: [-0.19, 0.795, 0.302] }) // the soap drawer
      // the pipe to the house: only the washer takes water
      if (!dry) K.add(tube([[0.2, 0.7, -0.27], [0.24, 0.8, -0.31], [0.33, 0.72, -0.33], [0.36, 0.4, -0.34]], 0.012, { seg: 24, rs: 8 }), 'iron', '#55585a')
    }))
    // the drum turns, and what is in it tumbles round with it
    const drum = (S.drum = new THREE.Group()); drum.position.set(0, 0.45, 0.02); g.add(drum)
    drum.add(kit(M, (K) => {
      K.add(lathe([[0.17, 0.25], [0.21, 0.21], [0.21, -0.22], [0.0, -0.22]], { seg: 48 }), 'brass', '#a7aaab', { r: [PI / 2, 0, 0] })
      for (let i = 0; i < 3; i++) K.at({ r: [0, 0, i * 2.094] }, () => K.add(box(0.03, 0.045, 0.38, { r: 0.012 }), 'brass', '#94989a', { p: [0, 0.19, 0] }))
      for (let i = 0; i < 24; i++) for (let j = 0; j < 4; j++) K.at({ r: [0, 0, (i / 24) * PI * 2 + j * 0.13] }, () => K.add(cyl(0.005, 0.005, 0.002, 8), 'iron', '#1b1c1c', { p: [0, 0.2075, -0.13 + j * 0.09] }))
    }))
    S.load = new THREE.Group(); g.add(S.load); S.load.position.set(0, 0.29, 0.05); S.load.scale.set(0.68, 0.8, 0.75)
    const glass = new THREE.MeshStandardMaterial({ color: '#b9c6c8', roughness: 0.05, transparent: true, opacity: 0.22, envMapIntensity: 1.6, depthWrite: false })
    const door = hinged(M, [-0.19, 0.45, 0.302], 1, 0.38, 2.1, (K) => {
      K.add(new THREE.TorusGeometry(0.163, 0.026, 14, 48).scale(1, 1, 0.6), 'enamel', dry ? '#33383a' : '#cdc8bc', { p: [0.19, 0, 0.012] }); K.add(box(0.03, 0.07, 0.022, { r: 0.006 }), 'iron', '#5a5c5c', { p: [0.365, 0, 0.018] })
    }, { on: 'oven', off: 'oven-shut' }), pane = new THREE.Mesh(new THREE.SphereGeometry(0.15, 28, 12, 0, PI * 2, 0, PI / 2).rotateX(PI / 2).scale(1, 1, 0.3), glass); pane.position.set(0.19, 0, 0.01); door.g.add(pane)
    const lamp = (S.lamp = new THREE.Mesh(new THREE.SphereGeometry(0.007, 12, 8), new THREE.MeshBasicMaterial({ color: '#39423a' }))); lamp.position.set(0.24, 0.815, 0.299); g.add(lamp)
    const dial = (S.dial = kit(M, (K) => { K.add(cyl(0.026, 0.028, 0.02, 32), 'enamel', white, { r: [PI / 2, 0, 0] }); K.add(box(0.004, 0.02, 0.004, { r: 0 }), 'iron', '#3a3a39', { p: [0, 0.012, 0.011] }) })); dial.position.set(0.12, 0.815, 0.305); g.add(dial)
    const at = new THREE.Group(); at.position.set(x, 0, z); at.add(door.g); this.w.fix(o, { [id]: { ...door, g: at } })
  }
  /** The line and its two posts. */
  #line(o, S, hang) {
    const { M } = o
    o.root.add(kit(M, (K) => {
      for (const { x, z } of [A, B]) K.add(box(0.075, 1.98, 0.075, { r: 0.008, grain: 'y' }), 'wood', '#8b7a60', { p: [x, 0.99, z] }).add(box(0.34, 0.05, 0.06, { r: 0.006 }), 'wood', '#8b7a60', { p: [x, 1.93, z] })
      K.add(tube(Array.from({ length: 12 }, (_, i) => along(i / 11).toArray()), 0.0035, { seg: 44, rs: 6 }), 'enamel', '#d8d3c6')
    }))
    S.line = CLOTHES.map((_, i) => { const q = new THREE.Group(), m = hang(i); q.position.copy(along(0.1 + i * 0.133)); q.rotation.y = Math.atan2(B.x - A.x, B.z - A.z); q.userData.air = true; q.add(m); m.position.y = 0.004; q.m = m; o.root.add(q); return q })
  }
  /** Puts what is seen in step with what is so. */
  #look() {
    const { bath, garden } = this.show, w = this.w, fill = (g, list, M) => { const k = list.join(); if (g.had === k) return; g.had = k; g.clear(); if (list.length) g.add(heap(M, list)) } // thrown in, not folded: it takes the shape of what it is in
    this.pairs?.forEach((g, i) => (g.visible = this.feet !== i)); for (const r of ['hall', 'living']) w.dirty.add(r)
    bath?.rail.forEach((m, i) => (m.visible = this.at[i] === 'rail'))
    garden?.line.forEach((m, i) => (m.visible = this.at[i] === 'line'))
    if (w.tub?.towels) w.tub.towels[0].visible = this.at[TOWEL] === 'hook'
    if (bath) fill(bath.pile, this.in('basket'), w.rooms.bath.M)
    if (garden) { for (const [S, place, left] of [[garden, 'drum', this.left], [garden.dry, 'dryer', this.dleft]]) { fill(S.load, this.in(place), w.rooms.garden.M); S.lamp.material.color.set(left > 0 ? '#ffd89a' : '#39423a') } }
    for (const r of ['bath', 'garden']) if (this.show[r]) w.dirty.add(r)
    w.wake()
  }
  #set(list, place) { for (const i of list) this.at[i] = place === 'rail' || place === 'hook' ? home(i) : place; this.#look(); this.w.keep(); this.w.emit() }

  /* -------------------------------------------------- what can be done */
  #loose(room, list, p, q, fell) {
    const w = this.w, g = (fell ? heap : bundle)(w.rooms[room].M, list); g.position.set(...p); if (q) g.quaternion.set(...q); w.rooms[room].root.add(g); list.forEach((i) => (this.at[i] = 'loose'))
    return w.hands.add(g, room, { id: `cloth-${list[0]}`, name: say(list), list, soft: true, away: true, up: 'cloth', down: 'cloth', cloth: true })
  }
  /** Into your arms, from wherever it was. */
  async take(list, room, p) { if (this.w.hands.held || this.w.hands.busy || !list.length) return; const it = this.#loose(room, list, p); this.#look(); await this.w.hands.take(it.id); this.w.keep() }
  /** Out of your arms, to where it belongs. */
  async give(place, room, p) { const it = this.held; if (!it || this.w.hands.busy) return; await this.w.hands.away(room, p); this.#set(it.list, place); if (place === 'line') this.w.hooks.did?.('hung') }
  /** Drop whatever you are wearing onto the floor so it can be picked up. */
  drop(room, p) {
    const old = this.worn; if (old === null) return
    const it = this.#loose(room, [old], p, null, true)
    this.#look()
    this.w.keep()
    this.w.emit()
    return it
  }
  async wear() {
    const it = this.held, w = this.w; if (!it || w.hands.busy) return
    if (it.list.length > 1) return w.hooks.say?.('One thing at a time. Put the washing down first')
    const [i] = it.list, old = this.worn; if (i === TOWEL && !this.bare) return w.hooks.say?.('That’s for after a bath')
    if (this.wet[i] > 0.15) return w.hooks.say?.('It’s still wet')
    await w.hands.over(); w.hooks.sound?.('cloth'); if (i !== TOWEL) this.bare = false; this.#set([i], 'worn'); if (i !== TOWEL) w.hooks.did?.('wore')
    w.hooks.say?.(i === TOWEL ? 'Your towel is round you. There are clean clothes in the wardrobe' : `You’re wearing the ${CLOTHES[i][0]}${this.dirt[i] > 0.6 ? '. It could do with a wash' : ''}`)
    if (old !== null) this.take([old], w.place, this.#front())
  }
  #front() { const w = this.w, [x, z] = toLocal(w.place, w.me.x + Math.sin(w.me.yaw) * 0.35, w.me.z + Math.cos(w.me.yaw) * 0.35); return [x, w.eyeAt - 0.35, z] }
  /** Into a pair, or out of it. The other pair goes back to its place. */
  shoe(i) { const w = this.w; this.feet = i; w.hooks.sound?.('cloth'); if (i !== null) w.hooks.did?.('wore'); this.#look(); w.keep(); w.emit() }
  /** The towel off the rail, once you are dry. */
  wrap() { if (!this.bare || this.worn !== null || this.at[TOWEL] !== 'hook') return; this.#set([TOWEL], 'worn'); this.w.hooks.say?.('Your towel is round you. Put on what you brought, or go to the wardrobe') }
  /** What the rail by the door is for just now. */
  get rail() { const h = this.held; return h?.list.includes(TOWEL) ? (h.list.length > 1 ? 'Hang up the towel' : this.wet[TOWEL] > 0.15 ? 'Hang up the towel to dry' : 'Hang up the towel') : this.at[TOWEL] !== 'hook' ? null : this.bare && this.worn === null ? 'Dry off and wrap the towel round you' : 'Dry your face and hands' }
  /** From the wardrobe in one go: that one on, and what you had on back on the rail, or in the basket if it needs it. */
  change(i) {
    if (this.at[i] !== 'rail' || this.wet[i] > 0.15 || this.w.hands.busy) return
    const old = this.worn; if (old !== null) this.at[old] = old === TOWEL ? 'hook' : this.dirt[old] > 0.6 || this.wet[old] > 0.15 ? 'basket' : 'rail'
    this.bare = false; this.w.hooks.sound?.('cloth'); this.#set([i], 'worn'); this.w.hooks.did?.('wore')
  }
  /** Nothing on, and something to put on in here: then you don’t walk out like that. */
  strip() { const i = this.worn; if (i !== null) return this.take([i], this.w.place, this.#front()) }
  start() {
    const w = this.w; if (this.left > 0 || !this.in('drum').length) return
    if (w.isOn('washer-door')) return w.toggle('washer-door', false).then(() => this.start())
    this.left = CYCLE; w.hooks.sound?.('switch'); this.#look(); w.keep(); w.emit(); w.hooks.say?.('It takes about a minute. You don’t have to wait')
  }
  tumble() {
    const w = this.w; if (this.dleft > 0 || !this.in('dryer').length) return
    if (w.isOn('dryer-door')) return w.toggle('dryer-door', false).then(() => this.tumble())
    this.dleft = TUMBLE; w.hooks.sound?.('switch'); this.#look(); w.keep(); w.emit(); w.hooks.say?.('Half a minute and they’ll be dry')
  }
  things() {
    const w = this.w, h = this.held, room = w.place, full = w.hands.full, out = [], worn = this.worn
    if (w.hands.busy) return out
    const it = (id, label, fn, box, stand) => out.push({ id, room, label, do: fn, stand, target: (this.boxes[id] ??= worldBox(room, ...box)) }), key = (label, fn) => out.push({ id: 'sip', now: true, extra: true, label, do: fn })
    if (!full) FEET.forEach((f, i) => { if (f.room === room) { const b = f.p, near = f.soft ? [b[0], b[2] + 0.75] : [1.0, b[2]]; it(`feet-${i}`, `${this.feet === i ? 'Take off' : 'Put on'} the ${f.name}`, () => this.shoe(this.feet === i ? null : i), [[b[0] - 0.15, b[1], b[2] - 0.12], [b[0] + 0.15, b[1] + 0.2, b[2] + 0.12]], near) } })
    if (h && h.list.length === 1 && this.wet[h.list[0]] <= 0.15 && (h.list[0] !== TOWEL || (this.bare && worn === null))) key(h.list[0] === TOWEL ? 'Wrap it round you' : 'Put it on', () => this.wear())
    if (room === 'bath' && w.isOn('wardrobe')) {
      const feet = [3.32, 1.05]
      if (h) h.list[0] !== TOWEL && it('robe-hang', this.wet[h.list[0]] > 0.15 ? 'It’s too wet to put away' : `Hang up the ${h.name}`, () => (this.wet[h.list[0]] > 0.15 ? w.hooks.say?.('Hang it on the line in the garden first') : this.give('rail', room, inRobe(-0.32, 1.3, 0.3))), [[2.86, 0.6, 0.1], [3.78, 1.84, 0.54]], feet)
      else if (!full) {
        for (const i of this.in('rail')) { const [x] = inRobe(PEG(i), 0, 0); it(`rail-${i}`, `Take out the ${CLOTHES[i][0]}`, () => this.take([i], room, [x, 1.35, 0.3]), [[x - 0.055, 1.75 - CLOTHES[i][3], 0.06], [x + 0.055, 1.8, 0.5]], feet) }
        if (worn !== null && !this.bare && /^(rail-|wardrobe)/.test(w.prompt ?? '')) key(`Take off the ${CLOTHES[worn][0]}`, () => this.strip())
      }
    }
    if (room === 'bath') {
      const b = [[BASKET[0] - 0.17, 0, BASKET[1] - 0.17], [BASKET[0] + 0.17, 0.5, BASKET[1] + 0.17]], s = [4.9, 0.85], list = this.in('basket')
      if (h) it('basket', `Put the ${h.name} in the basket`, () => this.give('basket', room, [BASKET[0], 0.42, BASKET[1]]), b, s)
      else if (!full && worn !== null) { it('basket', `Drop the ${CLOTHES[worn][0]} in the basket`, async () => { await this.strip(); await this.give('basket', room, [BASKET[0], 0.42, BASKET[1]]) }, b, s); if (list.length && w.prompt === 'basket') key('Take out the washing', () => this.take(list, room, [BASKET[0], 0.4, BASKET[1]])) }
      else if (!full && list.length) it('basket', 'Take out the washing', () => this.take(list, room, [BASKET[0], 0.4, BASKET[1]]), b, s)
    }
    if (room === 'garden') {
      const line = this.in('line'), basket = this.in('basket')
      for (const [[x, z], kind, place, at, left, go] of [[MACHINE, 'washer', 'drum', DRUM, this.left, () => this.start()], [DRYER, 'dryer', 'dryer', HOT, this.dleft, () => this.tumble()]]) {
        const wash = kind === 'washer', door = `${kind}-door`, open = w.isOn(door), stand = [x, 1.25], list = this.in(place), name = wash ? 'washing machine' : 'dryer', hole = [[x - 0.18, 0.26, z + 0.2], [x + 0.18, 0.64, z + 0.36]]
        const shut = () => w.toggle(door), close = `Close the ${name}`
        if (left > 0) it(door, `${wash ? 'Washing' : 'Drying'}. ${Math.ceil(left)} seconds left`, () => w.hooks.say?.('The door is locked until it stops'), hole, stand)
        else if (!open) it(door, `Open the ${name}`, shut, hole, stand)
        else {
          it(door, close, shut, [[x - 0.47, 0.26, z + 0.3], [x - 0.2, 0.64, z + 0.68]], stand) // the open door itself, swung out to the left, always shuts
          if (h) it(`${kind}-in`, `Put the ${h.name} in the ${name}`, () => this.give(place, room, at), hole, stand)
          else if (!full && list.length) it(`${kind}-in`, wash ? 'Take out the washing' : 'Take out the clothes', () => this.take(list, room, at), hole, stand)
          else if (wash && !full && worn !== null && !this.bare) it(`${kind}-in`, `Put the ${CLOTHES[worn][0]} you’re wearing in`, async () => { await this.strip(); await this.give(place, room, at) }, hole, stand)
          else it(`${kind}-in`, close, shut, hole, stand)
        }
        const empty = h ? 'Open the door and put that in first' : wash ? `It’s empty. ${basket.length ? 'There’s washing in the bathroom basket' : 'Bring something from the wardrobe, or wear it out here'}` : 'It’s empty. Wash something first'
        if (!(left > 0)) it(`${kind}-go`, list.length ? (wash ? 'Start the wash' : 'Start drying') : 'Switch it on', () => (list.length ? go() : w.hooks.say?.(empty)), [[x - 0.28, 0.74, z + 0.26], [x + 0.28, 0.87, z + 0.35]], stand)
      }
      const b = [[-5.05, 0.95, 9.4], [-4.85, 2.0, 11.8]], s = [-4.45, 9.7]
      if (h) it('line', `Hang the ${h.name} on the line`, () => this.give('line', room, along(0.5).add(V(0, -0.15, 0)).toArray()), b, s)
      else if (!full && line.length) { const d = Math.max(...line.map((i) => this.wet[i])); it('line', d > 0.15 ? 'Take in the washing, still damp' : 'Take in the washing', () => this.take(line, room, along(0.5).add(V(0, -0.35, 0)).toArray()), b, s) }
    }
    return out
  }
  mouths(it, room) {
    if (!it.list) return []
    if (room === 'bath') return [{ x: BASKET[0], y: 0.55, z: BASKET[1], r: 0.2 }]
    return room === 'garden' ? [[MACHINE, 'washer-door', this.left], [DRYER, 'dryer-door', this.dleft]].filter(([, door, left]) => this.w.isOn(door) && !(left > 0)).map(([m]) => ({ x: m[0], y: 0.48, z: 0.62, r: 0.2 })) : []
  }
  /** Thrown, and it lands in the basket, or in at the open door of a machine. */
  caught(it, room, p) {
    if (!it.list) return false
    const open = ([m, door, left]) => this.w.isOn(door) && !(left > 0) && Math.abs(p.x - m[0]) < 0.24 && p.z < 0.85 && p.y > 0.22 && p.y < 0.74
    const into = room === 'bath' && Math.hypot(p.x - BASKET[0], p.z - BASKET[1]) < 0.24 && p.y < 0.62 ? 'basket' : room !== 'garden' ? null : open([MACHINE, 'washer-door', this.left]) ? 'drum' : open([DRYER, 'dryer-door', this.dleft]) ? 'dryer' : null
    if (!into) return false
    this.w.hands.shed(it); this.w.hooks.sound?.('cloth'); this.#set(it.list, into); if (into === 'basket') this.w.hooks.did?.('basket'); return true
  }
  /** What a day in the house does to what you have on. */
  soil(k, wet) { const i = this.worn; if (i === null) return; const was = this.dirt[i]; this.dirt[i] = clamp(was + k); if (wet) this.wet[i] = 1; if (was < 0.6 && this.dirt[i] >= 0.6) this.w.hooks.say?.(`The ${CLOTHES[i][0]} could do with a wash`) }

  step(dt) {
    const w = this.w, S = this.show.garden
    this.soil(dt * w.vel / 700)
    if (this.left > 0) {
      const was = this.left; this.left = Math.max(0, was - dt); const k = 1 - this.left / CYCLE, spin = k > 0.72 && k < 0.97
      if (!this.humming && w.rooms.garden?.ready) { this.humming = true; w.loops.set('washer', { name: 'washer', at: point('garden', DRUM), room: 'garden' }) }
      if (S && w.seen?.some((s) => s.id === 'garden')) {
        const v = spin ? 16 : Math.sin(k * 60) > -0.2 ? 3.2 : -3.2; S.drum.rotation.z += dt * v; S.load.rotation.z = spin ? S.drum.rotation.z : Math.sin(S.drum.rotation.z * 1.3) * 0.9; S.load.position.y = 0.29 + (spin ? 0.1 : Math.abs(Math.sin(S.drum.rotation.z * 0.7)) * 0.09)
        S.dial.rotation.z = -k * 5.2; w.wake()
      }
      if (Math.ceil(was) !== Math.ceil(this.left) && w.place === 'garden' && w.prompt === 'washer-door') w.emit()
      if (!this.left) { for (const i of this.in('drum')) { this.dirt[i] = 0; this.wet[i] = 1 } if (S) { S.load.rotation.z = 0; S.load.position.y = 0.29 } this.#look(); w.keep(); w.emit(); w.hooks.sound?.('switch'); w.hooks.did?.('laundry'); w.hooks.say?.('The washing is done, and wet. Dry it in the dryer or on the line') }
    }
    if (!(this.left > 0) && this.humming) { this.humming = false; w.loops.delete('washer') }
    if (this.dleft > 0) {
      const was = this.dleft, D = S?.dry; this.dleft = Math.max(0, was - dt)
      if (!this.tumbling && w.rooms.garden?.ready) { this.tumbling = true; w.loops.set('dryer', { name: 'washer', at: point('garden', HOT), room: 'garden' }) }
      if (D && w.seen?.some((s) => s.id === 'garden')) { D.drum.rotation.z += dt * 3.2; D.load.rotation.z = Math.sin(D.drum.rotation.z * 1.3) * 0.9; D.load.position.y = 0.29 + Math.abs(Math.sin(D.drum.rotation.z * 0.7)) * 0.09; D.dial.rotation.z = -(1 - this.dleft / TUMBLE) * 5.2; w.wake() }
      if (Math.ceil(was) !== Math.ceil(this.dleft) && w.place === 'garden' && w.prompt === 'dryer-door') w.emit()
      if (!this.dleft) { for (const i of this.in('dryer')) this.wet[i] = 0; if (D) { D.load.rotation.z = 0; D.load.position.y = 0.29 } this.#look(); w.keep(); w.emit(); w.hooks.sound?.('switch'); w.hooks.say?.('The clothes are dry') }
    }
    if (!(this.dleft > 0) && this.tumbling) { this.tumbling = false; w.loops.delete('dryer') }
    const line = this.in('line'); if (!line.length && this.worn === null) return
    const rain = w.raining, gust = Math.min(1.5, wx.uWind.value.z)
    let dry = false
    for (const i of line) { const was = this.wet[i]; this.wet[i] = clamp(was + (rain ? dt / 40 : (-dt / DRY) * (0.7 + gust))); if (was > 0.15 && this.wet[i] <= 0.15) dry = true }
    if (this.worn !== null) this.wet[this.worn] = Math.max(0, this.wet[this.worn] - dt / DRY)
    if (dry && line.every((i) => this.wet[i] <= 0.15)) { w.hooks.say?.('The washing on the line is dry'); w.keep(); w.emit() }
    if (S && line.length && !w.calm && w.seen?.some((s) => s.id === 'garden')) for (const i of line) { const t = time.value * 1.5 + i * 0.8; S.line[i].m.rotation.z = (0.13 * gust + Math.sin(t) * 0.09 * (0.4 + gust) + Math.sin(t * 2.7) * 0.03) * (1 - this.wet[i] * 0.5) }
  }

  /* -------------------------------------------------- remembering */
  save() {
    const loose = [...this.w.hands.items.values()].filter((i) => i.list && i.room && !i.fly).map((i) => [i.list, i.room, i.g.position.toArray().map((v) => +v.toFixed(3)), i.g.quaternion.toArray().map((v) => +v.toFixed(3))])
    return { at: [...this.at], dirt: this.dirt.map((v) => +v.toFixed(2)), wet: this.wet.map((v) => +v.toFixed(2)), left: Math.round(this.left), dleft: Math.round(this.dleft), t: Date.now(), loose, feet: this.feet, coat: this.coat }
  }
  restore(s) {
    if (!Array.isArray(s?.at)) return
    this.feet = FEET[s.feet] ? s.feet : null; this.coat = false // nothing hangs in the hall any more, so nobody is left wearing what they can't take off
    const num = (a, i) => clamp(Number(a?.[i]) || 0), gone = Math.max(0, (Date.now() - s.t) / 1000) || 0
    CLOTHES.forEach((_, i) => { this.at[i] = PLACES.includes(s.at[i]) ? s.at[i] : home(i); this.dirt[i] = num(s.dirt, i); this.wet[i] = num(s.wet, i) })
    if (s.at.length <= HOME && this.worn === null) this.at[HOME] = 'worn' // kept before there was one
    if (this.in('worn').length > 1) this.in('worn').slice(1).forEach((i) => (this.at[i] = home(i)))
    this.bare = this.worn === TOWEL
    // it went on without you
    this.left = Math.max(0, Math.min(CYCLE, Number(s.left) || 0) - gone); if (s.left > 0 && !this.left) for (const i of this.in('drum')) { this.dirt[i] = 0; this.wet[i] = 1 }
    this.dleft = Math.max(0, Math.min(TUMBLE, Number(s.dleft) || 0) - gone); if (s.dleft > 0 && !this.dleft) for (const i of this.in('dryer')) this.wet[i] = 0
    for (const i of [...this.in('line'), ...this.in('worn')]) this.wet[i] = Math.max(0, this.wet[i] - gone / DRY)
    this.lying = (Array.isArray(s.loose) ? s.loose : []).filter((l) => Array.isArray(l?.[0]) && l[2]?.length === 3 && l[3]?.length === 4 && [...l[2], ...l[3]].every(Number.isFinite))
    const known = new Set(this.lying.flatMap((l) => l[0])); for (const i of this.in('loose')) if (!known.has(i)) this.at[i] = 'basket' // in your arms when you left
    this.settle(); this.#look()
  }
  /** What was lying about goes back there, once that room is up. */
  settle() { this.lying = this.lying?.filter(([list, room, p, q]) => { if (!this.w.rooms[room]?.ready) return Boolean(this.w.rooms[room]); const l = list.filter((i) => this.at[i] === 'loose'); if (l.length && !this.w.hands.items.has(`cloth-${l[0]}`)) this.#loose(room, l, p, q, true); return false }) }
}
/** So the roll of paper can be pulled: a turn of it, and a little hangs down. */
export function paper(M) {
  const g = new THREE.Group(), roll = kit(M, (K) => { K.add(cyl(0.05, 0.05, 0.1, 28), 'paper', '#e9e2d4', { r: [0, 0, PI / 2] }); K.add(cyl(0.02, 0.02, 0.102, 20), 'paper', '#a08b6c', { r: [0, 0, PI / 2] }) })
  const tail = kit(M, (K) => K.add(box(0.096, 0.11, 0.0012, { r: 0, seg: 1 }), 'paper', '#e9e2d4', { p: [0, -0.055, 0] })); tail.position.set(0, 0, 0.0505); g.add(roll, tail); g.position.set(-0.47, 0.72, 0.075)
  return part(g, (k) => { roll.rotation.x = k * 7 }, { sec: 0.7, on: 'paper', once: true, live: false })
}
