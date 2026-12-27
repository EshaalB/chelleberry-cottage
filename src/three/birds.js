// A roomy cage against the garden wall, empty until you choose who lives in it: a pair of budgies, or a parrot.
// Open the door and they come and go as they like, never far, and to your hand when you hold it out; shut it and they fly home first.
// One that follows you comes indoors as well. They are painted, dressed and named like the pets.
// Food and water stand on one tray, and go in through a little door of its own beside it, so nobody has to be let out to be fed.
import * as THREE from 'three'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { V, rng, box, lathe, tube } from './geo'
import { canvasTex } from './fx'
import { kit } from './fittings'
import { blob, limb, idle } from './pets'
import { dress, painted } from './petbody'
import { SHOTS } from './layout'
import { point, toLocal, worldBox } from './plan'
import { SCALE, fullLook } from '../content/petlook'

const PI = Math.PI, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = (k) => k * k * (3 - 2 * k), damp = (a, b, l, dt) => b + (a - b) * Math.exp(-l * dt), turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a)), C = (h) => new THREE.Color(h)
export const CAGE = { x: -4.72, z: 0.56, w: 1.1, d: 0.72, y0: 0.72, y1: 1.72 }
const { x: X, z: Z, w: W, d: D, y0: Y0, y1: Y1 } = CAGE, F = Z + D / 2, DOOR = { x0: X - 0.2, x1: X + 0.2, y0: 0.98, y1: 1.44 }
const IN = [[X - 0.36, 1.16, Z], [X - 0.12, 1.16, Z + 0.02], [X + 0.12, 1.41, Z - 0.1], [X + 0.38, 1.41, Z - 0.1], [X + 0.4, 1.0, Z + 0.2]], CUP = IN[4], HATCH = { x0: X + 0.22, x1: X + 0.48, y0: 0.92, y1: 1.1 }, LIKES = /apple|carrot|lettuce|strawberr|berries|pear|pepper/, WAY = [X, 1.24, F + 0.18]
const OUT = [[X - 0.08, 0.955, F + 0.12], [X + 0.1, 0.955, F + 0.12], [X - 0.3, 2.03, Z], [X + 0.32, 2.03, Z], [-5.93, 1.72, 2.4], [-5.93, 1.72, 3.9], [2.5, 0.47, 3.2], [-3.6, 0.88, 4.42]]
/** who: how big, whether it is a short round one, its beak */
export const BIRDS = { green: { size: 0.94, short: true, beak: '#f3b45a', name: 'budgie' }, blue: { size: 0.9, short: true, beak: '#f3c06a', name: 'second budgie' }, parrot: { size: 1.22, beak: '#f7c65c', name: 'parrot' } }
const WHO = Object.keys(BIRDS), HOME = ['garden', 'kitchen', 'hall', 'living'], PUFF = { short: 0, fluffy: 0.0032, cloud: 0.0066 }, U = 2.2 // U: how much bigger a pet's hat is than a bird's

