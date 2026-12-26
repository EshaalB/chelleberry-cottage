// The old handheld and the small original games on it. Pure canvas, four shades, drawn at the size of the screen.
/** What the red button is called: on a keyboard, A already means left. */
export const A = matchMedia('(pointer: coarse)').matches ? 'A' : 'Space'
const rnd = (a, b) => a + Math.random() * (b - a), W = 160, H = 144
const INK = '#26301f', DARK = '#55673f', MID = '#8c9c5e', PAPER = '#c9d196'

// letters without soft edges, as they would be on a screen like this
const words = new Map()
function text(g, s, x, y, { size = 8, col = INK, at = 'left', bold = false } = {}) {
  s = String(s); const key = `${s}|${size}|${col}|${bold}`; let c = words.get(key)
  if (!c) {
    if (words.size > 300) words.clear()
    c = document.createElement('canvas')
    const f = `${bold ? 'bold ' : ''}${size}px "Courier New", monospace`, q = c.getContext('2d', { willReadFrequently: true })
    q.font = f
    c.width = Math.max(1, Math.ceil(q.measureText(s).width) + 2)
    c.height = Math.ceil(size * 1.4)
    q.font = f
    q.fillStyle = col
    q.textBaseline = 'top'
    q.fillText(s, 1, 1)
    const d = q.getImageData(0, 0, c.width, c.height)
    for (let i = 3; i < d.data.length; i += 4) d.data[i] = d.data[i] > 95 ? 255 : 0
    q.putImageData(d, 0, 0)
    words.set(key, c)
  }
  g.drawImage(c, Math.round(x - (at === 'center' ? c.width / 2 : at === 'right' ? c.width : 0)), Math.round(y))
}
const box = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)) }
const disc = (g, x, y, r, c) => {
  g.fillStyle = c
  for (let j = -Math.ceil(r); j <= r; j++) { const w = Math.sqrt(Math.max(0, r * r - j * j)); if (w > 0) g.fillRect(Math.round(x - w), Math.round(y + j), Math.round(w * 2), 1) }
}

/** What every game shares: a start, a finish and a best. k: x and y held, dx and dy just pressed, go just pressed. */
class Game {
  best = 0; n = 0; on = false; over = false; rest = 0
  start() { this.n = 0; this.on = true; this.over = false; this.reset() }
  step(dt, k) {
    if (!this.on || this.over) { this.rest -= dt; if (k.go && this.rest <= 0) this.start(); return null } // a moment to see how it ended, so a late press doesn't begin another
    const ev = this.tick(dt, k); if (this.n > this.best) this.best = this.n
    if (this.over) this.rest = 0.7; return this.over ? 'over' : ev
  }
  draw(g, t) {
    this.paint(g, t)
    if (this.on && !this.over) return
    box(g, 22, 46, 116, 50, INK); box(g, 23, 47, 114, 48, PAPER)
    text(g, this.over ? `${this.n} ${this.n === 1 ? this.constructor.unit[0] : this.constructor.unit[1]}` : this.constructor.title, 80, 52, { size: 14, bold: true, at: 'center' })
    text(g, this.over && this.rest > 0 ? `Best ${this.best}` : `Press ${A}`, 80, 74, { size: 12, at: 'center' })
  }
}

