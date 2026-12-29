// The loose part of what you wear: a shirt left hanging out, and whatever is worn open over it. Both hang from the trunk and swing
// as you go: they lag behind when you set off, keep on when you stop, fan out when you turn, and the leg going forward pushes them.
// Trunk space: -z is down from the collar, +y is forward, x is across.
import * as THREE from 'three'
import { wx } from './weather'
import { time } from './fx'
import { feel } from './rig'

const PI = Math.PI, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), smooth = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k) }
/** The trunk itself, from the collar down: how far below it, half as wide, half as deep. Every layer you wear is this, a little further out. */
const FORM = [[-0.05, 0.058, 0.058], [-0.032, 0.074, 0.066], [-0.012, 0.112, 0.077], [0.012, 0.15, 0.088], [0.04, 0.172, 0.098], [0.08, 0.178, 0.108], [0.18, 0.17, 0.117], [0.3, 0.158, 0.11], [0.4, 0.156, 0.106], [0.5, 0.166, 0.112], [0.66, 0.178, 0.12], [0.95, 0.19, 0.13]]
export const form = (d) => { let i = 1; while (i < FORM.length - 1 && d > FORM[i][0]) i++; const [a, b] = [FORM[i - 1], FORM[i]], k = clamp((d - a[0]) / (b[0] - a[0])); return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k] }
/** Where your waist turns, and how much of that turn each height below the collar takes. */
export const PIVOT = new THREE.Vector3(0, 0, -0.28), bendAt = (d) => smooth(0.1, 0.5, d)
const A = new THREE.Vector3(), B = new THREE.Vector3(), D = new THREE.Vector3()
/** The part of a top that lies close, collar to waist. */
export function torso() {
  const n = 44, D = [-0.036, -0.03, -0.02, -0.008, 0.006, 0.022, 0.04, 0.06, 0.085, 0.12, 0.17, 0.23, 0.3, 0.37, 0.44, 0.5], p = [], uv = [], ix = []
  D.forEach((d, i) => { const [w, h] = form(d); for (let j = 0; j <= n; j++) { const a = (j / n) * PI * 2, k = 1 + Math.sin(a * 5 + d * 9) * 0.008 * smooth(0.05, 0.3, d); p.push(Math.cos(a) * w * k, Math.sin(a) * h * k, -d); uv.push((j / n) * 1.6, d * 4); if (i && j < n) { const q = (i - 1) * (n + 1) + j, r = q + n + 1; ix.push(q, r, q + 1, q + 1, r, r + 1) } } })
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals(); return g
}
/** A tube of cloth with two faces. from, to: how far below the collar it starts and ends. gap: how wide it stands open in front, in radians. */
export class Drape {
  constructor(mat, c, { from, to, cloth = 'linen', off = 0, gap = 0, thick = 0.004, folds = 7, trim }) {
    const N = 40, L = from < 0 ? 24 : 18, n = (N + 1) * 2; Object.assign(this, { N, L, from, to, off, gap, thick, folds }); this.swing = new Swing(feel(cloth))
    const g = new THREE.BufferGeometry(), ix = [], uv = [], col = [], C = new THREE.Color(c), T = new THREE.Color(trim ?? c)
    for (let j = 0; j <= L; j++) for (let i = 0; i < n; i++) {
      const k = i <= N ? i : n - 1 - i, edge = trim && (j > L - 2 || (gap && (k < 2 || k > N - 2))), q = edge ? T : C; uv.push((k / N) * 1.6, (j / L) * (to - from) * 4); col.push(q.r, q.g, q.b)
      if (j < L) { const a = j * n + i, b = j * n + ((i + 1) % n); ix.push(a, a + n, b, b, a + n, b + n) }
    }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((L + 1) * n * 3), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setIndex(ix)
    this.g = new THREE.Mesh(g, mat); this.g.frustumCulled = false; this.lay(new THREE.Vector4(), 0, 0, 0)
  }
  /** s: how far the hem has swung (across, forward) and flared. go: how fast you walk, 0 to 1. ph: where in the stride. hips: how the hips are turned under the chest. thighs: [hip, knee] of each, to lie over and not go through. */
  lay(s, go, ph, sit, hips, thighs) {
    const { N, L, gap, thick } = this, p = this.g.geometry.attributes.position, n = (N + 1) * 2, to = sit ? Math.min(this.to, 0.5) : this.to, t = time.value, wind = s.w
    for (let j = 0; j <= L; j++) {
      const v = j / L, d = this.from + (to - this.from) * (this.from < 0 ? v ** 1.7 : v), loose = smooth(0.34, 0.8, d), [W, H] = form(d), out = this.off + loose * s.z * 0.12
      for (let i = 0; i < n; i++) {
        const inner = i > N, k = inner ? n - 1 - i : i, a = PI / 2 + gap / 2 + (k / N) * (PI * 2 - gap), x = Math.cos(a), y = Math.sin(a)
        const fold = Math.sin(a * this.folds + Math.sin(a * 2) * 1.4 + d * 3) * (0.004 * smooth(0, 0.2, d) + 0.016 * loose * (0.5 + 0.5 * v)), rip = Math.sin(a * 3 - t * 5.5 + d * 11) * (0.012 * go + 0.02 * wind) * loose, R = out + fold + rip - (inner ? thick * (v > 0.99 ? 0.4 : 1) : 0)
        const leg = Math.max(0, y) * Math.max(0, Math.sin(ph + (x > 0 ? 0 : PI))) * go * loose * 0.085 * Math.min(1, Math.abs(x) * 2.4)
        const q = A.set(x * (W + R) + s.x * loose * (0.7 + 0.3 * v), y * (H + R + (y < 0 ? 0.045 * smooth(0.36, 0.54, d) : 0) + (gap ? 0.045 * loose : 0)) + leg + s.y * loose * (0.7 + 0.3 * v), -d + (Math.abs(s.y) + Math.abs(s.x)) * loose * v * 0.16)
        if (hips) q.lerp(B.copy(q).sub(PIVOT).applyQuaternion(hips).add(PIVOT), bendAt(d))
        if (thighs && d > 0.42) for (const [h, k] of thighs) { B.subVectors(k, h); const t = clamp(D.subVectors(q, h).dot(B) / B.lengthSq()), r = 0.084 - t * 0.014 + this.off + (inner ? 0 : thick); D.addScaledVector(B, -t); const l = D.length(); if (l < r && l > 1e-4) q.addScaledVector(D, (r / l - 1) * smooth(-0.35, 0.35, y)) }
        p.setXYZ(j * n + i, q.x, q.y, q.z)
      }
    }
    p.needsUpdate = true; this.g.geometry.computeVertexNormals()
  }
}
/** What moves them: two damped springs, pushed by your speed, your turning and the wind. */
export class Swing {
  constructor(f) { this.f = f; this.s = new THREE.Vector4(); this.v = [0, 0]; this.yaw = null; this.vel = 0 }
  step(dt, { vel, yaw, ph, out }) {
    let turn = this.yaw === null ? 0 : yaw - this.yaw; turn = Math.atan2(Math.sin(turn), Math.cos(turn)); this.yaw = yaw; dt = Math.min(dt, 0.04); if (!dt) return this.s
    const go = clamp(vel / 1.2, 0, 1.6), rate = clamp(turn / dt, -4, 4), push = clamp((vel - this.vel) / dt, -9, 9), w = out ? wx.uWind.value : null, blow = w ? w.z * (0.6 + 0.4 * Math.sin(time.value * 1.9)) : 0; this.vel = vel
    const wantX = -rate * 0.022 + Math.sin(ph) * 0.022 * go + (w ? (-Math.cos(yaw) * w.x + Math.sin(yaw) * w.y) * blow * 0.05 : 0), wantY = -go * 0.035 - push * 0.006 + (w ? (Math.sin(yaw) * w.x + Math.cos(yaw) * w.y) * blow * 0.05 : 0)
    ;['x', 'y'].forEach((k, i) => { const want = i ? wantY : wantX; this.v[i] += ((want - this.s[k]) * this.f.stiff * 0.7 - this.v[i] * this.f.damp * 0.68) * dt; this.s[k] = clamp(this.s[k] + this.v[i] * dt, -0.12, 0.12) })
    this.s.z = clamp(Math.abs(rate) * 0.16 + go * 0.12); this.s.w = blow; return this.s
  }
  get still() { return Math.abs(this.v[0]) + Math.abs(this.v[1]) < 0.004 }
}
