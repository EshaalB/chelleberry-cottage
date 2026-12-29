// Dust, spills and mud, and getting rid of them. Dust comes back a little every day; the other two are your own doing.
import * as THREE from 'three'
import { rng } from './geo'
import { canvasTex } from './fx'
import { ROOMS, worldBox, toLocal, toWorld } from './plan'
import { DINE } from './kitchen'
import { TABLE as T } from './living'

const SMALL = new THREE.Vector3(0.1, 0.1, 0.1), MOST = 6, SHOWN = 0.12 // spills at a time; less than this is clean
// id, room, [x, height, z], [half width, half depth], what it is called
const SPOTS = [
  ['coffee', 'living', [T.x + 0.02, T.y, T.z + 0.02], [0.3, 0.26], 'coffee table'], ['mantel', 'living', [8.62, 0.95, 3.55], [0.05, 0.42], 'mantelpiece'], ['robe', 'living', [1.5, 0.003, 2.9], [0.6, 0.42], 'floor'], ['corner', 'living', [2.75, 0.003, 4.75], [0.5, 0.36], 'floor'],
  ['dine', 'kitchen', [DINE.x, 0.745, DINE.z], [0.3, 0.3], 'table'], ['tiles', 'kitchen', [1.75, 0.003, 2.4], [0.6, 0.55], 'floor'], ['bathfloor', 'bath', [2.0, 0.004, 2.15], [0.55, 0.42], 'floor'], ['hallfloor', 'hall', [1.0, 0.004, 0.95], [0.5, 0.42], 'floor'],
]
const day = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5)
let art = null
/** Three drawings, white on nothing, so each mark can have its own colour. */
const looks = () => (art ??= Object.fromEntries([['dust', 5], ['spill', 9], ['mud', 14], ['wet', 21]].map(([kind, seed]) => [kind, canvasTex(256, 256, (g) => {
  const r = rng(seed), dot = (x, y, s, a) => { g.fillStyle = `rgba(255,255,255,${a})`; g.beginPath(); g.ellipse(x, y, s, s * r(0.6, 1), r(3), 0, 7); g.fill() }
  if (kind === 'dust') {
    for (let i = 0; i < 90; i++) { const a = r(6.28), q = Math.sqrt(r()) * 84, x = 128 + Math.cos(a) * q, y = 128 + Math.sin(a) * q, s = r(12, 34), l = g.createRadialGradient(x, y, 0, x, y, s); l.addColorStop(0, 'rgba(255,255,255,.2)'); l.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = l; g.fillRect(x - s, y - s, s * 2, s * 2) }
    for (let i = 0; i < 900; i++) { const a = r(6.28), q = Math.pow(r(), 0.7) * 118; dot(128 + Math.cos(a) * q, 128 + Math.sin(a) * q, r(0.4, 1.3), r(0.2, 0.7)) }
    g.lineWidth = 0.8; for (let i = 0; i < 26; i++) { const x = r(50, 206), y = r(50, 206); g.strokeStyle = `rgba(255,255,255,${r(0.25, 0.6)})`; g.beginPath(); g.moveTo(x, y); g.bezierCurveTo(x + r(-14, 14), y + r(-14, 14), x + r(-14, 14), y + r(-14, 14), x + r(-18, 18), y + r(-18, 18)); g.stroke() }
  } else if (kind === 'wet') { // one pass of a mop: a little darker, with the light lying along it
    g.filter = 'blur(9px)'; g.fillStyle = 'rgba(66,54,46,.62)'; g.beginPath(); g.ellipse(128, 128, 98, 78, 0, 0, 7); g.fill(); g.filter = 'blur(3px)'; g.lineCap = 'round'
    for (let i = 0; i < 15; i++) { const y = 72 + i * 8, w = Math.sqrt(1 - ((y - 128) / 82) ** 2) * 84; g.strokeStyle = `rgba(238,240,236,${r(0.1, 0.5)})`; g.lineWidth = r(1.5, 5); const x = 128 - w * r(0.3, 1); g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(128, y + r(-7, 7), 128 + w * r(0.2, 1), y); g.stroke() } g.filter = 'none'
  } else if (kind === 'spill') {
    g.filter = 'blur(2px)'; dot(128, 128, 62, 1); for (let i = 0; i < 16; i++) { const a = r(6.28), q = r(44, 68); dot(128 + Math.cos(a) * q, 128 + Math.sin(a) * q, r(10, 24), 1) } g.filter = 'none'
    for (let i = 0; i < 26; i++) { const a = r(6.28), q = r(82, 120); dot(128 + Math.cos(a) * q, 128 + Math.sin(a) * q, r(1, 5), 0.9) }
  } else for (let i = 0; i < 4; i++) { // the print of a boot, left, right, left, right, fainter as it goes
    const x = i % 2 ? 152 : 104, y = 218 - i * 60, a = 0.95 - i * 0.2
    for (let j = 0; j < 70; j++) { const u = r(-1, 1), v = r(-1, 1); if (u * u + v * v < 1 && !(v > 0.25 && v < 0.42)) dot(x + u * 13, y + v * 26, r(1.5, 5), a * r(0.35, 0.8)) }
  }
}) ])))