export class Jar extends Game {
  static id = 'jar'; static title = 'Jar'; static unit = ['drop', 'drops']; static help = 'Left and right to move. Catch the rain, let the hail go by.'
  constructor() { super(); this.reset() }
  reset() { this.x = 80; this.t = 0; this.lives = 3; this.f = []; this.next = 0 }
  tick(dt, k) {
    this.t += dt; this.x = Math.max(12, Math.min(148, this.x + k.x * 104 * dt)); let ev = null
    if ((this.next -= dt) <= 0) {
      this.next = Math.max(0.42, 1.15 - this.t * 0.012)
      this.f.push({ x: rnd(12, 148), y: -6, a: rnd(0, 6), v: rnd(24, 34) + this.t * 0.5, hail: Math.random() < Math.min(0.34, 0.1 + this.t * 0.004) })
    }
    for (const f of this.f) {
      f.y += f.v * dt
      f.a += dt * 3
      const x = f.x + Math.sin(f.a) * 3
      if (f.y > 112 && f.y < 124 && Math.abs(x - this.x) < 13) { f.gone = 1; if (f.hail) { this.lives--; ev = 'miss' } else { this.n++; ev = 'hit' } } else if (f.y > 128) f.gone = 1
    }
    this.f = this.f.filter((f) => !f.gone); this.over = this.lives <= 0
    return ev
  }
  paint(g) {
    box(g, 0, 0, W, H, PAPER); disc(g, 128, 26, 11, MID); disc(g, 124, 23, 10, PAPER)
    g.fillStyle = MID; for (let x = 0; x < W; x++) g.fillRect(x, Math.round(98 + Math.sin(x * 0.06) * 7), 1, 60)
    box(g, 0, 128, W, 16, DARK); for (let x = 0; x < W; x += 3) box(g, x, 124 + ((x * 7) % 5), 1, 6, DARK)
    for (const f of this.f) {
      const x = Math.round(f.x + Math.sin(f.a) * 3), y = Math.round(f.y)
      if (f.hail) { disc(g, x, y, 4, INK); box(g, x - 2, y - 2, 2, 2, PAPER) } else { disc(g, x, y, 2.6, DARK); box(g, x - 1, y - 5, 2, 4, DARK); box(g, x - 1, y - 1, 1, 1, PAPER) }
    }
    const x = Math.round(this.x)
    box(g, x - 8, 112, 2, 16, INK)
    box(g, x + 7, 112, 2, 16, INK)
    box(g, x - 8, 127, 17, 2, INK)
    box(g, x - 10, 110, 4, 2, INK)
    box(g, x + 7, 110, 4, 2, INK)
    const l = Math.min(13, this.n * 0.4)
    box(g, x - 6, 127 - l, 13, l, DARK)
    text(g, this.n, 5, 3, { size: 12, bold: true }); for (let i = 0; i < this.lives; i++) box(g, 148 - i * 8, 6, 5, 6, INK)
  }
}

export class Cairn extends Game {
  static id = 'cairn'; static title = 'Cairn'; static unit = ['stone', 'stones']; static help = `${A} sets each stone down. Build it as high as you can.`
  constructor() { super(); this.sea = 0; this.reset() }
  reset() { this.s = [{ x: 80, w: 56 }]; this.c = { x: 26, w: 56, p: -Math.PI / 2 }; this.cam = 0; this.bits = [] }
  step(dt, k) {
    this.sea += dt
    for (const b of this.bits) { b.v += 260 * dt; b.y += b.v * dt }
    this.bits = this.bits.filter((b) => b.y < 260)
    this.cam += (Math.max(0, this.s.length - 5) * 11 - this.cam) * Math.min(1, dt * 5)
    return super.step(dt, k)
  }
  tick(dt, k) {
    const c = this.c, t = this.s.at(-1); c.p += dt * (1.5 + this.s.length * 0.045); const x = (c.x = 80 + Math.sin(c.p) * 54); if (!k.go) return null
    const l = Math.max(x - c.w / 2, t.x - t.w / 2), r = Math.min(x + c.w / 2, t.x + t.w / 2), w = r - l, y = -this.s.length * 11
    if (w <= 3) { this.over = true; this.bits.push({ x, w: c.w, y, v: 0 }); return null }
    const close = Math.abs(x - t.x) < 2
    if (!close) this.bits.push({ x: x < t.x ? (l + x - c.w / 2) / 2 : (r + x + c.w / 2) / 2, w: c.w - w, y, v: 0 })
    this.s.push(close ? { x: t.x, w: t.w } : { x: (l + r) / 2, w }); this.c = { x, w: close ? t.w : w, p: c.p + 0.6 }; this.n = this.s.length - 1
    return close ? 'hit' : 'soft'
  }
  paint(g) {
    box(g, 0, 0, W, H, PAPER); const sea = 96 + this.cam * 0.25; disc(g, 122, sea - 12, 9, MID); box(g, 0, sea, W, 60, MID)
    for (let i = 0; i < 12; i++) { const w = 6 + ((i * 13) % 16); box(g, 122 - w / 2 + Math.sin(this.sea * 1.4 + i) * 4, sea + 2 + i * 3, w, 1, PAPER) }
    const Y = (n) => 128 - n * 11 + this.cam, stone = (x, y, w, i) => {
      x -= w / 2
      box(g, x + 1, y, w - 2, 10, INK)
      box(g, x, y + 2, w, 6, INK)
      if (w > 5) { box(g, x + 1, y + 2, w - 2, 6, i % 2 ? DARK : MID); box(g, x + 2, y + 1, w - 4, 1, PAPER) }
    }
    box(g, 0, 138 + this.cam, W, 20, INK); this.s.forEach((s, i) => stone(s.x, Y(i), s.w, i)); this.bits.forEach((b, i) => stone(b.x, 128 + b.y + this.cam, b.w, i + 1))
    if (this.on && !this.over) stone(this.c.x, Y(this.s.length) - 9, this.c.w, this.s.length)
    text(g, this.n, 5, 3, { size: 12, bold: true })
  }
}

