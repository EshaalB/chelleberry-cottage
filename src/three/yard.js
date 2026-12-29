// The far end of the garden: a charpai in the shade of the mango tree, and a paved corner to use your body in.
import * as THREE from 'three'
import { AUTO, Rope, coins } from '../services/rope'
import { purse } from '../services/purse'
import { settings } from '../services/storage'
import { V, box, cyl, lathe, tube, sheet } from './geo'
import { kit } from './fittings'
import { canvasTex } from './fx'
import { point } from './plan'

const PI = Math.PI, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = (k) => k * k * (3 - 2 * k)
export const CHARPAI = { x: 3.0, z: 10.25, w: 1.95, d: 0.98, y: 0.43 }
export const GYM = { x0: -4.7, x1: -1.5, z0: 12.35, z1: 14.75, bar: [-3.65, 2.06, 14.1], bells: [[-2.22, 0.545, 14.42], [-1.94, 0.545, 14.42]], rope: [-2.92, 1.42, 14.02] }

/** A strung bed: turned and painted legs, four poles, and rope woven across them, tightened at the foot end. */
export function charpai(M) {
  const { x, z, w, d, y } = CHARPAI, W = w / 2 - 0.05, D = d / 2 - 0.05, g = kit(M, (K) => {
    for (const a of [-1, 1]) for (const b of [-1, 1]) K.at({ p: [a * W, 0, b * D] }, () => {
      K.add(lathe([[0, 0], [0.022, 0], [0.026, 0.03], [0.021, 0.07], [0.034, 0.11], [0.04, 0.16], [0.032, 0.21], [0.024, 0.235], [0.036, 0.26], [0.037, 0.31], [0.045, 0.335], [0.046, 0.47], [0.036, 0.5], [0.018, 0.515], [0, 0.52]], { seg: 24, smooth: 40 }), 'painted', '#2f86a8')
      for (const [h, r, c] of [[0.105, 0.031, '#f0b43c'], [0.222, 0.029, '#e4572e'], [0.323, 0.042, '#f0b43c']]) K.add(cyl(r, r, 0.014, 24), 'painted', c, { p: [0, h, 0] })
    })
    for (const s of [-1, 1]) { K.add(cyl(0.023, 0.023, w - 0.1, 16), 'wood', '#9c7348', { p: [0, y - 0.03, s * D], r: [0, 0, PI / 2] }); K.add(cyl(0.023, 0.023, d - 0.1, 16), 'wood', '#9c7348', { p: [s * W, y - 0.03, 0], r: [PI / 2, 0, 0] }) }
    // the rope over the poles, turn by turn, and the long loops that pull it tight
    for (const s of [-1, 1]) for (let i = 0; i < 58; i++) K.add(new THREE.TorusGeometry(0.026, 0.0052, 5, 14), 'linen', i % 9 < 2 ? '#d9643a' : '#eadcba', { p: [-0.62 + i * 0.0262, y - 0.03, s * D], r: [0, PI / 2, 0] })
    for (let i = 0; i < 26; i++) K.add(new THREE.TorusGeometry(0.026, 0.0052, 5, 14), 'linen', '#eadcba', { p: [W, y - 0.03, -0.36 + i * 0.029] })
    K.add(cyl(0.011, 0.011, d - 0.16, 10), 'linen', '#dfcfa8', { p: [-0.66, y - 0.028, 0], r: [PI / 2, 0, 0] })
    for (let i = 0; i < 19; i++) K.add(tube([V(-0.66, y - 0.022, -0.38 + i * 0.0422), V(-W - 0.02, y - 0.012, -0.38 + (i + (i % 2 ? 0.7 : -0.7)) * 0.0422 + 0.0)], 0.0052, { seg: 2, rs: 6 }), 'linen', '#eadcba')
    // a bolster at the head
    K.add(cyl(0.105, 0.105, 0.68, 32), 'linen', '#b5303a', { p: [0.74, y + 0.1, 0], r: [PI / 2, 0, 0] })
    for (const s of [-1, 1]) { K.add(new THREE.SphereGeometry(0.105, 28, 12).scale(1, 1, 0.42), 'linen', '#b5303a', { p: [0.74, y + 0.1, s * 0.34] }); K.add(new THREE.TorusGeometry(0.106, 0.007, 8, 40), 'linen', '#f0b43c', { p: [0.74, y + 0.1, s * 0.32] }); K.add(new THREE.SphereGeometry(0.02, 14, 10), 'linen', '#f0b43c', { p: [0.74, y + 0.1, s * 0.385] }) }
  })
  const map = canvasTex(1024, 640, (q) => {
    q.fillStyle = '#8a7248'; q.fillRect(0, 0, 1024, 640); const n = 16
    for (let j = 0; j < 640 / n; j++) for (let i = 0; i < 1024 / n; i++) { // over two, under two, a step along in every row, with bands of dyed rope
      const flat = ((i + j) >> 1) % 2 === 0, ring = Math.max(Math.abs(i - 32) / 1.6, Math.abs(j - 20)), band = [5, 6, 13, 14].includes(Math.floor(ring)), c = band ? (ring < 10 ? '#d9643a' : '#2f86a8') : ['#f3e8cb', '#ecdfbd'][(i * 7 + j * 3) % 2]
      q.fillStyle = c; for (let k = 0; k < 2; k++) { q.beginPath(); if (flat) q.roundRect(i * n - 1, j * n + 1 + k * 8, n + 2, 6, 3); else q.roundRect(i * n + 1 + k * 8, j * n - 1, 6, n + 2, 3); q.fill() }
    }
  })
  const bed = new THREE.Mesh(sheet(26, 16, (u, v) => V(-0.66 + u * (W + 0.67), y - 0.004 - Math.sin(u * PI) * Math.sin(v * PI) * 0.03, (v - 0.5) * 2 * D)), new THREE.MeshStandardMaterial({ map, roughness: 0.92, side: THREE.DoubleSide }))
  { const a = bed.geometry.attributes.uv; for (let i = 0; i < a.count; i++) a.setXY(i, (i % 27) / 26, Math.floor(i / 27) / 16) }
  bed.castShadow = bed.receiveShadow = true; g.add(bed); g.position.set(x, 0, z); return g
}

