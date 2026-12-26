// The loose part of what you wear: a shirt left hanging out, and whatever is worn open over it. Both hang from the trunk and swing
// as you go: they lag behind when you set off, keep on when you stop, fan out when you turn, and the leg going forward pushes them.
// Trunk space: -z is down from the collar, +y is forward, x is across.
import * as THREE from 'three'
import { wx } from './weather'
import { time } from './fx'

const PI = Math.PI, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), smooth = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k) }
/** A tube of cloth with two faces. from, to: how far below the collar it starts and ends. gap: how wide it stands open in front, in radians. */
export class Drape {
  constructor(mat, c, { from, to, r0, r1, gap = 0, thick = 0.004, folds = 7, trim }) {
    const N = 40, L = 18, n = (N + 1) * 2; Object.assign(this, { N, L, from, to, r0, r1, gap, thick, folds })
    const g = new THREE.BufferGeometry(), ix = [], uv = [], col = [], C = new THREE.Color(c), T = new THREE.Color(trim ?? c)
    for (let j = 0; j <= L; j++) for (let i = 0; i < n; i++) {
      const k = i <= N ? i : n - 1 - i, edge = trim && (j > L - 2 || (gap && (k < 2 || k > N - 2))), q = edge ? T : C; uv.push((k / N) * 1.6, (j / L) * (to - from) * 4); col.push(q.r, q.g, q.b)
      if (j < L) { const a = j * n + i, b = j * n + ((i + 1) % n); ix.push(a, a + n, b, b, a + n, b + n) }
    }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((L + 1) * n * 3), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(ix)
    this.g = new THREE.Mesh(g, mat); this.g.frustumCulled = false; this.lay(new THREE.Vector4(), 0, 0, 0)
  }
  /** s: how far the hem has swung (across, forward) and flared. go: how fast you walk, 0 to 1. ph: where in the stride. */
  lay(s, go, ph, sit) {
    const { N, L, gap, thick } = this, p = this.g.geometry.attributes.position, n = (N + 1) * 2, to = sit ? Math.min(this.to, 0.5) : this.to, t = time.value, wind = s.w
    for (let j = 0; j <= L; j++) {
      const v = j / L, d = this.from + (to - this.from) * v, loose = smooth(0.34, 0.8, d), R0 = this.r0 + (this.r1 - this.r0) * v + loose * s.z * 0.12
      for (let i = 0; i < n; i++) {
        const inner = i > N, k = inner ? n - 1 - i : i, a = PI / 2 + gap / 2 + (k / N) * (PI * 2 - gap), x = Math.cos(a), y = Math.sin(a)
        const fold = Math.sin(a * this.folds + Math.sin(a * 2) * 1.4 + d * 3) * (0.004 + 0.016 * loose * (0.5 + 0.5 * v)), rip = Math.sin(a * 3 - t * 5.5 + d * 11) * (0.012 * go + 0.02 * wind) * loose, R = R0 + fold + rip - (inner ? thick * (v > 0.99 ? 0.4 : 1) : 0)
        const leg = Math.max(0, y) * Math.max(0, Math.sin(ph + (x > 0 ? 0 : PI))) * go * loose * 0.085 * Math.min(1, Math.abs(x) * 2.4)
        p.setXYZ(j * n + i, x * R + s.x * loose * (0.7 + 0.3 * v), y * R * (0.64 + (gap ? 0.3 * loose : 0)) + leg + s.y * loose * (0.7 + 0.3 * v), -d + (Math.abs(s.y) + Math.abs(s.x)) * loose * v * 0.16)
      }
    }
    p.needsUpdate = true; this.g.geometry.computeVertexNormals()
  }
}
/** What moves them: two damped springs, pushed by your speed, your turning and the wind. */
export class Swing {
  constructor() { this.s = new THREE.Vector4(); this.v = [0, 0]; this.yaw = null; this.vel = 0 }
  step(dt, { vel, yaw, ph, out }) {
    let turn = this.yaw === null ? 0 : yaw - this.yaw; turn = Math.atan2(Math.sin(turn), Math.cos(turn)); this.yaw = yaw; dt = Math.min(dt, 0.04); if (!dt) return this.s
    const go = clamp(vel / 1.2, 0, 1.6), rate = clamp(turn / dt, -4, 4), push = clamp((vel - this.vel) / dt, -9, 9), w = out ? wx.uWind.value : null, blow = w ? w.z * (0.6 + 0.4 * Math.sin(time.value * 1.9)) : 0; this.vel = vel
    const wantX = -rate * 0.022 + Math.sin(ph) * 0.022 * go + (w ? (-Math.cos(yaw) * w.x + Math.sin(yaw) * w.y) * blow * 0.05 : 0), wantY = -go * 0.035 - push * 0.006 + (w ? (Math.sin(yaw) * w.x + Math.cos(yaw) * w.y) * blow * 0.05 : 0)
    ;['x', 'y'].forEach((k, i) => { const want = i ? wantY : wantX; this.v[i] += ((want - this.s[k]) * 85 - this.v[i] * 7.5) * dt; this.s[k] = clamp(this.s[k] + this.v[i] * dt, -0.12, 0.12) })
    this.s.z = clamp(Math.abs(rate) * 0.16 + go * 0.12); this.s.w = blow; return this.s
  }
  get still() { return Math.abs(this.v[0]) + Math.abs(this.v[1]) < 0.004 }
}