/** One bird, painted the way the pets are. In the pieces below a colour is not a colour but how much there is of the second one, of white, and of pink. */
async function bird(kind, L, rest) {
  const s = BIRDS[kind], g = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group(), tl = new THREE.Group(), eyes = new THREE.Group(), legs = new THREE.Group(), f = PUFF[L.fluff], parts = []
  head.position.set(0, 0.008, 0.07); tl.position.set(0, 0.004, -0.058); body.add(head, tl); head.add(eyes); g.add(body, legs)
  const wings = [1, -1].map((q) => { const o = new THREE.Group(); o.position.set(q * (0.0295 + f), 0.008, 0.036); body.add(o); return o }), bones = [tl, eyes, legs, body, head, ...wings]; g.updateMatrixWorld(true) // the fourth is what a neck is on a pet, and the fifth a head: what they wear goes by that
  /** flat: one colour of its own, whatever the bird's. wool: what a jumper covers. */
  const add = (geo, bone, flat, { p, r, wool } = {}) => {
    if (r) geo.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...r))); if (p) geo.translate(...p); geo.deleteAttribute('uv'); const q = geo.index ? geo : mergeVertices(geo, 1e-6), i = bones.indexOf(bone), n = q.attributes.position.count, c = q.attributes.color, C0 = flat && C(flat), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), pa = new Float32Array(n * 4), ti = new Float32Array(n * 4)
    for (let j = 0; j < n; j++) { si[j * 4] = i; sw[j * 4] = 1; if (C0) ti.set([C0.r, C0.g, C0.b, 1], j * 4); else pa.set([c.getX(j), c.getY(j), c.getZ(j), wool ? wool(q.attributes.position.getZ(j)) : 0], j * 4) }
    q.deleteAttribute('color'); q.applyMatrix4(bone.matrixWorld); for (const [k, a, w] of [['skinIndex', si, 4], ['skinWeight', sw, 4], ['paint', pa, 4], ['aux', new Float32Array(n * 3), 3], ['tint', ti, 4]]) q.setAttribute(k, new THREE.BufferAttribute(a, w)); parts.push(q)
  }
  const mark = (x, y, z) => L.marks === 'stripes' ? 0.5 + Math.sin(z * 560 + Math.abs(x) * 190) * 0.6 : L.marks === 'spots' ? 0.5 + (0.32 - Math.hypot(((x * 95 + Math.floor(z * 95) * 0.5) % 1 + 1) % 1 - 0.5, ((z * 95) % 1 + 1) % 1 - 0.5)) * 3 : L.marks === 'back' ? 1 : 0, half = L.marks === 'half'
  add(blob([0, 0, 0.004], [[0, 0, 0.004, 0.034 + f, 0.0335 + f, 0.05 + f], [0, -0.007, 0.036, 0.035 + f, 0.034 + f, 0.034], [0, 0.003, -0.04, 0.022, 0.019, 0.034], [0, 0.007, 0.062, 0.023, 0.023, 0.02]], (c, x, y, z) => c.setRGB(half ? 0.5 + x * 60 : clamp(Math.min(mark(x, y, z), 0.5 + (y - 0.006) * 60)), L.bib ? clamp(0.5 + (-y - 0.009 - Math.abs(x) * 0.5) * 70 * (z > -0.045 ? 1 : 0)) : 0, 0), { k: 0.012, n: 13, fluff: 0.0004 }), body, null, { wool: (z) => 0.5 + Math.min(z + 0.03, 0.053 - z) * 60 }); await rest()
  add(blob([0, 0.007, 0.004], [[0, 0.009, 0.003, 0.0285, 0.0272, 0.0275], [0, -0.003, 0.009, 0.024, 0.02, 0.021]], (c, x, y, z) => {
    const face = Math.hypot(x * 0.82, (y - 0.004) * 1.05, z - 0.034)
    c.setRGB(half ? 0.5 + x * 60 : clamp(Math.min(mark(x, y, z), 0.5 + Math.min((y - 0.012) * 60, (0.008 - z) * 60))), L.bib ? clamp(0.5 + (0.0262 - face) * 110) : 0, clamp(0.5 + (0.0062 - Math.hypot(Math.abs(x) - 0.0205, y + 0.0015, (z - 0.0205) * 0.8)) * 260))
  }, { k: 0.008, n: 13, fluff: 0.0002 }), head); await rest()
  { const b = s.short ? 1 : 1.32, w = (c) => c.setRGB(0, 0, 0); add(limb([[0, 0.0095, 0.022, 0.0086 * b, 0.0074 * b], [0, 0.0085, 0.03, 0.0074 * b, 0.0066 * b], [0, 0.0035, 0.03 + 0.0062 * b, 0.0046 * b, 0.0046 * b], [0, 0.0045 - 0.0078 * b, 0.0295 + 0.0062 * b, 0.0012, 0.0012]], w), head, s.beak); add(limb([[0, -0.0005, 0.022, 0.0058 * b, 0.0036], [0, -0.0015, 0.0285, 0.0046 * b, 0.003], [0, -0.001, 0.0322, 0.0016, 0.0012]], w), head, C(s.beak).multiplyScalar(0.72)) }
  for (const q of [1, -1]) { // big dark eyes, each with its light in it
    add(new THREE.SphereGeometry(0.0059, 18, 14).scale(0.62, 1.08, 1), eyes, L.eyes, { r: [0, q * -0.42, 0], p: [q * 0.0212, 0.0108, 0.0202] }); add(new THREE.SphereGeometry(0.0043, 16, 12).scale(0.62, 1.05, 1), eyes, '#1b0f10', { r: [0, q * -0.42, 0], p: [q * 0.0224, 0.0108, 0.0211] })
    add(new THREE.SphereGeometry(0.0017, 10, 8), eyes, '#ffffff', { p: [q * 0.0243, 0.0134, 0.0226] }); add(new THREE.SphereGeometry(0.0009, 8, 6), eyes, '#ffffff', { p: [q * 0.0247, 0.0086, 0.0212] })
  }
  if (L.ears !== 'up') for (const [a, l] of L.ears === 'long' ? [[0, 1.5], [0.26, 1.25], [-0.26, 1.25], [0.5, 0.95], [-0.5, 0.95]] : [[0, 0.72], [0.4, 0.56], [-0.4, 0.56]]) add(limb([[0, 0, 0, 0.0042, 0.0036], [0, 0.012 * l, -0.003 * l, 0.0048, 0.0032], [0, 0.023 * l, -0.012 * l, 0.0034, 0.0022], [0, 0.028 * l, -0.021 * l, 0.0008, 0.0008]], (c) => c.setRGB(1, 0, 0)), head, null, { r: [-0.25, 0, a], p: [-a * 0.012, 0.0325, 0.003] })
  const long = s.short ? 0.105 : 0.19; add(limb([[0, 0, 0.014, 0.0145, 0.012], [0, 0.001, -long * 0.3, 0.0145, 0.0058], [0, 0, -long * 0.75, 0.0112, 0.0038], [0, -0.002, -long, 0.003, 0.0016]], (c, x, y, z) => c.setRGB(clamp(0.5 - (z + 0.016) * 90), 0, 0)), tl); await rest()
  // folded, a wing lies along the side with its tip crossed over the tail; the same wing, turned and stretched, is what it flies with
  wings.forEach((o, i) => { const q = i ? -1 : 1; add(limb([[0, 0, 0.014, 0.005, 0.01], [q * 0.004, -0.002, -0.012, 0.0072, 0.0225], [q * 0.003, 0, -0.05, 0.006, 0.0205], [-q * 0.004, 0.003, -0.085, 0.004, 0.0115], [-q * 0.012, 0.005, -0.112, 0.001, 0.002]], (c, x, y, z) => c.setRGB(L.marks === 'stripes' && z > -0.05 ? clamp(0.5 + Math.sin(z * 480 + y * 190) * 0.7) : half ? (q > 0 ? 0 : 1) : clamp(0.5 - (z + 0.004 - Math.abs(y) * 0.4) * 80), z < -0.05 && z > -0.058 - Math.abs(y) * 0.2 ? 1 : 0, 0)), o) })
  for (const q of [1, -1]) { const c = '#ef9f6c'; add(new THREE.CylinderGeometry(0.003, 0.0036, 0.034, 8), legs, c, { r: [0.2, 0, 0], p: [q * 0.0125, 0.019, 0.002] }); for (const [e, z] of [[-0.004, 1], [0.004, 1], [-0.0035, -1], [0.0035, -1]]) add(tube([[q * 0.0125, 0.004, 0], [q * 0.0125 + e, 0.0045, z * 0.008], [q * 0.0125 + e * 1.4, -0.004, z * 0.013]], 0.0021, { seg: 6, rs: 6 }), legs, c) }
  await rest()
  { const x = (...a) => a.map((v) => v * U), at = { head: V(...x(0, 0.0165, 0.073)), chest: V(...x(0, 0.004, 0.03)), neck: V(...x(0, 0.0055, 0.0585)) }; for (const q of dress(L, { r: [0, 0, 0.0345 * U], skull: x(0.0285, 0.0268, 0.0275), muzzle: x(0, 0, 0.02), face: { ex: 0.0165 * U, ey: 0.0025 * U, rx: 0.0052 * U, ry: 0.0056 * U, ny: -0.006 * U } }, { puff: f * U * 0.6 }, at)) { q.scale(1 / U, 1 / U, 1 / U); parts.push(q) } }
  const { U: u, free } = painted(g, parts, bones, bones.map((b) => b.matrixWorld.clone().invert()), L); g.scale.setScalar(s.size * SCALE[L.size]); return { g, body, head, tail: tl, eyes, wings, legs, s: { ...s, size: s.size * SCALE[L.size] }, U: u, free }
}