/** What the paved corner has that does not move: the slabs, a bar on two posts, a low rack. */
export function gym(K) {
  const { x0, x1, z0, z1, bar } = GYM, wood = '#8a7354'
  for (let j = 0; j < 3; j++) for (let i = 0; i < 4; i++) K.add(box((x1 - x0) / 4 - 0.02, 0.05, (z1 - z0) / 3 - 0.02, { r: 0.012 }), 'slab', ['#fff', '#efe8da', '#e2dccf'][(i + j * 2) % 3], { p: [x0 + (i + 0.5) * (x1 - x0) / 4, 0.006, z0 + (j + 0.5) * (z1 - z0) / 3] })
  for (const s of [-1, 1]) { K.add(box(0.09, 2.24, 0.09, { r: 0.01, grain: 'y' }), 'wood', wood, { p: [bar[0] + s * 0.68, 1.12, bar[2]] }); K.add(box(0.11, 0.03, 0.11, { r: 0.008 }), 'iron', '#4b4f50', { p: [bar[0] + s * 0.68, 2.25, bar[2]] }); K.add(tube([V(bar[0] + s * 0.68, 0.62, bar[2]), V(bar[0] + s * 0.68, 0.03, bar[2] + 0.42)], 0.03, { seg: 2, rs: 10 }), 'wood', wood) }
  K.add(cyl(0.017, 0.017, 1.36, 20), 'iron', '#5a5f61', { p: bar, r: [0, 0, PI / 2] })
  K.add(cyl(0.008, 0.008, 0.09, 10), 'brass', '#b08a50', { p: [bar[0] + 0.755, 1.44, bar[2] - 0.03], r: [PI / 2, 0, 0] })
  K.at({ p: [-2.08, 0, 14.42] }, () => {
    for (const s of [-1, 1]) K.add(box(0.05, 0.5, 0.3, { r: 0.008, grain: 'y' }), 'wood', wood, { p: [s * 0.32, 0.25, 0] })
    for (const y of [0.16, 0.47]) for (const s of [-1, 1]) K.add(box(0.66, 0.03, 0.045, { r: 0.006 }), 'wood', '#a58a63', { p: [0, y, s * 0.062] })
    for (const s of [-1, 1]) K.at({ p: [s * 0.14, 0.235, 0] }, () => bell(K, '#4f7f8a', 1.12))
  })
}
/** A dumbbell with its handle from front to back. */
function bell(K, c, k = 1) {
  K.add(cyl(0.0135, 0.0135, 0.13, 18), 'iron', '#9aa0a2', { r: [PI / 2, 0, 0] })
  for (const s of [-1, 1]) K.add(new THREE.CylinderGeometry(0.047 * k, 0.047 * k, 0.062 * k, 6).rotateX(PI / 2), 'enamel', c, { p: [0, 0, s * (0.065 + 0.031 * k)] })
}

