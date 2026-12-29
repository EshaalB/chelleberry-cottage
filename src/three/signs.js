// Small drawings that hang in the air for a moment, as in a picture book: a heart when a pet is stroked or something tastes good, a drop when you drink, a z when somebody sleeps.
import * as THREE from 'three'

const DRAWN = {}, P = (q, d) => q.stroke(new Path2D(d)), fill = (q, c, d) => { q.fillStyle = c; q.fill(new Path2D(d)); P(q, d) }
const star = (n, R, r) => { let d = ''; for (let i = 0; i < n * 2; i++) { const a = (i / n) * Math.PI - Math.PI / 2, k = i % 2 ? r : R; d += `${i ? 'L' : 'M'}${(48 + Math.cos(a) * k).toFixed(1)} ${(48 + Math.sin(a) * k).toFixed(1)}` } return d + 'Z' }
const DRAW = {
  heart: (q) => { fill(q, '#e8837c', 'M48 80C8 52 14 16 34 17C44 17 48 27 49 33C52 22 60 15 69 19C88 26 80 58 48 80Z'); q.strokeStyle = 'rgba(255,240,228,.9)'; P(q, 'M28 38Q28 29 35 27') },
  z: (q) => { q.lineWidth = 9; q.strokeStyle = '#fff4df'; P(q, 'M28 30L66 27L30 70L69 67') },
  drop: (q) => { fill(q, '#8fc3dc', 'M48 14C58 32 72 44 72 60A24 24 0 0 1 24 60C24 44 38 32 48 14Z'); q.strokeStyle = 'rgba(255,255,255,.9)'; P(q, 'M35 60Q36 69 44 72') },
  star: (q) => fill(q, '#f3c867', star(5, 35, 16)),
  shine: (q) => { q.lineWidth = 4; fill(q, '#fff3cf', star(4, 38, 10)) },
  leaf: (q) => { fill(q, '#9cc47c', 'M22 74C14 40 38 18 76 20C80 56 58 82 22 74Z'); P(q, 'M22 74Q44 54 60 36') },
  bubble: (q) => { q.lineWidth = 4; fill(q, 'rgba(206,232,240,.75)', 'M42 30a24 24 0 1 0 .1 0Z'); fill(q, 'rgba(206,232,240,.75)', 'M74 16a10 10 0 1 0 .1 0Z'); q.strokeStyle = '#fff'; P(q, 'M28 50Q30 42 37 39') },
  steam: (q) => { q.lineWidth = 8; q.strokeStyle = '#fff4df'; P(q, 'M34 78C20 60 48 50 34 20'); P(q, 'M62 78C48 60 76 50 62 26') },
}
export const drawing = (k) => (DRAWN[k] ??= (() => {
  const c = Object.assign(document.createElement('canvas'), { width: 96, height: 96 }), q = c.getContext('2d'); q.lineJoin = q.lineCap = 'round'; q.lineWidth = 5; q.strokeStyle = '#6b3a34'; DRAW[k](q)
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t
})())
/** What you did, and the drawing for it. Whatever isn't here passes without one. */
const FOR = { ate: 'heart', eat: 'heart', swam: 'drop', pond: 'drop', water: 'drop', filled: 'drop', bath: 'bubble', face: 'bubble', washed: 'bubble', laundry: 'bubble', brush: 'shine', dry: 'shine', clean: 'shine', sweep: 'shine', hung: 'shine', plant: 'leaf', pick: 'leaf', harvest: 'leaf', breath: 'leaf', exercise: 'star', knitted: 'star', page: 'star', stones: 'star', bounce: 'star', made: 'steam', cooked: 'steam', warmed: 'steam', fireside: 'heart', swung: 'heart', rest: 'z', slept: 'z', tucked: 'z' }
export class Signs {
  constructor(w) { this.w = w; this.all = []; this.t = 0 }
  did(on) { if (FOR[on]) this.pop(FOR[on], FOR[on] === 'z' || FOR[on] === 'steam' ? 1 : 3) }
  /** n of them, a little ahead of you and below the middle of the picture, one after the other. */
  pop(kind, n = 1) {
    const w = this.w; if (w.opt.hud === 'off' || w.shot || w.doll?.out || w.blind || this.all.length > 5) return
    for (let i = 0; i < n; i++) this.all.push({ kind, k: -i * 0.22, side: (i % 2 ? 1 : -1) * (0.03 + Math.random() * 0.05), s: null }); w.wake()
  }
  step(dt) {
    const w = this.w
    // while you lie with your head down, or sit quite still, a z or a leaf goes by now and then
    if ((w.doze1 || w.seat) && !w.blind) { this.t += dt; const every = w.doze1 ? 2.4 : 14; if (this.t > every) { this.t = 0; this.pop(w.doze1 ? 'z' : 'leaf') } } else this.t = 0
    if (!this.all.length) return
    const sc = w.rooms[w.eyeRoom ?? w.place]?.scene; if (!sc) return
    this.all = this.all.filter((o) => {
      o.k += dt / (o.kind === 'z' ? 2.4 : 1.5); if (o.k < 0) return true
      if (!o.s) { o.s = new THREE.Sprite(new THREE.SpriteMaterial({ map: drawing(o.kind), transparent: true, depthWrite: false, depthTest: false, fog: false, toneMapped: false })); o.s.userData.air = o.s.userData.moves = true; o.s.raycast = () => {}; o.s.renderOrder = 9; const c = w.cam; o.at = new THREE.Vector3(o.side * 2, -0.1, -0.62).applyQuaternion(c.quaternion).add(c.position) }
      if (o.k >= 1) { o.s.removeFromParent(); o.s.material.dispose(); return false }
      if (o.s.parent !== sc) sc.add(o.s)
      const k = o.k, out = Math.max(0, (k - 0.55) / 0.45); o.s.material.opacity = Math.min(1, k * 6) * (1 - out * out * (3 - 2 * out)) * 0.95
      o.s.scale.setScalar((w.calm ? 0.03 : 0.024 + 0.012 * k) * (1 + 0.25 * Math.sin(Math.min(1, k * 5) * Math.PI))); o.s.position.set(o.at.x, o.at.y + k * 0.13, o.at.z); return true
    }); w.wake()
  }
}