const wires = (K, w, h) => { const n = Math.round(w / 0.03); for (let i = 1; i < n; i++) K.add(new THREE.CylinderGeometry(0.0016, 0.0016, h, 6, 1, true), 'iron', '#59605a', { p: [-w / 2 + (i * w) / n, h / 2, 0] }); for (const y of [h * 0.33, h * 0.66]) K.add(new THREE.CylinderGeometry(0.0016, 0.0016, w, 6, 1, true), 'iron', '#59605a', { p: [0, y, 0.002], r: [0, 0, PI / 2] }) }
const seedSpread = (K) => { const r = rng(8); for (let i = 0; i < 70; i++) { const a = r(6.283), q = Math.sqrt(r()) * 0.032; K.add(new THREE.SphereGeometry(0.003, 6, 5).scale(1.5, 0.7, 1), 'soil', ['#c9a86a', '#8a6b3f', '#ddd0a8'][i % 3], { p: [Math.cos(a) * q, r(0.003), Math.sin(a) * q], r: [0, a * 3, 0] }) } }

export class Birds {
  constructor(w) { this.w = w; this.names = {}; this.looks = Object.fromEntries(WHO.map((k) => [k, fullLook(k)])); this.out = { green: true, blue: true, parrot: true }; this.with = {}; this.seed = 0; this.water = 0.6; this.open = false; this.k = 0; this.all = []; this.T = { id: 'cage', room: 'garden', stand: [X, 1.55], target: worldBox('garden', [DOOR.x0 - 0.04, DOOR.y0 - 0.04, F - 0.04], [DOOR.x1 + 0.04, DOOR.y1 + 0.04, F + 0.03]), do: () => this.use() }; this.H = { id: 'cage-food', room: 'garden', stand: [X + 0.3, 1.5], target: worldBox('garden', [HATCH.x0 - 0.05, HATCH.y0 - 0.06, F - 0.05], [HATCH.x1 + 0.06, HATCH.y1 + 0.06, F + 0.04]) }; this.f = 0 }
  name(b) { return this.names[b.kind]?.trim() || `the ${BIRDS[b.kind].name}` }
  get here() { return this.w.opt.pets !== false && this.all.length > 0 }
  save() { return { names: this.names, looks: this.looks, out: this.out, with: this.with, seed: +this.seed.toFixed(2), water: +this.water.toFixed(2) } }
  restore(s) {
    if (!s) return; for (const k of WHO) { if (typeof s.names?.[k] === 'string') this.names[k] = s.names[k].slice(0, 20); this.looks[k] = fullLook(k, s.looks?.[k]); this.with[k] = Boolean(s.with?.[k]); this.out[k] = s.out ? Boolean(s.out[k] ?? true) : !(s.keep === 'budgies' ? k !== 'parrot' : s.keep === k) } // keep: from before each could be asked in by itself
    this.seed = clamp(Number(s.seed) || 0); this.water = clamp(Number(s.water ?? 0.6) || 0); this.#fill(); this.#choose()
  }
  bring(kind, on = true) { this.out[kind] = !on; this.#choose() }
  look(kind, change) { Object.assign(this.looks[kind], change); const b = this.all.find((q) => q.kind === kind); if (b) b.stale = true }
  /** Who lives in it. The ones who did are gone, the new ones are on the perch. */
  #choose() {
    for (const b of this.all) if (this.out[b.kind]) { b.m?.g.removeFromParent(); b.m?.free(); b.tag?.removeFromParent(); b.mark?.removeFromParent(); if (b.hand && this.w.body.act?.kind === 'perch') this.w.body.act = null }
    const was = this.all, free = [1, 2, 3].filter((i) => !was.some((b) => b.i === i && !this.out[b.kind])); this.all = WHO.filter((k) => !this.out[k]).map((kind) => was.find((b) => b.kind === kind) ?? (() => { const i = free.shift(); return { kind, i, at: IN[i], in: true, room: 'garden', yaw: i > 1 ? -0.5 : 0.4, state: 'sit', t: i * 2, fly: null, look: 0, nod: 0, sp: 0, T: { id: `bird-${kind}`, room: 'garden', target: new THREE.Box3(), wide: true, wideBox: new THREE.Box3() } } })())
    if (!this.all.length) { this.open = false; this.k = 0 } this.w.wake()
  }
  /** Sits still on the perch outside, where you can see it while you dress it. null: that will do. */
  pose(kind) {
    const w = this.w, b = kind && this.all.find((q) => q.kind === kind); for (const q of this.all) if (q.state === 'pose') { Object.assign(q, q.was, { state: 'sit', t: 2 }); q.m?.g.position.copy(this.#where(q.at)) }
    if (!b) return w.preview(null); if (b.hand) w.body.act = null
    b.was = b.hand || b.fly ? { at: IN[b.i], in: true, room: 'garden' } : { at: b.at, in: b.in, room: b.room }; Object.assign(b, { fly: null, hand: false, at: OUT[0], in: false, room: 'garden', state: 'pose', t: 1e9, yaw: 0.25, look: 0 }); b.m?.g.position.copy(this.#where(b.at))
    const S = SHOTS.pet, [x, y, z] = OUT[0]; S.room = 'garden'; S.eye = [x + 0.1, y + 0.2, z + 0.62]; S.look = [x, y + 0.082, z]; if (w.shot === 'pet') w.shot = null; w.preview('pet', -1)
  }
  turn(kind) { const b = this.all.find((q) => q.kind === kind), a = b.yaw; this.w.animate(0.9, (k) => { b.yaw = a + ease(k) * PI / 2; this.w.wake() }, 'pet-turn') }
  #where(at) { return point(at.room ?? 'garden', at) }
  async #unlatch() { if (this.open || this.busy) return; this.open = true; this.w.hooks.sound?.('latch'); await this.w.animate(0.5, (k) => { this.k = ease(k); this.w.wake() }, 'cage') }
  /** From the menu: it comes to your hand, wherever in the house you are. */
  async call(b) {
    const w = this.w; if (b.hand) return; if (w.hands.full || w.seat) return w.hooks.say?.(w.seat ? 'Stand up first, so it has a hand to land on' : 'You need a free hand'); if (!HOME.includes(w.place) || w.level) return w.hooks.say?.('It’s too far from here')
    if (b.in) await this.#unlatch(); this.#ask(b)
  }
  #ask(b) {
    const w = this.w; for (const o of this.all) if (o.hand && o !== b) this.#to(o, this.#spot(o) ?? OUT[o.i], false)
    w.body.act = { kind: 'perch', t: 0 }; w.hooks.sound?.(b.kind === 'parrot' ? 'squawk' : 'chirp'); setTimeout(() => { if (this.here && w.body.act?.kind === 'perch' && !this.#to(b, null, false, true)) { w.body.act = null; w.hooks.say?.('There’s a door shut between you'); w.emit() } }, 350)
  }
  /** Comes with you from room to room, and finds something to sit on near you. */
  lead(b) { const on = (this.with[b.kind] = !this.with[b.kind]); if (on && b.in) this.#unlatch(); b.t = 0.3; b.home = 0; this.w.hooks.sound?.(on ? 'call' : 'chirp'); this.w.keep(); this.w.emit() }
  /** Something to sit on in the room it is in, or the one you are in: level, about as high as a table, and close to you. */
  #spot(b, near) {
    const w = this.w, room = near ? w.place : b.room, s = w.hands.spaces[room]; if (!s?.ready) return null; const c = near ? w.me : b.m.g.position, [cx, cz] = toLocal(room, c.x, c.z); let best = null, score = -9
    for (let i = 0; i < 60; i++) {
      const a = i * 2.4, r = 0.55 + i * 0.03, x = cx + Math.sin(a) * r, z = cz + Math.cos(a) * r, y = s.under(x, z, 1.7); if (y === null || y < 0.3 || !s.fits(x, y, z, 0.05, 0.2, 0.03) || this.all.some((o) => o !== b && o.at?.room === room && Math.hypot(o.at[0] - x, o.at[2] - z) < 0.2)) continue
      const k = Math.min(y, 1.2) - r * 0.5 + Math.random() * 0.5; if (k > score) { score = k; best = Object.assign([x, y, z], { room }) }
    }
    if (best) { const [x, , z] = point(room, best).toArray(), y = w.pets.top(x, z, best[1] + 0.12); if (y > best[1] - 0.12 && y < best[1] + 0.12) best[1] = y } return best
  }
  build(room, o) {
    if (room !== 'garden') return; const M = o.M, wood = '#7d8a72', g = kit(M, (K) => {
      for (const x of [-1, 1]) for (const z of [-1, 1]) K.add(box(0.045, Y1 + 0.02, 0.045, { r: 0.004, grain: 'y' }), 'painted', wood, { p: [X + x * (W / 2 - 0.02), (Y1 + 0.02) / 2, Z + z * (D / 2 - 0.02)] })
      for (const y of [Y0, Y1]) { for (const z of [-1, 1]) K.add(box(W, 0.05, 0.04, { r: 0.004 }), 'painted', wood, { p: [X, y, Z + z * (D / 2 - 0.02)] }); for (const x of [-1, 1]) K.add(box(0.04, 0.05, D, { r: 0.004 }), 'painted', wood, { p: [X + x * (W / 2 - 0.02), y, Z] }) }
      K.add(box(W - 0.05, 0.02, D - 0.05, { r: 0.002 }), 'wood', '#a58a63', { p: [X, Y0 + 0.012, Z] }); K.add(box(W - 0.1, 0.012, D - 0.1, { r: 0.004 }), 'soil', '#cdb98f', { p: [X, Y0 + 0.026, Z] })
      K.add(box(W - 0.06, 0.02, D - 0.06, { r: 0.002 }), 'wood', '#8f7a58', { p: [X, 0.24, Z] }) // a shelf under it, with the sack of seed
      K.add(lathe([[0, 0], [0.09, 0], [0.1, 0.05], [0.085, 0.16], [0.05, 0.19], [0.062, 0.225], [0, 0.22]], { seg: 28 }), 'linen', '#b7a078', { p: [X + 0.3, 0.25, Z] })
      for (const s of [-1, 1]) K.add(box(W + 0.16, 0.022, D / 2 + 0.13, { r: 0.004 }), 'slab', '#6d6a66', { p: [X, Y1 + 0.13, Z + s * (D / 4 + 0.028)], r: [s * 0.5, 0, 0] })
      K.add(tube([[X - W / 2 - 0.08, 0, Z], [X + W / 2 + 0.08, 0, Z]].map(([a, , b]) => [a, Y1 + 0.247, b]), 0.02, { seg: 2, rs: 12 }), 'slab', '#5c5955')
      for (const x of [-1, 1]) K.add(new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-D / 2, 0), new THREE.Vector2(D / 2, 0), new THREE.Vector2(0, 0.215)]), { depth: 0.018, bevelEnabled: false }), 'painted', wood, { p: [X + x * (W / 2 - 0.01) - 0.009, Y1 + 0.022, Z], r: [0, PI / 2, 0] })
      for (const [a, b, y, z] of [[-0.5, 0.04, 1.147, 0.01], [-0.02, 0.5, 1.397, -0.1]]) K.add(tube([[X + a, y, Z + z - 0.01], [X + (a + b) / 2, y + 0.004, Z + z + 0.012], [X + b, y - 0.002, Z + z]], 0.0115, { seg: 18, rs: 10 }), 'bark', '#8a7358')
      K.add(tube([[X - 0.17, 0.94, F + 0.12], [X, 0.944, F + 0.122], [X + 0.18, 0.939, F + 0.12]], 0.0105, { seg: 14, rs: 10 }), 'bark', '#8a7358'); for (const x of [-0.12, 0.13]) K.add(box(0.016, 0.02, 0.13, { r: 0.002 }), 'painted', wood, { p: [X + x, 0.925, F + 0.055] }) // a perch outside, under the door, where they like to sit
      K.add(box(0.235, 0.012, 0.125, { r: 0.005 }), 'wood', '#a5825a', { p: [X + 0.35, 0.951, Z + 0.26] }); for (const z of [-1, 1]) K.add(box(0.235, 0.022, 0.008, { r: 0.002 }), 'wood', '#94744f', { p: [X + 0.35, 0.96, Z + 0.26 + z * 0.06] })
      for (const [x, c] of [[0.4, '#cfc6b2'], [0.295, '#8fbcc8']]) K.add(lathe([[0, 0], [0.034, 0], [0.042, 0.03], [0.038, 0.031], [0.031, 0.006], [0, 0.006]], { seg: 28 }), 'ceramic', c, { p: [X + x, 0.957, Z + 0.26] })
      for (const z of [0.21, 0.31]) K.add(tube([[X + 0.53, 0.955, Z + z], [X + 0.44, 0.949, Z + z]], 0.0035, { seg: 2, rs: 6 }), 'iron', '#4b4f50')
      const J = (x0, x1, y0, y1) => { K.add(box(0.022, y1 - y0, 0.022, { r: 0.002, grain: 'y' }), 'painted', wood, { p: [x0, (y0 + y1) / 2, F - 0.02] }); K.add(box(0.022, y1 - y0, 0.022, { r: 0.002, grain: 'y' }), 'painted', wood, { p: [x1, (y0 + y1) / 2, F - 0.02] }); for (const y of [y0, y1]) K.add(box(x1 - x0, 0.022, 0.022, { r: 0.002 }), 'painted', wood, { p: [(x0 + x1) / 2, y, F - 0.02] }) }
      J(DOOR.x0 - 0.02, DOOR.x1 + 0.02, DOOR.y0 - 0.02, DOOR.y1 + 0.02); J(HATCH.x0 - 0.008, HATCH.x1 + 0.008, HATCH.y0 - 0.008, HATCH.y1 + 0.008)
    })
    o.root.add(g)
    const h = Y1 - Y0, side = (W - 0.44) / 2, panels = [[X - 0.22 - side / 2, Y0, F - 0.02, 0, side, h], [X + 0.22 + side / 2, Y0, F - 0.02, 0, side, HATCH.y0 - Y0], [X + 0.22 + side / 2, HATCH.y1, F - 0.02, 0, side, Y1 - HATCH.y1], [X + 0.515, HATCH.y0, F - 0.02, 0, 0.07, HATCH.y1 - HATCH.y0], [X, Y0, F - 0.02, 0, 0.44, DOOR.y0 - 0.02 - Y0], [X, DOOR.y1 + 0.02, F - 0.02, 0, 0.44, Y1 - DOOR.y1 - 0.02], [X, Y0, Z - D / 2 + 0.02, 0, W, h], [X - W / 2 + 0.02, Y0, Z, PI / 2, D, h], [X + W / 2 - 0.02, Y0, Z, PI / 2, D, h]]
    // near to, every wire is there; from further off a picture of them, which fades instead of flickering
    this.near = kit(M, (K) => { for (const [x, y, z, r, w, q] of panels) K.at({ p: [x, y, z], r: [0, r, 0] }, () => wires(K, w, q)) })
    const tex = canvasTex(64, 8, (q) => { q.fillStyle = '#fff'; q.fillRect(27, 0, 8, 8) }); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.anisotropy = 8
    const veil = new THREE.MeshStandardMaterial({ color: '#59605a', alphaMap: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: 0.7 }); veil.alphaMap = null; veil.map = tex
    const pane = (w, q) => { const p = new THREE.PlaneGeometry(w, q).translate(0, q / 2, 0), u = p.attributes.uv; for (let i = 0; i < u.count; i++) u.setX(i, (u.getX(i) * w) / 0.03); return new THREE.Mesh(p, veil) }
    this.far = new THREE.Group(); for (const [x, y, z, r, w, q] of panels) { const p = pane(w, q); p.position.set(x, y, z); p.rotation.y = r; this.far.add(p) }
    const leaf = ({ x0, x1, y0, y1 }, t) => { const g = new THREE.Group(), dw = x1 - x0, dh = y1 - y0; g.position.set(x0, y0, F - 0.006); g.add(kit(M, (K) => { for (const x of [t / 2, dw - t / 2]) K.add(box(t, dh, 0.016, { r: 0.002, grain: 'y' }), 'painted', wood, { p: [x, dh / 2, 0] }); for (const y of [t / 2, dh - t / 2]) K.add(box(dw, t, 0.016, { r: 0.002 }), 'painted', wood, { p: [dw / 2, y, 0] }); K.add(new THREE.SphereGeometry(t / 2, 16, 12), 'brass', '#a98652', { p: [dw - t * 0.65, dh / 2, 0.018] }); K.at({ p: [dw / 2, 0, 0] }, () => wires(K, dw - t * 1.6, dh)) })); return g }
    this.door = leaf(DOOR, 0.018); this.flap = leaf(HATCH, 0.014)
    this.seeds = kit(M, seedSpread); this.seeds.position.set(CUP[0], 0.962, CUP[2] + 0.06); this.wet = new THREE.Mesh(new THREE.CircleGeometry(0.0365, 28).rotateX(-PI / 2), M.water ?? new THREE.MeshStandardMaterial({ color: '#a9dbe2', roughness: 0.06, transparent: true, opacity: 0.82 })); this.wet.position.set(X + 0.295, 0.98, Z + 0.26)
    for (const q of [this.near, this.far, this.door, this.flap, this.seeds, this.wet]) { q.traverse((m) => { if (m.isMesh) { m.userData.moves = true; m.castShadow = q === this.door || q === this.flap } }); o.root.add(q) }
    this.#fill()
  }
  #fill() { if (this.seeds) { this.seeds.visible = this.seed > 0.03; this.seeds.position.y = 0.957 + this.seed * 0.016; this.seeds.scale.setScalar(0.8 + 0.2 * this.seed); this.wet.visible = this.water > 0.04; this.wet.position.y = 0.964 + this.water * 0.02; this.wet.scale.setScalar(0.86 + 0.14 * this.water) } }
  /** The door of it. Nobody is shut out: they come home first. */
  async use() {
    const w = this.w; if (!this.here) return w.hooks.panel?.('pets'); if (this.busy) return
    this.busy = true; w.body.touch(point('garden', [X + 0.18, 1.2, F]).toArray())
    try {
      if (!this.open) { this.open = true; w.emit(); w.hooks.sound?.('latch'); await w.animate(0.7, (k) => { this.k = ease(k); w.wake() }, 'cage'); this.all.forEach((b, i) => { if (b.in) { b.t = 1.5 + i * 2.5; b.free = true } }) }
      else {
        this.open = false; w.emit(); const t0 = performance.now(); const mine = this.all.filter((b) => !this.with[b.kind] && b.room === 'garden'); for (const b of mine) if (!b.in || b.fly) this.#to(b, IN[b.i], true)
        while (mine.some((b) => !b.in || b.fly) && performance.now() - t0 < 12000 && !w.gone) await w.wait(0.15)
        await w.animate(0.6, (k) => { this.k = 1 - ease(k); w.wake() }, 'cage'); w.hooks.sound?.('latch')
      }
    } finally { this.busy = false; w.emit() }
  }
  /** In through the little door: seed and fresh water, or a bite of what you are holding. */
  async feed() {
    const w = this.w; if (this.feeding) return; this.feeding = true; const treat = Boolean(w.hands.held), cup = point('garden', [CUP[0], 1.0, CUP[2] + 0.06]).toArray(), h = (a, b) => (k) => { this.f = a + (b - a) * ease(k); w.wake() }
    try {
      w.body.touch(point('garden', [HATCH.x1, 1.01, F]).toArray()); w.hooks.sound?.('latch'); await w.animate(0.4, h(0, 1), 'hatch')
      if (!treat || w.hands.give()) { w.body.touch(cup); w.hooks.sound?.(treat ? 'soft' : 'kibble'); const a = this.seed, to = treat ? Math.max(a, 0.6) : 1; await w.animate(0.9, (k) => { this.seed = a + (to - a) * k; this.#fill(); w.wake() }, 'seed') }
      if (!treat && this.water < 0.9) { w.body.touch(point('garden', [X + 0.295, 1.0, Z + 0.26]).toArray()); w.hooks.sound?.('pour', { dur: 0.9, gain: 0.5 }); const a = this.water; await w.animate(1, (k) => { this.water = a + (1 - a) * k; this.#fill(); w.wake() }, 'seed') }
      await w.animate(0.4, h(1, 0), 'hatch'); w.hooks.sound?.('latch')
    } finally { this.feeding = false; w.keep(); w.emit() }
    this.all.forEach((b, i) => { if (!b.fly && !b.hand) b.t = 0.6 + i * 2.5; b.want = true })
  }
  /** Said hello to: it looks at you and answers. Out of the cage, it comes to your hand. */
  greet(b) {
    const w = this.w; if (b.in && !this.open) { b.state = 'talk'; b.t = 2.6; w.hooks.sound?.(b.kind === 'parrot' ? 'squawk' : 'chirp'); if (!b.fly && b.at !== IN[1]) this.#to(b, IN[1], true); b.after = 'talk'; return w.hooks.did?.('stroked', 'bird') } // it hops across to be nearer
    if (b.hand) return this.#to(b, (b.room === 'garden' && !this.with[b.kind]) ? OUT[b.i] : this.#spot(b) ?? OUT[b.i], false)
    if (w.hands.full) return w.hooks.say?.('You need a free hand'); this.#ask(b)
  }
  /** A fingertip behind its head. It leans into it and shuts its eyes. */
  scratch(b) { const w = this.w; if (w.body.act?.kind !== 'perch') return; w.body.act.rub = 2.8; b.state = 'scratch'; b.t = 2.8; w.hooks.sound?.('chirp', { gain: 0.5 }); w.hooks.did?.('stroked', 'bird'); w.wake() }
  /** While one sits on your hand, that is what your hands are for. */
  mine() { const b = this.w.body.act?.kind === 'perch' && this.all.find((o) => o.hand && o.m); if (!b) return null; b.T.now = true; b.T.label = `Scratch ${this.names[b.kind]?.trim() || 'its'}${this.names[b.kind]?.trim() ? '’s' : ''} head`; b.T.do = () => this.scratch(b); return [b.T, { id: 'sip', now: true, extra: true, label: 'Let it go', do: () => this.greet(b) }, ...this.w.doorsHere()] }
  things() {
    const w = this.w; if (w.hands.busy || w.level || !this.near || w.opt.pets === false) return []
    const full = w.hands.full, T = this.T, yard = w.place === 'garden', out = full || !yard ? [] : [T]; T.label = !this.all.length ? 'Choose a bird' : this.open ? 'Shut the cage' : 'Open the cage'
    if (this.here && yard && !this.feeding) { const h = w.hands.held?.it, treat = h && !(h.done >= 9) && LIKES.test(h.crop ?? h.id), H = this.H; if (!full || treat) { H.label = treat ? `Give ${this.all.length > 1 ? 'them' : this.name(this.all[0])} some` : this.seed > 0.9 && this.water > 0.9 ? 'Food and water, both full' : 'Fill the food and water'; H.act = treat ? 'pet' : undefined; H.do = () => (treat || this.seed <= 0.9 || this.water <= 0.9 ? this.feed() : w.hooks.say?.('There’s plenty in it')); out.push(H) } }
    for (const b of this.all) if (this.here && b.m && b.room === w.place && b.state !== 'pose' && !(b.fly && (b.in || b.fly.hand))) { b.T.room = b.room; b.T.pet = b.m.g; b.T.label = b.in && !this.open ? `Say hello to ${this.name(b)}` : b.hand ? `Let ${this.name(b)} go` : `Hold out your hand to ${this.name(b)}`; b.T.now = false; b.T.stand = b.in && !this.open ? undefined : toLocal(b.room, w.me.x, w.me.z); b.T.do = () => this.greet(b); if (!full || b.hand) out.push(b.T) }
    return out
  }
  /** Off it goes: a curve through the air, by way of the door if it has to. */
  #to(b, at, inside, hand = false) {
    const w = this.w, p = b.m?.g.position.clone(); if (!p) return false; const way = point('garden', WAY), door = point('garden', [X, 1.2, F - 0.1]), pts = [p]
    if (b.in !== inside) pts.push(...(b.in ? [door, way] : [way, door]))
    const end = hand ? w.body.perchAt() : this.#where(at), from = b.in !== inside && inside ? p : pts.at(-1), goal = inside && !b.in ? way : end, H = w.house
    if (H.room(from.x, from.z) !== H.room(goal.x, goal.z)) { // by way of the doors, if they are open
      const run = H.path([from.x, from.z], [goal.x, goal.z]); if (!run.length) return false; const line = [[from.x, from.z], ...run]
      for (let i = 1; i < line.length; i++) for (let k = 0; k <= 1; k += 0.05) { const x = line[i - 1][0] + (line[i][0] - line[i - 1][0]) * k, z = line[i - 1][1] + (line[i][1] - line[i - 1][1]) * k; if (H.doors.some(({ d, r }) => x > r[0] && x < r[2] && z > r[1] && z < r[3] && H.open(d.id) < 0.6)) return false }
      pts.splice(inside && !b.in ? 1 : pts.length, 0, ...run.slice(1, -1).map(([x, z]) => V(x, 1.62, z)))
    }
    if (b.hand && !hand && w.body.act?.kind === 'perch') w.body.act = null
    const a = pts.at(-1), l = a.distanceTo(end); if (l > 0.9) pts.push(a.clone().lerp(end, 0.5).add(V((Math.random() - 0.5) * 0.5, 0.22 + l * 0.1, (Math.random() - 0.5) * 0.5))); pts.push(end)
    const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), long = curve.getLength(); b.fly = { curve, k: 0, sec: Math.max(0.35, long / (long < 0.7 ? 1.1 : 2.6)), inside, hand }; b.at = at; b.hand = false; b.in = b.in && inside; if (long > 0.7 && b.room === w.place) w.hooks.sound?.('flutter')
    return true
  }
  /** A noise: whoever is out of the cage flies up. */
  hear(x, z, loud) { if (loud < 0.6) return; for (const b of this.all) if (!b.hand && !b.fly && b.state !== 'pose' && b.room === this.w.place) b.t = Math.min(b.t ?? 0, Math.random() * 0.3); if (this.all.some((b) => b.room === this.w.place)) this.w.hooks.sound?.('flutter') }
  #think(b) {
    const w = this.w, q = Math.random(), taken = (p) => this.all.some((o) => o !== b && o.at === p); if (w.mode === 'dark') { b.state = 'sleep'; b.t = 8; return }
    if (b.hand) { b.t = 6; b.state = q < 0.5 ? 'sit' : 'talk'; return }
    if (this.with[b.kind] && !(b.in && !this.open)) { // near you, and not on top of you
      if (HOME.includes(w.place) && !w.level && (b.in || b.room !== w.place || Math.hypot(w.me.x - b.m.g.position.x, w.me.z - b.m.g.position.z) > 2.9 || q < 0.12)) { const to = this.#spot(b, true); if (to && this.#to(b, to, false)) return }
      b.state = q < 0.4 ? 'preen' : q < 0.55 ? 'talk' : 'sit'; b.t = 1.2 + Math.random() * 1.5; if (b.state === 'talk' && b.room === w.place) w.hooks.sound?.('chirp', { gain: 0.6 }); return
    }
    if (!b.in && (b.room !== 'garden' || !this.open)) { // not following any more: home, or as near as it can get
      if ((b.room !== 'garden' || !OUT.includes(b.at)) && this.#to(b, OUT[b.i], false)) return; b.state = q < 0.5 ? 'preen' : 'sit'; b.t = 3; return
    }
    // the door is open: out for a look round, never far, and home again before long
    if (this.open && this.k > 0.9 && b.in && !this.busy && (b.free || q < 0.16)) { b.free = false; b.home = performance.now() + 25000 + Math.random() * 30000; return this.#to(b, OUT.slice(0, 4).find((p) => !taken(p)) ?? OUT[b.i], false) }
    if (!b.in && (performance.now() > b.home || b.want) && !w.hands.busy) { const free = IN.slice(0, 4).find((p) => !taken(p)); if (free) return this.#to(b, b.want && !taken(CUP) ? CUP : free, true) }
    if (b.in && this.seed > 0.04 && (b.want || q < 0.12) && !taken(CUP)) { b.want = false; if (b.at !== CUP) return this.#to(b, CUP, true); b.state = 'eat'; b.t = 5; return }
    if (q < 0.3) { const free = (b.in ? IN.slice(0, 4) : q < 0.05 ? OUT : OUT.slice(0, 4)).filter((p) => p !== b.at && !taken(p)); return this.#to(b, free[Math.floor(Math.random() * free.length)], b.in) }
    b.state = q < 0.55 ? 'preen' : q < 0.68 ? 'talk' : 'sit'; b.t = 2.5 + Math.random() * 6; if (b.state === 'talk' && w.place === 'garden') w.hooks.sound?.('chirp')
  }
  step(dt) {
    const w = this.w, o = w.rooms.garden; if (!o?.ready || !this.near) return; const sees = (id) => Boolean(w.seen?.some((r) => r.id === id)), seen = sees('garden')
    if (seen) { const c = point('garden', [X, 1.2, Z]), near = w.cam.position.distanceTo(c) < 4.2; if (this.near.visible !== near || this.far.visible === near) { this.near.visible = near; this.far.visible = !near } this.door.rotation.y = -this.k * 1.9; this.flap.rotation.y = -this.f * 1.75 }
    for (const b of this.all) {
      if (!this.here) { if (b.m) { b.m.g.visible = false; for (const s of [b.tag, b.mark]) if (s) s.visible = false } continue }
      if ((!b.m || b.stale) && !this.making) {
        this.making = true; const go = async () => { // a little at a time, so nothing stops while it is drawn
          b.stale = false; let t = performance.now(); const m = await bird(b.kind, this.looks[b.kind], async () => { if (performance.now() - t > 7) { await new Promise((r) => setTimeout(r)); t = performance.now() } }), was = b.m; await w.hands.ahead(m.g); this.making = false
          if (!this.all.includes(b)) return m.free(); m.g.position.copy(was ? was.g.position : this.#where(b.at)); if (was) { was.g.removeFromParent(); was.free() } b.m = m; w.wake()
        }; b.m ? go() : idle(go)
      }
      if (b.m) this.#one(b, Math.min(dt, 0.1), w.rooms[b.room]?.scene ?? o.scene, sees(b.room))
    }
  }
  #one(b, dt, scene, seen) {
    const w = this.w, { g, body, head, tail, eyes, wings, legs, s } = b.m, now = performance.now() / 1000 + b.i * 2.3, m = w.me; w.pets.light(b, scene, dt); if (g.parent !== scene) scene.add(g); g.visible = Boolean(seen); let up = 0
    if (b.fly) {
      const f = b.fly; f.k = Math.min(1, f.k + dt / f.sec); if (f.hand) f.curve.points.at(-1).copy(w.body.perchAt()); f.curve.updateArcLengths?.()
      const e = clamp(f.k * 1.02 - 0.0), p = f.curve.getPointAt(Math.min(1, ease(e) * 0.4 + e * 0.6)), d = p.clone().sub(g.position); g.position.copy(p); b.room = w.house.room(p.x, p.z) ?? b.room; if (d.x * d.x + d.z * d.z > 1e-8) b.yaw += turn(b.yaw, Math.atan2(d.x, d.z)) * (1 - Math.exp(-10 * dt)); up = f.k > 0.93 ? 0.6 : 1
      if (f.k >= 1) { b.fly = null; b.in = f.inside; b.hand = f.hand; b.state = b.at === CUP ? 'eat' : b.after ?? 'sit'; b.after = null; if (b.at === CUP) b.want = false; b.t = f.hand ? 6 : b.at === CUP ? 5 : 3 + Math.random() * 5; if (f.hand) w.hooks.did?.('stroked', 'bird'); w.emit() }
      if (seen) w.wake()
    } else if (b.state !== 'pose') {
      b.t -= dt; if (b.t < 0) this.#think(b)
      if (b.hand) { b.room = HOME.includes(w.place) ? w.place : b.room; if (w.body.act?.kind !== 'perch' || !HOME.includes(w.place) || w.level || w.hands.full || w.seat) this.#to(b, this.#spot(b) ?? OUT[b.i], false) || (b.hand = false); else g.position.copy(w.body.perchAt()) }
      const [cx, cz] = [m.x - g.position.x, m.z - g.position.z], you = Math.hypot(cx, cz) < 2.6; if (b.hand || b.state === 'talk' || (!b.in && you && (b.at?.room || b.at?.[2] > F))) b.yaw += turn(b.yaw, Math.atan2(cx, cz) + (b.hand ? 0.6 : 0)) * (1 - Math.exp(-4 * dt))
      b.want2 = you ? clamp(turn(b.yaw, Math.atan2(cx, cz)), -1.3, 1.3) : Math.sin(now * 0.8) * 0.5
    }
    if (b.state === 'eat' && !b.fly) { this.seed = Math.max(0, this.seed - dt * 0.02); this.water = Math.max(0, this.water - dt * 0.012); this.#fill() }
    b.sp = damp(b.sp, up, 14, dt); const sp = b.sp, sleep = b.state === 'sleep' && !b.fly, eat = b.state === 'eat' && !b.fly, preen = b.state === 'preen' && !b.fly, rub = b.state === 'scratch' && !b.fly
    g.rotation.y = b.yaw; body.position.y = 0.064 + Math.sin(now * 2.2) * 0.0007 + (b.fly ? Math.sin(now * 40) * 0.004 : 0); body.rotation.x = -(0.95 - (eat ? 0.75 : 0) - (preen ? 0.2 : 0)) * (1 - sp) - 0.12 * sp; body.scale.setScalar(sleep ? 1.07 : 1)
    legs.rotation.x = sp * 1.2; legs.position.y = sp * 0.02
    const quick = Math.floor(now * 1.6 + b.i) % 2 ? 0.12 : -0.08 // birds look about in jerks
    b.look = damp(b.look, sleep ? 2.7 : preen ? 2.0 + Math.sin(now * 9) * 0.12 : b.fly ? 0 : (b.want2 ?? 0) * 0.8 + quick, sleep || preen ? 5 : 16, dt); b.nod = damp(b.nod, eat ? 0.75 + Math.max(0, Math.sin(now * 8)) * 0.5 : preen ? 0.75 : sleep ? 0.35 : b.state === 'talk' ? Math.sin(now * 11) * 0.22 : 0, 14, dt)
    head.rotation.set(-body.rotation.x * 0.92 + b.nod, 0, b.state === 'talk' && !b.fly ? Math.sin(now * 2.4) * 0.35 : rub ? 0.42 + Math.sin(now * 5) * 0.08 : 0, 'XYZ'); head.rotateY(b.look)
    { const k = sleep || rub || (now * 0.37) % 1 < 0.02 ? 0.16 : 1; eyes.scale.set(1, k, 1); eyes.position.y = 0.0108 * (1 - k) } tail.rotation.x = Math.sin(now * 3) * 0.03 - sp * 0.05
    const beat = Math.sin(now * (s.short ? 62 : 44)) * 0.95 + 0.25, Q = (this.Q ??= [new THREE.Quaternion(), new THREE.Quaternion(), V(0, 0, 1), V(0, 1, 0)])
    wings.forEach((o, i) => { const q = i ? -1 : 1; o.quaternion.setFromAxisAngle(Q[2], q * beat * sp).multiply(Q[0].setFromAxisAngle(Q[3], -q * 1.35 * sp)).multiply(Q[1].setFromAxisAngle(Q[2], q * 1.5 * sp)); o.scale.set(1, 1 + sp * 1.1, 1 + sp * 0.45) })
    if (sp > 0.02 || b.state !== 'sit') { if (seen) w.wake() }
    const p = g.position, r = 0.055 * s.size + 0.012, far = w.cam.position.distanceTo(p); w.pets.mark(b, rub ? 'heart' : null, dt); w.pets.tag(b, Boolean(seen) && !b.hand && !w.shot && !w.free && w.opt.hud !== 'off' && b.room === w.place && far < 2.6, dt, this.names[b.kind]?.trim() || BIRDS[b.kind].name.replace(/^./, (c) => c.toUpperCase())); if (b.tag) b.tag.material.depthTest = !b.in // the wires would cut it up
   
    b.T.target.min.set(p.x - r, p.y, p.z - r); b.T.target.max.set(p.x + r, p.y + 0.16 * s.size, p.z + r); b.T.wideBox.copy(b.T.target).expandByScalar(0.03 + (b.in ? 0 : Math.min(0.3, 0.05 * w.cam.position.distanceTo(p)))) // further off, easier to point at
  }
}