export class Grub {
  constructor(world) { this.w = world; this.day = day(); this.k = { coffee: 0.75, tiles: 0.8, corner: 0.7, bathfloor: 0.6, mantel: 0.6 }; this.spills = []; this.marks = new Map() }
  build(room) { for (const [id, r, p, s, name] of SPOTS) if (r === room) this.#mark(id, room, p, s, name, 'dust', '#a3957e'); this.spills.forEach((s) => s.room === room && this.#spill(s)) }
  #mark(id, room, p, [a, b], name, kind, col, ry = 0) {
    const o = this.w.rooms[room]; if (!o?.root || this.marks.has(id)) return
    const m = new THREE.Mesh(new THREE.PlaneGeometry(a * 2, b * 2).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: looks()[kind], color: col, transparent: true, opacity: 0, depthWrite: false, roughness: kind === 'spill' ? 0.12 : 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }))
    m.position.set(p[0], p[1] + 0.0025, p[2]); m.rotation.y = ry; m.receiveShadow = true; m.userData.air = true; m.renderOrder = 1; o.root.add(m)
    const R = Math.min(0.4, Math.max(a, b)), e = { id, room, p, a, b, name, kind, m, target: worldBox(room, [p[0] - Math.min(a, R) * 0.8, p[1] - 0.005, p[2] - Math.min(b, R) * 0.8], [p[0] + Math.min(a, R) * 0.8, p[1] + 0.012, p[2] + Math.min(b, R) * 0.8]) }
    this.marks.set(id, e); this.#show(e)
  }
  /** What lies on a piece of furniture goes where it goes. */
  carry(room, on, go) { for (const e of this.marks.values()) if (e.room === room && on({ x: e.p[0], y: e.p[1], z: e.p[2] })) { const q = { x: e.p[0], z: e.p[2] }; go(q); const s = this.spills.find((k) => k.id === e.id), dx = q.x - e.p[0], dz = q.z - e.p[2], [a, b] = toWorld(room, dx, dz), [c, d] = toWorld(room, 0, 0); e.p = [q.x, e.p[1], q.z]; if (s) s.p = e.p; e.m.position.x = q.x; e.m.position.z = q.z; e.target.translate(new THREE.Vector3(a - c, 0, b - d)) } }
  #spill(s) { if (s.kind === 'shards') return this.#shards(s); this.#mark(s.id, s.room, s.p, [s.r, s.r * (s.kind === 'mud' ? 1.5 : 1)], s.kind === 'mud' ? 'floor' : 'spill', s.kind, s.col, s.ry) }
  /** What is left of a plate, lying about. They come flying out from the middle when it has only just happened. */
  #shards(s) {
    const o = this.w.rooms[s.room]; if (!o?.root || this.marks.has(s.id)) return
    const r = rng(s.id.charCodeAt(6) * 7 + 3), n = 17, geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, -0.7, 0.9, 0, -0.9, 0.5, 0, 1, -1, 0.16, -0.7, 0.9, 0.16, -0.9, 0.5, 0.16, 1], 3)); geo.setIndex([0, 1, 2, 5, 4, 3, 0, 3, 4, 0, 4, 1, 1, 4, 5, 1, 5, 2, 2, 5, 3, 2, 3, 0]); const flat = geo.toNonIndexed(); flat.computeVertexNormals()
    const m = new THREE.InstancedMesh(flat, new THREE.MeshStandardMaterial({ color: s.col, roughness: 0.25, side: THREE.DoubleSide }), n), t = new THREE.Object3D(), at = Array.from({ length: n }, (_, i) => { const a = r(6.28), q = Math.sqrt(r()) * 0.27; return [Math.cos(a) * q, Math.sin(a) * q, i < 6 ? r(0.017, 0.028) : r(0.005, 0.013), r(6.28), r(-0.25, 0.25), r(0.05, 0.3)] })
    const pose = (k) => { at.forEach(([x, z, b, ry, rx, up], i) => { t.position.set(x * k, 0.004 + Math.sin(k * Math.PI) * up, z * k); t.rotation.set(rx + (1 - k) * 9, ry, (1 - k) * 6); t.scale.setScalar(b); t.updateMatrix(); m.setMatrixAt(i, t.matrix) }); m.instanceMatrix.needsUpdate = true }
    m.position.set(...s.p); m.receiveShadow = true; m.userData.air = true; m.userData.moves = true; m.frustumCulled = false; o.root.add(m); pose(s.now ? 0 : 1); if (s.now) { delete s.now; this.w.animate(0.42, (k) => { pose(k); this.w.wake() }, 'shards') }
    const R = 0.2, e = { id: s.id, room: s.room, p: s.p, a: 0.26, b: 0.26, name: 'floor', kind: 'shards', m, n, target: worldBox(s.room, [s.p[0] - R, 0, s.p[2] - R], [s.p[0] + R, 0.03, s.p[2] + R]) }; this.marks.set(s.id, e); this.#show(e)
  }
  /** Something broke. What it was comes back once you have swept: there is another in the cupboard. */
  broke(it, room, x, z, col) { const y = this.w.hands.spaces[room]?.under(x, z, 0.2) ?? 0; while (this.spills.length >= MOST) this.#gone(this.spills[0].id); let n = 0; while (this.spills.some((s) => s.id === `spill-${n}`)) n++; const s = { id: `spill-${n}`, room, p: [x, Math.max(0.004, y), z], r: 0.26, col, kind: 'shards', ry: 0, it, now: true }; this.spills.push(s); this.k[s.id] = 1; this.#spill(s); this.w.keep(); this.w.emit() }
  #show(e) { const k = this.k[e.id] ?? 0; if (e.kind === 'shards') { e.m.count = Math.ceil(k * e.n); return this.w.wake() } e.m.visible = k > 0.02; e.m.material.opacity = k * (e.kind === 'dust' ? 0.5 : e.kind === 'mud' ? 0.85 : 0.68); this.w.wake() }
  /** Something ran out, or came in on your boots. Outdoors the ground takes it. World coordinates. */
  add(x, z, col, kind = 'spill', ry = 0) {
    const w = this.w, room = w.place; if (['garden', 'porch'].includes(room)) return
    const [a, b] = toLocal(room, x, z), old = this.spills.find((s) => s.room === room && s.kind === kind && Math.hypot(s.p[0] - a, s.p[2] - b) < 0.3); if (old) { this.k[old.id] = 1; const e = this.marks.get(old.id); if (e) this.#show(e); return }
    while (this.spills.length >= MOST) this.#gone(this.spills[0].id)
    let n = 0; while (this.spills.some((s) => s.id === `spill-${n}`)) n++
    const s = { id: `spill-${n}`, room, p: [a, 0.004, b], r: kind === 'mud' ? 0.32 : 0.2, col, kind, ry }; this.spills.push(s); this.k[s.id] = 1; this.#spill(s); w.keep(); w.emit()
  }
  #gone(id, back = true) { const { it } = this.spills.find((s) => s.id === id) ?? {}; if (it && back) { this.w.bin.ids = this.w.bin.ids.filter((q) => q !== it); this.w.hands.unshelve(it) } this.spills = this.spills.filter((s) => s.id !== id); const e = this.marks.get(id); if (e) { e.m.removeFromParent(); e.m.geometry.dispose(); e.m.material.dispose(); this.marks.delete(id) } delete this.k[id] }
  /** What takes a mark away: the broom for a dusty floor, the mop for what is wet or muddy on it, the cloth for the rest. */
  #needs(e) { return e.p[1] > 0.1 ? ['cloth'] : e.kind === 'shards' ? ['broom'] : e.kind === 'dust' ? ['broom', 'mop'] : e.kind === 'mud' ? ['mop'] : ['cloth', 'mop'] }
  things() {
    const w = this.w, it = w.hands.held?.it; if (w.hands.busy) return []
    if (it?.tool) return [Object.assign((this.toolT ??= { id: 'tool', now: true, target: new THREE.Box3() }), { target: this.toolT.target.setFromCenterAndSize(it.g.position, SMALL), room: w.place, label: { broom: 'Sweep', mop: 'Mop', cloth: 'Wipe', spray: 'Spray' }[it.tool], do: () => this.use() })]
    if (it) return []
    return [...this.marks.values()].filter((e) => e.room === w.place && (this.k[e.id] ?? 0) > SHOWN).map((e) => (e.t ??= { id: `clean-${e.id}`, room: e.room, target: e.target, stand: [e.p[0], e.p[2] + (e.room === 'hall' ? 0.7 : -0.75)], label: `${e.kind === 'spill' ? 'A spill' : e.kind === 'shards' ? 'Broken pieces' : e.kind === 'mud' ? 'Muddy floor' : `Dusty ${e.name}`}: fetch the ${this.#needs(e)[0]}`, do: () => { w.hooks.say?.(`The ${this.#needs(e)[0]} is in the cleaning cupboard in the kitchen. Follow the leaves`); w.guide('kitchen', 'cleaning') } }))
  }
  /** Behind a mop the floor stays wet for a while, darker and shining, and dries from the edges in. */
  #damp() {
    const w = this.w, root = w.rooms[w.place]?.root; if (!root || ROOMS[w.place].out) return
    const pool = (this.wets ??= []), m = pool.length < 16 ? new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: looks().wet, color: '#ffffff', transparent: true, opacity: 0, depthWrite: false, roughness: 0.06, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })) : pool.shift()
    const [x, z] = toLocal(w.place, ...this.#meet(0, 0.95)); m.userData.air = true; m.userData.t = 0; m.position.set(x, 0.0035 + (pool.length % 4) * 0.0003, z); m.rotation.y = w.me.yaw; m.scale.set(0.95, 1, 0.6); root.add(m); pool.push(m); w.soles = Math.max(w.soles, 0.5)
  }
  #dry(dt) { const wets = this.wets ?? []; for (let i = wets.length - 1; i >= 0; i--) { const m = wets[i]; if (m.parent) { m.userData.t += dt / 6; const t = m.userData.t, k = Math.min(1, t * 80) * Math.max(0, 1 - t) ** 0.7; m.material.opacity = 0.72 * k; m.scale.set(0.95 - t * 0.2, 1, 0.6 - t * 0.15); if (t < 0.02) this.w.wake(); if (t >= 1) { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); wets.splice(i, 1) } } } }
  /** Where the line from your eye meets a level y, in the world's metres, no further than you can reach. */
  #meet(y, far) {
    const { origin: o, direction: d } = this.w.sightline, l = Math.hypot(d.x, d.z) || 1, r = Math.min(far, Math.max(0.55, d.y < -0.05 ? ((y - o.y) / d.y) * l : far))
    return [o.x + (d.x / l) * r, o.z + (d.z / l) * r]
  }
  #under(it) {
    const w = this.w; let best = null
    for (const e of this.marks.values()) {
      if (e.room !== w.place || !((this.k[e.id] ?? 0) > 0.02)) continue
      const [x, z] = toLocal(e.room, ...this.#meet(e.p[1], 1.5)), q = Math.max(Math.abs(x - e.p[0]) / (e.a + 0.2), Math.abs(z - e.p[2]) / (e.b + 0.2)); if (q < 1 && (!best || q < best.q)) best = { e, q, fit: it.tool === 'spray' || this.#needs(e).includes(it.tool) }
    }
    return best
  }
  /** One stroke. Holding the button or key goes on making them. */
  use() {
    const w = this.w, h = w.hands.held; if (!h?.it.tool || w.hands.busy || h.stroke != null) return
    const it = h.it, on = this.#under(it); h.stroke = 0; h.on = on?.fit ? on.e : null; h.y = on ? on.e.p[1] : 0; w.wake()
    w.hooks.sound?.({ broom: 'sweep', mop: 'mop', cloth: 'wipe-short', spray: 'squirt' }[it.tool])
    if (on && !on.fit && !w.hands.told.has(`${it.tool}${on.e.kind}`)) { w.hands.told.add(`${it.tool}${on.e.kind}`); w.hooks.say?.(`That needs the ${this.#needs(on.e)[0]}`) }
  }
  step(dt) {
    this.#dry(dt); const w = this.w, h = w.hands.held; if (h?.stroke == null) { if (w.using && h?.it.tool && !w.shot && !w.seat) this.use(); return }
    const e = h.on, d = dt / 0.5; h.stroke += d; w.wake()
    if (e && this.marks.has(e.id)) {
      if (h.it.tool === 'spray') e.wet = true
      else {
        const left = this.k[e.id] = Math.max(0, (this.k[e.id] ?? 0) - d * (e.wet ? 0.34 : 0.17)); this.#show(e)
        if (left <= 0.03) {
          h.on = null; e.wet = false; this.k[e.id] = 0; if (e.id.startsWith('spill')) this.#gone(e.id); else this.#show(e)
          w.hooks.did?.('clean', e.id); if (h.it.tool === 'broom') w.hooks.did?.('sweep'); w.hooks.say?.(e.kind === 'shards' ? 'All swept up. There’s another one where that came from' : 'Clean'); w.keep(); w.emit()
        }
      }
    }
    if (h.stroke >= 1) { h.stroke = null; if (h.it.tool === 'mop') this.#damp() }
  }
  /** The tool where it works while you use it: its foot on the floor and the handle leaning to you, or the cloth going round. */
  pose(h, t, q, dt) {
    const w = this.w, it = h.it, on = h.stroke != null; h.work = (h.work ?? 0) + ((on ? 1 : 0) - (h.work ?? 0)) * (1 - Math.exp(-(on ? 14 : 5) * dt)); if (h.work < 0.004) return
    const m = w.me, long = it.tool === 'broom' || it.tool === 'mop', a = (h.stroke ?? 1) * 6.283, y = (w.foot ?? 0) + (long ? 0 : h.y ?? 0), [x, z] = this.#meet(y, long ? 0.95 : 1.25), c = Math.cos(m.yaw), s = Math.sin(m.yaw), p = (this.p ??= new THREE.Vector3()), r = (this.r ??= new THREE.Quaternion()), e = (this.e ??= new THREE.Euler())
    if (it.tool === 'spray') return void q.multiply(r.setFromEuler(e.set(-0.25 * h.work, 0, 0)))
    if (long) { // its foot on the floor in front of you, the top of the shaft by your right shoulder, wherever along the floor you reach
      const o = Math.sin(a) * 0.2, d = Math.hypot(x - m.x, z - m.z); p.set(x + c * o, y - Math.min(0, it.low) + 0.006 + Math.max(0, Math.cos(a)) * 0.02, z - s * o); r.setFromEuler(e.set(-Math.atan2(d - 0.42, 1.05), m.yaw, 0.24 + Math.sin(a) * 0.12, 'YXZ'))
    }
    else { p.set(x + Math.cos(a) * 0.09, y + 0.004, z + Math.sin(a) * 0.09); r.setFromEuler(e.set(0, m.yaw, 0, 'YXZ')) }
    t.lerp(p, h.work); q.slerp(r, h.work)
  }
  /** Is there anything left to do in here? */
  get left() { return Object.values(this.k).filter((k) => k > SHOWN).length }
  save() { return { day: this.day, k: Object.fromEntries(Object.entries(this.k).map(([a, b]) => [a, +b.toFixed(2)])), spills: this.spills } }
  restore(s) {
    if (!s?.k) return
    this.spills.forEach((q) => this.#gone(q.id, false))
    const gone = Math.min(4, Math.max(0, day() - (s.day || day()))); this.k = {}
    SPOTS.forEach(([id], i) => { this.k[id] = Math.min(1, Math.max(0, Number(s.k[id]) || 0) + gone * (0.18 + (i % 3) * 0.08)) })
    this.spills = (Array.isArray(s.spills) ? s.spills : []).filter((q) => /^spill-\d$/.test(q?.id) && ['hall', 'living', 'kitchen', 'bath'].includes(q.room) && q.p?.every(Number.isFinite) && ['spill', 'mud', 'shards'].includes(q.kind) && (q.kind !== 'shards' || typeof q.it === 'string') && /^#[0-9a-f]{6}$/i.test(q.col)).slice(0, MOST); for (const q of this.spills) this.k[q.id] = Math.min(1, Number(s.k[q.id]) || 1)
    for (const q of this.spills) if (this.w.rooms[q.room]?.ready) this.#spill(q); for (const e of this.marks.values()) this.#show(e)
  }
}
export const muddy = (w) => { const m = w.me, [x, z] = [m.x + Math.sin(m.yaw) * 0.35, m.z + Math.cos(m.yaw) * 0.35]; w.grub.add(x, z, '#5d4a36', 'mud', m.yaw + Math.PI) }
