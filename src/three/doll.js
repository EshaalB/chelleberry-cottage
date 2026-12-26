// The house as a doll's house: the same rooms, seen from outside, standing open on a table. Nothing is loaded and nothing is a copy.
// What you see is the house itself, so whatever you move here has moved when you lean back in.
import * as THREE from 'three'
import { DOORS, ROOMS, point, rect, toLocal } from './plan'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = (k) => k * k * (3 - 2 * k)
const IN = ['hall', 'living', 'bath', 'kitchen'], ALL = [...IN, 'garden', 'porch'], MID = [4.3, 0.6, 5.6], TABLE = -1, HIGH = 9, LOW = 1.42
/** The room behind the table: how dark, what the lamp over it is like, and how much comes from all round. */
const MOOD = { rain: ['#33283c', '#ffc890', 2.3, 0.55], dark: ['#33283c', '#ffc890', 2.3, 0.55], night: ['#1c1428', '#ff9f5c', 1.5, 0.28], day: ['#f0c49c', '#fff0d4', 3.4, 1.5], sunset: ['#b8684c', '#ffc08a', 2.9, 0.8] }

export class Doll {
  constructor(w) { this.w = w; this.on = false; this.yaw = 2.6; this.pitch = 0.82; this.far = 1; this.mid = [...MID]; this.cut = HIGH; this.roofK = 0; this.held = null }
  /** Outside the house, or on the way there or back. */
  get out() { return this.on || Boolean(this.going) }
  get full() { return this.w.portrait ? 34 : 21 }

