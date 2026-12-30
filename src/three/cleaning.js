// The tall cupboard in the hall with the cleaning things in it, and the bin under the kitchen sink.
import * as THREE from 'three'
import { rng, box, cyl, lathe, tube, folded } from './geo'
import { kit, part, hinged, carcass, bottle } from './fittings'
import { broom } from './props'
import { worldBox } from './plan'
import { edible } from './eat'
import { holds } from './dishes'

const PI = Math.PI, C = '@cabinet', BACK = 0.02, MID = 1.25, WIDE = 0.88, DEEP = 0.4, TALL = 1.92 // square against the end wall, facing you as you come in
/** The bin rides on a runner behind the left door under the sink: z when that is shut, `out` when it is open. */
const BIN = { x: 2.44, z: 0.36, out: 0.72, r: 0.13, h: 0.45, y: 0.115 }
const FULL = 14

export function cleaningCupboard(K) {
  K.at({ p: [MID, 0, BACK] }, () => {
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
  const at = (x, y, z) => [MID + x, y, BACK + z], floor = 0.088, put = (g, p, ry, loose) => { g.position.set(...p); g.rotation.y = ry - PI; g.userData.loose = loose; return g }
  return [
    put(broom(M), at(-0.28, floor, 0.17), 0, { id: 'broom', name: 'broom', tool: 'broom', level: true, thin: 0.13 }), put(mop(M), at(0, floor, 0.17), 0, { id: 'mop', name: 'mop', tool: 'mop', level: true, thin: 0.13 }),
    put(bucket(M), at(0.27, floor, 0.2), 0.4, { id: 'bucket', name: 'bucket', level: true, pail: true }),
    put(kit(M, (K) => K.add(folded(0.17, 0.15, 0.022, 9), 'linen', '#d8b45c', { p: [0, 0.011, 0] })), at(0.055, 1.638, 0.26), 0.2, { id: 'cloth', name: 'cloth', tool: 'cloth', soft: true, level: true, up: 'cloth', down: 'cloth' }),
    ...[0, 1].map((i) => put(kit(M, (K) => { K.add(cyl(0.055, 0.055, 0.1, 28).translate(0, 0.05, 0), 'linen', '#e9e2d4'); K.add(cyl(0.02, 0.02, 0.102, 16).translate(0, 0.05, 0), 'cork', '#a08b6c') }), at(-0.2 + i * 0.12, 1.638, 0.14), 0, { id: `roll-${i + 1}`, name: 'kitchen roll', soft: true })),
    put(kit(M, (K) => K.add(box(0.13, 0.18, 0.07, { r: 0.006 }), 'enamel', '#5f8291', { p: [0, 0.09, 0] })), at(0.27, 1.638, 0.2), 0, { id: 'soapbox', name: 'box of washing powder', level: true }),
    put(spray(M), at(-0.34, 1.638, 0.26), PI, { id: 'spray', name: 'spray bottle', tool: 'spray', level: true }),
  ]
}
export function cleaningParts(M) {
  const g = new THREE.Group(); g.position.set(MID, 0.072, BACK)
  const h = hinged(M, [WIDE / 2, 0, DEEP + 0.002], -1, WIDE, 1.75, (K) => { K.add(box(WIDE - 0.006, TALL - 0.01, 0.02, { r: 0.006 }), 'painted', C, { p: [WIDE / 2, (TALL - 0.004) / 2, 0.01] }) // one smooth slab: the thin lines round a sunk panel crawled as it swung
    K.add(lathe([[0, 0], [0.007, 0], [0.006, 0.01], [0.013, 0.019], [0, 0.026]], { seg: 16 }), 'brass', '#96764a', { p: [0.05, 0.98, 0.02], r: [PI / 2, 0, 0] }) })
  g.add(h.g)
  return { cleaning: { ...h, g, sec: 0.9 } }
}
/** The bin: a tall caddy with a bag folded over its rim, on a runner that brings it out to you with the door. */
export function binPart(M) {
  const bin = new THREE.Group(), rubbish = new THREE.Group(); bin.position.set(BIN.x, BIN.y, BIN.z); rubbish.userData.air = true
  bin.add(kit(M, (K) => {
    K.add(lathe([[0, 0.012], [0.108, 0.012], [0.112, 0.02], [0.128, 0.41], [0.13, 0.416], [0.122, 0.41], [0.106, 0.03], [0, 0.03]], { seg: 48 }), 'enamel', '#a9b3a0')
    K.add(lathe([[0.108, 0.1], [0.12, 0.412], [0.132, 0.42], [0.134, 0.37], [0.1305, 0.368]], { seg: 40, wobble: 0.02 }), 'paper', '#4a4d4a')
    K.add(box(0.2, 0.012, 0.24, { r: 0.003 }), 'iron', '#8d8a84', { p: [0, 0.006, 0] })
  }), rubbish)
  rubbish.add(kit(M, (K) => { const r = rng(4); for (let i = 0; i < 9; i++) K.add(new THREE.IcosahedronGeometry(r(0.024, 0.044), 1), 'paper', ['#d9cdb4', '#b98a5a', '#8aa06a', '#e4dccb'][i % 4], { p: [r(-0.06, 0.06), r(-0.02, 0.02), r(-0.06, 0.06)], r: [r(3), r(3), 0], s: [1, 0.7, 1] }) }))
  return { ...part(bin, (k) => (bin.position.z = BIN.z + (BIN.out - BIN.z) * k), { sec: 0.5, on: 'drawer', off: 'drawer-shut' }), fill: (k) => { rubbish.visible = k > 0; rubbish.position.y = 0.08 + 0.29 * k } }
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
  get out() { return this.w.parts.bin?.k > 0.6 }
  /** Where it is open, for whoever is taking aim. */
  mouth(it, room) { return room === 'kitchen' && this.out && this.#takes(it) ? { x: BIN.x, y: BIN.y + BIN.h, z: BIN.out, r: BIN.r } : null }
  /** Thrown, and it goes in. */
  caught(it, room, p) {
    if (room !== 'kitchen' || !this.out || !this.#takes(it) || Math.hypot(p.x - BIN.x, p.z - BIN.out) > BIN.r + 0.05 || p.y > BIN.y + BIN.h + 0.12) return false
    this.put(it); return true
  }
  /** It comes out with the doors under the sink, and goes back before they shut on it. */
  near() { const w = this.w, want = Boolean(w.on_['cup-sink']) && w.parts['cup-sink']?.k > 0.5; if (w.parts.bin && want !== Boolean(w.on_.bin)) w.toggle('bin', want) }
  things() {
    const w = this.w; if (w.place !== 'kitchen' || w.hands.busy || this.busy) return []
    const it = w.hands.held?.it, z = this.out ? BIN.out : 0.6, t = (this.t ??= { id: 'bin', room: 'kitchen', stand: [BIN.x, 1.4], look: 'bin' })
    t.target = this.out ? worldBox('kitchen', [BIN.x - 0.14, BIN.y, z - 0.14], [BIN.x + 0.14, BIN.y + BIN.h, z + 0.14]) : worldBox('kitchen', [2.2, 0.1, z], [2.68, 0.66, z + 0.03])
    if (it) return this.#takes(it) ? [Object.assign(t, { label: `Throw the ${it.name} away`, do: () => this.#drop(), bin: true })] : []
    return this.out ? [Object.assign(t, { label: this.n ? 'Empty the bin' : 'The bin is empty', bin: false, do: () => (this.n ? this.empty() : w.hooks.say?.('Nothing in it yet. Bring something over, or throw it in')) })] : []
  }
  /** Open the doors, out comes the bin, in it goes, and all of it shuts again if it was shut before. */
  async #drop() {
    const w = this.w, h = w.hands, was = Boolean(w.on_['cup-sink']); if (this.busy) return; this.busy = true
    try {
      if (!this.out) { w.toggle('cup-sink', true); await w.wait(0.55); await w.toggle('bin', true) }
      if (h.held) { const { it } = h.held; await h.over_(it, 'kitchen', [[BIN.x, 0.8, BIN.out + 0.05], [BIN.x, 0.4, BIN.out]]); this.put(it) }
      if (!was) { await w.wait(0.3); w.toggle('bin', false); await w.wait(0.3); w.toggle('cup-sink', false) }
    } finally { this.busy = false; w.emit() }
  }
  async empty() {
    const w = this.w, back = this.ids; this.busy = true; w.hooks.sound?.('paper')
    const n = this.n; await w.animate(1, (k) => { w.parts.bin.fill(Math.min(1, n / FULL) * (1 - k) + 0.4 * k * (k < 0.98)); w.wake() }, 'bin'); this.n = 0; this.ids = []; this.look()
    for (const id of back) w.hands.unshelve(id)
    this.busy = false; w.keep(); w.emit()
    if (back.length) w.hooks.say?.(back.length > 1 ? 'Some of that was too good to throw away. It’s back in its place' : `The ${w.hands.items.get(back[0])?.name ?? 'thing'} was too good to throw away. It’s back in its place`)
  }
  save() { return { n: this.n, ids: this.ids } }
  restore(s) { this.n = Math.min(FULL, Math.max(0, Number(s?.n) || 0)); this.ids = (Array.isArray(s?.ids) ? s.ids : []).filter((x) => typeof x === 'string').slice(0, 60); this.settle(); this.look() }
  settle() { for (const id of this.ids) { const it = this.w.hands.items.get(id); if (it && !it.gone) this.w.hands.shelve(it, 'bin') } this.look() }
}
