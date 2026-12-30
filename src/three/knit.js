import { OUT } from './plan'
// Knitting in the window: one press, one stitch. The work hangs from two needles in your lap; at the end of a row it is turned round.
// What you finish is a thing in the house, to carry about and put where you like.
import { LOFT } from './plan'
import { stood, SETS } from './sets'
import * as THREE from 'three'
import { cyl, tube, folded, merge, box, V, ease } from './geo'
import { kit } from './fittings'

const PI = Math.PI, W = 0.0118, H = 0.0092, SHOW = 26, WIDE = 24
export const YARN = { Sage: '#75846f', Rose: '#b98f80', Cream: '#d9ccb2', Rust: '#a3603a', Navy: '#3f4c66', Grey: '#8b8a84', Plum: '#6b4a5e', Ochre: '#b98f45' }
/** what: stitches across, rows when it is as long as it should be, how it lies once folded. */
export const MAKES = { cloth: { name: 'Dishcloth', n: 14, rows: 16, size: [0.16, 0.16, 0.02] }, scarf: { name: 'Scarf', n: 16, rows: 34, size: [0.19, 0.24, 0.065] }, blanket: { name: 'Blanket', n: 24, rows: 60, size: [0.3, 0.36, 0.11] } }
/** Is this stitch a purl, seen from the front? */
export const KINDS = { plain: ['Plain', () => false], rib: ['Rib', (r, c) => c % 4 > 1], moss: ['Moss', (r, c) => (r + c) % 2 === 1], garter: ['Garter', (r) => r % 2 === 1] }
const LEAST = 8, MOST = 8 // rows before you can cast off; finished things kept

/** Only what could really have been knitted here comes back from storage. */
export const sound = (k) => (k && MAKES[k.what] && KINDS[k.kind] && Array.isArray(k.rows) && k.rows.length <= 200 && k.rows.every((c) => YARN[c]) && YARN[k.yarn] ? { what: k.what, kind: k.kind, yarn: k.yarn, rows: k.rows, at: Math.min(MAKES[k.what].n - 1, Math.max(0, Math.floor(k.at) || 0)) } : null)

