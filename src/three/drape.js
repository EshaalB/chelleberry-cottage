// The hem of what you wear lags behind when you set off, keeps on when you stop, fans out when you turn, and takes the wind outdoors.
import * as THREE from 'three'
import { wx } from './weather'
import { time } from './fx'

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
/** How each cloth moves, all in one place. stiff: how hard it pulls back. damp: how soon it stops. */
const FEEL = {
  linen: { stiff: 130, damp: 11 },
  knit: { stiff: 80, damp: 11 },
  painted: { stiff: 170, damp: 19 },
}
/** What swings the hem of whatever you wear: two damped springs, pushed by your speed, your turning and the wind. */
export class Swing {
  constructor() { this.s = new THREE.Vector4(); this.v = [0, 0]; this.yaw = null; this.vel = 0 }
  step(dt, cloth, { vel, yaw, ph, out }) {
    let turn = this.yaw === null ? 0 : yaw - this.yaw; turn = Math.atan2(Math.sin(turn), Math.cos(turn)); this.yaw = yaw; const f = FEEL[cloth] ?? FEEL.linen; dt = Math.min(dt, 0.04); if (!dt) return this.s
    const go = clamp(vel / 1.2, 0, 1.6), rate = clamp(turn / dt, -4, 4), push = clamp((vel - this.vel) / dt, -9, 9), w = out ? wx.uWind.value : null, blow = w ? w.z * (0.6 + 0.4 * Math.sin(time.value * 1.9)) : 0; this.vel = vel
    const wantX = -rate * 0.022 + Math.sin(ph) * 0.022 * go + (w ? (-Math.cos(yaw) * w.x + Math.sin(yaw) * w.y) * blow * 0.05 : 0), wantY = -go * 0.035 - push * 0.006 + (w ? (Math.sin(yaw) * w.x + Math.cos(yaw) * w.y) * blow * 0.05 : 0)
    ;['x', 'y'].forEach((k, i) => { const want = i ? wantY : wantX; this.v[i] += ((want - this.s[k]) * f.stiff * 0.7 - this.v[i] * f.damp * 0.68) * dt; this.s[k] = clamp(this.s[k] + this.v[i] * dt, -0.12, 0.12) })
    this.s.z = clamp(Math.abs(rate) * 0.16 + go * 0.12); this.s.w = blow; return this.s
  }
  get still() { return Math.abs(this.v[0]) + Math.abs(this.v[1]) < 0.004 }
}
