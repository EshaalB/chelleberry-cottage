// Arranging the house: the same rooms from above, with the roof off, the garden round them and the hills behind. Nothing is loaded and nothing is a copy.
// What you see is the house itself, so whatever you move here has moved when you are back in it.
import * as THREE from 'three'
import { DOORS, ROOMS, point, rect, toLocal, worldBox } from './plan'
import { cover, snap } from './sets'
import { C as MID0, IN as IN0 } from './valley' // the hills leave out the middle, where the garden's own ground is

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = (k) => k * k * (3 - 2 * k)
const IN = ['hall', 'living', 'bath', 'kitchen'], ALL = [...IN, 'garden'], MID = [4.3, 0.6, 7.4], TABLE = -1, HIGH = 9, LOW = 1.42, LENS = 28, HALF = (LENS * Math.PI) / 360, FLAT = 1.5, SLANT = 0.92, TILT = [0.6, FLAT], GOOD = '#7fd06a', BAD = '#f0553f'
/** The light on the cut edges of the walls: its colour, how much of it, and how much comes from all round. */
const MOOD = { rain: ['#dfe6ee', 2, 1], dark: ['#dfe6ee', 2, 1], night: ['#9fb4d0', 1.1, 0.5], day: ['#fff0d4', 3, 1.5], sunset: ['#ffc08a', 2.7, 0.9] }

export class Doll {
  constructor(w) { this.w = w; this.on = false; this.yaw = 0; this.pitch = SLANT; this.far = 1; this.mid = [...MID]; this.cut = HIGH; this.held = null }
  /** Outside the house, or on the way there or back. */
  get out() { return this.on || Boolean(this.going) }
  get full() { return 31 * Math.max(1, 1.25 / this.w.cam.aspect) }
  /** How much of the world the picture is high, in metres, where you are looking. */
  get span() { return 2 * this.full * this.far * Math.tan(LENS * Math.PI / 360) }