  /* ------------------------------------------------------------ in and out */
  /** Backwards, up through the roof and out, until the whole house is in front of you. */
  async enter() {
    const w = this.w; if (this.out || w.climb || !IN.every((r) => w.rooms[r]?.ready)) return false
    if (w.seat) w.stand(); w.pets.stop(); w.pets.arms && w.pets.down(); w.hands.held && w.hands.drop(); w.level = 0; w.foot = 0
    this.build(); this.on = true; this.yaw = Math.round((w.me.yaw + Math.PI) / (Math.PI / 2)) * (Math.PI / 2) + 0.32; this.pitch = 0.82; this.far = 1; this.mid = [...MID]; this.#hide(true)
    w.go('doll'); if (w.blend) w.blend.sec = 2.1; w.hooks.sound?.('cloth'); this.lift(0, 1.6); this.walls(LOW, 1.9)
    w.emit(); return true
  }
  /** Down into a room, to stand at a place in it, looking the way you were looking. */
  async lean(room, x, z) {
    const w = this.w, h = w.house; if (!this.on) return; this.on = false; this.going = true; this.let()
    if (!room) { room = w.place; x = w.me.x; z = w.me.z } else { // the nearest bit of floor you could stand on
      let to = null; for (let r = 0; r < 4 && !to; r += 0.12) for (let i = 0; i < 20 && !to; i++) { const a = i * 0.314, p = x + Math.cos(a) * r, q = z + Math.sin(a) * r; if (h.room(p, q) === room && h.free(p, q)) to = [p, q] }
      if (to) [x, z] = to; else { room = w.place; x = w.me.x; z = w.me.z } }
    const b = rect(room, ROOMS[room].size), cx = (b[0] + b[2]) / 2, cz = (b[1] + b[3]) / 2, back = this.yaw + Math.PI, away = Math.sin(back) * (cx - x) + Math.cos(back) * (cz - z) // not with your nose to a wall
    Object.assign(w.me, { x, z, yaw: away < -0.4 ? Math.atan2(cx - x, cz - z) : back, pitch: -0.06 }); Object.assign(w, { place: room, level: 0, foot: 0, vel: 0 })
    w.go(null); if (w.blend) w.blend.sec = 1.9; this.walls(HIGH, 1.7); w.hooks.sound?.('cloth'); w.emit()
    await w.wait(1.95); this.going = false; this.#hide(false); for (const r of ALL) w.dirty.add(r); w.emit(); w.wake()
  }
  #hide(v) {
    const w = this.w, set = (g) => { if (g) g.visible = !v }; set(w.beams); set(w.woods); set(w.haze); set(w.beam); for (const id of ['garden', 'porch']) { const s = w.rooms[id]?.weather; if (s) set(s.sky.parent) }
    this.shy ??= w.glass.map((g) => g); this.shy.forEach(set)
  }
  walls(to, sec = 0.7) { const a = Math.min(this.cut, 3.8), b = to, w = this.w; this.low = to < 3; return w.animate(sec, (k) => { this.cut = a + (Math.min(b, 3.8) - a) * ease(k); if (k === 1) this.cut = b; w.wake() }, 'doll-walls') }
  /** The roof: 1 on the house, 0 beside it on the table. */
  lift(to, sec = 1.3) { const a = this.roofK, w = this.w, f = this.far, m = [...this.mid]; if (to && f < 0.95) w.animate(sec, (k) => { this.far = f + (1 - f) * ease(k); this.mid = m.map((v, i) => v + (MID[i] - v) * ease(k)) }, 'doll-back'); this.roofOn = to > 0.5; return w.animate(sec, (k) => { this.roofK = a + (to - a) * ease(k); w.wake() }, 'doll-roof') }

  /* ------------------------------------------------------------ looking */
  pose() {
    const d = this.full * this.far, c = Math.cos(this.pitch), [x, y, z] = this.mid
    return { pos: [x + Math.sin(this.yaw) * c * d, y + Math.sin(this.pitch) * d, z + Math.cos(this.yaw) * c * d], tgt: [x, y, z], fov: this.w.portrait ? 36 : 32, sx: 0, sy: 0, near: this.on ? Math.min(1, d * 0.2) : 0.3 }
  }
  turn(dx, dy) { this.yaw -= dx * 0.006; this.pitch = clamp(this.pitch + dy * 0.005, 0.22, 1.45); this.w.wake() }
  /** Nearer or further, towards the point under the pointer. */
  zoom(k, at) {
    const was = this.far; this.far = clamp(this.far * k, 0.16, 1.5); const f = 1 - this.far / was
    if (at && f > 0) this.#to([this.mid[0] + (at.x - this.mid[0]) * f, 0, this.mid[2] + (at.z - this.mid[2]) * f]); else if (f < 0) this.#to(this.mid.map((v, i) => v + (MID[i] - v) * Math.min(1, -f * 0.6))); this.w.wake()
  }
  slide(dx, dy) { const k = this.full * this.far * 0.0011, s = Math.sin(this.yaw), c = Math.cos(this.yaw); this.#to([this.mid[0] - (dx * c + dy * s) * k, 0, this.mid[2] + (dx * s - dy * c) * k]); this.w.wake() }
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
    const near = this.full * this.far * 0.004 // small things are easier to take hold of than to see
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
    const H = this.held, w = this.w; if (!H) return; const s = this.#under(this.ray(x, y)); if (s) H.at = s
    if (!H.at) return w.wake(); const { room, x: a, y: h, z: b } = H.at, r = H.it ? w.hands.clear(room, [a, h, b], H.it, 0.4) : null
    H.to = H.it ? r && { room, x: r[0], y: r[1], z: r[2] } : w.pets.fits(H.pet, room, a, h, b); H.up = Math.min(1, H.up + 0.25)
    const over = H.to ?? H.at; if (H.it) w.hands.hover(H.it, over.room, [over.x, over.y + 0.12, over.z]); else w.pets.hover(H.pet, over.room, over.x, over.y + 0.12, over.z)
    w.hands.ring(H.to ? { room: over.room, x: over.x, y: over.y, z: over.z } : null, H.it?.r ?? 0.13); w.wake()
  }
  /** Lets go. If it can't stand there it goes back where it was. */
  let() {
    const H = this.held, w = this.w; if (!H) return; this.held = null; w.hands.ring(null)
    if (H.it) w.hands.release(H.it, H.to); else w.pets.release(H.pet, H.to); w.hooks.sound?.(H.it?.down ?? 'set-down'); w.keep(); w.emit(); w.wake()
  }

  /* ------------------------------------------------------------ the table */
  build() {
    if (this.scene) return; const s = (this.scene = new THREE.Scene()), mat = (color, o) => new THREE.MeshLambertMaterial({ color, ...o }), add = (g, m, p = [0, 0, 0]) => { const q = new THREE.Mesh(g, m); q.position.set(...p); s.add(q); return q }
    // planks, drawn once
    const c = Object.assign(document.createElement('canvas'), { width: 1024, height: 1024 }), x = c.getContext('2d'); for (let i = 0; i < 12; i++) { const L = 42 + ((i * 37) % 11); x.fillStyle = `hsl(${22 + (i * 5) % 7} 46% ${L}%)`; x.fillRect(0, i * 85.4, 1024, 86); x.globalAlpha = 0.07; for (let j = 0; j < 14; j++) { x.fillStyle = j % 3 ? '#5b2f16' : '#ffd9a0'; x.fillRect(0, i * 85.4 + ((j * 53 + i * 17) % 84), 1024, 2 + (j % 5)) } x.globalAlpha = 1; x.fillStyle = '#4a2612'; x.fillRect(0, i * 85.4, 1024, 3) }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; this.top = add(new THREE.CircleGeometry(44, 72).rotateX(-Math.PI / 2), mat('#fff', { map: t }), [4.3, TABLE, 8.5])
    const g = document.createElement('canvas'); g.width = g.height = 128; const q = g.getContext('2d'); q.filter = 'blur(9px)'; q.fillStyle = '#000'; q.fillRect(26, 18, 76, 92); const shade = add(new THREE.PlaneGeometry(22, 38).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(g), transparent: true, opacity: 0.62, depthWrite: false }), [4.8, TABLE + 0.015, 9.6]); shade.renderOrder = 1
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
    this.lamp = new THREE.DirectionalLight('#fff', 2); this.lamp.position.set(-6, 14, 16); this.air = new THREE.HemisphereLight('#fff', '#b87850', 1); s.add(this.lamp, this.air); this.backdrop = new THREE.Color()
    this.w.r.compileAsync(s, this.w.cam).catch(() => {})
  }
  /** What the picture starts with, before any of the rooms. */
  colour() { const [back] = MOOD[this.w.raining ? 'rain' : this.w.time] ?? MOOD.rain; return this.backdrop.lerp(TO.set(back), this.first ? 0.06 : (this.first = 1)) }
  draw(r, cam) {
    const [, lamp, k, all] = MOOD[this.w.raining ? 'rain' : this.w.time] ?? MOOD.rain, e = 0.06; this.lamp.color.lerp(TO.set(lamp), e); this.lamp.intensity += (k - this.lamp.intensity) * e; this.air.intensity += (all - this.air.intensity) * e
    for (const m of this.caps) { const [nx, nz] = m.userData.n, near = nx * (cam.position.x - m.position.x) + nz * (cam.position.z - m.position.z) > 0, h = Math.min(this.cut, ROOMS[m.userData.id].h); m.visible = this.cut < 5; const t = near ? 0.03 : h; m.scale.y = t; m.position.y = t / 2 - 0.02 }
    const u = this.roofK, a = Math.sin(clamp(u, 0, 1) * Math.PI) * 2.2; this.roof.position.set(-15.5 * (1 - u), (1 - u) * (TABLE - 2.72) + a, 2.5 * (1 - u)); this.roof.rotation.set(0, (1 - u) * 0.22, 0); this.roof.visible = this.on || u < 0.5
    r.render(this.scene, cam)
  }
  /** The garden and the deck without the back and the front of the house, which would stand in the way. */
  yard(id) { const r = rect(id, ROOMS[id].size), near = this.w.eyeRoom === id && !this.on ? 0 : 0.46; return Math.abs(r[1] - 5.6) < Math.abs(r[3] - 5.6) ? [r[0], r[1] + near, r[2], r[3]] : [r[0], r[1], r[2], r[3] - near] }
  rooms() { const w = this.w; return ALL.filter((id) => w.rooms[id]?.ready).map((id) => ({ id, rect: [-1, -1, 1, 1], depth: 0 })) }
}
const TO = new THREE.Color()
