// The house as a doll's house: the same rooms, seen from outside, standing open. Nothing is loaded and nothing is a copy.
// What you see is the house itself, so whatever you move here has moved when you lean back in.
import * as THREE from 'three'
import { DOORS, ROOMS, point, rect, toLocal, worldBox } from './plan'
import { cover, snap } from './sets'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = (k) => k * k * (3 - 2 * k)
const IN = ['hall', 'living', 'bath', 'kitchen'], ALL = [...IN, 'garden', 'porch'], MID = [4.3, 0.6, 7.4], TABLE = -1, HIGH = 9, LOW = 1.42, LENS = 12, GRID = 0.25
/** The room behind the table: how dark, what the lamp over it is like, and how much comes from all round. */
const MOOD = { rain: ['#71808a', '#dfe6ee', 2, 1], dark: ['#71808a', '#dfe6ee', 2, 1], night: ['#28323d', '#9fb4d0', 1.1, 0.5], day: ['#d3cdb6', '#fff0d4', 3, 1.5], sunset: ['#cf9f7c', '#ffc08a', 2.7, 0.9] }

export class Doll {
  constructor(w) { this.w = w; this.on = false; this.yaw = 2.6; this.pitch = 0.82; this.far = 1; this.mid = [...MID]; this.cut = HIGH; this.roofK = 0; this.held = null }
  /** Outside the house, or on the way there or back. */
  get out() { return this.on || Boolean(this.going) }
  get full() { return 72 * Math.max(1, 1.25 / this.w.cam.aspect) }
  /** How much of the world the picture is high, in metres. The lens is so long, and so far off, that lines which run side by side stay side by side, as on a plan. */
  get span() { return 2 * this.full * this.far * Math.tan(LENS * Math.PI / 360) }