/** Where the work is held: where you sit, and which way you face. */
export const LAP = { knit: [[3.75, 0.98, OUT + 0.98], PI, 'on the bench', [3.95, 0.51, OUT + 0.3]], 'knit-bed': [[0.68, LOFT.top + 0.86, 0.74], -PI / 2, 'on the bed', [1.1, LOFT.top + 0.62, 0.95]], 'knit-sofa': [[5.71, 0.86, 3.42], -PI / 2, 'beside you on the sofa', [5.05, 0.5, 3.05]] }
const ON = { 'knit-bed': 'bunk', 'knit-sofa': 'sofa' }
/** The same, wherever that piece of furniture now stands. */
const lapAt = (lap) => { const [p, yaw, said, down] = LAP[lap], id = ON[lap]; return id ? [stood(id, p), yaw + (SETS[id].now.k * PI) / 2, said, stood(id, down)] : [p, yaw, said, down] }
export class Knitting {
  constructor(world) { this.lap = 'knit'; this.w = world; this.now = null; this.made = []; this.busy = false }
  get can() { return Boolean(this.now && this.now.rows.length >= LEAST) }
  build(room, o) { if (room === 'living') { this.o = o; this.made.forEach((m) => this.#item(m)) } }
  save() { return { now: this.now, made: this.made } }
  restore(s) {
    this.now = sound(s?.now); this.made = (Array.isArray(s?.made) ? s.made : []).map((m) => { const k = sound(m); return k && /^knit-\d+$/.test(m.id) ? { ...k, id: m.id } : null }).filter(Boolean).slice(0, MOST)
    if (this.o) { this.made.forEach((m) => this.#item(m)); this.w.hands.settle() }
  }

  /* -------------------------------------------------- on the needles */
  start(what, kind, yarn) { this.now = { what, kind, yarn, rows: [], at: 0 }; this.w.keep(); this.show() }
  show() {
    this.hide(); if (!this.o || !this.now) return
    const n = MAKES[this.now.what].n, M = this.o.M, g = (this.g = new THREE.Group()), work = (this.work = new THREE.Group()), count = WIDE * (SHOW + 1)
    const leg = (s) => tube([[s * 0.0004, -0.0052, 0.0006], [s * 0.0026, -0.0012, 0.0022], [s * 0.0047, 0.0034, 0.0014], [s * 0.0046, 0.0068, -0.0008]], 0.0024, { seg: 7, rs: 6 }), bump = tube([[-0.0062, -0.0012, 0], [-0.003, 0.0014, 0.0032], [0.003, 0.0014, 0.0032], [0.0062, -0.0012, 0]], 0.0027, { seg: 8, rs: 6 })
    const wool = (this.wool = new THREE.MeshStandardMaterial({ color: '#fff', roughness: 0.95 })), inst = (geo, k) => { const m = new THREE.InstancedMesh(geo, wool, k); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(k * 3).fill(1), 3); m.frustumCulled = false; m.receiveShadow = true; work.add(m); return m }
    this.knits = inst(merge([leg(-1), leg(1)]), count); this.purls = inst(bump, count); this.loops = inst(new THREE.TorusGeometry(0.0052, 0.0018, 7, 18).rotateY(PI / 2), WIDE)
    const needle = () => kit(M, (K) => { K.add(cyl(0.0031, 0.0031, 0.31, 12), 'wood', '#c39b66', { p: [0.155, 0, 0], r: [0, 0, PI / 2] }); K.add(cyl(0.0001, 0.0031, 0.012, 12), 'wood', '#c39b66', { p: [-0.006, 0, 0], r: [0, 0, PI / 2] }); K.add(new THREE.SphereGeometry(0.0075, 16, 12), 'wood', '#8f6c43', { p: [0.313, 0, 0] }) })
    this.right = needle(); this.left = needle(); this.left.scale.x = -1
    this.left.traverse((m) => { if (m.isMesh) { m.material = m.material.clone(); m.material.side = THREE.DoubleSide } })
    this.tail = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ roughness: 0.95 })); this.tail.frustumCulled = false
    this.ball = kit(M, (K) => { K.add(new THREE.SphereGeometry(0.026, 20, 14), 'knit', '#fff'); for (let i = 0; i < 16; i++) K.add(new THREE.TorusGeometry(0.0268, 0.0017, 5, 30), 'knit', '#fff', { r: [i * 1.9, i * 2.7, i] }) }); this.ball.traverse((m) => { if (m.isMesh) { m.material = m.material.clone(); this.skin = m.material } })
    work.add(this.left, this.right); g.add(work, this.tail, this.ball); g.position.set(...lapAt(this.lap)[0]); g.rotation.set(0.16, lapAt(this.lap)[1], 0, 'YXZ'); this.ball.position.set(0.17, -0.12, 0.03); g.userData.air = true; this.o.root.add(g); this.n = n; this.turn = 0; this.#draw(0)
  }
  hide() { if (!this.g) return; this.g.removeFromParent(); this.g.traverse((m) => { if (m.isMesh) m.geometry.dispose() }); this.g = null }
  /** k: how far through the stitch being made now. */
  #draw(k) {
    const { now, n } = this; if (!this.g || !now) return
    const m = (this.m ??= new THREE.Matrix4()), c = (this.c ??= new THREE.Color()), R = now.rows.length, purl = KINDS[now.kind][1], part = (now.at + ease(k)) / n, odd = R % 2, X = (j) => ((odd ? n - 1 - j : j) - (n - 1) / 2) * -W // rows run one way, then the other
    let a = 0, b = 0
    const put = (r, j, y, col, s = 1) => { const p = purl(r, j), g = p ? this.purls : this.knits, i = p ? b++ : a++; m.makeScale(s, s, s).setPosition(((n - 1) / 2 - j) * W, y, p ? 0.0008 : 0); g.setMatrixAt(i, m); g.setColorAt(i, c.set(YARN[col]).multiplyScalar(0.92 + 0.13 * (((r * 7 + j * 13) % 5) / 5))) }
    for (let d = 0; d < Math.min(SHOW, R); d++) { const r = R - 1 - d; for (let j = 0; j < n; j++) put(r, j, -(d + 0.5 + part) * H - 0.006, now.rows[r]) }
    for (let q = 0; q <= now.at; q++) { const s = q < now.at ? 1 : ease(k); if (s > 0.02) put(R, odd ? n - 1 - q : q, -(0.5 * s) * H - 0.006 - (part - Math.min(1, part)) * H, now.yarn, s) }
    this.knits.count = a; this.purls.count = b
    for (let q = 0; q < n; q++) { const j = odd ? n - 1 - q : q, done = q < now.at || (q === now.at && k > 0.6), lift = q === now.at ? Math.sin(k * PI) * 0.004 : 0; this.loops.setMatrixAt(q, m.makeScale(1, 1.1, 1).setPosition(((n - 1) / 2 - j) * W, lift, done ? 0.0016 : -0.0016)); this.loops.setColorAt(q, c.set(YARN[done || !R ? now.yarn : now.rows[R - 1]])) }
    this.loops.count = n; for (const g of [this.knits, this.purls, this.loops]) { g.instanceMatrix.needsUpdate = true; g.instanceColor.needsUpdate = true }
    // the tips meet where the next stitch is: the right one goes in, takes the yarn round, and draws it off
    const x = X(now.at + k) * (odd ? 1 : 1), side = odd ? -1 : 1, dip = Math.sin(k * PI)
    this.right.scale.x = side; this.left.scale.x = -side
    this.right.position.set(x + side * 0.004, 0.001 - dip * 0.004, 0.0035 + dip * 0.004); this.right.rotation.set(0, -side * (0.05 + dip * 0.16), side * (0.05 + dip * 0.2)); this.left.position.set(x - side * 0.004, 0.0005, -0.0035); this.left.rotation.set(0, side * 0.04, -side * (0.03 + dip * 0.05))
    const wrap = k * PI * 2, end = V(x + Math.sin(wrap) * 0.007, Math.cos(wrap) * 0.006 * dip, 0.006 + dip * 0.004), from = this.ball.position.clone().add(V(0, 0.026, 0)); if (this.turn) end.applyEuler(this.work.rotation)
    this.tail.geometry.dispose(); this.tail.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([end, end.clone().lerp(from, 0.35).add(V(0.02, -0.03, 0.015)), end.clone().lerp(from, 0.75).add(V(0.012, -0.012, 0.01)), from]), 26, 0.0021, 6); this.tail.material.color.set(YARN[now.yarn]); this.skin.color.set(YARN[now.yarn]); this.ball.rotation.x = -(R + part) * 1.2
    this.w.wake()
  }
  /** One stitch. Says 'row' when that was the last of its row, or null if it is still busy with the one before. */
  async stitch(quick) {
    const { now, w } = this; if (this.busy || !now || !this.g) return null
    this.busy = true
    try {
      w.hooks.sound?.('knit'); await w.animate((quick ? 0.17 : 0.3) * (0.85 + Math.random() * 0.3), (k) => this.now === now && k < 1 && this.#draw(k), 'knit')
      if (this.now !== now) return null
      if (++now.at < this.n) { this.#draw(0); return 'stitch' }
      // the end of the row: the work is turned, so the full needle is on the other side again
      now.at = 0; now.rows.push(now.yarn); const odd = now.rows.length % 2; w.hooks.sound?.('cloth', { gain: 0.5 })
      await w.animate(quick ? 0.4 : 0.7, (k) => { if (!this.g) return; this.turn = k < 1; this.work.rotation.y = Math.sin(k * PI) * (odd ? 0.9 : -0.9); this.work.position.z = Math.sin(k * PI) * 0.02; this.#draw(0) }, 'knit-turn'); this.turn = 0
      w.keep(); return 'row'
    } finally { this.busy = false }
  }
  yarn(c) { if (this.now && YARN[c]) { this.now.yarn = c; this.#draw(0); this.w.keep() } }
  /** Off the needle and back into yarn: the row you are on, or, if you have not begun it, the one before. */
  unpick() { const { now } = this; if (!now || this.busy || (!now.at && !now.rows.length)) return; if (now.at) now.at = 0; else now.rows.pop(); this.w.hooks.sound?.('cloth'); this.#draw(0); this.w.keep() }
  drop() { this.now = null; this.hide(); this.w.keep() }
  /** Finished: folded, and put down beside you. */
  off() {
    if (!this.can || this.busy) return null
    const { w, now } = this; let n = 0; while (this.made.some((m) => m.id === `knit-${n}`)) n++
    if (this.made.length >= MOST) { w.hooks.say?.(`There are ${MOST} knitted things in the house already. Give one away first`); return null }
    const m = { ...now, id: `knit-${n}`, at: 0 }; this.made.push(m); this.now = null; this.hide(); delete w.hands.saved[m.id]; const it = this.#item(m, true); w.hooks.did?.('knitted', m.what); w.keep(); w.emit(); return it
  }
  give(id) { const it = this.w.hands.items.get(id); this.made = this.made.filter((m) => m.id !== id); if (it) this.w.hands.shed(it); this.w.keep() }
  #item(m, fresh) {
    const w = this.w; if (w.hands.items.has(m.id)) return null
    const [a, d, h] = MAKES[m.what].size, k = Math.min(1.25, Math.max(0.5, m.rows.length / MAKES[m.what].rows)), tall = h * k, L = m.what === 'cloth' ? 2 : m.what === 'scarf' ? 4 : 5
    const g = kit(this.o.M, (K) => { for (let i = 0; i < L; i++) K.at({ p: [0, (tall / L) * i, 0] }, () => { // stripes show in the order they were knitted
      const c = m.rows.slice(Math.floor((i / L) * m.rows.length), Math.floor(((i + 1) / L) * m.rows.length)), S = []; for (const q of c) if (S.at(-1)?.[0] === q) S.at(-1)[1]++; else S.push([q, 1])
      const top = S.slice(0, 5), sum = top.reduce((s, q) => s + q[1], 0); let z = -d / 2
      for (const [q, l] of top) { const e = (l / sum) * d; K.add(e > 0.02 ? folded(a - i * 0.004, e + 0.002, tall / L, i + 3, 1) : box(a - i * 0.004, (tall / L) * 0.96, e + 0.002, { r: 0.002 }).translate(0, tall / L / 2, 0), 'knit', YARN[q], { p: [0, 0, z + e / 2] }); z += e }
    }) })
    g.position.set(3.95, 0.51, 0.3); this.o.root.add(g)
    const it = w.hands.add(g, 'living', { id: m.id, name: MAKES[m.what].name.toLowerCase(), soft: true, up: 'cloth', down: 'cloth', knit: true })
    if (fresh) { const p = lapAt(this.lap)[3], at = w.hands.clear('living', p, it) ?? w.hands.clear('living', LAP.knit[3], it) ?? [3.95, 0.51 + this.made.length * 0.02, OUT + 0.3]; g.position.set(...at); it.away = true; w.hands.moved(it); w.dirty.add('living') }
    return it
  }
}
