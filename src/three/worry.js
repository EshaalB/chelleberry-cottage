// The worry bowl: folded notes you drop in, a box of matches on the stool, and a small fire that eats them.
// Only plain paper exists here. What was written on it is gone before a note is ever made.
import * as THREE from 'three'
import { box, cyl, rng } from './geo'
import { kit } from './fittings'
import { fire, flame, steam } from './fx'

const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), ease = (k) => k * k * (3 - 2 * k)
const PAPER = ['#efe4cd', '#e8d3b8', '#dfe0cf', '#ecd9c9'], ASH = new THREE.Color('#1b1714')
export const MOST = 12

export class Worry {
  /** zone: the hearth's own frame. at: where the bowl stands in it. */
  constructor(world, M, zone, at) {
    this.w = world; this.notes = []; this.r = rng(17)
    const g = (this.g = new THREE.Group()); g.position.set(...at); zone.add(g)
    // the matchbox stands on the rim of the stool
    this.box = kit(M, (K) => {
      K.add(box(0.05, 0.0135, 0.034, { r: 0.0012 }), 'paper', '#a5432a', { p: [0, 0.0075, 0] })
      K.add(box(0.046, 0.0102, 0.0344, { r: 0.0006 }), 'paper', '#e6d2ad', { p: [0, 0.0075, 0] })
      K.add(box(0.05, 0.0092, 0.0004, { r: 0 }), 'paper', '#3a221b', { p: [0, 0.0075, 0.0172] })
      K.add(box(0.03, 0.0004, 0.02, { r: 0 }), 'paper', '#efc65c', { p: [0, 0.0144, 0] })
      K.add(cyl(0.0058, 0.0058, 0.0003, 20), 'paper', '#a5432a', { p: [0, 0.0147, 0] })
    })
    this.box.position.set(0.052, 0, 0.121); this.box.rotation.y = 0.42; g.add(this.box)
    const m = (this.match = kit(M, (K) => {
      K.add(box(0.0024, 0.0024, 0.046, { r: 0 }), 'wood', '#dfc08c', { p: [0, 0, 0.023] })
      K.add(new THREE.SphereGeometry(0.0027, 10, 8), 'paper', '#6e2417', { p: [0, 0, 0.047], s: [1, 1, 1.35] })
    }))
    this.lit = flame(0.034, 3); this.lit.position.set(0, -0.002, 0.047); this.lit.visible = false; m.add(this.lit); m.visible = false; g.add(m)
    this.fire = fire(0.15, 0.2); this.fire.position.y = 0.02; this.fire.children.forEach((c) => { c.position.x *= 0.22; c.position.z *= 0.22 }); // all of it inside the bowl
    this.fire.visible = false; g.add(this.fire)
    this.smoke = steam(0.12, 0.42, 0); this.smoke.position.y = 0.05; this.smoke.visible = false; g.add(this.smoke)
    this.paper = PAPER.map((c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9, side: THREE.DoubleSide }))
    this.fold = [0, 1, 2].map((i) => this.#folded(i))
  }
  get count() { return this.notes.filter((n) => !n.ash).length }
  // a slip folded in half twice, springing open a little
  #folded(i) {
    const w = 0.044 + i * 0.004, d = 0.031 + (i % 2) * 0.004, p = [], ix = [], a = [0.0008, 0.0062 + i * 0.0015, 0.0024, 0.0094 + i * 0.001]
    a.forEach((h, k) => {
      const s = p.length / 3
      p.push(-w / 2, 0.0004 * k, -d / 2, w / 2, 0.0004 * k, -d / 2, w / 2 + (k % 2) * 0.001, h, d / 2, -w / 2 - (k % 2) * 0.0014, h * 1.12, d / 2)
      ix.push(s, s + 2, s + 1, s, s + 3, s + 2)
    })
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix)
    const q = g.toNonIndexed(); q.computeVertexNormals(); g.dispose(); return q
  }
  /** One more folded note, let go over the bowl. */
  async drop() {
    const w = this.w, r = this.r; if (this.count >= MOST || this.busy) return
    if (this.notes.some((n) => n.ash)) this.sweep()
    const i = this.notes.length, m = new THREE.Mesh(this.fold[i % 3], this.paper[i % 4].clone()), a = r(6.28), d = (0.35 + 0.65 * Math.sqrt(r())) * 0.05 * (i > 7 ? 0.7 : 1)
    const to = V3(Math.cos(a) * d, 0.018 + Math.floor(i / 3) * 0.009 + d * 0.25, Math.sin(a) * d), turn = [r(-0.35, 0.35), r(6.28), r(-0.35, 0.35)]
    m.castShadow = true; this.notes.push(m); this.g.add(m); w.emit()
    const from = this.g.worldToLocal(w.cam.localToWorld(V3(0.05, -0.12, -0.3)))
    w.hooks.sound?.('paper')
    await w.animate(0.75, (k) => {
      const e = k * k * (2 - k)
      m.position.lerpVectors(from, to, ease(k))
      m.position.y = from.y + (to.y - from.y) * e + Math.sin(k * Math.PI) * 0.03
      m.rotation.set(turn[0] + (1 - k) * 2.2, turn[1] + (1 - k) * 1.4, turn[2] + (1 - k) * 1.1)
      w.wake()
    }, `note${i}`)
    w.hooks.sound?.('soft'); w.refresh('living')
  }
  /** Take a match, strike it along the box, and touch it to the paper. */
  async burn() {
    const w = this.w, m = this.match, live = this.notes.filter((n) => !n.ash); if (!live.length || this.busy) return false
    this.busy = true; w.emit()
    const B = this.box, out = (x, y, z) => V3(x, y, z).applyAxisAngle(V3(0, 1, 0), B.rotation.y).add(B.position), yaw = B.rotation.y
    const go = (a, b, ra, rb, sec, up = 0) => w.animate(sec, (k) => {
      const e = ease(k)
      m.position.lerpVectors(a, b, e)
      m.position.y += Math.sin(k * Math.PI) * up
      m.rotation.set(...ra.map((v, i) => v + (rb[i] - v) * e), 'YXZ')
      w.wake()
    }, 'match')
    try {
      const inbox = out(-0.02, 0.008, 0), above = out(-0.045, 0.05, 0.04), start = out(-0.03, 0.013, 0.05), end = out(0.03, 0.013, 0.05), R0 = [0, yaw + Math.PI / 2, 0], R1 = [0.12, yaw + Math.PI, 0]
      m.visible = true; w.hooks.sound?.('pick')
      await go(inbox, above, R0, R1, 0.45); await go(above, start, R1, R1, 0.3)
      w.hooks.sound?.('match'); await go(start, end, R1, R1, 0.16)
      this.lit.visible = true; await w.animate(0.35, (k) => { this.lit.scale.setScalar(0.034 * (0.3 + 1.1 * Math.sin(Math.min(1, k * 1.1) * 2.2))); w.wake() }, 'flare')
      this.lit.scale.set(0.026, 0.034, 1)
      const tip = V3(0.035, 0.05, 0.045); await go(end, tip, R1, [0.75, Math.PI + 0.6, 0], 0.8, 0.05)
      w.sparks?.userData.burst(); w.hooks.sound?.('light-fire')
      const sec = 3.4 + live.length * 0.32, inks = live.map((n) => n.material.color.clone()), size = 0.62 + Math.min(1, live.length / 8) * 0.55
      let again = false
      this.fire.visible = this.smoke.visible = true
      await w.animate(sec, (k) => {
        const up = ease(Math.min(1, k * 4)), down = ease(Math.min(1, Math.max(0, (k - 0.72) / 0.28)))
        this.fire.scale.setScalar(Math.max(0.001, size * up * (1 - down))); w.bowlGlow = up * (1 - down * 0.45); this.smoke.userData.u.uA.value = 0.3 * Math.min(1, k * 3)
        if (k > 0.12 && this.lit.visible) { this.lit.visible = false; m.visible = false } // the match goes in with them
        if (k > 0.5 && !again) { again = true; w.sparks?.userData.burst(); w.hooks.sound?.('release') }
        live.forEach((n, i) => {
          const q = Math.min(1, Math.max(0, (k * 1.35 - 0.1 - (i / live.length) * 0.45) / 0.55))
          n.material.color.copy(inks[i]).lerp(ASH, Math.min(1, q * 1.5))
          n.scale.set(1 - q * 0.45, 1 - q * 0.7, 1 - q * 0.4)
        })
        w.wake()
      }, 'burning')
      live.forEach((n) => { n.ash = true; n.castShadow = false }); this.fire.visible = false; w.refresh('living')
      w.animate(3, (k) => { w.bowlGlow = 0.55 * (1 - k); this.smoke.userData.u.uA.value = 0.3 * (1 - k); if (k === 1) this.smoke.visible = false; w.wake() }, 'cooling')
      return true
    } finally { this.busy = false; m.visible = this.lit.visible = false; w.emit() }
  }
  /** Out with the ash, before something new goes in. */
  sweep() { for (const n of this.notes) if (n.ash) { n.removeFromParent(); n.material.dispose() } this.notes = this.notes.filter((n) => !n.ash); this.w.refresh('living') }
}
