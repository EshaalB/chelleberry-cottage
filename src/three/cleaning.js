// The tall cupboard by the garden doors with the cleaning things in it, and the bin beside it.
import * as THREE from 'three'
import { rng, box, cyl, lathe, tube, folded } from './geo'
import { kit, part, front, hinged, carcass, bottle } from './fittings'
import { broom } from './props'
import { ROOMS, worldBox, toLocal } from './plan'
import { edible } from './eat'
import { holds } from './dishes'

const PI = Math.PI, [, , W, D] = ROOMS.kitchen.size, C = '@cabinet', BACK = W - 0.02, MID = 0.54, WIDE = 0.88, DEEP = 0.4, TALL = 1.92 // against the wall beside the garden doors, facing across them
/** Where the bin stands, in the kitchen's own metres. */
export const BIN = { x: 2.76, z: D - 0.19, r: 0.14, h: 0.5 }
const FULL = 14

export function cleaningCupboard(K) {
  K.at({ p: [BACK, 0, MID], r: [0, -PI / 2, 0] }, () => {
    K.add(box(WIDE, 0.07, DEEP - 0.04, { r: 0 }), 'painted', `${C}*0.6`, { p: [0, 0.035, DEEP / 2 - 0.02] })
    K.at({ p: [0, 0.07, 0] }, () => carcass(K, WIDE, TALL, DEEP, C, [1.56])); K.add(box(WIDE + 0.04, 0.03, DEEP + 0.03, { r: 0.006 }), 'painted', C, { p: [0, 0.07 + TALL + 0.015, DEEP / 2] })
    for (const x of [-0.28, 0]) K.add(tube([[x, 1.52, 0.06], [x, 1.5, 0.1], [x, 1.53, 0.12]], 0.004, { seg: 10, rs: 6 }), 'brass', '#96764a')
  })
}
function mop(M) {
  return kit(M, (K) => {
    K.add(tube([[0, 0.12, 0], [0.002, 0.8, 0], [0, 1.4, 0]], 0.0115, { seg: 20, rs: 12 }), 'wood', '#a5774b'); K.add(box(0.15, 0.035, 0.05, { r: 0.012, seg: 3 }), 'enamel', '#5f8291', { p: [0, 0.125, 0] })
    const r = rng(8)
    for (let i = 0; i < 90; i++) { const u = r(-1, 1), w = r(-1, 1); K.add(tube([[u * 0.065, 0.118, w * 0.015], [u * 0.085, 0.06, w * 0.05], [u * 0.12 + r(-0.02, 0.02), 0.008, w * 0.1 + r(-0.02, 0.02)]], 0.0042, { seg: 6, rs: 5 }), 'knit', i % 5 ? '#e4dccb' : '#b9c4c4') }
  })
}
const bucket = (M) => { const g = kit(M, (K) => {
  K.add(lathe([[0, 0], [0.1, 0], [0.13, 0.22], [0.136, 0.226], [0.126, 0.22], [0.096, 0.008], [0, 0.008]], { seg: 40 }), 'enamel', '#7f9aa0')
  K.add(tube([[-0.13, 0.215, 0], [-0.1, 0.3, 0.02], [0, 0.34, 0.03], [0.1, 0.3, 0.02], [0.13, 0.215, 0]], 0.0035, { seg: 24, rs: 8 }), 'iron', '#8d8a84'); K.add(cyl(0.008, 0.008, 0.09, 12), 'wood', '#a5774b', { p: [0, 0.34, 0.03], r: [0, 0, PI / 2] })
}); holds(g, [0.012, 0.195, 0.096, 0.123]); return g }
const spray = (M) => kit(M, (K) => {
  bottle(K, [0, 0, 0], 0.17, 0.036, '#8fb3a4', '#e4dccb', { label: '#f3eee0' })
  K.add(box(0.026, 0.028, 0.062, { r: 0.006, seg: 3 }), 'enamel', '#e4dccb', { p: [0, 0.182, 0.012] }); K.add(tube([[0, 0.172, 0.036], [0, 0.155, 0.04], [0, 0.142, 0.034]], 0.004, { seg: 8, rs: 6 }), 'enamel', '#c9593b')
})
/** Everything you clean with, each a thing you can pick up. tool: what it does (grub.js). */
export function cleaningThings(M) {
  const at = (x, y, z) => [BACK - z, y, MID + x], floor = 0.088, put = (g, p, ry, loose) => { g.position.set(...p); g.rotation.y = ry + PI / 2; g.userData.loose = loose; return g }
  return [
    put(broom(M), at(-0.28, floor, 0.17), 0, { id: 'broom', name: 'broom', tool: 'broom', level: true, thin: 0.13 }), put(mop(M), at(0, floor, 0.17), 0, { id: 'mop', name: 'mop', tool: 'mop', level: true, thin: 0.13 }),
    put(bucket(M), at(0.27, floor, 0.2), 0.4, { id: 'bucket', name: 'bucket', level: true, pail: true }),
    put(kit(M, (K) => K.add(folded(0.17, 0.15, 0.022, 9), 'linen', '#d8b45c', { p: [0, 0.011, 0] })), at(0.02, 1.638, 0.26), 0.2, { id: 'cloth', name: 'cloth', tool: 'cloth', soft: true, level: true, up: 'cloth', down: 'cloth' }),
    ...[0, 1].map((i) => put(kit(M, (K) => { K.add(cyl(0.055, 0.055, 0.1, 28).translate(0, 0.05, 0), 'linen', '#e9e2d4'); K.add(cyl(0.02, 0.02, 0.102, 16).translate(0, 0.05, 0), 'cork', '#a08b6c') }), at(-0.2 + i * 0.12, 1.638, 0.14), 0, { id: `roll-${i + 1}`, name: 'kitchen roll', soft: true })),
    put(kit(M, (K) => K.add(box(0.13, 0.18, 0.07, { r: 0.006 }), 'enamel', '#5f8291', { p: [0, 0.09, 0] })), at(0.27, 1.638, 0.2), 0, { id: 'soapbox', name: 'box of washing powder', level: true }),
    put(spray(M), at(-0.34, 1.638, 0.26), PI, { id: 'spray', name: 'spray bottle', tool: 'spray', level: true }),
  ]
}
export function cleaningParts(M) {
  const g = new THREE.Group(); g.position.set(BACK, 0.072, MID); g.rotation.y = -PI / 2
  const h = hinged(M, [WIDE / 2, 0, DEEP + 0.002], -1, WIDE, 1.75, (K) => { front(K, WIDE, TALL - 0.004, C, { z: 0.02, f: 0.07, knob: [0.05, 0.98] }) })
  g.add(h.g)
  const bin = new THREE.Group(), lid = new THREE.Group(), pedal = new THREE.Group(); bin.position.set(BIN.x, 0, BIN.z); bin.rotation.y = PI
  bin.add(kit(M, (K) => {
    K.add(lathe([[0, 0.02], [0.136, 0.02], [0.14, 0.03], [0.14, 0.46], [0.134, 0.465], [0.128, 0.46], [0.128, 0.05], [0, 0.05]], { seg: 48 }), 'enamel', '#a9b3a0')
    K.add(lathe([[0.13, 0], [0.142, 0.004], [0.142, 0.024], [0.136, 0.03]], { seg: 40 }), 'iron', '#25211f')
    K.add(lathe([[0.126, 0.12], [0.126, 0.462], [0.143, 0.468], [0.145, 0.42], [0.1425, 0.418]], { seg: 40, wobble: 0.02 }), 'paper', '#4a4d4a') // the bag, folded over the rim
  }))
  lid.add(kit(M, (K) => K.add(lathe([[0, 0.05], [0.07, 0.044], [0.12, 0.024], [0.146, 0], [0.142, -0.006], [0, 0.03]], { seg: 48 }), 'enamel', '#a9b3a0', { p: [0, 0, 0.14] }))); lid.position.set(0, 0.47, -0.14)
  pedal.add(kit(M, (K) => K.add(box(0.07, 0.01, 0.05, { r: 0.004 }), 'iron', '#8d8a84', { p: [0, 0, 0.02] }))); pedal.position.set(0, 0.03, 0.14)
  const rubbish = new THREE.Group(); rubbish.userData.air = true; bin.add(lid, pedal, rubbish)
  rubbish.add(kit(M, (K) => { const r = rng(4); for (let i = 0; i < 9; i++) K.add(new THREE.IcosahedronGeometry(r(0.026, 0.05), 1), 'paper', ['#d9cdb4', '#b98a5a', '#8aa06a', '#e4dccb'][i % 4], { p: [r(-0.075, 0.075), r(-0.02, 0.02), r(-0.075, 0.075)], r: [r(3), r(3), 0], s: [1, 0.7, 1] }) }))
  return { cleaning: { ...h, g, sec: 0.9, room: 'kitchen' }, bin: { ...part(bin, (k) => { lid.rotation.x = -1.35 * k; pedal.rotation.x = 0.35 * k }, { sec: 0.32, on: 'bin', off: 'bin-shut' }), fill: (k) => { rubbish.visible = k > 0; rubbish.position.y = 0.1 + 0.32 * k } } }
}