  /* ------------------------------------------------------------ in and out */
  /** Backwards, up through the roof and out, until the whole house is in front of you. */
  async enter() {
    const w = this.w; if (this.out || w.climb || !IN.every((r) => w.rooms[r]?.ready)) return false
    w.halt(); if (w.seat) w.stand(); w.pets.stop(); w.pets.arms && w.pets.down(); w.hands.held && w.hands.drop(); w.level = 0; w.foot = 0
    this.build(); this.on = true; this.yaw = Math.round((w.me.yaw + Math.PI) / (Math.PI / 2)) * (Math.PI / 2) + 0.32; this.pitch = 0.82; this.far = 1; this.mid = [...MID]; this.#hide(true)
    this.look = null; this.planK = 0; w.go('doll'); if (w.blend) w.blend.sec = 2.1; w.hooks.sound?.('cloth'); this.lift(0, 1.6); this.walls(LOW, 1.9)
    w.emit(); return true
  }
  /** Down into a room, to stand at a place in it, looking the way you were looking. */
  async lean(room, x, z) {
    const w = this.w, h = w.house; if (!this.on) return; this.on = false; this.going = true; this.let()
    this.furnish(false); if (!room) { room = w.place; x = w.me.x; z = w.me.z } { // furniture may stand there now, so look again: the nearest bit of floor you could stand on
      let to = null; for (let r = 0; r < 4 && !to; r += 0.12) for (let i = 0; i < 20 && !to; i++) { const a = i * 0.314, p = x + Math.cos(a) * r, q = z + Math.sin(a) * r; if (h.room(p, q) === room && h.free(p, q)) to = [p, q] }
      if (to) [x, z] = to; else { room = w.place; x = w.me.x; z = w.me.z } }
    const b = rect(room, ROOMS[room].size), cx = (b[0] + b[2]) / 2, cz = (b[1] + b[3]) / 2, back = this.yaw + Math.PI, away = Math.sin(back) * (cx - x) + Math.cos(back) * (cz - z) // not with your nose to a wall
    Object.assign(w.me, { x, z, yaw: away < -0.4 ? Math.atan2(cx - x, cz - z) : back, pitch: -0.06 }); Object.assign(w, { place: room, level: 0, foot: 0, vel: 0 })
    w.go(null); if (w.blend) w.blend.sec = 1.9; this.walls(HIGH, 1.7); w.hooks.sound?.('cloth'); w.emit()
    await w.wait(1.95); this.going = false; this.#hide(false); for (const r of ALL) w.dirty.add(r); w.emit(); w.wake()
  }
  /** Roof on and sky up, for as long as it takes to work out the light in the rooms. Answers how to open it again. */
  shut() { const w = this.w, g = [w.roof, w.rafters, w.woods, ...(this.shy ?? []), w.rooms.garden?.weather?.sky.parent, w.rooms.porch?.weather?.sky.parent, w.rooms.garden?.scene?.getObjectByName('over')].filter(Boolean), was = g.map((q) => q.visible); for (const q of g) q.visible = true; return () => g.forEach((q, i) => { q.visible = was[i] }) }
  #hide(v) {
    const w = this.w, set = (g) => { if (g) g.visible = !v }; set(w.roof); set(w.rafters); set(w.woods); set(w.haze); set(w.beam); set(w.rooms.garden?.scene?.getObjectByName('over')); w.rooms.garden?.scene?.traverse((m) => { if (m.name === 'turf') m.material.color.setRGB(3.4, 3.9, 2.2).multiplyScalar(v ? 1.7 : 1) }); w.dirty.add('garden'); // with no blades standing on it, the ground has to be as light as they are
    for (const id of ['garden', 'porch']) { const s = w.rooms[id]?.weather; if (s) set(s.sky.parent) }
    this.shy ??= w.glass.map((g) => g); this.shy.forEach(set)
  }
  walls(to, sec = 0.7) { const a = Math.min(this.cut, 3.8), b = to, w = this.w; this.low = to < 3; return w.animate(sec, (k) => { this.cut = a + (Math.min(b, 3.8) - a) * ease(k); if (k === 1) this.cut = b; w.wake() }, 'doll-walls') }
  /** The roof: 1 on the house, 0 lifted off and put away. */
  lift(to, sec = 1.3) { const a = this.roofK, w = this.w, f = this.far, m = [...this.mid]; if (to && f < 0.95) w.animate(sec, (k) => { this.far = f + (1 - f) * ease(k); this.mid = m.map((v, i) => v + (MID[i] - v) * ease(k)) }, 'doll-back'); this.roofOn = to > 0.5; return w.animate(sec, (k) => { this.roofK = a + (to - a) * ease(k); w.wake() }, 'doll-roof') }

  /* ------------------------------------------------------------ looking */
  pose() {
    const d = this.full * this.far, c = Math.cos(this.pitch), low = (this.planK ?? 0) * this.span * (this.up ?? 0.17), x = this.mid[0] + Math.sin(this.yaw) * low, y = this.mid[1], z = this.mid[2] + Math.cos(this.yaw) * low // the shop covers the foot of the picture
    return { pos: [x + Math.sin(this.yaw) * c * d, y + Math.sin(this.pitch) * d, z + Math.cos(this.yaw) * c * d], tgt: [x, y, z], fov: LENS, sx: 0, sy: 0, near: this.on ? d * 0.5 : 0.3, far: d * 2 + 60 }
  }
  turn(dx, dy) { this.yaw -= dx * 0.006; this.pitch = clamp(this.pitch + dy * 0.005, 0.32, 1.5); this.w.wake() }
  /** Nearer or further, towards the point under the pointer. */
  zoom(k, at) {
    const was = this.far; this.far = clamp(this.far * k, 0.16, 1.5); const f = 1 - this.far / was
    if (at && f > 0) this.#to([this.mid[0] + (at.x - this.mid[0]) * f, 0, this.mid[2] + (at.z - this.mid[2]) * f]); else if (f < 0) this.#to(this.mid.map((v, i) => v + (MID[i] - v) * Math.min(1, -f * 0.6))); this.w.wake()
  }
  slide(dx, dy) { const k = this.span / this.w.canvas.clientHeight, s = Math.sin(this.yaw), c = Math.cos(this.yaw); this.#to([this.mid[0] - (dx * c + dy * s) * k, 0, this.mid[2] + (dx * s - dy * c) * k]); this.w.wake() }
  #to([x, , z]) { this.mid = [clamp(x, -1, 10), 0.6, clamp(z, -2, 20)] }

  /* ------------------------------------------------------------ hands */
  /** Where a line from the screen first comes to something flat to stand on: [room, x, y, z] in that room's own metres. Walls do not stop it, since the near ones are not there to be seen. */
  #under(ray, top = 1.9) {
    const w = this.w, o = ray.origin, d = ray.direction; if (d.y > -0.05) return null
    for (let y = top; y > -0.5; y -= 0.02) {
      const t = (y - o.y) / d.y, x = o.x + d.x * t, z = o.z + d.z * t, room = w.house.room(x, z); if (!room || room === 'porch' || !w.rooms[room]?.ready) continue
      const [a, b] = toLocal(room, x, z), s = w.hands.spaces[room]; if (!s?.ready) { if (y <= 0.02) return { room, x: a, y: 0, z: b }; continue }
      const h = s.under(a, b, y + 0.02); if (h !== null && y <= h + 0.02) return { room, x: a, y: h, z: b }
    }
    return null
  }
  ray(x, y) { return this.w.ray(x, y).ray }
  /** What is under the pointer: something loose, or one of the animals, or a room. */
  at(x, y) {
    const w = this.w, ray = this.ray(x, y), hit = V(), b = new THREE.Box3(), floor = this.#under(ray); let best = null, far = floor ? point(floor.room, [floor.x, floor.y, floor.z]).distanceTo(ray.origin) + 0.12 : 1e9
    const near = this.span * 0.006 // small things are easier to take hold of than to see
    for (const it of w.hands.items.values()) { if (!it.room || it.gone || it.fly || it.shut || !it.box || !it.g.visible || it.room === 'porch' || it.tool || it.box.min.y > this.cut) continue; if (ray.intersectBox(b.copy(it.box).expandByScalar(near), hit)) { const t = hit.distanceTo(ray.origin); if (t < far) { far = t; best = { it, name: it.name } } } }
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
    const H = this.held, w = this.w; if (!H) return; const s = this.#under(this.ray(x, y)); if (s) { if (this.grid) { const t = w.hands.spaces[s.room], a = Math.round(s.x / GRID) * GRID, b = Math.round(s.z / GRID) * GRID, h = t?.ready ? t.under(a, b, s.y + 0.3) : s.y; if (h !== null) Object.assign(s, { x: a, z: b, y: h }) } H.at = s } this.last = [x, y]
    if (!H.at) return w.wake(); const { room, x: a, y: h, z: b } = H.at, r = H.it ? w.hands.clear(room, [a, h, b], H.it, 0.4) : null
    H.to = H.it ? r && { room, x: r[0], y: r[1], z: r[2] } : w.pets.fits(H.pet, room, a, h, b); H.up = Math.min(1, H.up + 0.25)
    const over = H.to ?? H.at; if (H.it) w.hands.hover(H.it, over.room, [over.x, over.y + 0.12, over.z]); else w.pets.hover(H.pet, over.room, over.x, over.y + 0.12, over.z)
    w.hands.ring(H.to ? { room: over.room, x: over.x, y: over.y, z: over.z } : null, H.it?.r ?? 0.13); w.wake()
  }
  /** Turns what you hold, an eighth of the way round. */
  spin(way = 1) { const g = this.held?.it?.g; if (g) { g.rotateOnWorldAxis(V(0, 1, 0), way * Math.PI / 4); this.move(...this.last); this.w.wake() } }
  /** How far off a room has to be to be seen whole from above, over the shop. */
  #fit(w, d) { if (Math.round(this.yaw / (Math.PI / 2)) % 2) [w, d] = [d, w]; const c = this.w.canvas, high = document.querySelector('.shop')?.offsetHeight || 340, free = 1 - (high + 40) / c.clientHeight; this.up = (1 - free) / 2; return clamp(Math.max(d / free, (w * c.clientHeight) / c.clientWidth) * 1.06 / (this.span / this.far), 0.16, 1.5) }
  /** Brings one room to the middle, or the whole house. */
  frame(id) { const w = this.w, a = this.far, m = [...this.mid], r = id && rect(id, ROOMS[id].size), to = r ? [(r[0] + r[2]) / 2, 0.6, (r[1] + r[3]) / 2] : MID, f = !r ? 1 : this.plan ? this.#fit(r[2] - r[0], r[3] - r[1]) : clamp(Math.hypot(r[2] - r[0], r[3] - r[1]) / 15.5, 0.32, 1); return w.animate(w.calm ? 0.01 : 0.8, (k) => { this.far = a + (f - a) * ease(k); this.mid = m.map((v, i) => v + (to[i] - v) * ease(k)); w.wake() }, 'doll-back') }
  /** Lets go. If it can't stand there it goes back where it was. */
  let() {
    const H = this.held, w = this.w; if (!H) return; this.held = null; w.hands.ring(null)
    if (H.it) w.hands.release(H.it, H.to); else w.pets.release(H.pet, H.to); w.hooks.sound?.(H.it?.down ?? 'set-down'); w.keep(); w.emit(); w.wake()
  }

  /* ------------------------------------------------------------ furniture */
  /** Straight down, like a plan, with half metres marked on the floors. */
  furnish(on) {
    if (Boolean(this.plan) === on) return; const w = this.w; this.putDown(); this.pickOut(null); this.plan = on
    if (on) for (const id of [...IN, 'garden']) { const o = w.rooms[id]; if (!o?.ready) continue; const [x0, z0, x1, z1] = ROOMS[id].size, p = []; for (let x = Math.ceil(x0 * 2) / 2; x < x1; x += 0.5) p.push(x, 0, z0, x, 0, z1); for (let z = Math.ceil(z0 * 2) / 2; z < z1; z += 0.5) p.push(x0, 0, z, x1, 0, z)
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); const l = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: id === 'garden' ? '#fff6dc' : '#ffe9c4', transparent: true, opacity: 0.2, depthWrite: false })); l.position.y = 0.022; l.userData.air = true; l.renderOrder = 1; o.root.add(l); (this.lines ??= []).push(l) }
    else { this.lines?.forEach((l) => { l.removeFromParent(); l.geometry.dispose(); l.material.dispose() }); this.lines = null }
    if (!this.on) return; const a = this.yaw, b = Math.round(a / (Math.PI / 2)) * (Math.PI / 2), p = this.pitch, q = on ? 1.5 : 0.82; w.animate(w.calm ? 0.01 : 0.7, (k) => { this.yaw = a + (b - a) * ease(k); this.pitch = p + (q - p) * ease(k); this.planK = on ? ease(k) : 1 - ease(k); w.wake() }, 'doll-tilt')
  }
  /** The piece of furniture under the pointer. */
  pieceAt(x, y) {
    const ray = this.ray(x, y), hit = V(); let best = null, far = 1e9
    for (const p of this.w.sets.all()) { const [a, b, c, d] = cover(p.size, p.at), box = worldBox(p.room, [a, 0, b], [c, Math.min(p.tall, this.cut), d]); if (ray.intersectBox(box, hit)) { const t = hit.distanceTo(ray.origin); if (t < far) { far = t; best = p } } }
    return best
  }
  /** Where the pointer is on the floor. */
  #floorAt(x, y) { const r = this.ray(x, y), t = -r.origin.y / r.direction.y, a = r.origin.x + r.direction.x * t, b = r.origin.z + r.direction.z * t, room = this.w.house.room(a, b); if (!room || !this.w.rooms[room]?.ready) return null; const [u, v] = toLocal(room, a, b); return { room, x: u, z: v } }
  /** A tint over what is chosen: pale while it only is, green where it may stand, red where it may not. */
  #mark(p, col) {
    this.tint ??= Object.assign(new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.42, depthTest: false, depthWrite: false, toneMapped: false })), { renderOrder: 9 }); this.tint.userData.air = true
    if (!p) { this.tint.removeFromParent(); return this.w.wake() } const root = this.w.rooms[p.room].root; if (this.tint.parent !== root) root.add(this.tint)
    const [a, b, c, d] = cover(p.size, p.at); this.tint.position.set((a + c) / 2, p.tall + 0.02, (b + d) / 2); this.tint.scale.set(c - a + 0.06, 1, d - b + 0.06); this.tint.material.color.set(col); this.w.wake()
  }
  pickOut(id) { this.sel = id; const p = id && this.w.sets.piece(id); this.#mark(p?.g ? p : null, '#fff1cf') }
  /** Takes hold of a piece, with whatever stands on it. */
  lift1(p, x, y) {
    const f = this.#floorAt(x, y), w = this.w; if (!f || this.piece) return false; const list = w.sets.riders(p); this.piece = { p, list, from: p.at, home: p.room, off: f.room === p.room ? [f.x - p.at.x, f.z - p.at.z] : [0, 0], why: null }
    this.sel = p.id; w.hooks.sound?.('chair'); this.#mark(p, '#a9dc8c'); return true
  }
  slide1(x, y) {
    const H = this.piece, f = H && this.#floorAt(x, y); if (!f) return H?.why; const w = this.w, flip = ROOMS[f.room].r !== ROOMS[H.home].r, s = flip ? -1 : 1, to = { x: snap(f.x - H.off[0] * s), z: snap(f.z - H.off[1] * s), k: (H.from.k + (flip ? 2 : 0)) % 4 }
    if (f.room === H.p.room && to.x === H.p.at.x && to.z === H.p.at.z) return H.why; if (f.room !== H.p.room && (H.p.set || H.list.length)) { H.why = H.p.set ? 'It belongs in its own room' : 'Clear it first, to carry it to another room'; this.#mark(H.p, '#ef8f7c'); return H.why }
    if (f.room !== H.p.room) { w.rooms[f.room].root.add(H.p.g); w.dirty.add(H.p.room); H.p.room = f.room } w.sets.shift(H.p, to, H.list); H.why = w.sets.bad(H.p, f.room, to); this.#mark(H.p, H.why ? '#ef8f7c' : '#a9dc8c'); return H.why
  }
  /** Down it goes, or back where it was. Answers why not, if it could not. */
  putDown() {
    const H = this.piece, w = this.w; if (!H) return null; this.piece = null; const { p, from, list } = H, why = H.why, same = p.at.x === from.x && p.at.z === from.z && p.room === H.home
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
    const p = this.sel && this.w.sets.piece(this.sel), w = this.w; if (!p || this.piece) return null; const s = Math.sin(this.yaw), c = Math.cos(this.yaw), f = ROOMS[p.room].r ? -1 : 1, from = p.at, list = w.sets.riders(p), to = { x: snap(from.x + Math.round(dx * c + dy * s) * 0.1 * f), z: snap(from.z + Math.round(-dx * s + dy * c) * 0.1 * f), k: from.k }, why = w.sets.bad(p, p.room, to)
    if (!why) { w.sets.shift(p, to, list); this.#stay(p, from, list) } this.pickOut(p.id); return why
  }
  /** One of the house's own pieces goes back to its first place. */
  home1() { const w = this.w, p = this.sel && w.sets.piece(this.sel); if (!p?.set) return null; const to = w.sets.first(p.set), from = p.at, why = w.sets.bad(p, p.room, to); if (why) return why; const list = w.sets.riders(p); w.sets.shift(p, to, list); this.#stay(p, from, list); this.pickOut(p.id); return null }
  /** The middle of what you are looking at, on the floor. */
  get centre() { const b = this.w.canvas.getBoundingClientRect(); return this.#floorAt(b.left + b.width / 2, b.top + b.height * 0.42) }

  /* ------------------------------------------------------------ the table */  /* ------------------------------------------------------------ the table */
  build() {
    if (this.scene) return; const s = (this.scene = new THREE.Scene()), mat = (color, o) => new THREE.MeshLambertMaterial({ color, ...o }), add = (g, m, p = [0, 0, 0]) => { const q = new THREE.Mesh(g, m); q.position.set(...p); s.add(q); return q }
    // plain ground in the colour of the backdrop, so that nothing round the house asks to be looked at
    this.top = add(new THREE.CircleGeometry(220, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial(), [4.3, TABLE, 8.5])
    const g = document.createElement('canvas'); g.width = g.height = 128; const q = g.getContext('2d'); q.filter = 'blur(9px)'; q.fillStyle = '#000'; q.fillRect(26, 18, 76, 92); const shade = add(new THREE.PlaneGeometry(22, 38).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(g), transparent: true, opacity: 0.4, depthWrite: false }), [4.8, TABLE + 0.015, 9.6]); shade.renderOrder = 1
    // the board it stands on, and a tray of earth for the garden
    const cream = mat('#f3d9b0'), earth = mat('#7a4a30'), box = (x0, y0, z0, x1, y1, z1, m) => add(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m, [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2])
    for (const id of IN) { const [x0, z0, x1, z1] = rect(id, ROOMS[id].size), k = 0.09; box(x0 - k, TABLE, z0 - k, x1 + k, -0.03, z1 + k, cream) } const [a, b, d, e] = rect('garden', ROOMS.garden.size)
    box(a - 0.15, TABLE, b, a, 0.02, e + 0.15, earth); box(d, TABLE, b, d + 0.15, 0.02, e + 0.15, earth); box(a, TABLE, e, d, 0.02, e + 0.15, earth)
    // the cut edge of every wall, so that they have some thickness. Only the ones you look past, not the ones that would be in the way
    this.caps = IN.flatMap((id) => { const [x0, z0, x1, z1] = rect(id, ROOMS[id].size), k = 0.085, cuts = Object.values(DOORS).filter((o) => o.a === id || o.b === id); return [[x0 - k, z0 - k, x1 + k, z0, 0, -1], [x0 - k, z1, x1 + k, z1 + k, 0, 1], [x0 - k, z0, x0, z1, -1, 0], [x1, z0, x1 + k, z1, 1, 0]].map(([p, r, u, v, nx, nz]) => { const m = box(p, 0, r, u, 1, v, cream); m.userData.n = [nx, nz]; m.userData.id = id; m.userData.cuts = cuts; return m }) })
    // the roof: two gables, tiled
    const roof = (this.roof = new THREE.Group()), red = new THREE.InstancedMesh(new THREE.BoxGeometry(0.33, 0.05, 0.42), mat('#ffffff'), 2600), m4 = new THREE.Matrix4(), C = new THREE.Color(); let n = 0
    for (const [x0, x1, z0, z1] of [[-0.95, 10.2, -0.45, 5.6], [-1.4, 8.05, 5.35, 10.85]]) {
      const mid = (z0 + z1) / 2, run = (z1 - z0) / 2, rise = 1.75, y0 = 2.85, sl = Math.atan2(rise, run), len = Math.hypot(run, rise), rows = Math.ceil(len / 0.32), cols = Math.floor((x1 - x0) / 0.34)
      for (const sd of [-1, 1]) for (let r = 0; r < rows; r++) for (let i = 0; i < cols && n < 2600; i++) { const f = (r + 0.5) / rows; m4.makeRotationX(sd * (sl + 0.07)); m4.setPosition(x0 + (i + 0.5 + (r % 2 ? 0.25 : -0.05)) * 0.34, y0 + rise * f + 0.04, mid + sd * run * (1 - f)); red.setMatrixAt(n, m4); red.setColorAt(n++, C.setHSL(0.02 + ((i * 7 + r * 13) % 5) * 0.006, 0.42, 0.3 + ((i * 11 + r * 5) % 7) * 0.012)) }
      for (const [w, col] of [[x0 + 0.42, '#f3d9b0'], [x1 - 0.42, '#f3d9b0']]) { const sh = new THREE.Shape([new THREE.Vector2(-run + 0.3, 0), new THREE.Vector2(run - 0.3, 0), new THREE.Vector2(0, rise - 0.17)]), p = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.08, bevelEnabled: false }).rotateY(Math.PI / 2), mat(col)); p.position.set(w, y0 - 0.02, mid); roof.add(p) }
      const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, x1 - x0, 12).rotateZ(Math.PI / 2), mat('#7c3f30')); ridge.position.set((x0 + x1) / 2, y0 + rise + 0.05, mid); roof.add(ridge)
    }
    red.count = n; roof.add(red); const stack = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.9, 0.62), mat('#96604c')), lip = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.16, 0.76), cream); stack.position.set(9.3, 4.6, 3.55); lip.position.set(9.3, 5.55, 3.55); roof.add(stack, lip); s.add(roof)
    this.lamp = new THREE.DirectionalLight('#fff', 2); this.lamp.position.set(-6, 14, 16); this.air = new THREE.HemisphereLight('#fff', '#9a9580', 1); s.add(this.lamp, this.air); this.backdrop = new THREE.Color()
    this.w.r.compileAsync(s, this.w.cam).catch(() => {})
  }
  /** What the picture starts with, before any of the rooms. */
  colour() { const [back] = MOOD[this.w.raining ? 'rain' : this.w.time] ?? MOOD.rain; return this.backdrop.lerp(TO.set(back), this.first ? 0.06 : (this.first = 1)) }
  draw(r, cam) {
    const [, lamp, k, all] = MOOD[this.w.raining ? 'rain' : this.w.time] ?? MOOD.rain, e = 0.06; this.lamp.color.lerp(TO.set(lamp), e); this.lamp.intensity += (k - this.lamp.intensity) * e; this.air.intensity += (all - this.air.intensity) * e
    for (const m of this.caps) { const [nx, nz] = m.userData.n, near = nx * (cam.position.x - m.position.x) + nz * (cam.position.z - m.position.z) > 0, h = Math.min(this.cut, ROOMS[m.userData.id].h); m.visible = this.cut < 5; const t = near ? 0.03 : h; m.scale.y = t; m.position.y = t / 2 - 0.02 }
    const u = this.roofK, a = Math.sin(clamp(u, 0, 1) * Math.PI) * 2.2; this.roof.position.set(-7 * (1 - u), 5 * (1 - u) + a, 0); this.roof.visible = u > 0.04 // up and away
    this.top.material.color.copy(this.backdrop); r.render(this.scene, cam)
  }
  /** The garden and the deck without the back and the front of the house, which would stand in the way. */
  yard(id) { const r = rect(id, ROOMS[id].size), near = this.w.eyeRoom === id && !this.on ? 0 : 0.46; return Math.abs(r[1] - 5.6) < Math.abs(r[3] - 5.6) ? [r[0], r[1] + near, r[2], r[3]] : [r[0] - 0.12, r[1] - 0.12, r[2] + 0.12, r[3] - near] }
  rooms() { const w = this.w; return ALL.filter((id) => w.rooms[id]?.ready).map((id) => ({ id, rect: [-1, -1, 1, 1], depth: 0 })) }
}
const TO = new THREE.Color()