export class Yard {
  constructor(w) { this.w = w }
  skipping() { return this.rope }
  build(o) {
    const M = o.M, put = (g) => { g.traverse((m) => (m.userData.moves = true)); o.root.add(g); return g }
    o.root.add(charpai(M))
    this.bells = GYM.bells.map((p) => { const g = put(kit(M, (K) => bell(K, '#d9643a'))); g.position.set(...p); return g })
    // the rope hangs in loops on the post, and turns round you as one long arc
    this.loops = put(kit(M, (K) => { for (let i = 0; i < 4; i++) K.add(tube(Array.from({ length: 25 }, (_, j) => { const a = j / 24 * PI * 2; return V(Math.sin(a) * (0.085 + i * 0.006), -0.27 + Math.cos(a) * (0.27 + i * 0.012), -i * 0.011) }), 0.0055, { seg: 40, rs: 7 }), 'enamel', '#e4572e'); for (const s of [-1, 1]) K.add(cyl(0.013, 0.011, 0.13, 14), 'wood', '#c99a5f', { p: [s * 0.035, -0.5, -0.045], r: [0.1, 0, s * 0.15] }) }))
    this.loops.position.set(...GYM.rope)
    this.arc = put(kit(M, (K) => K.add(tube(Array.from({ length: 29 }, (_, i) => { const a = i / 28 * PI; return V(-Math.cos(a) * 0.36, -(Math.sin(a) ** 0.7) * 0.93, 0) }), 0.0055, { seg: 90, rs: 7 }), 'enamel', '#e4572e'))); this.arc.visible = false
    this.grips = [1, -1].map(() => { const g = put(kit(M, (K) => K.add(cyl(0.013, 0.011, 0.14, 14), 'wood', '#c99a5f', { r: [0, 0, PI / 2] }))); g.visible = false; return g })
  }
  /** Walks you to where it is done, facing it. */
  #to(x, z, look) {
    const m = this.w.me, p = point('garden', [x, 0, z]), l = point('garden', look), a = [m.x, m.z, m.yaw, m.pitch], yaw = Math.atan2(l.x - p.x, l.z - p.z), d = Math.atan2(Math.sin(yaw - a[2]), Math.cos(yaw - a[2])), pitch = clamp(Math.atan2(l.y - 1.52, Math.hypot(l.x - p.x, l.z - p.z)), -0.9, 0.35)
    return this.w.animate(0.6, (k) => { const e = ease(k); m.x = a[0] + (p.x - a[0]) * e; m.z = a[1] + (p.z - a[1]) * e; m.yaw = a[2] + d * e; m.pitch = a[3] + (pitch - a[3]) * e; this.w.wake() }, 'face')
  }
  async #exercise(id, fn) {
    const w = this.w; if (this.busy || w.body.act) return; if (w.hands.full) return w.hooks.say?.('You need both hands free'); this.busy = true
    try { if (await fn()) w.hooks.did?.('exercise', id) } finally { this.busy = false; w.rise = 0; this.arc.visible = false; this.loops.visible = true; for (const g of this.grips) g.visible = false; this.bells.forEach((g, i) => { g.position.set(...GYM.bells[i]); g.quaternion.identity() }); w.dirty.add('garden'); w.wake() }
  }
  /** Hands on the bar, and up: slower toward the top. */
  pullup() {
    const w = this.w, [x, y, z] = GYM.bar; return this.#exercise('pullup', async () => {
      await this.#to(x, z - 0.38, [x, 1.95, z + 1.2]); const n = 6, on = 0.8, each = 1.75, sec = on * 2 + n * each; let k0 = -1
      return w.groom('hang', sec, (t) => { const u = (t - on) / each, i = Math.floor(u), q = u - i; w.rise = t < on || u >= n ? 0 : 0.045 + 0.5 * (q < 0.55 ? ease(q / 0.55) : 1 - ease((q - 0.55) / 0.45)); if (i !== k0 && i >= 0 && i < n) { k0 = i; w.hooks.sound?.('cloth', { gain: 0.35 }) } }, { bar: [1, -1].map((s) => point('garden', [x - s * 0.23, y, z])) })
    })
  }
  /** The rope: `auto` hops for you for half a minute. Otherwise every jump is yours, it goes on until you have tripped three times, and it counts. */
  skip(auto = false) {
    const w = this.w; return this.#exercise('skip', async () => {
      await this.#to(-3.1, 13.25, [-3.1, 1.3, 9]); this.loops.visible = false; this.arc.visible = true; for (const g of this.grips) g.visible = true
      const R = (this.rope = new Rope(auto)), best = settings.get('best-skip', 0), step = () => w.hooks.sound?.('step', { on: 'slab', gain: 0.55 }); let last = 0; this.best = best; w.emit()
      let done = false
      try {
        done = await w.groom('skip', auto ? AUTO : 900, (t) => {
          const what = R.step(Math.min(0.05, t - last)); last = t; this.turn = R.turn; w.rise = R.up * (w.calm ? 0.06 : 0.2)
          if (what === 'slip') w.hooks.sound?.('cloth', { gain: 0.5 }); else if (what === 'land' || (what === 'jump' && auto)) step()
          if (R.over) w.animate(0.01, () => {}, 'groom')
        })
      } finally { this.rope = null; w.emit() }
      if (!auto && R.n) { const c = coins(R.n, best); purse.add(c); if (R.n > best) settings.set('best-skip', R.n); w.hooks.did?.('skipped', R.n); w.hooks.say?.(`${R.n} jump${R.n > 1 ? 's' : ''} in ${Math.round(R.time)} seconds${R.n > best ? ', your best so far' : `. Your best is ${best}`}. ${c} coins`, R.n > best ? 'good' : undefined) }
      return done || R.n > 9
    })
  }
  hop() { if (this.rope?.hop()) this.w.wake() }
  /** Two dumbbells off the rack, one arm and then the other. */
  curl() {
    const w = this.w, [a, b] = GYM.bells; return this.#exercise('curl', async () => { await this.#to((a[0] + b[0]) / 2, a[2] - 0.55, [(a[0] + b[0]) / 2, 0.75, a[2]]); w.hooks.sound?.('set-down', { gain: 0.6 }); return w.groom('curl', 11.4, null, { sec: 11.4, rack: [...GYM.bells].map((p) => point('garden', p)) }) })
  }
  /** After the body has been moved: what it holds goes where its hands are. */
  step() {
    const w = this.w, A = w.body.act, root = w.rooms.garden?.root; if (!this.busy || !A || !root || !w.body.arms) return
    const at = (n, g) => { const h = w.body.arms[n]; g.position.copy(root.worldToLocal(h.localToWorld(V(0.002, -0.03, -0.078)))); g.quaternion.copy(h.quaternion) }
    if (A.kind === 'curl' && A.t > 0.75 && A.t < A.sec - 0.6) this.bells.forEach((g, i) => { at(i, g); g.rotateY(PI / 2) })
    else if (A.kind === 'curl') this.bells.forEach((g, i) => { g.position.set(...GYM.bells[i]); g.quaternion.identity() })
    if (A.kind === 'skip') {
      this.grips.forEach((g, n) => at(n, g)); const [p, q] = this.grips.map((g) => g.position); this.arc.position.copy(p).lerp(q, 0.5); const dir = V().subVectors(p, q)
      this.arc.rotation.set(0, Math.atan2(-dir.z, dir.x), 0); this.arc.rotateX(this.turn ?? 0); this.arc.scale.set(dir.length() / 0.72 + 0.06, 1, 1)
    }
  }
}