/** What has been thrown away. Food is gone, and what belongs to the house is only lost until the bin is emptied. */
export class Bin {
  constructor(w) { this.w = w; this.n = 0; this.ids = [] }
  look() { this.w.parts.bin?.fill(Math.min(1, this.n / FULL)) }
  #takes(it) { return !it.decor && !it.list && !it.riders && !it.aim && !it.tool && !['can', 'kettle', 'bucket'].includes(it.id) }
  /** Out of the world and into the bin. */
  put(it) {
    const h = this.w.hands; this.n = Math.min(FULL, this.n + 1)
    if (it.id === 'cup') { h.shed(it); this.w.hooks.served?.(null) } else if (it.crop || it.made) { h.lose(it) } else { h.shelve(it, edible(it.id) ? 'eaten' : 'bin'); if (!edible(it.id)) this.ids.push(it.id) }
    this.look(); this.w.hooks.sound?.('rubbish'); this.w.hooks.did?.('bin'); this.w.keep(); this.w.emit()
  }
  /** Where it is open, for whoever is taking aim. */
  mouth(it, room) { return room === 'kitchen' && this.#takes(it) ? { x: BIN.x, y: BIN.h + 0.03, z: BIN.z, r: BIN.r } : null }
  /** Thrown, and it goes in. The lid is up for as long as you hold something nearby. */
  caught(it, room, p) {
    if (room !== 'kitchen' || !this.#takes(it) || !(this.w.parts.bin?.k > 0.4) || Math.hypot(p.x - BIN.x, p.z - BIN.z) > BIN.r + 0.05 || p.y > BIN.h + 0.12) return false
    this.put(it); setTimeout(() => this.near(), 350); return true
  }
  /** It opens as you come up to it with something to throw away. */
  near() {
    const w = this.w; if (w.place !== 'kitchen' || this.busy) return
    const [x, z] = toLocal('kitchen', w.me.x, w.me.z), it = w.hands.held?.it, want = Boolean(it && this.#takes(it) && Math.hypot(x - BIN.x, z - BIN.z) < 2.2) || [...w.hands.items.values()].some((i) => i.fly)
    if (want !== Boolean(w.on_.bin)) w.toggle('bin', want)
  }
  things() {
    const w = this.w; if (w.place !== 'kitchen' || w.hands.busy || this.busy) return []
    const it = w.hands.held?.it, t = (this.t ??= { id: 'bin', room: 'kitchen', stand: [BIN.x, D - 0.85], look: 'bin', target: worldBox('kitchen', [BIN.x - 0.15, 0, BIN.z - 0.15], [BIN.x + 0.15, 0.55, BIN.z + 0.15]) })
    if (it) return this.#takes(it) ? [Object.assign(t, { label: `Throw the ${it.name} away`, do: () => this.#drop(), bin: true })] : []
    return [Object.assign(t, { label: this.n ? 'Empty the bin' : 'The bin is empty', do: () => (this.n ? this.empty() : w.hooks.say?.('Nothing in it yet. Bring something over, or throw it in')) })]
  }
  async #drop() { const w = this.w, h = w.hands, { it } = h.held; await h.over_(it, 'kitchen', [[BIN.x, 0.66, BIN.z - 0.02], [BIN.x, 0.4, BIN.z]]); this.put(it) }
  async empty() {
    const w = this.w, back = this.ids; this.busy = true; await w.toggle('bin', true); w.hooks.sound?.('paper')
    const n = this.n; await w.animate(1, (k) => { w.parts.bin.fill(Math.min(1, n / FULL) * (1 - k) + 0.4 * k * (k < 0.98)); w.wake() }, 'bin'); this.n = 0; this.ids = []; this.look()
    for (const id of back) w.hands.unshelve(id)
    await w.toggle('bin', false); this.busy = false; w.keep(); w.emit()
    if (back.length) w.hooks.say?.(back.length > 1 ? 'Some of that was too good to throw away. It’s back in its place' : `The ${w.hands.items.get(back[0])?.name ?? 'thing'} was too good to throw away. It’s back in its place`)
  }
  save() { return { n: this.n, ids: this.ids } }
  restore(s) { this.n = Math.min(FULL, Math.max(0, Number(s?.n) || 0)); this.ids = (Array.isArray(s?.ids) ? s.ids : []).filter((x) => typeof x === 'string').slice(0, 60); this.settle(); this.look() }
  settle() { for (const id of this.ids) { const it = this.w.hands.items.get(id); if (it && !it.gone) this.w.hands.shelve(it, 'bin') } this.look() }
}