export class Ice extends Game {
  static id = 'ice'; static title = 'Ice'; static unit = ['piece', 'pieces']; static help = 'Left and right to move. Keep the pebble going and break up the ice.'
  constructor() { super(); this.reset() }
  reset() { this.x = 80; this.lives = 3; this.level = 0; this.#sheet() }
  #sheet() { this.b = []; for (let j = 0; j < 5; j++) for (let i = 0; i < 10; i++) this.b.push({ x: i * 16, y: 18 + j * 8, k: j < 1 + this.level ? 2 : 1 }); this.#serve() }
  #serve() { this.p = { x: this.x, y: 126, u: 0, v: 0, held: true } }
  tick(dt, k) {
    this.x = Math.max(14, Math.min(146, this.x + k.x * 128 * dt)); const p = this.p; let ev = null
    if (p.held) { p.x = this.x; if (k.go) { p.held = false; const a = rnd(-0.5, 0.5), v = 78 + this.level * 9; p.u = Math.sin(a) * v; p.v = -Math.cos(a) * v } return null }
    for (let i = 0; i < 3; i++) {
      p.x += p.u * dt / 3; p.y += p.v * dt / 3
      if (p.x < 3 || p.x > 157) { p.u = Math.abs(p.u) * (p.x < 3 ? 1 : -1) } if (p.y < 17) p.v = Math.abs(p.v)
      if (p.v > 0 && p.y > 127 && p.y < 134 && Math.abs(p.x - this.x) < 16) {
        const v = Math.hypot(p.u, p.v), a = (p.x - this.x) / 16 * 1.05
        p.u = Math.sin(a) * v
        p.v = -Math.cos(a) * v
        ev = 'soft'
      }
      const q = this.b.find((c) => p.x > c.x - 2 && p.x < c.x + 17 && p.y > c.y - 2 && p.y < c.y + 9)
      if (q) {
        const dx = Math.min(p.x - q.x + 2, q.x + 17 - p.x), dy = Math.min(p.y - q.y + 2, q.y + 9 - p.y)
        if (dx < dy) p.u = Math.abs(p.u) * (p.x < q.x + 7.5 ? -1 : 1); else p.v = Math.abs(p.v) * (p.y < q.y + 3.5 ? -1 : 1) // away from it, whichever way it was going
        if (--q.k <= 0) { this.b.splice(this.b.indexOf(q), 1); this.n++ }
        ev = 'hit'
      }
    }
    if (p.y > 148) { this.over = --this.lives <= 0; ev = 'miss'; if (!this.over) this.#serve() }
    if (!this.b.length) { this.level = Math.min(4, this.level + 1); this.#sheet() }
    return ev
  }
  paint(g, t) {
    box(g, 0, 0, W, H, PAPER); box(g, 0, 15, W, 1, INK); for (let j = 0; j < 9; j++) box(g, (j * 47 + Math.sin(t + j) * 4) % 150, 70 + j * 7, 9, 1, MID)
    for (const c of this.b) { box(g, c.x, c.y, 15, 7, c.k > 1 ? INK : DARK); box(g, c.x + 1, c.y + 1, 13, 5, c.k > 1 ? DARK : MID); box(g, c.x + 2, c.y + 1, 4, 1, PAPER) }
    box(g, this.x - 14, 130, 28, 4, INK); box(g, this.x - 12, 131, 24, 1, MID); disc(g, this.p.x, this.p.y, 2.6, INK)
    text(g, this.n, 5, 0, { size: 12, bold: true }); for (let i = 0; i < this.lives; i++) disc(g, 151 - i * 8, 7, 2.6, INK)
  }
}

export class Lamps extends Game {
  static id = 'lamps'; static title = 'Lamps'; static unit = ['street', 'streets']; static help = `Move about and press ${A}. A lamp changes itself and its neighbours. Light them all.`
  constructor() { super(); this.reset() }
  reset() { this.c = [2, 2]; this.#street() }
  #flip(i, j) { for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = i + a, y = j + b; if (x >= 0 && y >= 0 && x < 5 && y < 5) this.l[y * 5 + x] ^= 1 } }
  #street() {
    this.l = Array(25).fill(1)
    this.moves = 0
    this.done = 0
    do for (let i = 0; i < 2 + this.n; i++) this.#flip(Math.floor(rnd(0, 5)), Math.floor(rnd(0, 5))); while (this.l.every(Boolean))
  }
  tick(dt, k) {
    if (this.done) { if ((this.done -= dt) <= 0) this.#street(); return null }
    this.c[0] = (this.c[0] + k.dx + 5) % 5; this.c[1] = (this.c[1] + k.dy + 5) % 5; if (!k.go) return null
    this.#flip(...this.c); this.moves++; if (this.l.every(Boolean)) { this.n++; this.done = 1.4; return 'hit' } return 'soft'
  }
  paint(g) {
    box(g, 0, 0, W, H, DARK)
    text(g, `${this.n} lit`, 5, 2, { size: 11, bold: true, col: PAPER })
    text(g, `${this.moves} ${this.moves === 1 ? 'move' : 'moves'}`, 155, 2, { size: 11, bold: true, col: PAPER, at: 'right' })
    this.l.forEach((v, i) => {
      const x = 32 + (i % 5) * 24, y = 34 + Math.floor(i / 5) * 24
      if (v) disc(g, x, y, 10, MID)
      box(g, x - 5, y - 6, 10, 13, INK)
      box(g, x - 4, y - 4, 8, 9, v ? PAPER : DARK)
      box(g, x - 2, y - 8, 4, 2, INK)
      if (v) box(g, x - 1, y - 1, 2, 5, MID)
    })
    if (!this.done) {
      const x = 32 + this.c[0] * 24, y = 34 + this.c[1] * 24
      for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        box(g, a < 0 ? x - 11 : x + 6, y + b * 11 - (b > 0 ? 1 : 0), 5, 2, PAPER)
        box(g, x + a * 11 - (a > 0 ? 1 : 0), b < 0 ? y - 11 : y + 6, 2, 5, PAPER)
      }
    }
  }
}

export class Rings extends Game {
  static id = 'rings'; static title = 'Rings'; static unit = ['ring', 'rings']; static help = 'Slide every log one way. Two alike grow into one with another ring.'
  constructor() { super(); this.reset() }
  reset() { this.t = Array(16).fill(0); this.#add(); this.#add() }
  #add() { const e = this.t.flatMap((v, i) => (v ? [] : [i])); if (e.length) this.t[e[Math.floor(Math.random() * e.length)]] = Math.random() < 0.9 ? 1 : 2 }
  #slide(dx, dy) {
    let moved = false, grew = false
    for (let r = 0; r < 4; r++) {
      const at = [0, 1, 2, 3].map((i) => { const c = dx > 0 || dy > 0 ? 3 - i : i; return dx ? r * 4 + c : c * 4 + r }), v = at.map((i) => this.t[i]).filter(Boolean), out = []
      for (let i = 0; i < v.length; i++) if (v[i] === v[i + 1]) { out.push(v[i] + 1); i++; grew = true } else out.push(v[i])
      at.forEach((i, q) => { const n = out[q] ?? 0; if (this.t[i] !== n) { this.t[i] = n; moved = true } })
    }
    return moved && (grew ? 'hit' : 'soft')
  }
  tick(dt, k) {
    if (!k.dx && !k.dy) return null
    const ev = this.#slide(k.dx, k.dx ? 0 : k.dy); if (!ev) return null
    this.#add(); this.n = Math.max(...this.t); this.over = !this.t.some((v, i) => !v || (i % 4 < 3 && v === this.t[i + 1]) || (i < 12 && v === this.t[i + 4]))
    return ev
  }
  paint(g) {
    box(g, 0, 0, W, H, MID); box(g, 15, 9, 130, 130, DARK)
    this.t.forEach((v, i) => {
      const x = 32 + (i % 4) * 32, y = 26 + Math.floor(i / 4) * 32
      if (!v) return box(g, x - 1, y - 1, 2, 2, INK)
      const r = Math.min(15, 7 + v)
      disc(g, x, y, r, INK)
      disc(g, x, y, r - 1.6, PAPER)
      for (let q = 1; q < Math.min(v, 4); q++) { const s = r - 2 - q * 2.2; if (s > 5.5) { disc(g, x, y, s, DARK); disc(g, x, y, s - 1, PAPER) } }
      text(g, v, x + 0.5, y - 7, { size: 12, bold: true, at: 'center' })
    })
  }
}

const PARCELS = [[[0, 0], [1, 0], [0, 1], [1, 1]], [[0, 0], [1, 0], [2, 0]], [[0, 0], [1, 0]], [[0, 0], [0, 1], [1, 1]], [[0, 0], [1, 0], [2, 0], [0, 1], [1, 1], [2, 1]], [[0, 0]], [[0, 0], [1, 0], [2, 0], [1, 1]]]
export class Shelf extends Game {
  static id = 'shelf'; static title = 'Shelf'; static unit = ['shelf', 'shelves']; static help = `Left and right to move, up to turn, down to lower, ${A} to drop. A full shelf is sent off.`
  constructor() { super(); this.reset() }
  reset() { this.g = Array.from({ length: 16 }, () => Array(9).fill(0)); this.wait = 0; this.next = this.#pick(); this.#new() }
  #pick() { return { c: PARCELS[Math.floor(Math.random() * PARCELS.length)], k: Math.random() < 0.5 ? 1 : 2 } }
  #new() { this.p = { ...this.next, x: 3, y: 0 }; this.next = this.#pick(); this.t = 0; if (!this.#fits(this.p)) this.over = this.on }
  #fits({ c, x, y }) { return c.every(([a, b]) => x + a >= 0 && x + a < 9 && y + b < 16 && (y + b < 0 || !this.g[y + b][x + a])) }
  #try(q) { const p = { ...this.p, ...q }; if (!this.#fits(p)) return false; this.p = p; return true }
  #land() {
    for (const [a, b] of this.p.c) if (this.p.y + b >= 0) this.g[this.p.y + b][this.p.x + a] = this.p.k
    const left = this.g.filter((r) => !r.every(Boolean)), full = 16 - left.length
    this.n += full
    this.g = [...Array.from({ length: full }, () => Array(9).fill(0)), ...left]
    this.#new()
    return full ? 'hit' : 'soft'
  }
  tick(dt, k) {
    if (k.dx) { this.#try({ x: this.p.x + k.dx }); this.wait = 0.2 } else if (k.x && (this.wait -= dt) < 0) { this.wait = 0.07; this.#try({ x: this.p.x + k.x }) }
    if (k.dy < 0) { const w = Math.max(...this.p.c.map(([a]) => a)), c = this.p.c.map(([a, b]) => [b, w - a]); for (const x of [0, -1, 1, -2]) if (this.#try({ c, x: this.p.x + x })) break }
    if (k.go) { while (this.#try({ y: this.p.y + 1 })); return this.#land() }
    this.t += dt * (k.y > 0 ? 12 : 1); if (this.t < Math.max(0.16, 0.75 - this.n * 0.02)) return null
    this.t = 0; return this.#try({ y: this.p.y + 1 }) ? null : this.#land()
  }
  paint(g) {
    box(g, 0, 0, W, H, MID); box(g, 13, 7, 76, 130, INK); box(g, 15, 8, 72, 128, PAPER); for (let j = 2; j < 16; j += 2) box(g, 15, 7 + j * 8, 72, 1, MID)
    const one = (x, y, k) => { box(g, x, y, 8, 8, INK); box(g, x + 1, y + 1, 6, 6, k > 1 ? DARK : MID); box(g, x + 3, y + 1, 1, 6, k > 1 ? MID : DARK) }
    this.g.forEach((r, j) => r.forEach((k, i) => k && one(15 + i * 8, 8 + j * 8, k))); if (this.on) for (const [a, b] of this.p.c) one(15 + (this.p.x + a) * 8, 8 + (this.p.y + b) * 8, this.p.k)
    text(g, 'Next', 100, 8, { size: 11, bold: true })
    for (const [a, b] of this.next.c) one(102 + a * 8, 26 + b * 8, this.next.k)
    text(g, 'Sent', 100, 60, { size: 11, bold: true })
    text(g, this.n, 100, 74, { size: 16, bold: true })
  }
}

export const GAMES = [Jar, Cairn, Ice, Lamps, Rings, Shelf]
/** The list you see when it is switched on. */
export function menu(g, i, best) {
  box(g, 0, 0, W, H, PAPER); box(g, 0, 0, W, 17, INK); text(g, 'Six games', 80, 2, { size: 11, bold: true, col: PAPER, at: 'center' })
  GAMES.forEach((G, k) => {
    const y = 21 + k * 20, on = k === i
    if (on) box(g, 5, y, 150, 18, DARK)
    text(g, G.title, 13, y + 2, { size: 12, bold: true, col: on ? PAPER : INK })
    if (best[k]) text(g, best[k], 147, y + 2, { size: 12, col: on ? PAPER : DARK, at: 'right' })
  })
}