  /* ------------------------------------------------------------ in and out */
  /** Up through the roof, until you look down into the rooms. */
  async enter() {
    const w = this.w; if (this.out || !IN.every((r) => w.rooms[r]?.ready)) return false
    w.halt(); if (w.seat) w.stand(); w.pets.stop(); w.pets.arms && w.pets.down(); w.hands.held && w.hands.drop(); w.foot = 0
    this.build(); this.on = true; this.yaw = Math.round((w.me.yaw + Math.PI) / (Math.PI / 2)) * (Math.PI / 2); this.far = 1; this.mid = [...MID]; this.#hide(true)
    this.pitch = SLANT; w.edges(2); w.go('doll'); if (w.blend) w.blend.sec = 2.1; w.hooks.sound?.('cloth'); this.walls(LOW, 1.9)
    w.emit(); return true
  }
  /** Back down to where you stood, or the nearest bit of floor you can stand on, since furniture may be there now. */
  async lean() {
    const w = this.w, h = w.house, { x, z } = w.me; if (!this.on) return; this.on = false; this.going = true; this.let(); this.putDown(); this.pickOut(null)
    let to = null; for (let r = 0; r < 4 && !to; r += 0.12) for (let i = 0; i < 20 && !to; i++) { const a = i * 0.314, p = x + Math.cos(a) * r, q = z + Math.sin(a) * r; if (h.room(p, q) === w.place && h.free(p, q)) to = { x: p, z: q } }
    Object.assign(w.me, to, { pitch: -0.06 }); Object.assign(w, { level: 0, foot: 0, vel: 0 })
    w.go(null); if (w.blend) w.blend.sec = 1.9; this.walls(HIGH, 1.7); w.hooks.sound?.('cloth'); w.emit()
    await w.wait(1.95); this.going = false; w.edges(1); this.#hide(false); for (const r of ALL) w.dirty.add(r); w.emit(); w.wake()
  }
  /** Roof on and sky up, for as long as it takes to work out the light in the rooms. Answers how to open it again. */
  shut() { const w = this.w, g = [w.roof, w.rafters, ...(this.shy ?? []), w.rooms.garden?.scene?.getObjectByName('eaves')].filter(Boolean), was = g.map((q) => q.visible); for (const q of g) q.visible = true; return () => g.forEach((q, i) => { q.visible = was[i] }) }
  #hide(v) {
    const w = this.w, set = (g) => { if (g) g.visible = !v }; set(w.roof); set(w.rafters); set(w.beam); set(w.rooms.garden?.scene?.getObjectByName('eaves')); w.rooms.garden?.scene?.traverse((m) => { if (m.name === 'turf') m.material.color.setRGB(3.4, 3.9, 2.2).multiplyScalar(v ? 4 : 1) }); w.dirty.add('garden'); this.ground ??= (() => { const g = w.rooms.garden, m = new THREE.Mesh(new THREE.CircleGeometry(IN0 + 1.5, 48).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: new THREE.Color('#8a9468').multiplyScalar(2.2) })); m.position.set(MID0[0] - ROOMS.garden.p[0], -0.78, MID0[1] - ROOMS.garden.p[1]); m.receiveShadow = true; m.userData.air = true; g.root.add(m); return m })(); this.ground.visible = v; // with no blades standing on it, the ground has to be as light as they are
    for (const e of w.decor.values()) if (e.d?.face) set(e.g) // the walls they hang on are cut lower than they hang
    this.shy ??= w.glass.map((g) => g); this.shy.forEach(set)
  }
  walls(to, sec = 0.7) { const a = Math.min(this.cut, 3.8), b = to, w = this.w; return w.animate(sec, (k) => { this.cut = a + (Math.min(b, 3.8) - a) * ease(k); if (k === 1) this.cut = b; w.wake() }, 'doll-walls') }

  /* ------------------------------------------------------------ looking */
  pose() {
    const d = this.full * this.far, c = Math.cos(this.pitch), low = (this.span / Math.sin(this.pitch)) * (this.up ?? 0), x = this.mid[0] + Math.sin(this.yaw) * low, y = this.mid[1], z = this.mid[2] + Math.cos(this.yaw) * low // the menu covers the foot of the picture
    // the woods on this side of the house would stand in front of it, so the picture starts behind them
    return { pos: [x + Math.sin(this.yaw) * c * d, y + Math.sin(this.pitch) * d, z + Math.cos(this.yaw) * c * d], tgt: [x, y, z], fov: LENS, sx: 0, sy: 0, near: this.on ? Math.max(0.6, d * Math.sin(this.pitch) / (Math.sin(this.pitch + HALF) / Math.cos(HALF)) - 2.4) : 0.3, far: 900 }
  }
  /** Nearer or further, towards the point under the pointer. */
  zoom(k, at) {
    const was = this.far; this.far = clamp(this.far * k, 0.16, 1.5); const f = 1 - this.far / was
    if (at && f > 0) this.#to([this.mid[0] + (at.x - this.mid[0]) * f, 0, this.mid[2] + (at.z - this.mid[2]) * f]); else if (f < 0) this.#to(this.mid.map((v, i) => v + (MID[i] - v) * Math.min(1, -f * 0.6))); this.w.wake()
  }
  /** Round the house, and up or down. */
  orbit(yaw, tilt = 0) { this.yaw += yaw; this.pitch = clamp(this.pitch + tilt, ...TILT); this.w.wake() }
  /** The same for a button: one smooth step. `flat`: straight down, or back to a slant. */
  swing(yaw, flat) { const a = this.yaw, b = Math.round((a + yaw) / (Math.PI / 4)) * (Math.PI / 4), p = this.pitch, q = flat ? (p > 1.3 ? SLANT : FLAT) : p; return this.w.animate(this.w.calm ? 0.01 : 0.45, (k) => { this.yaw = a + (b - a) * ease(k); this.pitch = p + (q - p) * ease(k); this.w.wake() }, 'doll-turn') }
  near(k) { const a = this.far; return this.w.animate(this.w.calm ? 0.01 : 0.3, (t) => { this.far = clamp(a * (1 + (k - 1) * ease(t)), 0.16, 1.5); this.w.wake() }, 'doll-near') }
  /** Where something is in the window, in pixels. */
  where(room, p) { const c = this.w.canvas.getBoundingClientRect(), v = point(room, p).project(this.w.cam); return [c.left + (v.x * 0.5 + 0.5) * c.width, c.top + (0.5 - v.y * 0.5) * c.height] }
  slide(dx, dy) { dy /= Math.sin(this.pitch); const k = this.span / this.w.canvas.clientHeight, s = Math.sin(this.yaw), c = Math.cos(this.yaw); this.#to([this.mid[0] - (dx * c + dy * s) * k, 0, this.mid[2] + (dx * s - dy * c) * k]); this.w.wake() }
  #to([x, , z]) { this.mid = [clamp(x, -1, 10), 0.6, clamp(z, -2, 20)] }

  /* ------------------------------------------------------------ hands */
  /** Where a line from the screen first comes to something flat to stand on: [room, x, y, z] in that room's own metres. Walls do not stop it, since the near ones are not there to be seen. */
  #under(ray, top = 1.9) {
    const w = this.w, o = ray.origin, d = ray.direction; if (d.y > -0.05) return null
    for (let y = top; y > -0.5; y -= 0.02) {
      const t = (y - o.y) / d.y, x = o.x + d.x * t, z = o.z + d.z * t, room = w.house.room(x, z); if (!room || !w.rooms[room]?.ready) continue
      const [a, b] = toLocal(room, x, z), s = w.hands.space(room); if (!s) { if (y <= 0.02) return { room, x: a, y: 0, z: b }; continue }
      const h = s.under(a, b, y + 0.02); if (h !== null && y <= h + 0.02) return { room, x: a, y: h, z: b }
    }
    return null
  }
  ray(x, y) { return this.w.ray(x, y).ray }
  /** What is under the pointer: something loose, or one of the animals, or a room. */
  at(x, y) {
    const w = this.w, ray = this.ray(x, y), hit = V(), b = new THREE.Box3(), floor = this.#under(ray); let best = null, far = floor ? point(floor.room, [floor.x, floor.y, floor.z]).distanceTo(ray.origin) + 0.12 : 1e9
    const deep = w.sets.all().filter((p) => p.inside).map((p) => [p, cover(p.size, p.at)]), kept = (it) => deep.some(([p, [a, b, c, d]]) => p.room === it.room && it.g.position.x > a && it.g.position.x < c && it.g.position.z > b && it.g.position.z < d && it.g.position.y < p.tall - 0.06) // what is in a cupboard goes with the cupboard
    const near = this.span * 0.006 // small things are easier to take hold of than to see
    for (const it of w.hands.items.values()) { if (!it.room || it.gone || it.fly || it.shut || !it.box || !it.g.visible || it.tool || it.box.min.y > this.cut || kept(it)) continue; if (ray.intersectBox(b.copy(it.box).expandByScalar(near), hit)) { const t = hit.distanceTo(ray.origin); if (t < far) { far = t; best = { it, name: it.name } } } }
    for (const p of w.pets.all) if (p.m && w.pets.shown(p) && ray.intersectBox(b.copy(p.T.target).expandByScalar(near), hit)) { const t = hit.distanceTo(ray.origin) - 0.3; if (t < far) { far = t; best = { pet: p, name: w.pets.name(p.kind) } } }
    return best ?? (floor && { room: floor.room, name: ROOMS[floor.room].name, floor })
  }
  /** Takes hold of it. It hangs a little over wherever you move it. */
  take(q, x, y) {
    if (!q || q.room || this.held) return false; const w = this.w
    if (q.it) { if (!w.hands.grasp(q.it)) return false } else w.pets.grasp(q.pet)
    this.held = { ...q, up: 0 }; w.hooks.sound?.('pick'); this.move(x, y); w.emit(); return true
  }
  move(x, y) {
    const H = this.held, w = this.w; if (!H) return; const s = this.#under(this.ray(x, y)); if (s) H.at = s; this.last = [x, y]
    if (!H.at) return w.wake(); const { room, x: a, y: h, z: b } = H.at, r = H.it ? w.hands.clear(room, [a, h, b], H.it, 0.4) : null
    H.to = H.it ? r && { room, x: r[0], y: r[1], z: r[2] } : w.pets.fits(H.pet, room, a, h, b); H.up = Math.min(1, H.up + 0.25)
    const over = H.to ?? H.at; if (H.it) w.hands.hover(H.it, over.room, [over.x, over.y + 0.12, over.z]); else w.pets.hover(H.pet, over.room, over.x, over.y + 0.12, over.z)
    w.hands.ring(H.to ? { room: over.room, x: over.x, y: over.y, z: over.z } : null, H.it?.r ?? 0.13); w.wake()
  }
  /** Turns what you hold, an eighth of the way round. */
  turnIt(it, way = 1) { if (this.held || !this.w.hands.grasp(it)) return; const p = it.g.position, at = { room: it.room, x: p.x, y: p.y, z: p.z }; it.g.rotateOnWorldAxis(V(0, 1, 0), way * Math.PI / 4); this.held = { it, name: it.name, up: 1, at, to: at }; this.let() }
  spin(way = 1) { const g = this.held?.it?.g; if (g) { g.rotateOnWorldAxis(V(0, 1, 0), way * Math.PI / 4); this.move(...this.last); this.w.wake() } }
  /** How far off a room has to be to be seen whole from above, over the shop. */
  #fit(w, d) { if (Math.round(this.yaw / (Math.PI / 2)) % 2) [w, d] = [d, w]; const c = this.w.canvas, high = document.querySelector('.shop')?.offsetHeight ?? 60, free = 1 - (high + 90) / c.clientHeight; this.up = high / c.clientHeight / 2; return clamp(Math.max((d * Math.sin(this.pitch) + 1.4 * Math.cos(this.pitch)) / free, (w * c.clientHeight) / c.clientWidth) * 1.12 / (this.span / this.far), 0.16, 1.5) }
  /** Brings one room to the middle. */
  frame(id) { const w = this.w, a = this.far, m = [...this.mid], r = rect(id, ROOMS[id].size), to = [(r[0] + r[2]) / 2, 0.6, (r[1] + r[3]) / 2], f = this.#fit(r[2] - r[0], r[3] - r[1]); return w.animate(w.calm ? 0.01 : 0.8, (k) => { this.far = a + (f - a) * ease(k); this.mid = m.map((v, i) => v + (to[i] - v) * ease(k)); w.wake() }, 'doll-back') }
  /** Lets go. If it can't stand there it goes back where it was. */
  let() {
    const H = this.held, w = this.w; if (!H) return; this.held = null; w.hands.ring(null)
    if (H.it) w.hands.release(H.it, H.to); else w.pets.release(H.pet, H.to); w.hooks.sound?.(H.it?.down ?? 'set-down'); w.keep(); w.emit(); w.wake()
  }

  /* ------------------------------------------------------------ furniture */
  /** Half metres marked on the floor of the room you are moving something in. They are drawn as thick as a hair whatever the distance, so they don't flicker. */
  #grid(room) {
    const g = (this.squares ??= Object.assign(new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec2 p; void main() { p = (modelMatrix * vec4(position, 1.)).xz * 2.; vec3 q = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(q, 1.); }', fragmentShader: 'varying vec2 p; uniform vec2 o; void main() { vec2 q = p - o, d = abs(fract(q - .5) - .5) / max(fwidth(q), vec2(1e-4)); gl_FragColor = vec4(1., .95, .82, (1. - min(min(d.x, d.y) / 1.4, 1.)) * .4); }', uniforms: { o: { value: new THREE.Vector2() } } })), { renderOrder: 1 })); g.userData.air = true
    if (!room) return g.removeFromParent(); const [a, b, c, d] = ROOMS[room].size, O = point(room, [0, 0, 0]); g.position.set((a + c) / 2, 0.022, (b + d) / 2); g.scale.set(c - a, 1, d - b); g.material.uniforms.o.value.set(O.x * 2, O.z * 2); this.w.rooms[room].root.add(g)
  }
  /** The piece of furniture under the pointer. */
  pieceAt(x, y) {
    const ray = this.ray(x, y), hit = V(); let best = null, far = 1e9
    for (const p of this.w.sets.all()) { const [a, b, c, d] = cover(p.size, p.at), box = worldBox(p.room, [a, 0, b], [c, Math.min(p.tall, this.cut), d]); if (ray.intersectBox(box, hit)) { const t = hit.distanceTo(ray.origin); if (t < far) { far = t; best = p } } }
    return best
  }
  /** Where the pointer is on the floor. */
  #floorAt(x, y) { const r = this.ray(x, y), t = -r.origin.y / r.direction.y, a = r.origin.x + r.direction.x * t, b = r.origin.z + r.direction.z * t, room = this.w.house.room(a, b); if (!room || !this.w.rooms[room]?.ready) return null; const [u, v] = toLocal(room, a, b); return { room, x: u, z: v } }
  /** A tint over the whole of what is chosen: pale while it only is, green where it may stand, red where it may not. */
  #mark(p, col) {
    this.tint ??= Object.assign(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.36, depthTest: false, depthWrite: false, toneMapped: false })), { renderOrder: 9 }); this.tint.userData.air = true
    if (!p) { this.tint.removeFromParent(); return this.w.wake() } const root = this.w.rooms[p.room].root; if (this.tint.parent !== root) root.add(this.tint)
    const [a, b, c, d] = cover(p.size, p.at); this.tint.position.set((a + c) / 2, 0.012, (b + d) / 2); this.tint.scale.set(c - a + 0.05, Math.min(p.tall, this.cut) + 0.02, d - b + 0.05); this.tint.material.color.set(col); this.w.wake()
  }
  pickOut(id) { this.sel = id; const p = id && this.w.sets.piece(id); this.#mark(p?.g ? p : null, '#ffe6a8') }
  /** Takes hold of a piece, with whatever stands on it. */
  lift1(p, x, y) {
    const f = this.#floorAt(x, y), w = this.w; if (!f || this.piece) return false; const list = w.sets.riders(p); this.piece = { p, list, from: p.at, home: p.room, off: f.room === p.room ? [f.x - p.at.x, f.z - p.at.z] : [0, 0], why: null }
    this.sel = p.id; w.hooks.sound?.('chair'); this.#mark(p, GOOD); this.#grid(p.room); return true
  }
  slide1(x, y) {
    const H = this.piece, f = H && this.#floorAt(x, y); if (!f) return H?.why; const w = this.w, flip = ROOMS[f.room].r !== ROOMS[H.home].r, s = flip ? -1 : 1, to = { x: snap(f.x - H.off[0] * s), z: snap(f.z - H.off[1] * s), k: (H.from.k + (flip ? 2 : 0)) % 4 }
    if (f.room === H.p.room && to.x === H.p.at.x && to.z === H.p.at.z) return H.why; if (f.room !== H.p.room && (H.p.set || H.list.length)) { H.why = H.p.set ? 'It belongs in its own room' : 'Clear it first, to carry it to another room'; this.#mark(H.p, BAD); return H.why }
    if (f.room !== H.p.room) { w.rooms[f.room].root.add(H.p.g); w.dirty.add(H.p.room); H.p.room = f.room; this.#grid(f.room) } w.sets.shift(H.p, to, H.list); H.why = w.sets.bad(H.p, f.room, to); this.#mark(H.p, H.why ? BAD : GOOD); return H.why
  }
  /** Down it goes, or back where it was. Answers why not, if it could not. */
  putDown() {
    const H = this.piece, w = this.w; if (!H) return null; this.piece = null; this.#grid(null); const { p, from, list } = H, why = H.why, same = p.at.x === from.x && p.at.z === from.z && p.room === H.home
    if (why) { if (p.room !== H.home) { w.rooms[H.home].root.add(p.g); w.dirty.add(p.room); p.room = H.home } w.sets.shift(p, from, list) } else if (!same) this.#stay(p, from, list, H.home)
    w.hooks.sound?.(why ? 'cloth' : 'set-down'); this.pickOut(p.id); return why
  }
  #stay(p, from, list, home = p.room) {
    const w = this.w, to = p.at; if (p.room === home) { w.sets.settle(p, from, list); const e = w.decor.get(p.id); if (e) e.stays = `${to.x},${to.z},${to.k}` }
    w.hooks.stood?.(p.id, { room: p.room, x: to.x, y: 0, z: to.z, rot: to.k * 90 }, p.set); w.keep()
  }
  /** A quarter of the way round, or as far as it can go. */
  turn1() {
    const p = this.sel && this.w.sets.piece(this.sel), w = this.w; if (!p || this.piece) return null; const from = p.at, list = w.sets.riders(p); let why = null
    for (let i = 1; i < 4; i++) for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [2, 0], [-2, 0], [0, 2], [0, -2]]) { const to = { x: snap(from.x + a * 0.1), z: snap(from.z + b * 0.1), k: (from.k + i) % 4 }, no = w.sets.bad(p, p.room, to); why ??= no; if (no) continue; w.sets.shift(p, to, list); this.#stay(p, from, list); w.hooks.sound?.('chair'); this.pickOut(p.id); return null }
    return why
  }
  /** A step to one side, for the arrow keys. `dx` is to the right on the screen and `dy` down it. */
  nudge1(dx, dy) {
    const p = this.sel && this.w.sets.piece(this.sel), w = this.w; if (!p || this.piece) return null; const q = Math.round(this.yaw / (Math.PI / 2)) * (Math.PI / 2), s = Math.sin(q), c = Math.cos(q), f = ROOMS[p.room].r ? -1 : 1, from = p.at, list = w.sets.riders(p), to = { x: snap(from.x + Math.round(dx * c + dy * s) * 0.1 * f), z: snap(from.z + Math.round(-dx * s + dy * c) * 0.1 * f), k: from.k }, why = w.sets.bad(p, p.room, to)
    if (!why) { w.sets.shift(p, to, list); this.#stay(p, from, list) } this.pickOut(p.id); return why
  }
  /** One of the house's own pieces goes back to its first place. */
  home1() { const w = this.w, p = this.sel && w.sets.piece(this.sel); if (!p?.set) return null; const to = w.sets.first(p.set), from = p.at, why = w.sets.bad(p, p.room, to); if (why) return why; const list = w.sets.riders(p); w.sets.shift(p, to, list); this.#stay(p, from, list); this.pickOut(p.id); return null }
  /** The middle of what you are looking at, on the floor. */
  get centre() { const b = this.w.canvas.getBoundingClientRect(); return this.#floorAt(b.left + b.width / 2, b.top + b.height * 0.42) }

  /* ------------------------------------------------------------ the walls, cut open */
  build() {
    if (this.scene) return; const s = (this.scene = new THREE.Scene()), cream = new THREE.MeshLambertMaterial({ color: '#f3d9b0' }), box = (x0, y0, z0, x1, y1, z1, m) => { const q = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m); q.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); s.add(q); return q }
    for (const id of IN) { const [x0, z0, x1, z1] = rect(id, ROOMS[id].size), k = 0.09; box(x0 - k, TABLE, z0 - k, x1 + k, -0.03, z1 + k, cream) }
    // the cut edge of every wall, so that they have some thickness. Only the ones you look past, not the ones that would be in the way
    this.caps = IN.flatMap((id) => { const [x0, z0, x1, z1] = rect(id, ROOMS[id].size), k = 0.085, cuts = Object.values(DOORS).filter((o) => o.a === id || o.b === id); return [[x0 - k, z0 - k, x1 + k, z0, 0, -1], [x0 - k, z1, x1 + k, z1 + k, 0, 1], [x0 - k, z0, x0, z1, -1, 0], [x1, z0, x1 + k, z1, 1, 0]].map(([p, r, u, v, nx, nz]) => { const m = box(p, 0, r, u, 1, v, cream); m.userData.n = [nx, nz]; m.userData.id = id; m.userData.cuts = cuts; return m }) })
    this.lamp = new THREE.DirectionalLight('#fff', 2); this.lamp.position.set(-6, 14, 16); this.air = new THREE.HemisphereLight('#fff', '#9a9580', 1); s.add(this.lamp, this.air)
    this.w.r.compileAsync(s, this.w.cam).catch(() => {})
  }
  draw(r, cam) {
    const [lamp, k, all] = MOOD[this.w.raining ? 'rain' : this.w.time] ?? MOOD.rain, e = 0.06; this.lamp.color.lerp(TO.set(lamp), e); this.lamp.intensity += (k - this.lamp.intensity) * e; this.air.intensity += (all - this.air.intensity) * e
    for (const m of this.caps) { const [nx, nz] = m.userData.n, near = nx * (cam.position.x - m.position.x) + nz * (cam.position.z - m.position.z) > 0, h = Math.min(this.cut, ROOMS[m.userData.id].h); m.visible = this.cut < 5; const t = near ? 0.03 : h; m.scale.y = t; m.position.y = t / 2 - 0.02 }
    r.render(this.scene, cam)
  }
  /** Out of doors without the back of the house, which would stand in the way. */
  yard(id) { const r = rect(id, ROOMS[id].size); return Math.abs(r[1] - 5.6) < Math.abs(r[3] - 5.6) ? [-890, r[1] + 0.46, 890, 890] : [-890, -890, 890, r[3] - 0.46] }
  rooms() { const w = this.w; return ALL.filter((id) => w.rooms[id]?.ready).map((id) => ({ id, rect: [-1, -1, 1, 1], depth: 0 })) }
}
const TO = new THREE.Color()
