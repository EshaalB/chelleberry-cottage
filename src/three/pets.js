// A kitten, a rabbit and a puppy, one of them at a time unless you ask for more. They live in the house: follow you, wander, sleep by the fire, eat, and play with what is on the floor.
// How they are drawn is in petbody.js; this is what they do. They never ask for anything and nothing happens to them if you are away.
import * as THREE from 'three'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { V, rng, fbm, box, cyl, boxUV, lathe, detail, C, clamp, ease, damp, turn } from './geo'
import { kit } from './fittings'
import { point, toLocal, toWorld, vector, worldBox } from './plan'
import { SEATS, SHOTS } from './layout'
import { KINDS, MOODS, build, inkFor, spine, balls } from './petbody'
import { fullLook } from '../content/petlook'
import { drawing } from './signs'
import { edible } from './eat'
import { COOK } from './cook'
import { holds } from './dishes'

const PI = Math.PI
const VOICE = { kitten: 'purr', rabbit: 'sniff', puppy: 'pant' }
// what each says when it greets you, comes when called, is hungry, wakes up, or just feels like it. Rabbits don't call: they sniff, and thump a foot
const SAYS = { kitten: { hi: 'mew', come: 'meow', want: 'meow', wake: 'trill', any: 'mew' }, rabbit: { hi: 'sniff', come: 'sniff', want: 'thump-foot', wake: 'sniff', any: 'sniff' }, puppy: { hi: 'bark', come: 'bark', want: 'whine', wake: 'sniff', any: 'bark' } }
const HOME = ['living', 'hall', 'kitchen', 'garden'], BOWL = [4.96, 0.3], WATER = [4.52, 0.26], SEATED = ['sofa', 'windowseat', 'bench']
// where they are fed (food stays in the kitchen): where the bowls are, where you stand, and which side they come from
const FEED = { kitchen: { bowl: BOWL, water: WATER, me: [0, 0.75], side: [0, 1.1] } }
/** How wide each one's bed is, and its colour. There is a bed for whoever sleeps indoors and no more. */
const BED = [[0.3, '#b98474'], [0.27, '#8a9a78'], [0.36, '#c39a5e']], SPOT = [[6.68, 1.12], [6.68, 2.42]], SOFT = 0.106, RIM = 0.128 // SOFT: the top of the cushion, and the centimetre a curled up pet hangs below its own middle
/** The rabbit's house on the lawn: where it stands, and where it hops out. */
const HUTCH = { x: 4.98, z: 1.9, in: [4.96, 1.86], out: [4.24, 1.9], h: 0.075, r: [4.66, 1.42, 5.34, 2.38] }
/** Round shapes [x,y,z, rx,ry,rz], melted together and skinned by looking outwards from a point inside. */
export function blob(from, list, tone, { k = 0.022, n = 14, fluff = 0.0014 } = {}) {
  const ball = new THREE.IcosahedronGeometry(1, Math.max(6, Math.round(n * (0.3 + 0.7 * detail.k)))); ball.deleteAttribute('normal'); ball.deleteAttribute('uv'); const m = mergeVertices(ball, 1e-5), p = m.attributes.position, d = V(), o = V(...from), q = V(), c = C('#fff')
  const sdf = (x, y, z) => { let s = 0; for (const [a, b, e, l, m, r] of list) { const u = (x - a) / l, v = (y - b) / m, w = (z - e) / r, k0 = Math.sqrt(u * u + v * v + w * w), k1 = Math.sqrt((u * u) / (l * l) + (v * v) / (m * m) + (w * w) / (r * r)) || 1; s += Math.exp(-((k0 * (k0 - 1)) / k1) / k * 1.6) } return -Math.log(s + 1e-30) * k / 1.6 }
  for (let i = 0; i < p.count; i++) { d.fromBufferAttribute(p, i).normalize(); let a = 0, b = 0.6; for (let j = 0; j < 14; j++) { const m = (a + b) / 2; q.copy(o).addScaledVector(d, m); if (sdf(q.x, q.y, q.z) < 0) a = m; else b = m } q.copy(o).addScaledVector(d, a + fbm(d.x * 9, d.y * 9, d.z * 9, 3) * fluff * 2); p.setXYZ(i, q.x, q.y, q.z) }
  const P = p, N = (m.computeVertexNormals(), m.attributes.normal), K = new Float32Array(P.count * 3)
  for (let i = 0; i < P.count; i++) { tone(c, P.getX(i), P.getY(i), P.getZ(i), N.getX(i), N.getY(i), N.getZ(i)); c.toArray(K, i * 3) }
  m.setAttribute('color', new THREE.BufferAttribute(K, 3)); const out = boxUV(m); out.userData.shaded = true; return out
}
/** A leg, a tail or an ear: rings along a line. pts: [x,y,z, wide, deep] */
export function limb(pts, tone, n = Math.round(6 + 10 * detail.k)) {
  const curve = new THREE.CatmullRomCurve3(pts.map((q) => V(q[0], q[1], q[2]))), m = Math.max(10, Math.round(pts.length * (2 + 3 * detail.k))), p = [], K = [], ix = [], T = V(), X = V(), Y = V(), at = V(), c = C('#fff'), R = (t, i) => { const f = t * (pts.length - 1), a = Math.min(pts.length - 2, Math.floor(f)), e = ease(f - a); return pts[a][i] + (pts[a + 1][i] - pts[a][i]) * e }
  for (let i = 0; i <= m; i++) { const t = i / m; curve.getPoint(t, at); curve.getTangent(t, T); X.set(1, 0, 0).addScaledVector(T, -T.x).normalize(); Y.crossVectors(T, X); const w = i === 0 || i === m ? 0.0004 : R(t, 3), h = i === 0 || i === m ? 0.0004 : R(t, 4); for (let j = 0; j < n; j++) { const a = (j / n) * PI * 2, q = at.clone().addScaledVector(X, Math.cos(a) * w).addScaledVector(Y, Math.sin(a) * h); p.push(q.x, q.y, q.z); tone(c, q.x, q.y, q.z, X.x * Math.cos(a) + Y.x * Math.sin(a), Y.y * Math.sin(a), Y.z * Math.sin(a), t); K.push(c.r, c.g, c.b) } }
  for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) { const a = i * n + j, b = i * n + ((j + 1) % n); ix.push(a, a + n, b, b, a + n, b + n) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); g.setIndex(ix); g.computeVertexNormals()
  { const N = g.attributes.normal; let s = 0; for (let j = 0; j < n; j++) { const q = V().fromArray(p, 3 * (n * 3 + j)), e = curve.getPoint(3 / m); s += V(N.getX(n * 3 + j), N.getY(n * 3 + j), N.getZ(n * 3 + j)).dot(q.sub(e)) } if (s < 0) { for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]]; g.setIndex(ix); g.computeVertexNormals() } }
  const out = boxUV(g); out.userData.shaded = true; return out
}

export const idle = (f) => (window.requestIdleCallback ? requestIdleCallback(f, { timeout: 4000 }) : setTimeout(f, 300)) // Safari has no such thing
const PETS = Object.keys(KINDS)
/** Soft places up off the floor, in the living room's metres: [x, z, from where they leap]. How high each is comes from the room itself. */
const PERCH = [[3.75, 0.3, 3.75, 0.95], [2.22, 2.16, 2.22, 1.58], [1.26, 2.16, 1.2, 1.58]] // the window seat, and both ends of the sofa
/** A ribbon on a stick. It hangs from the tip and trails where you look, a chain of points that remember how fast they were going. */
class Ribbon {
  constructor(M) {
    this.g = new THREE.Group(); this.g.userData.air = true; this.stick = kit(M, (K) => K.add(new THREE.CylinderGeometry(0.0035, 0.0055, 0.52, 10).rotateX(PI / 2).translate(0, 0, -0.2), 'wood', '#a5774b')); this.p = Array.from({ length: 15 }, () => V()); this.o = this.p.map(() => V())
    this.band = new THREE.InstancedMesh(new THREE.BoxGeometry(0.016, 0.0012, 1), new THREE.MeshStandardMaterial({ color: '#b0533a', roughness: 0.7 }), 14); this.tuft = kit(M, (K) => { const r = rng(6); for (let i = 0; i < 9; i++) K.add(new THREE.SphereGeometry(0.013, 10, 8), 'fur', i % 2 ? '#e8d3a8' : '#b0533a', { p: [r(-0.012, 0.012), r(-0.01, 0.012), r(-0.012, 0.012)] }) })
    this.g.add(this.stick, this.band, this.tuft); this.g.traverse((m) => { if (m.isMesh) { m.userData.moves = true; m.castShadow = false; m.frustumCulled = false } }); this.new = true
  }
  step(hand, tip, floor, dt) {
    const { p, o } = this, L = 0.052, t = (this.t ??= V()), M = (this.m ??= new THREE.Matrix4()), d = Math.min(dt, 0.033); if (this.new) { p.forEach((q, i) => { q.copy(tip); q.y -= i * L; o[i].copy(q) }); this.new = false }
    for (let i = 1; i < p.length; i++) { t.copy(p[i]).sub(o[i]).multiplyScalar(0.965); o[i].copy(p[i]); p[i].add(t); p[i].y -= 7 * d * d * (i === p.length - 1 ? 1.4 : 1) }
    for (let n = 0; n < 7; n++) { p[0].copy(tip); for (let i = 1; i < p.length; i++) { t.copy(p[i]).sub(p[i - 1]); const l = t.length() || 1, k = (l - L) / l; if (i === 1) p[i].addScaledVector(t, -k); else { p[i].addScaledVector(t, -k / 2); p[i - 1].addScaledVector(t, k / 2) } if (p[i].y < floor + 0.012) { p[i].y = floor + 0.012; o[i].lerp(p[i], 0.4) } } }
    this.stick.position.copy(hand); this.stick.lookAt(t.copy(hand).multiplyScalar(2).sub(tip)); const up = V(0, 1, 0)
    for (let i = 0; i < 14; i++) { M.lookAt(p[i], p[i + 1], up); M.setPosition(t.copy(p[i]).lerp(p[i + 1], 0.5)); M.scale(V(1, 1, p[i].distanceTo(p[i + 1]) * 1.08)); this.band.setMatrixAt(i, M) } this.band.instanceMatrix.needsUpdate = true; this.tuft.position.copy(p.at(-1))
  }
  get end() { return this.p.at(-1) }
}
let shadeTex = null
const shadow = (R) => { shadeTex ??= (() => { const c = Object.assign(document.createElement('canvas'), { width: 64, height: 64 }), q = c.getContext('2d'), g = q.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(0,0,0,.62)'); g.addColorStop(0.55, 'rgba(0,0,0,.3)'); g.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = g; q.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c) })(); const m = new THREE.Mesh(new THREE.PlaneGeometry(R * 2, R * 3).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ map: shadeTex, transparent: true, depthWrite: false })); m.position.y = 0.006; return m }

const GLOW = [0.16, 0.95, 0.94], SHADE = C('#c3b9dc') // the least a pet is ever lit, how much a lamp adds, the most; and its shadow side, a cool violet
/** How much light there is where a pet is, what colour, and from where. Worked out here once and not for every speck of it, so that it can be painted in two flat tones. */
const lit = new WeakMap(), LUM = (c) => c.r * 0.3 + c.g * 0.6 + c.b * 0.1, lc = C('#fff'), lp = V(), lt = V(), ld = V()
function lightAt(scene, at, out) {
  let list = lit.get(scene); if (!list || list.n !== scene.children.length) { list = []; scene.traverse((o) => o.isLight && list.push(o)); list.n = scene.children.length; lit.set(scene, list) }
  const c = out.c.setRGB(0, 0, 0), d = out.d.set(0, 0.25, 0)
  for (const l of list) {
    if (!(l.intensity > 0.001) || !l.visible) continue; let k = l.intensity
    if (l.isPointLight || l.isSpotLight || l.isDirectionalLight) {
      l.getWorldPosition(lp); if (l.target) l.target.getWorldPosition(lt); if (l.isDirectionalLight) { ld.copy(lp).sub(lt).normalize() } else { ld.copy(lp).sub(at); const r = Math.max(0.35, ld.length()); ld.divideScalar(r); if (l.decay) k *= r ** -l.decay; if (l.distance) k *= clamp(1 - (r / l.distance) ** 4) ** 2 }
      if (l.isSpotLight) { const a = lt.sub(lp).normalize().dot(ld) * -1, o = Math.cos(l.angle), i = Math.cos(l.angle * (1 - l.penumbra)); k *= clamp((a - o) / Math.max(1e-4, i - o)) }
      if (k < 1e-4) continue; lc.copy(l.color).multiplyScalar(k); d.addScaledVector(ld, LUM(lc))
    } else lc.copy(l.color).multiplyScalar(k); c.add(lc)
  }
  c.multiplyScalar(0.3183); d.normalize(); if (!Number.isFinite(c.r + c.g + c.b + d.x + d.y + d.z)) { c.setRGB(0.5, 0.5, 0.5); d.set(0, 1, 0) } return out // one lamp gone wrong would otherwise leave them black for good
}

export class Pets {
  constructor(w) { this.w = w; this.water = 0.8; this.fare = null; this.milk = false; this.names = {}; this.looks = Object.fromEntries(PETS.map((k) => [k, fullLook(k)])); this.out = { rabbit: true, puppy: true }; this.many = this.yard = false; this.with = {}; this.all = PETS.map((kind, i) => ({ kind, i, x: 0, z: 0, yaw: i * 2, room: 'living', state: 'nap', t: 4 + i * 5, sit: 0, lie: 1, v: 0, ph: 0, full: 1, look: 0, nod: 0, path: null, T: { id: `pet-${kind}`, target: new THREE.Box3() } })); for (const p of this.all) [p.x, p.z] = toWorld('living', ...this.bed(p)); this.food = 0 }
  /** It lives out of doors, so it takes nobody's place in the house. */
  outside(kind) { return kind === 'rabbit' && this.yard }
  rooms(p) { return this.outside(p.kind) && !this.with[p.kind] ? ['garden'] : HOME }
  /** The middle of its bed: the pen holds two, taken in turn by whoever lives indoors. */
  bed(p) { return SPOT[Math.max(0, this.all.filter((q) => !this.out[q.kind] && !this.outside(q.kind)).indexOf(p)) % 2] }
  #settle() {
    const w = this.w, on = w.opt.pets !== false, key = on ? this.all.filter((p) => !this.out[p.kind]).map((p) => p.i).join() + this.yard : ''; if (key === this.set || !this.beds) return; this.set = key
    for (const p of this.all) { const b = this.beds[p.i], was = b.position.clone(); b.visible = on && !this.out[p.kind] && !this.outside(p.kind); const [x, z] = this.bed(p); b.position.set(x, 0, z); if (p.room === 'living' && p.state === 'nap' && b.visible) { const [a, c] = toLocal('living', p.x, p.z); if (Math.hypot(a - was.x, c - was.z) < 0.25) [p.x, p.z] = toWorld('living', x, z) } }
    w.dirty.add('living'); w.wake()
  }
  /** Out to live in the garden, or back in. */
  live(on) { this.yard = on; const p = this.all[1]; this.out.rabbit = false; if (!on) this.one('rabbit'); else { p.h = 0; p.path = p.leap = null; if (p.room !== 'garden' && p.room !== this.w.place) { [p.x, p.z] = toWorld('garden', ...HUTCH.out); p.room = 'garden' } p.state = 'sit'; p.t = 1.5 } this.#hutch() }
  /** Boards, a roof with a lip, a round way in and a deep bed of straw. It is only there while someone lives in it. */
  #hutch() {
    const w = this.w, o = w.rooms.garden, on = this.yard && !this.out.rabbit && w.opt.pets !== false; if (!o?.ready) return
    if (on && !this.hut) {
      const g = (this.hut = kit(o.M, (K) => {
        const W = 0.94, D = 0.66, H = 0.5, wood = '#e6c79c', r = rng(41)
        K.add(box(D, 0.05, W, { r: 0.01 }), 'wood', '#c99f6c', { p: [0, 0.04, 0] }); K.add(box(0.03, H, W, { r: 0.006 }), 'wood', wood, { p: [D / 2 - 0.02, 0.05 + H / 2, 0] })
        for (const s of [-1, 1]) { K.add(box(D, H, 0.03, { r: 0.006 }), 'wood', wood, { p: [0, 0.05 + H / 2, s * (W / 2 - 0.015)] }); K.add(box(0.045, H + 0.02, 0.045, { r: 0.008 }), 'wood', '#fff2dc', { p: [-D / 2 + 0.01, 0.05 + H / 2, s * (W / 2 - 0.02)] }) }
        // the front: a wide round way in, cut out of one board
        const f = new THREE.Shape(); f.moveTo(-W / 2, 0); f.lineTo(W / 2, 0); f.lineTo(W / 2, H); f.lineTo(-W / 2, H); f.closePath(); const h = new THREE.Path(); h.moveTo(-0.27, 0.05); h.lineTo(-0.27, 0.2); h.absarc(0, 0.2, 0.27, PI, 0, true); h.lineTo(0.27, 0.05); h.closePath(); f.holes.push(h)
        K.add(new THREE.ExtrudeGeometry(f, { depth: 0.024, bevelEnabled: true, bevelSize: 0.004, bevelThickness: 0.004, bevelSegments: 2, curveSegments: 28 }), 'wood', wood, { p: [-D / 2 + 0.01, 0.05, 0], r: [0, -PI / 2, 0] })
        for (const s of [-1, 1]) K.add(box(0.52, 0.028, W + 0.16, { r: 0.01 }), 'painted', '#7fa08c', { p: [s * 0.215, 0.665, 0], r: [0, 0, -s * 0.52] }) // both slopes, meeting along the top
        K.add(cyl(0.024, 0.024, W + 0.17, 16), 'painted', '#6b8c79', { p: [0, 0.795, 0], r: [PI / 2, 0, 0] })
        for (const s of [-1, 1]) { const t = new THREE.Shape(); t.moveTo(-D / 2, 0); t.lineTo(D / 2, 0); t.lineTo(0, 0.2); t.closePath(); K.add(new THREE.ExtrudeGeometry(t, { depth: 0.03, bevelEnabled: false }), 'wood', wood, { p: [0, 0.54, s * (W / 2 - 0.015) - 0.015] }) }
        for (let i = 0; i < 90; i++) { const a = r(6.283), q = Math.sqrt(r()); K.add(cyl(0.003, 0.0024, r(0.1, 0.22), 5), 'linen', ['#e9cf86', '#dcbd6c', '#f2dfa4'][i % 3], { p: [Math.cos(a) * q * 0.24, 0.07 + r(0.03), Math.sin(a) * q * 0.36], r: [PI / 2 + r(-0.2, 0.2), r(6.283), r(-0.2, 0.2)] }) }
        for (let i = 0; i < 16; i++) K.add(cyl(0.003, 0.0024, r(0.08, 0.16), 5), 'linen', '#e4c87c', { p: [-0.33 - r(0.12), 0.05 + r(0.01), r(-0.2, 0.2)], r: [PI / 2, r(6.283), 0] })
        K.add(lathe([[0, 0], [0.066, 0], [0.074, 0.05], [0.066, 0.052], [0.058, 0.014], [0, 0.012]], { seg: 36 }), 'ceramic', '#cfe0e6', { p: [-0.44, 0.005, 0.4] }); K.add(cyl(0.064, 0.064, 0.003, 30), 'ceramic', '#b4d9e6', { p: [-0.44, 0.04, 0.4] })
      })); g.position.set(HUTCH.x, w.earth(HUTCH.x, HUTCH.z) - 0.02, HUTCH.z); o.root.add(g); g.traverse((m) => { if (m.isMesh) m.castShadow = m.receiveShadow = true }); w.hands.ahead(g)
    }
    if (this.hut) this.hut.visible = on; w.house.put('hutch', 'garden', on && HUTCH.r); if (on || this.hut) w.lawn?.cut([4.36, 1.3, 5.45, 2.5], on); w.dirty.add('garden'); w.wake()
  }
  name(kind) { return this.names[kind]?.trim() || `the ${kind}` }
  shown(p) { return this.w.opt.pets !== false && !this.out[p.kind] }
  save() { return { names: this.names, looks: this.looks, out: this.out, with: this.with, many: this.many, yard: this.yard, food: +this.food.toFixed(2), fare: this.fare, water: +this.water.toFixed(2), milk: this.milk }  }
  restore(s) { if (!s) return; for (const k of PETS) { if (typeof s.names?.[k] === 'string') this.names[k] = s.names[k].slice(0, 20); this.out[k] = Boolean(s.out?.[k]); this.with[k] = Boolean(s.with?.[k]); this.looks[k] = fullLook(k, s.looks?.[k]); this.#remake(k) } this.many = Boolean(s.many); this.yard = Boolean(s.yard); this.one(PETS.find((k) => !this.out[k] && !this.outside(k) && this.names[k]?.trim())); if (this.yard && !this.out.rabbit) { const p = this.all[1]; p.room = 'garden'; [p.x, p.z] = toWorld('garden', ...HUTCH.out) } this.#hutch(); this.food = clamp(Number(s.food) || 0); this.water = clamp(Number(s.water ?? 0.8) || 0); this.milk = /^#[0-9a-f]{6}$/i.test(s.milk) ? s.milk : s.milk === true; this.fare = /^#[0-9a-f]{3,6}$/i.test(s.fare) ? s.fare : null; this.#fill() }
  /** A word from one of them, from where it is. Not more than one every few seconds, whatever happens. */
  say(p, what) {
    const w = this.w, t = performance.now(); if (!this.shown(p) || !p.m || t < (p.hush ?? 0)) return; p.hush = t + 4000; p.chat = 25 + Math.random() * 50
    const h = w.hear(V(p.x, 0.2, p.z), p.room); w.hooks.sound?.(SAYS[p.kind][what], { ...h, gain: (h.gain ?? 1) * (what === 'any' ? 0.6 : 1) }); p.nod = -0.28
  }
  /** Now and then, awake and in the same room, one of them says something; oftener when the bowl has been empty a while. */
  #chat(p, dt) { if (p.state === 'nap' || p.room !== this.w.place || this.w.blind || (p.chat = (p.chat ?? 12) - dt * (p.full < 0.3 ? 1.8 : 1)) > 0) return; this.say(p, p.full < 0.3 ? 'want' : 'any') }
  /** Company: whoever comes in, the others go. Two at the most, if you like a fuller house. */
  bring(kind, on = true) { this.out[kind] = !on; if (on) this.one(kind); this.#hutch() }
  /** A new coat, or something to wear. The old one stays until the new one is ready. */
  look(kind, change) { Object.assign(this.looks[kind], change); this.#remake(kind) }
  #rise(room, x, y, z) { return room === 'garden' ? y - this.w.earth(x, z) : y }
  hover(p, room, x, y, z) { [p.x, p.z] = toWorld(room, x, z); p.room = room; p.h = Math.max(0, this.#rise(room, x, y, z)) }
  fits(p, room, x, y, z) { const h = this.#rise(room, x, y, z), at = toWorld(room, x, z); return HOME.includes(room) && (h < 0.06 ? this.#ok(...at) : h > 0.2 && h < 1.15) ? { room, x, y: h < 0.06 ? y - h : y - 0.01, z } : null }
  /** From outside, by the scruff: up, over, and down on the floor or on something soft enough. */
  grasp(p) { if (p.item?.room === null) this.#drop(p); p.from0 = [p.x, p.z, p.h ?? 0, p.room, p.off]; p.path = p.leap = p.item = null; p.gaze = null; p.state = 'pose'; p.t = 1e9 }
  /** Furniture was put down here: whoever was there, or was on it, gets off the floor it covers, and nobody walks a way that has gone. */
  clear(room, [x0, z0, x1, z1], flat) {
    if (flat) return
    for (const p of this.all) { if (!p.m || p.room !== room || p === this.arms) continue; p.path = null; const [x, z] = toLocal(room, p.x, p.z), under = x > x0 - 0.15 && x < x1 + 0.15 && z > z0 - 0.15 && z < z1 + 0.15; if (!under && p.h < 0.06) continue
      let to = null; for (let r = 0; r < 3 && !to; r += 0.15) for (let i = 0; i < 16 && !to; i++) { const a = p.x + Math.cos(i * 0.393) * r, b = p.z + Math.sin(i * 0.393) * r; if (this.w.house.room(a, b) === room && this.#ok(a, b)) to = [a, b] }
      if (to) { [p.x, p.z] = to; p.h = 0; p.off = null; p.leap = p.item = null; p.state = 'sit'; p.t = 6 } }
  }
  release(p, to) {
    if (to) this.hover(p, to.room, to.x, to.y, to.z); else [p.x, p.z, p.h, p.room, p.off] = p.from0; if (p.h < 0.06) p.h = 0
    if (to && p.h) { p.off = null; for (let r = 0.3; r < 2.2 && !p.off; r += 0.15) for (let i = 0; i < 12 && !p.off; i++) { const x = p.x + Math.cos(i * 0.524) * r, z = p.z + Math.sin(i * 0.524) * r; if (this.#ok(x, z)) p.off = [x, z] } p.off ??= [this.w.me.x, this.w.me.z]; p.on = p.x + p.z }
    p.state = p.h ? 'loaf' : 'sit'; p.t = 14; this.w.hooks.sound?.(VOICE[p.kind])
  }
  /** Would a camera in front of [x, z] see all of a pet there, or is there a cushion in the way? */
  #seen(p, x, z, a) {
    const w = this.w, y = this.#floor(p), s = Math.sin(a), c = Math.cos(a), eye = V(x + s * 1.05, y + 0.34, z + c * 1.05), rc = new THREE.Raycaster(), room = w.rooms[w.house.room(x, z)]; if (!room) return false
    rc.camera = w.cam
    return [[-0.12, 0.09], [0.12, 0.09], [0, 0.3]].every(([u, h]) => { const to = V(x + c * u + s * 0.08, y + h, z - s * u + c * 0.08); rc.set(eye, to.clone().sub(eye).normalize()); rc.far = eye.distanceTo(to); return !rc.intersectObject(room.scene, true).some((k) => this.#solid(k.object)) })
  }
  /** Sits still where you can see it while you dress it. null: that will do. */
  pose(kind) {
    const w = this.w, p = kind && this.all.find((q) => q.kind === kind); for (const q of this.all) if (q.state === 'pose') { q.state = 'sit'; q.t = 3; q.gaze = null }
    if (!p) return w.preview(null)
    if (p === this.arms) this.down(); if (p === this.game?.p) this.stop(); if (p.item?.room === null) this.#drop(p); p.path = p.leap = p.item = null; p.h = 0
    // somewhere with room to look at it from
    let best; for (const [x, z] of [[p.x, p.z], toWorld('living', 3.75, 2.7)]) { for (let i = 0; i < 8 && !best; i++) { const a = p.yaw + i * PI / 4, far = (r) => w.house.free(x + Math.sin(a) * r, z + Math.cos(a) * r, false, 0.12) && w.house.room(x + Math.sin(a) * r, z + Math.cos(a) * r) === w.house.room(x, z); if ([0.3, 0.6, 0.9, 1.15].every(far) && this.#seen(p, x, z, a)) best = [x, z, a] } if (best) break }
    [p.x, p.z, p.yaw] = best ?? [...toWorld('living', 3.75, 2.7), 0]; p.room = w.house.room(p.x, p.z) ?? 'living'; p.state = 'pose'; p.t = 1e9
    const S = SHOTS.pet, y = this.#floor(p), at = (r, h) => { const [a, b] = toLocal(p.room, p.x + Math.sin(p.yaw) * r, p.z + Math.cos(p.yaw) * r); return [a, y + h, b] }; S.room = p.room; S.eye = at(1.05, 0.34); S.look = at(0, 0.15); p.gaze = [p.x + Math.sin(p.yaw), p.z + Math.cos(p.yaw), Infinity]
    if (w.shot === 'pet') w.shot = null; w.preview('pet', -1)
  }
  turn(kind) { const p = this.all.find((q) => q.kind === kind), a = p.yaw; this.w.animate(0.9, (k) => { p.yaw = a + ease(k) * PI / 2; this.w.wake() }, 'pet-turn') }
  #remake(kind) { const p = this.all.find((q) => q.kind === kind); if (p.m) p.stale = true }
  /** Whoever is sent away gets up and walks off; they are gone once you cannot see them, or when they are through the door. */
  #leave(p) {
    const w = this.w; if (p.bye === undefined) { p.bye = performance.now() + 9000; if (p.item?.room === null) this.#drop(p); if (p === this.arms || p === this.game?.p) return false; p.h = 0; p.leap = p.item = null; if (!this.#go(p, toWorld(...(p.room === 'hall' ? ['kitchen', 3.2, 2.4] : ['hall', 1, 1])), 'bye')) p.bye = 0 }
    return p.bye > performance.now() && p.state === 'walk' && w.seen?.some((r) => r.id === p.room)
  }
  one(kind = PETS.find((k) => !this.out[k] && !this.outside(k))) { if (kind && !this.outside(kind)) for (const k of PETS.filter((k) => k !== kind && !this.out[k] && !this.outside(k)).slice(this.many ? 1 : 0)) this.out[k] = true }
  call(p) { if (p === this.arms || p === this.game?.p || p.leap) return; setTimeout(() => this.say(p, 'come'), 450); if (this.w.seat && (p.by || this.#beside(p))) return; if (p.h > 0.02) return this.#jump(p, p.off, 0, ['come', 0]); this.#come(p) }
  #come(p) { p.item = null; this.#go(p, [this.w.me.x, this.w.me.z], 'come', 0.5 /* in front of your feet, not between them */) || (p.state = 'sit', p.t = 2) }
  /** The bowl they share, on the kitchen floor. */
  build(room, o) {
    if (room === 'garden') return void setTimeout(() => this.#hutch()) // once the room is ready
    if (room === 'living') { this.beds = BED.map(([r, c]) => kit(o.M, (K) => { K.add(new THREE.TorusGeometry(r, 0.062, 14, 44).scale(1, 1, 0.95), 'linen', c, { p: [0, 0.068, 0], r: [PI / 2, 0, 0] }); K.add(new THREE.SphereGeometry(1, 36, 14).scale(r - 0.02, 0.045, r - 0.02), 'knit', '#f2e6cf', { p: [0, 0.05, 0] }) })); this.set = null; for (const b of this.beds) o.root.add(b); return this.#settle() }
    if (room === 'kitchen') this.#station(o, room)
  }
  #station(o, room) {
    const F = FEED[room], g = new THREE.Group(); g.position.set(F.bowl[0], 0, F.bowl[1]); o.root.add(g)
    g.add(kit(o.M, (K) => { K.add(lathe([[0, 0], [0.098, 0], [0.104, 0.006], [0.086, 0.058], [0.079, 0.06], [0.07, 0.05], [0.058, 0.02], [0, 0.016]], { seg: 44 }), 'ceramic', '#8a9a94'); K.add(lathe([[0.0965, 0.03], [0.0985, 0.03], [0.0945, 0.041], [0.0925, 0.041]], { seg: 44 }), 'ceramic', '#e4ded1') }))
    const kibble = kit(o.M, (K) => { const r = rng(4); for (let i = 0; i < 130; i++) { const a = r(6.283), q = Math.sqrt(r()) * 0.06; K.add(new THREE.CylinderGeometry(0.0062, 0.0062, 0.0055, 8), 'soil', ['#8a5a30', '#a06c3a', '#7a4a28'][i % 3], { p: [Math.cos(a) * q, (1 - q / 0.06) * 0.012 + r(0.006), Math.sin(a) * q], r: [r(-0.7, 0.7), r(6), r(-0.7, 0.7)] }) } }); kibble.userData.air = true; kibble.traverse((m) => (m.userData.moves = true)); g.add(kibble)
    // what you bring them yourself lies there in its own colour
    const treat = kit(o.M, (K) => { const r = rng(9); for (let i = 0; i < 34; i++) { const a = r(6.283), q = Math.sqrt(r()) * 0.052; K.add(new THREE.IcosahedronGeometry(r(0.007, 0.012), 1), 'wax', '#fff', { p: [Math.cos(a) * q, 0.004 + (1 - q / 0.06) * 0.016, Math.sin(a) * q], r: [r(3), r(3), 0], s: [1, 0.75, 1] }) } }); treat.userData.air = true; treat.traverse((m) => { m.userData.moves = true; if (m.isMesh) m.material = m.material.clone() }); g.add(treat)
    const d = new THREE.Group(); d.position.set(F.water[0], 0, F.water[1]); o.root.add(d); d.add(kit(o.M, (K) => { K.add(lathe([[0, 0], [0.108, 0], [0.114, 0.006], [0.1, 0.066], [0.093, 0.068], [0.084, 0.058], [0.07, 0.014], [0, 0.012]], { seg: 44 }), 'ceramic', '#eae3d3'); K.add(lathe([[0.106, 0.034], [0.108, 0.034], [0.104, 0.045], [0.102, 0.045]], { seg: 44 }), 'ceramic', '#8a9a94') })); holds(d, [0.016, 0.06, 0.069, 0.0845]); d.userData.water.color.set('#6f9aa3'); d.userData.water.opacity = 0.66 // deeper than in a glass: from up here you have to see there is something in it
    if (room === 'kitchen') o.root.add(kit(o.M, (K) => { K.add(box(0.86, 0.006, 0.4, { r: 0.003 }), 'knit', '#8a977a', { p: [(BOWL[0] + WATER[0]) / 2, 0.003, 0.27] }).add(box(0.8, 0.0065, 0.34, { r: 0.003 }), 'knit', '#e7dcc2', { p: [(BOWL[0] + WATER[0]) / 2, 0.0036, 0.27] }) })); g.position.y = d.position.y = room === 'kitchen' ? 0.007 : 0.008; (this.st ??= {})[room] = { g, d, kibble, treat }; this.#fill()
  }
  #fill() {
    for (const [room, { d, kibble, treat }] of Object.entries(this.st ?? {})) {
      d.userData.level(this.water, this.milk); treat.visible = Boolean(this.fare) && this.food > 0.03; treat.position.y = 0.018 + this.food * 0.02; treat.scale.setScalar(0.8 + this.food * 0.25); if (this.fare) treat.traverse((m) => m.material?.color?.set(this.fare))
      kibble.visible = !this.fare && this.food > 0.03; kibble.position.y = 0.018 + this.food * 0.024; kibble.scale.setScalar(0.82 + this.food * 0.18); this.w.dirty.add(room)
    }
  }
  /** While one is in your arms, or you are playing with it, that is what your hands are for. */
  mine() {
    const w = this.w, p = this.arms ?? this.game?.p
    if (!p) { const q = w.body.act?.kind === 'stroke' && w.body.act.p; if (q?.m) { const S = (this.goT ??= { id: 'pet-more', now: true }); Object.assign(S, { room: w.place, target: q.T.target, label: 'Go on stroking', do: () => this.stroke(q) }); this.main = S; return [S, { id: 'sip', now: true, extra: true, label: 'That’s enough', do: () => this.still() }, { id: 'sip', now: true, extra: true, label: 'Scratch behind the ears', do: () => { const A = w.body.act; if (A?.kind !== 'stroke') return; A.scratch = A.t + 3; A.end = Math.max(A.end, A.t + 5); w.hooks.sound?.(VOICE[q.kind]); w.wake() } }] } }
    if (!p?.m) return null
    const n = this.name(p.kind), T = (this.doT ??= { id: 'pet-do', now: true }), sip = (label, go) => ({ id: 'sip', now: true, extra: true, label, do: go }); this.main = T; T.room = w.place; T.target = p.T.target; const doors = w.doorsHere()
    if (this.arms) { const to = this.#spot(), put = to?.y > 0.2 && w.place !== 'garden' ? `Put ${n} down there` : `Put ${n} down`; T.label = `Stroke ${n}`; T.do = () => this.stroke(p); return [...doors, ...w.seatsHere(), T, sip(put, () => this.down())] }
    T.label = 'Flick the ribbon'; T.do = () => this.flick(); return [...doors, T, sip('Put the ribbon away', () => this.stop())]
  }
  /** Up into your arms. */
  up(p) {
    const w = this.w; if (this.arms || w.hands.full || w.body.act) return; if (p.item?.room === null) this.#drop(p); p.item = p.path = p.leap = null; p.h = 0; p.held = 0; p.from = p.m.g.position.clone(); p.state = 'held'; p.t = 1e9; this.arms = p; w.body.act = { kind: 'cradle', t: 0, big: p.kind === 'puppy' }
    w.hooks.sound?.('cloth'); this.say(p, 'hi'); w.emit(); w.wake()
  }
  down(at) {
    const w = this.w, p = this.arms; if (!p) return; const m = w.me, put = at ? null : this.#spot(); this.arms = null; if (w.body.act?.kind === 'cradle') w.body.act = null
    if (put) { const y = p.m.g.position.y; this.release(p, put); const h = p.h; p.leap = { k: 0, sec: 0.4, a: [p.m.g.position.x, p.m.g.position.z], b: [p.x, p.z], h0: Math.max(0, y - (this.#floor(p) - h)), h1: h, up: 0 }; p.next = [p.h ? 'loaf' : 'stand', p.h ? 25 : 2.5]; p.state = 'leap'; w.emit(); return w.wake() }
    let to = at; if (!to) for (const [r, a] of [[0.62, 0], [0.55, 0.6], [0.55, -0.6], [0.45, 1.4], [0.45, -1.4], [0.5, PI], [0.2, 0]]) { const x = m.x + Math.sin(m.yaw + a) * r, z = m.z + Math.cos(m.yaw + a) * r; if (this.#ok(x, z)) { to = [x, z]; break } }
    [p.x, p.z] = to ?? [m.x, m.z]; p.room = w.house.room(p.x, p.z) ?? p.room; const y = this.#floor(p); p.leap = { k: 0, sec: 0.34, a: [p.m.g.position.x, p.m.g.position.z], b: [p.x, p.z], h0: Math.max(0, p.m.g.position.y - y), h1: 0, up: 0 }; p.state = 'leap'; p.next = ['stand', 2.5]; w.hooks.sound?.('soft'); w.emit(); w.wake()
  }
  /** Where you are looking, if a small animal could sit there: the floor, the bed, a chair, a table top. Back towards you a little if not quite there. */
  #spot() {
    const w = this.w, room = w.place, s = w.hands.spaces[room]; if (!s?.ready || !HOME.includes(room)) return null
    const l = w.sightline, [x, z] = toLocal(room, l.origin.x, l.origin.z), d = vector(room, l.direction.toArray()).normalize(), hit = s.ray(V(x, l.origin.y, z), d, 2.1), far = hit ? hit.t : 1.5
    for (let t = far + 0.08; t > Math.max(0.35, far - 0.6); t -= 0.08) { const a = x + d.x * t, b = z + d.z * t, y = this.#soft(s, a, b, l.origin.y + d.y * Math.min(t, far) + 0.14); if (y !== null && this.fits(this.arms, room, a, y, b)) return { room, x: a, y, z: b } }
    return null
  }
  /** How high it is there, if it is level enough to lie on and nothing is in the way. */
  #soft(s, x, z, from) { const y = s.under(x, z, from); return y === null || [[0.09, 0], [-0.09, 0], [0, 0.09], [0, -0.09]].some(([a, b]) => Math.abs((s.under(x + a, z + b, y + 0.12) ?? -9) - y) > 0.07) || !s.fits(x, y, z, 0.1, 0.24, 0.07) ? null : y }
  /** You have sat down, or are up on the bed: there is room next to you. */
  #beside(p) {
    const w = this.w, S = w.seat, room = S?.room ?? w.place, s = w.hands.spaces[room]; if (!s?.ready || p.room !== room || (S ? !SEATED.some((k) => SEATS[k] === S) : !w.onBed)) return false
    const [ex, , ez] = S ? S.eye : [...toLocal(room, w.me.x, w.me.z).toSpliced(1, 0, 0)], [lx, , lz] = S ? S.look : [ex + 1, 0, ez], l = Math.hypot(lx - ex, lz - ez) || 1, fx = (lx - ex) / l, fz = (lz - ez) / l
    for (const r of S === SEATS.bed ? [0.85, 1, 0.72] : [0.55, 0.62, 0.48, 0.75]) for (const a of S === SEATS.bed ? [-0.5, 0.5, -0.75, 0.75, 0.3, -0.3] : [1, -1, 0.7, -0.7, 1.5, -1.5, 0.4, -0.4, 1.9, -1.9]) {
      const f = Math.cos(a) * r, k = Math.sin(a) * r, x = ex + fx * f - fz * k, z = ez + fz * f + fx * k, y = this.#soft(s, x, z, 1.1); if (!(y > 0.25 && y < 0.95)) continue
      const at = toWorld(room, x, z); let off = null; for (let r = 0.3; r < 1.6 && !off; r += 0.15) for (let i = 0; i < 12 && !off; i++) { const a = at[0] + Math.cos(i * 0.524) * r, b = at[1] + Math.sin(i * 0.524) * r; if (w.house.room(a, b) === room && this.#ok(a, b)) off = [a, b] } // this side of the wall, or it wanders out of the house to get there
      if (!off) continue; const h = this.top(...at, y + 0.12); if (Math.abs(h - y) > 0.1) continue // the dear part, so it comes last
      p.to = { at, h: h - 0.006, off, key: x + z, by: true }; if (Math.hypot(p.x - off[0], p.z - off[1]) < 0.3) { this.#arrive(p, 'perch'); return true } if (this.#go(p, off, 'perch')) { p.path.fast = 1.8; return true }
    }
    return false
  }
  /** Those who can be called to where you sit, or are with you already. */
  about() { const w = this.w; return w.opt.pets !== false && w.seat && SEATED.some((k) => SEATS[k] === w.seat) ? this.all.find((p) => p.m && this.shown(p) && p.room === w.seat.room) : null }
  /** Off to its own bed, to curl up for a good while. */
  toBed(p) { this.with[p.kind] = false; this.say(p, 'wake'); p.item = null; if (this.#go(p, toWorld('living', ...this.bed(p)), 'nap')) p.long = true; else { p.state = 'nap'; p.t = 180 } this.w.hooks.did?.('tucked', p.kind); this.w.keep(); this.w.emit() }
  /** Comes along wherever you go, or does as it likes. */
  lead(p) { this.with[p.kind] = !this.with[p.kind]; p.hurry = 0; this.w.hooks.sound?.(this.with[p.kind] ? 'call' : VOICE[p.kind]); this.w.keep(); this.w.emit() }
  #heel(p, dt) {
    const w = this.w, m = w.me, d = Math.hypot(m.x - p.x, m.z - p.z); if (!this.with[p.kind] || (p.hurry = (p.hurry ?? 0) - dt) > 0 || p.leap || p === this.arms || p === this.game?.p || ['pose', 'petted', 'eat', 'munch'].includes(p.state) || !HOME.includes(w.place)) return
    p.hurry = 0.45; if (w.seat || w.onBed) { if (!p.by && p.path?.then !== 'perch') { this.#beside(p); p.hurry = 3 } return }
    if (d < 1.35 || (p.path?.then === 'heel' && Math.hypot(p.path.pts.at(-1)[0] - m.x, p.path.pts.at(-1)[1] - m.z) < 0.7)) return
    if (p.h > 0.02) return this.#jump(p, p.off, 0, ['stand', 0.1]); if (p.item?.room === null) this.#drop(p); p.item = null; if (this.#go(p, [m.x, m.z], 'heel', 0.8)) p.path.fast = clamp(d * 0.9, 1.3, 2.8)
  }
  /** Out comes the ribbon. It goes where you look, and somebody goes after it. */
  play(p) { const w = this.w; if (this.game || this.arms || w.hands.full || w.body.act) return; p.path = p.item = p.leap = null; p.h = 0; p.state = 'play'; p.t = 1e9; const r = new Ribbon(w.rooms.living.M); this.game = { p, r, t: 0, pull: 0, rest: 0 }; w.body.act = { kind: 'tease', t: 0 }; w.hooks.sound?.('cloth'); w.hooks.did?.('played', p.kind); w.emit(); w.wake() }
  flick() { const G = this.game; if (!G) return; G.pull = 1; G.cracked = false; this.w.wake() }
  stop() { const w = this.w, G = this.game; if (!G) return; this.game = null; G.r.g.removeFromParent(); G.r.g.traverse((m) => m.geometry?.dispose()); if (w.body.act?.kind === 'tease') w.body.act = null; Object.assign(G.p, { state: 'sit', t: 5, air: 0 }); w.emit(); w.wake() }
  /** The nearest ball or ball of wool on the floor of this room. */
  #ball(p) { const at = (i) => toWorld(i.room, i.g.position.x, i.g.position.z), d = (i) => { const [x, z] = at(i); return Math.hypot(x - p.x, z - p.z) }; return this.#toys(p).filter((i) => /^(ball|wool)-/.test(i.id)).sort((a, b) => d(a) - d(b))[0] }
  /** Off it goes after the ball, and bats it about for a good while. */
  chase(p) { const it = this.#ball(p); if (!it) return; p.keen = 7; p.path = null; this.say(p, 'hi'); if (this.#toItem(p, it, 'bat')) { p.path.fast = 1.7; this.w.hooks.did?.('played', p.kind) } this.w.emit() }
  callAll() { const w = this.w, l = this.all.filter((p) => this.shown(p) && p !== this.arms && p !== this.game?.p); if (!l.length || !HOME.includes(w.place)) return; w.hooks.sound?.('call'); l.forEach((p, i) => setTimeout(() => this.call(p), 300 + i * 350)) }
  /** Something made a noise, from 0 to 1. World metres. The kitten bolts, the rabbit freezes, the puppy goes to see. */
  hear(x, z, loud) {
    for (const p of this.all) {
      const d = Math.hypot(x - p.x, z - p.z); if (!this.shown(p) || !p.m || p === this.arms || p === this.game?.p || p.leap || d > 3 + loud * 6 || p.item || (p.state === 'nap' && loud < 0.55)) continue
      p.path = null; p.gaze = [x, z, performance.now() + 2600]
      if (p.kind === 'kitten' && loud > 0.6 && d < 3.5) { const a = Math.atan2(p.x - x, p.z - z); for (const [q, r] of [[0, 1.3], [0.7, 1.2], [-0.7, 1.2], [1.5, 1], [-1.5, 1]]) if (this.#ok(p.x + Math.sin(a + q) * r, p.z + Math.cos(a + q) * r) && this.#go(p, [p.x + Math.sin(a + q) * r, p.z + Math.cos(a + q) * r], 'watch')) { p.path.fast = 2; break } if (p.path) continue }
      if (p.kind === 'puppy' && loud > 0.3 && this.#go(p, [x, z], 'watch', 0.75)) { p.path.fast = 1.7; continue }
      p.state = 'watch'; p.t = 1.6 + loud * 2
    }
  }
  things() {
    const w = this.w, out = [], h = w.hands.held?.it, any = this.all.some((p) => this.shown(p)); if (w.hands.busy) return out
    for (const p of this.all) {
      if (!this.shown(p) || p.room !== w.place || !p.m || p.item?.room === null) continue
      const T = p.T, n = this.name(p.kind), kind = h && (h.crop ?? h.id).replace(/-\d+$/, ''); T.room = p.room; T.stand = toLocal(p.room, p.x + Math.sin(w.me.yaw) * -0.5, p.z + Math.cos(w.me.yaw) * -0.5); T.act = undefined; T.pet = p.m.g; T.wide = true; T.wideBox = T.target
      if (h && p.m.s.likes.includes(kind) && !((h.done ?? 0) >= 9)) { T.label = `Give ${n} some`; T.act = 'pet'; T.do = () => this.feed(p) } else if (h) continue; else { T.label = p.state === 'nap' ? `Stroke ${n}, asleep` : `Stroke ${n}`; T.do = () => this.stroke(p) }
      out.push(T)
      if (!h && w.prompt === T.id) for (const [label, go] of [[`Pick ${this.names[p.kind]?.trim() || 'it'} up`, () => this.up(p)], [this.with[p.kind] ? 'Stop following' : 'Follow me', () => this.lead(p)], ['Play with the ribbon', () => this.play(p)], ...(p.h < 0.02 && this.#ball(p) ? [['Play with the ball', () => this.chase(p)]] : []), ...(p.state === 'nap' ? [] : [['Put to bed', () => this.toBed(p)]]), ['Name and looks', () => w.hooks.panel?.(`pet-${p.kind}`)]]) out.push({ id: 'sip', now: true, extra: true, label, do: go })
    }
    out.push(...this.pouring())
    // a bed calls the one who sleeps in it, and a full bowl calls them all: you stay where you are
    if (any && w.place === 'living' && !h && this.beds) for (const p of this.all) { const b = this.beds[p.i]; if (!b.visible || !this.shown(p) || p === this.arms || p === this.game?.p || (p.state === 'nap' && p.room === 'living' && p.h < 0.02)) continue; const r = BED[p.i][0], { x, z } = b.position, T = (p.bedT ??= { id: `pet-bed-${p.kind}`, room: 'living', calls: true, do: () => { w.hooks.sound?.('call'); this.toBed(p) } }); T.stand = [x, z + 0.75]; T.target = worldBox('living', [x - r, 0, z - r], [x + r, 0.12, z + r]); T.pet = b; T.label = `Call ${this.name(p.kind)} to bed`; out.push(T) }
    const F = FEED[w.place], st = this.st?.[w.place]
    if (any && F && st && !h) {
      const room = w.place, [x, z] = F.bowl, full = this.food > 0.7, T = (this[`${full ? 'eat' : 'bowl'}T_${room}`] ??= { id: full ? 'pet-eat' : 'pet-bowl', room, calls: full, stand: [x + F.me[0], z + F.me[1]], target: worldBox(room, [x - 0.1, 0, z - 0.1], [x + 0.1, 0.09, z + 0.1]), do: full ? () => { w.hooks.sound?.('call'); for (const p of this.all) if (this.shown(p) && !this.outside(p.kind) && p !== this.arms) setTimeout(() => { p.full = 0; this.#eat(p) }, 200 + p.i * 500) } : () => this.serve() })
      T.label = full ? 'Call them to eat' : 'Fill the pets’ bowl'; T.pet = st.g; out.push(T)
    }
    return out
  }
  /** What you carry goes in: anything to eat into the one bowl, anything to drink into the other. */
  pouring() {
    const w = this.w, H = w.hands, it = H.held?.it, out = []; const room = w.place, F = FEED[room], st = this.st?.[room]
    if (!it || !F || !st || it.riders) return out
    const say = (id, key, label, go) => { const at = F[key]; out.push(Object.assign((this[`${id}_${room}`] ??= { id, room, bin: true, stand: [at[0] + F.me[0], at[1] + F.me[1]], target: worldBox(room, [at[0] - 0.13, 0, at[1] - 0.13], [at[0] + 0.13, 0.12, at[1] + 0.13]) }), { label, do: go, pet: key === 'bowl' ? st.g : st.d })) }
    if (it.id === 'treats') say('pet-food', 'bowl', 'Shake some treats into the pets’ bowl', () => this.serve())
    const e = edible(it.crop ?? it.id), left = !it.keep || (it.done ?? 0) < it.keep
    if ((it.in?.length && !it.full) || (e && left && !e.sip)) say('pet-food', 'bowl', `Put ${it.keep || it.in?.length ? 'some of it' : `the ${it.name}`} in the pets’ bowl`, () => this.give(it, e))
    if ((it.full > 0.02 && it.g.userData.level) || (e?.sip && left)) say('pet-water', 'water', `Pour ${it.brew ? `the ${it.brew.name}` : it.white || e?.sip ? 'some milk' : 'the water'} into the water bowl`, () => this.pour(it))
    return out
  }
  async give(it, e) {
    const w = this.w, H = w.hands; if (H.busy) return; if (/berry-cake|^onion/.test(it.id)) return w.hooks.say?.(`${it.id === 'berry-cake' ? 'Chocolate' : 'Onion'} makes them ill. Anything else is fine`)
    const room = w.place, at = FEED[room].bowl, col = it.in?.length ? COOK[it.in[0][0]]?.col?.[1] ?? '#a5683a' : e.pick ?? e.crumb ?? '#c98a4e'
    if (it.in?.length || it.keep) await H.tipInto(point(room, [at[0], 0.05, at[1]])); else { await H.over_(it, room, [[at[0], 0.35, at[1] + 0.05], [at[0], 0.05, at[1]]]); it.crop || it.made ? H.lose(it) : H.shelve(it, 'eaten') }
    this.fare = col; this.food = 1; this.#fill(); w.hooks.sound?.('kibble'); w.keep(); w.emit(); this.#come2()
  }
  async pour(it) {
    const w = this.w; if (/chai|tea/.test(it.brew?.name)) return w.hooks.say?.('Tea isn’t good for them. Water, milk or something fruity is fine')
    const a = this.milk === (it.white || Boolean(edible(it.id)?.sip)) ? this.water : 0.3, white = typeof it.white === 'string' ? it.white : Boolean(it.white || edible(it.id)?.sip); w.hooks.sound?.('pour', { dur: 1, gain: 0.5 })
    const at = FEED[w.place].water; await w.hands.tipInto(point(w.place, [at[0], 0.05, at[1]])); this.milk = white; await w.animate(0.5, (k) => { this.water = a + (1 - a) * k; this.#fill(); w.wake() }, 'pour'); w.keep(); w.emit(); this.#come2()
  }
  #come2() { for (const p of this.all) if (this.shown(p) && !this.outside(p.kind)) setTimeout(() => this.#eat(p), 500 + p.i * 900) }
  async serve() { const w = this.w; if (this.food > 0.7) return w.hooks.say?.('There’s plenty in it'); w.hooks.sound?.('kibble'); const a = this.food; await w.animate(1.1, (k) => { this.fare = null; this.food = a + (1 - a) * k; this.#fill(); w.wake() }, 'kibble'); w.keep(); w.emit(); this.#come2() }
  #eat(p) { const room = FEED[this.w.place] ? this.w.place : 'kitchen', F = FEED[room], BX = F.bowl, a = F.side[0] + (p.i - 1) * F.side[1], r = p.m.s.neck[2] + 0.05; p.feed = room; p.at = toWorld(room, BX[0] + Math.sin(a) * r, BX[1] + Math.cos(a) * r); return this.#go(p, toWorld(room, BX[0] + Math.sin(a) * 0.32, BX[1] + Math.cos(a) * 0.32), 'eat') }
  /** You kneel down beside it, and a hand goes along its back from the head to the tail, again and again, for as long as you like. */
  stroke(p) {
    const w = this.w, B = w.body, A = B.act; if (p === this.arms) { A.rub = 2.6; w.hooks.sound?.(VOICE[p.kind]); w.hooks.did?.('stroked', p.kind); w.hooks.did?.('cuddled'); return w.wake() }
    if (A?.kind === 'stroke' && A.p === p) { A.end = A.t + 5; return w.wake() }
    if (p.leap || A || (w.seat && !p.by)) return; const m = w.me, y = this.#floor(p), a0 = Math.atan2(m.x - p.x, m.z - p.z); let at = null
    if (!w.seat && !w.onBed) for (const r of p.h > 0.02 ? [0.5, 0.6, 0.7, 0.85, 1] : [0.44, 0.5, 0.6, 0.72]) for (const d of [0, 0.4, -0.4, 0.8, -0.8, 1.3, -1.3, 2, -2]) { const x = p.x + Math.sin(a0 + d) * r, z = p.z + Math.cos(a0 + d) * r; if (!at && w.house.free(x, z) && w.house.room(x, z) === w.place) at = [x, z] }
    at ??= w.seat ? [w.cam.position.x, w.cam.position.z] : [m.x, m.z]; if (p.h > 0.02) { const d = Math.hypot(at[0] - p.x, at[1] - p.z), k = 1 - 0.6 / d, s = w.hands.spaces[p.room], [a, b] = toLocal(p.room, p.x + (at[0] - p.x) * k, p.z + (at[1] - p.z) * k); if (d > 0.68 && Math.abs((s?.under(a, b, y + 0.15) ?? -9) - y) < 0.08) [p.x, p.z] = [p.x + (at[0] - p.x) * k, p.z + (at[1] - p.z) * k] } p.asleep = p.state === 'nap'; p.path = p.item = null; p.state = 'petted'; p.t = 1e9; w.low = false; const eye = clamp(y + 0.62 - (w.foot ?? 0), 0.62, 1.5); if (!w.seat && !w.onBed) w.kneel = { x: at[0], z: at[1], eye }; B.act = { kind: 'stroke', t: 0, p, end: 5.2 }
    const from = [m.yaw, m.pitch], dx = p.x - at[0], dz = p.z - at[1], to = [Math.atan2(dx, dz), clamp(Math.atan2(y + 0.13 - (w.seat || w.onBed ? w.cam.position.y : (w.foot ?? 0) + eye), Math.hypot(dx, dz)) + 0.05, -1.25, 0.2)]; w.animate(w.calm ? 0.01 : 0.6, (k) => { const e = ease(k); m.yaw = from[0] + turn(from[0], to[0]) * e; m.pitch = from[1] + (to[1] - from[1]) * e }, 'face')
    w.hooks.sound?.(VOICE[p.kind]); w.hooks.did?.('stroked', p.kind); w.emit(); w.wake()
  }
  /** That is enough: you stand up, and it stays where it is for a while. */
  still() { const w = this.w, A = w.body.act; w.kneel = null; if (A?.kind !== 'stroke') return; w.body.act = null; A.p.state = A.p.asleep ? 'nap' : 'sit'; A.p.t = 14 + Math.random() * 10; w.emit(); w.wake() }
  /** A point on its back, in the world. */
  back(p, u, at, out, ahead) { return spine(p.m, u, at, out, ahead) }
  balls(p) { return balls(p.m) }
  mark(p, kind, dt) {
    const w = this.w; let s = p.mark; if (!s) { s = p.mark = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthWrite: false })); s.userData.air = s.userData.moves = true; s.raycast = () => {}; s.k = 2 }
    s.k += dt / (kind === 'heart' ? 1.5 : 2.6); if (s.k > (kind === 'heart' ? 1.25 : 1.6)) { if (!kind) { s.visible = false; return } s.k = 0; s.material.map = drawing(kind); s.material.needsUpdate = true; s.side = Math.random() - 0.5; const h = p.m.head.getWorldPosition(this.hp ??= V()); s.at = [h.x, h.y + 0.07, h.z] } if (!s.at) return
    const sc = p.m.g.parent; if (s.parent !== sc) sc.add(s); const k = Math.min(1, s.k); s.visible = s.k < 1; s.material.opacity = Math.min(1, k * 6) * (1 - ease(clamp((k - 0.55) / 0.45))) * 0.95; s.scale.setScalar((0.03 + 0.012 * ease(k)) * (1 + 0.25 * Math.sin(Math.min(1, k * 5) * PI))); s.position.set(s.at[0] + Math.sin(k * 5 + s.side * 6) * 0.012 + s.side * 0.05, s.at[1] + k * 0.12, s.at[2]); if (s.visible) w.wake()
  }
  /** Its name, on a small paper tag above its head while you are near. */
  tag(p, on, dt, text = this.names[p.kind]?.trim() || p.kind[0].toUpperCase() + p.kind.slice(1)) {
    const w = this.w; let s = p.tag
    if (!s) { if (!on) return; const c = Object.assign(document.createElement('canvas'), { width: 384, height: 96 }), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; s = p.tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, opacity: 0 })); s.userData.air = s.userData.moves = true; s.raycast = () => {}; s.center.set(0.5, 0) }
    if (s.text !== text) { s.text = text; const c = s.material.map.image, q = c.getContext('2d'), F = getComputedStyle(document.documentElement).getPropertyValue('--hand'); q.clearRect(0, 0, 384, 96); q.font = `600 46px ${F}`; const l = Math.min(330, q.measureText(text).width) + 48; q.fillStyle = 'rgba(40,33,36,.88)'; q.beginPath(); q.roundRect(192 - l / 2, 10, l, 70, 24); q.fill(); q.fillStyle = '#fff6e4'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(text, 192, 47, 330); s.material.map.needsUpdate = true }
    const a = s.material.opacity, to = on ? 1 : 0; if (a !== to) { s.material.opacity = Math.abs(a - to) < 0.02 ? to : damp(a, to, 7, dt); w.wake() } s.visible = s.material.opacity > 0.01; if (!s.visible) return
    const sc = p.m.g.parent; if (s.parent !== sc) sc.add(s); const h = p.m.head.getWorldPosition(this.hp ??= V()), k = clamp(h.distanceTo(w.cam.position) / 1.7, 0.4, 2.6) * 0.56; s.scale.set(k, k / 4, 1); s.position.set(h.x, h.y + 0.085 + (p.m.s.hop ? 0.09 : 0), h.z)
  }
  feed(p) { const w = this.w; w.body.touch([p.x, this.#floor(p) + 0.2, p.z]); if (!w.hands.give()) return; p.path = null; p.state = 'munch'; p.t = 2.6; w.hooks.sound?.('munch'); w.emit() }
  #floor(p) { return (p.room === 'garden' ? this.w.earth(...toLocal('garden', p.x, p.z)) : 0) + (p.h ?? 0) + (p.h > 0.02 ? 0 : p.base ?? 0) }
  /** A rug, a mat, a stone in the path: how far off the floor that puts its feet. */
  #base(p) { const s = this.w.hands.spaces[p.room], [x, z] = toLocal(p.room, p.x, p.z), i = p.room === 'living' ? (this.beds?.findIndex((b, i) => b.visible && Math.hypot(b.position.x - x, b.position.z - z) < BED[i][0] + 0.04) ?? -1) : -1
    if (i >= 0) return Math.hypot(this.beds[i].position.x - x, this.beds[i].position.z - z) > BED[i][0] - 0.05 ? RIM : SOFT // known from the start: the room itself is only measured some seconds in
    if (!s?.ready) return 0; const g = p.room === 'garden' ? this.w.earth(x, z) : 0; let top = 0; for (const [a, b] of [[0, 0], [0.07, 0], [-0.07, 0], [0, 0.07], [0, -0.07]]) top = Math.max(top, (s.under(x + a, z + b, g + 0.25) ?? g) - g); return Math.max(top, this.#bed(p.room, x, z, g)) }
  /** A cushion on the floor is not in the way: it is the best place in the house. How high it is just there. */
  #bed(room, x, z, g = 0) { for (const i of this.w.hands.items.values()) if (i.room === room && i.soft && !i.gone && !i.fly && i.r > 0.15 && i.tall < 0.26 && i.g.position.y + i.low < g + 0.05) { const d = Math.hypot(i.g.position.x + i.c.x - x, i.g.position.z + i.c.z - z) / i.r; if (d < 1.05) return i.tall * 0.86 * (1 - 0.35 * d ** 4) } return 0 }
  /** Something lying about that it would sink into: a cushion, a blanket, a basket you put down. */
  #loose(x, z) { const w = this.w, r = w.house.room(x, z); if (!r) return false; const [a, b] = toLocal(r, x, z); for (const i of w.hands.items.values()) if (i.room === r && !i.gone && i.g.visible && (i.r >= 0.075 || i.soft) && !(i.soft && i.r > 0.15 && i.tall < 0.26) && Math.hypot(i.g.position.x - a, i.g.position.z - b) < i.r + 0.07 && i.g.position.y + i.low < (r === 'garden' ? w.earth(a, b) : 0) + 0.12) return true; return false }
  /** The top of what you can see there, bedding and cushions too. */
  top(x, z, from) {
    const w = this.w, rc = (this.rc ??= new THREE.Raycaster()), sc = w.rooms[w.house.room(x, z)]?.scene; if (!sc) return -9; rc.camera = w.cam; rc.far = from + 0.3; let y = -9
    // only what is in sight and stands under this spot: asking the whole room takes a tenth of a second, and the pet asks often
    const near = [], box = (this.tb ??= new THREE.Box3()); sc.traverseVisible((o) => { if (!o.isMesh || o.isInstancedMesh || !this.#solid(o)) return; const g = o.geometry; if (!g.boundingBox) g.computeBoundingBox(); box.copy(g.boundingBox).applyMatrix4(o.matrixWorld); if (o.isSkinnedMesh || (box.min.x < x + 0.1 && box.max.x > x - 0.1 && box.min.z < z + 0.1 && box.max.z > z - 0.11 && box.min.y < from)) near.push(o) })
    rc.set(V(x, from, z), V(0, -1, 0)); y = rc.intersectObjects(near, false)[0]?.point.y ?? -9
    return y
  }
  #solid(o) { if (o.isPoints || o.isSprite || o.material?.transparent) return false; for (; o; o = o.parent) if (!o.visible || o === this.w.body.g || (o.userData.loose && !o.userData.loose.soft) || this.all.some((q) => q.m?.g === o)) return false; return true }
  #ok(x, z, p) { const w = this.w, h = w.house; if (!h.free(x, z, false, 0.11) || (this.#loose(x, z) && !(p && this.#loose(p.x, p.z)))) return false; const r = h.room(x, z); if (!(p ? this.rooms(p) : HOME).includes(r)) return false; return r !== 'garden' || w.earth(...toLocal('garden', x, z)) > -0.12 }
  #go(p, to, then, near = 0) { if (p.h > 0.02 || p === this.arms || p === this.game?.p) return false; this.#gate(p, to); const pts = this.w.house.path([p.x, p.z], to); if (!pts?.length || pts.length > 400) return false; p.path = { pts, i: 0, then, near, stuck: 0 }; p.state = 'walk'; return true }
  /** A shut pen gate is nothing to a pet: a nose under it and it swings. */
  #gate(p, to) {
    const w = this.w, inside = ([x, z]) => { const [a, b] = toLocal('living', x, z); return a > 5.55 && a < 7.2 && b > 0.55 && b < 2.95 }
    if (w.isOn('pen-gate') && inside([p.x, p.z]) !== inside(to)) { w.toggle('pen-gate', false); w.house.put('pen-gate', 'living', null) } /* the way is clear at once, before it has finished swinging */
  }
  #toys(p) { return [...this.w.hands.items.values()].filter((i) => i.room === p.room && !i.gone && !i.fly && !i.decor && !i.tool && i.r < 0.075 && i.g.visible && i.g.position.y + i.low < (p.room === 'garden' ? 0.15 : 0.05) && !i.shut) }
  /** A leap from where it is to [x, z] and height h, and what it does when it lands. */
  #jump(p, to, h, next) { p.path = null; p.leap = { k: 0, sec: 0.42 + Math.abs(h - (p.h ?? 0)) * 0.3, a: [p.x, p.z], b: to, h0: p.h ?? 0, h1: h, up: 0.16 }; p.state = 'leap'; p.next = next; this.w.hooks.sound?.('soft', { gain: 0.4 }) }
  /** Up on the sofa, the bench or the bed, if nothing is lying there and you are not. */
  #perch(p) {
    const w = this.w, s = w.hands.spaces.living; if (!s?.ready || w.seat || w.onBed || !this.shown(p)) return false
    const [x, z, fx, fz] = PERCH[Math.floor(Math.random() * PERCH.length)], h = Math.max(...[[0, 0], [0.08, 0], [-0.08, 0], [0, 0.08], [0, -0.08]].map(([a, b]) => s.under(x + a, z + b, 1.2) ?? 9)); if (!(h > 0.25 && h < 0.8) || this.all.some((q) => q !== p && q.on === x + z)) return false
    const at = toWorld('living', x, z), surface = this.top(...at, h + 0.12)
    if (Math.abs(surface - h) > 0.1) return false
    p.to = { at, h: surface - 0.006, off: toWorld('living', fx, fz), key: x + z }; return this.#go(p, p.to.off, 'perch')
  }
  /** What next. Most of the time, nothing much. */
  #think(p) {
    const w = this.w, m = w.me, d = Math.hypot(m.x - p.x, m.z - p.z), k = Math.random(), quiet = w.shot || w.seat, trick = Math.random()
    if (p.by && !w.seat && !w.onBed) p.by = false; if (p.h > 0.02) { if (p.by || Math.random() < 0.45) { p.state = Math.random() < 0.5 ? 'groom' : 'loaf'; p.t = 8 + Math.random() * 20; return } p.on = null; return this.#jump(p, p.off, 0, ['stretch', 2.6]) }
    if (p.zoom > 0) { p.zoom--; for (let i = 0; i < 8; i++) { const a = Math.random() * 6.28, r = 1.4 + Math.random() * 1.8, x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r; if (this.#ok(x, z) && w.house.room(x, z) === p.room && this.#go(p, [x, z], 'zoom')) { p.path.fast = 2.6; return } } p.zoom = 0 }
    if (p.h < 0.02 && this.#loose(p.x, p.z)) for (let r = 0.2; r < 1; r += 0.1) for (let i = 0; i < 12; i++) { const x = p.x + Math.cos(i * 0.524) * r, z = p.z + Math.sin(i * 0.524) * r; if (this.#ok(x, z)) return this.#jump(p, [x, z], 0, ['sit', 3]) } // you put something on top of it
    if (this.with[p.kind] && d < 2 && w.place === p.room) { p.was = null; p.state = k < 0.45 ? 'sit' : k < 0.65 ? 'groom' : k < 0.85 ? 'stand' : 'loaf'; p.t = 4 + trick * 8; return } // it has come along with you
    if (p.was === 'nap') { p.was = null; p.long = false; this.say(p, 'wake'); p.state = 'stretch'; p.t = 2.8; return }
    if (d < 1.7 && w.place === p.room && trick > 0.2 && k < 0.62) { p.state = ['sit', 'groom', 'loaf'][Math.floor(k * 4.8)]; p.t = 9 + Math.random() * 12; return } // good company: it stays by you
    if (trick < 0.015 && d > 1.2) { p.zoom = 2 + Math.floor(Math.random() * 2); p.state = 'watch'; p.t = 0.5; return }
    if (trick < 0.09 && p.kind !== 'rabbit') { p.state = 'spin'; p.t = 1.6 + Math.random() * 1.6; p.dir = Math.random() < 0.5 ? 1 : -1; return }
    if (trick < 0.15) { p.state = 'roll'; p.t = 3.5 + Math.random() * 4; return }
    if (trick < 0.21) { p.state = 'loaf'; p.t = 8 + Math.random() * 16; return }
    if (trick < 0.3 && p.kind !== 'rabbit' && p.room === 'living' && this.#perch(p)) return
    if (trick < 0.33 && p.kind === 'rabbit') { p.state = 'binky'; p.t = 1.5; return }
    if (this.outside(p.kind) && !this.with.rabbit && (p.room !== 'garden' || k > 0.72 || (w.cur.rain > 0.2 && k > 0.3))) { p.to = { at: toWorld('garden', ...HUTCH.in), h: HUTCH.h, off: toWorld('garden', ...HUTCH.out), key: 'hutch' }; if (this.#go(p, p.to.off, 'perch')) return } // home to its straw, sooner when it rains
    const thrown = w.hands.thrown; if (p.m.s.fetch && thrown && !thrown.fly && thrown.room === p.room && !thrown.gone && thrown.r < 0.1 && performance.now() - thrown.when < 20000) { w.hands.thrown = null; if (this.#toItem(p, thrown, 'grab')) return }
    if (thrown && /^(ball|wool)-/.test(thrown.id) && !thrown.fly && thrown.room === p.room && !thrown.gone && performance.now() - thrown.when < 20000) { p.keen = 3; if (this.#toItem(p, thrown, 'bat')) return }
    if (this.food > 0.05 && p.full < 0.45 && !this.outside(p.kind) && this.#eat(p)) return
    if (d > 3.2 && w.place !== p.room && this.rooms(p).includes(w.place) && k < 0.7 && this.#go(p, [m.x, m.z], 'sit', 1.1)) return
    if (k < 0.22) { const [t] = this.#toys(p).sort(() => Math.random() - 0.5); if (t && this.#toItem(p, t, p.kind === 'rabbit' ? 'sniff' : 'bat')) return }
    if (k < 0.42 && !quiet && w.place === p.room && d > 1.4 && this.#go(p, [m.x, m.z], 'sit', 0.85)) return
    if (k < 0.58) for (let i = 0; i < 8; i++) { const a = Math.random() * 6.28, r = 0.7 + Math.random() * 2, x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r; if (this.#ok(x, z) && w.house.room(x, z) === p.room && this.#go(p, [x, z], Math.random() < 0.5 ? 'sit' : 'stand')) return }
    if (k > 0.72) { if (this.#go(p, toWorld('living', ...this.bed(p)), 'nap')) return; p.state = 'nap'; p.t = 30 + Math.random() * 30; return } // to its own bed, wherever it is in the house
    p.state = k > 0.65 ? 'groom' : 'sit'; p.t = 4 + Math.random() * 9
  }
  #toItem(p, it, then) { const [x, z] = toWorld(it.room, it.g.position.x, it.g.position.z); p.item = it; if (this.#go(p, [x, z], then, p.m.s.neck[2] + 0.07)) return true; p.item = null; return false }
  #arrive(p, then) {
    const w = this.w, it = p.item; p.path = null
    if (then === 'bat' && it?.room === p.room && !it.fly) { p.state = 'bat'; p.t = 0.7; p.hit = false; return }
    if (then === 'sniff') { p.state = 'munch'; p.t = 2; return }
    if (then === 'grab' && it?.room === p.room && !it.fly && w.hands.carry(it, p.room)) { w.hooks.sound?.('pick'); if (!this.#go(p, [w.me.x, w.me.z], 'bring', 0.75)) this.#drop(p); return }
    if (then === 'perch') { const q = p.to; p.off = q.off; p.on = q.key; p.by = Boolean(q.by); this.#jump(p, q.at, q.h, [Math.random() < 0.6 ? 'nap' : 'loaf', 20 + Math.random() * 40]); return }
    if (then === 'zoom') { p.state = 'stand'; p.t = 0.05; return }
    if (then === 'bring') { this.#drop(p); p.state = 'sit'; p.t = 5; return }
    p.item = null; p.state = ['come', 'heel'].includes(then) ? 'sit' : then; p.t = then === 'nap' ? (p.long ? 180 : 35 + Math.random() * 50) : then === 'eat' ? 5 : 3 + Math.random() * 7
  }
  #drop(p) { const it = p.item; p.item = null; if (it && it.room === null) { this.w.hands.bat(it, V(Math.sin(p.yaw) * 0.4, 0.2, Math.cos(p.yaw) * 0.4), p.room); this.w.emit() } }
  step(dt) {
    const w = this.w; if (!w.rooms.living?.ready || w.opt.pets === false) { for (const p of this.all) if (p.m) { if (p.item?.room === null) this.#drop(p); p.m.g.visible = false } this.#settle(); if (this.hut?.visible) this.#hutch(); return }
    if (this.yard && !this.out.rabbit && this.hut && !this.hut.visible) this.#hutch()
    this.#settle(); if (w.hands.thrown?.id && w.hands.thrown !== this.saw) { this.saw = w.hands.thrown; const p = this.all[2]; if (this.shown(p) && p.room === w.place && ['sit', 'stand', 'groom', 'walk'].includes(p.state)) { p.state = 'watch'; p.path = null; p.t = 1.1 } }
    for (const p of this.all) {
      if (this.shown(p)) p.bye = undefined; else { if (p.m) { if (w.opt.pets !== false && p.m.g.visible && !w.shot && this.#leave(p)) this.#one(p, Math.min(dt, 0.1)); else { if (p.item?.room === null) this.#drop(p); p.m.g.visible = false; p.bye ??= 0 } } continue }
      if ((!p.m || p.stale) && !this.making) { this.making = true; const go = async () => { // a little at a time, so nothing stops while it is drawn
          p.stale = false; let t = performance.now(); const m = await build(p.kind, this.looks[p.kind], async () => { if (performance.now() - t > 7) { await new Promise((r) => setTimeout(r)); t = performance.now() } })
          m.g.add((m.shade = shadow(m.s.size))); m.shade.userData.moves = true; await w.hands.ahead(m.g); const o = p.m; if (o) { m.g.position.copy(o.g.position); m.g.rotation.copy(o.g.rotation); m.g.visible = o.g.visible; m.now = o.now; o.g.removeFromParent(); o.shade.geometry.dispose(); o.free() } p.m = m; p.tick = 1; this.making = false; w.wake()
        }; p.m ? go() : idle(go) }
      if (!p.m) continue
      this.#chat(p, dt); this.#one(p, Math.min(dt, 0.1))
    }
  }
  /** In your arms: across you, head on your left, looking up now and then. On your lap when you sit. */
  #hold(p, g, dt) {
    const w = this.w, m = w.me, c = w.cam, at = (this.hv ??= V()), big = p.kind === 'puppy', a = w.body.act; p.held = Math.min(1, p.held + dt / 0.55); if (a?.kind === 'cradle') a.rub = Math.max(0, (a.rub ?? 0) - dt)
    const yaw = m.yaw, low = clamp(-m.pitch, 0, 0.9); at.copy(c.position).add(V(Math.sin(yaw), 0, Math.cos(yaw)).multiplyScalar(0.33 + (big ? 0.05 : 0) - low * 0.06)); at.y -= (w.seat ? 0.45 : big ? 0.44 : 0.385) - Math.sin((w.stride / 1.36) * PI * 2) * 0.006 * clamp(w.vel)
    g.position.lerpVectors(p.from, at, ease(p.held)); g.position.y += Math.sin(p.held * PI) * 0.06; g.rotation.set(0, (p.yaw += turn(p.yaw, yaw + PI / 2 - 0.25) * (1 - Math.exp(-12 * dt))), 0); p.x = m.x; p.z = m.z; if (HOME.includes(w.place)) p.room = w.place
  }
  /** After the end of the ribbon: creep, run, and leap when it goes up. */
  #chase(p, dt) {
    const w = this.w, G = this.game, m = w.me, s = p.m.s, y = w.foot ?? 0, l = w.sightline, dir = l.direction, h = Math.hypot(dir.x, dir.z) || 1, reach = clamp(dir.y < -0.05 ? ((y - l.origin.y) / dir.y) * h : 1.5, 0.75, 1.55)
    G.t += dt; G.pull = Math.max(0, G.pull - dt / 0.75); // a flick: drawn back to one side, then across in a snap, so that the crack runs down the ribbon to its end
    const q = 1 - G.pull, whip = G.pull > 0 ? (q < 0.35 ? -ease(q / 0.35) : q < 0.52 ? -1 + 2.1 * ease((q - 0.35) / 0.17) : 1.1 * (1 - ease((q - 0.52) / 0.48))) : 0, aim = Math.atan2(dir.x, dir.z) + whip * 0.95; if (w.body.act) w.body.act.whip = whip; if (G.pull > 0 && q > 0.35 && !G.cracked) { G.cracked = true; G.r.p.forEach((c, i) => { const k = (i / 14) * 0.075; G.r.o[i].copy(c).add(V(-Math.cos(m.yaw) * k, -k * 0.75, Math.sin(m.yaw) * k)) }); w.hooks.sound?.('toss', { gain: 0.5 }) } const hand = w.body.stickAt?.() ?? w.cam.localToWorld(V(0.2, -0.2, -0.4)), tip = (G.tip ??= hand.clone()), want = V(m.x + Math.sin(aim) * reach * 0.86 + Math.sin(G.t * 1.7) * 0.05, y + 0.52 + Math.abs(whip) * 0.05, m.z + Math.cos(aim) * reach * 0.86); tip.lerp(want, 1 - Math.exp(-(G.pull > 0 ? 34 : 9) * dt)); const e = V().copy(tip).sub(hand); tip.copy(hand).add(e.setLength(Math.min(e.length(), 0.46)))
    G.r.step(hand, tip, y, dt); const sc = w.rooms[w.eyeRoom]?.scene; if (sc && G.r.g.parent !== sc) sc.add(G.r.g)
    const E = G.r.end, dx = E.x - p.x, dz = E.z - p.z, d = Math.hypot(dx, dz), up = E.y - this.#floor(p); p.yaw += turn(p.yaw, Math.atan2(dx, dz)) * (1 - Math.exp(-10 * dt)); let v = 0
    if (Math.hypot(m.x - p.x, m.z - p.z) > 4 || !HOME.includes(w.place)) { this.stop(); return 0 }
    if ((p.air ?? 0) <= 0) { G.rest -= dt; const near = s.neck[2] + 0.05; if (d > near + 0.03) { v = s.speed * (d > 0.5 ? 1.9 : 1.1); const st = Math.min(d - near, v * dt), x = p.x + (dx / d) * st, z = p.z + (dz / d) * st; if (this.#ok(x, z) && Math.hypot(x - m.x, z - m.z) > 0.3) { p.x = x; p.z = z } else v = 0 } if (d < near + 0.16 && G.rest < 0) { p.vy = up > 0.16 ? 2.5 : 1.25; p.air = 0.001; G.rest = 0.5 + Math.random() * 1.1; w.hooks.sound?.('soft', { gain: 0.3 }) } }
    else { p.vy -= 9.8 * dt; p.air = Math.max(0, p.air + p.vy * dt); if (E.distanceTo(V(p.x, this.#floor(p) + p.air + s.neck[1], p.z)) < 0.17) { G.r.o.at(-1).add(V(-Math.sin(p.yaw) * 0.02, 0.012, -Math.cos(p.yaw) * 0.02)) ; if (!G.got) { G.got = true; w.hooks.sound?.('pat') } } else G.got = false }
    w.wake(); return v
  }
  #one(p, dt) {
    const w = this.w, { g, head, s } = p.m, m_ = p.m, m = w.me, now = performance.now() / 1000 + p.i * 3.7, sc = w.rooms[p.room]?.scene
    this.#heel(p, dt); p.t -= dt; p.full = Math.max(0, p.full - dt / 420); let v = 0
    if (p === this.arms) { if (w.wading || w.free) this.down(); }
    if (p === this.game?.p) { if (w.seat || w.wading || p.room !== w.place) this.stop(); else v = this.#chase(p, dt) }
    if (p.h > 0.02 && !p.leap && !p.by && p.room === 'living' && p !== this.arms && p.state !== 'pose' && p.state !== 'play' && !w.seat && !w.onBed) { const s = w.hands.spaces.living, [a, b] = toLocal('living', p.x, p.z), top = s?.ready ? s.under(a, b, p.h + 0.12) ?? 0 : p.h; if (top < p.h - 0.15) p.h = top } // nothing under it any more: down it goes, not left in the air
    { const to = p.h > 0.02 || p.leap ? 0 : this.#base(p); p.base = damp(p.base ?? to, to, 14, dt) }
    if (p.leap) { const q = p.leap; q.k = Math.min(1, q.k + dt / q.sec); const e = q.k; p.x = q.a[0] + (q.b[0] - q.a[0]) * e; p.z = q.a[1] + (q.b[1] - q.a[1]) * e; p.h = q.h0 + (q.h1 - q.h0) * e + Math.sin(e * PI) * (q.up + Math.max(0, q.h1 - q.h0) * 0.35); if (Math.hypot(q.b[0] - q.a[0], q.b[1] - q.a[1]) > 0.1 && q.up) p.yaw += turn(p.yaw, Math.atan2(q.b[0] - q.a[0], q.b[1] - q.a[1])) * (1 - Math.exp(-14 * dt)); if (q.k >= 1) { p.leap = null; p.h = q.h1; [p.state, p.t] = p.next; if (p.state === 'come') this.#come(p); w.hooks.sound?.('soft', { gain: 0.35 }) } w.wake() }
    else if (p === this.arms || p.state === 'play' || p.state === 'pose') { /* yours to say */ }
    else if (p.state === 'spin' && p.t > 0) { p.yaw += p.dir * dt * (6.5 + Math.sin(now * 3) * 2); v = 0.35 }
    else if (p.state === 'walk' && p.path) {
      const q = p.path, end = q.pts.at(-1), left = Math.hypot(end[0] - p.x, end[1] - p.z), P = q.pts[q.i]
      if (left < 0.07 + q.near || !P) this.#arrive(p, q.then)
      else {
        const dx = P[0] - p.x, dz = P[1] - p.z, l = Math.hypot(dx, dz); if (l < 0.09) q.i++
        else { const aim = turn(p.yaw, Math.atan2(dx, dz)); p.yaw += aim * (1 - Math.exp(-9 * dt)); v = s.speed * (q.fast ?? (q.then === 'grab' || q.then === 'come' ? 1.6 : 1)) * (Math.abs(aim) > 1 ? 0.25 : 1) * (p.room !== w.place ? 1.4 : 1); const st = Math.min(l, v * dt); let x = p.x + (dx / l) * st, z = p.z + (dz / l) * st
          // called, or on its way to a full bowl: it noses a shut door open, and waits for it. Never the front door
          const door = (p.long || ['eat', 'come'].includes(q.then)) && w.house.between([p.x, p.z], P), leaf = door && door.id !== 'back' && w.doors[door.id]; if (leaf && leaf.k < 0.8 && Math.hypot(door.mid[0] - p.x, door.mid[1] - p.z) < 0.8) { w.setDoor(door.id, true); q.stuck = 0 }
          // a ball or a shoe on the way: round it, for a few seconds at most
          if (!this.#ok(x, z, p) && (q.round = (q.round ?? 0) + dt) < 5) { const to = Math.atan2(dx, dz); for (const s of [q.way ?? 1, -(q.way ?? 1)]) { const a = [0.6, 1.1, 1.6].find((a) => this.#ok(p.x + Math.sin(to + a * s) * (st + 0.02), p.z + Math.cos(to + a * s) * (st + 0.02), p)); if (a) { q.way = s; x = p.x + Math.sin(to + a * s) * st; z = p.z + Math.cos(to + a * s) * st; break } } }
          if (q.stuck > 0.35 || Math.hypot(x - m.x, z - m.z) > 0.24) { // waits for you, then squeezes past
            if (this.#ok(x, z, p)) { p.x = x; p.z = z; q.stuck = 0 } else q.stuck += dt } else { v = 0; q.stuck += dt } if (q.stuck > 0.9) { if (q.then === 'bring') this.#drop(p); p.item = p.item?.room === null ? p.item : null; p.path = null; p.state = 'sit'; p.t = 3 + Math.random() * 5 } }
      }
      const r = w.house.room(p.x, p.z); if (r && r !== p.room) { p.room = r; w.emit() }
    } else if (p.state === 'bat') { if (!p.hit && p.t < 0.38) { p.hit = true; const it = p.item; if (it?.room === p.room && !it.fly) { w.hands.bat(it, V(Math.sin(p.yaw + (Math.random() - 0.5)) * (0.9 + Math.random()), 0.9, Math.cos(p.yaw + (Math.random() - 0.5)) * (0.9 + Math.random())), p.room) } } if (p.t < 0) { const it = p.item; if ((p.keen > 0 ? p.keen-- : Math.random() < 0.6) && it && it.room === p.room && !it.fly && this.#toItem(p, it, 'bat')) { /* again */ } else { p.item = null; p.state = 'sit'; p.t = 3 } } }
    else if (p.state === 'eat') { p.yaw += turn(p.yaw, (() => { const [x, z] = toWorld(p.feed ?? 'kitchen', ...FEED[p.feed ?? 'kitchen'].bowl); if (p.at) { p.x = damp(p.x, p.at[0], 3, dt); p.z = damp(p.z, p.at[1], 3, dt) } return Math.atan2(x - p.x, z - p.z) })()) * (1 - Math.exp(-8 * dt)); if (this.food > 0.01) { this.food = Math.max(0, this.food - dt * 0.035); this.water = Math.max(0, this.water - dt * 0.008); p.full = Math.min(1, p.full + dt * 0.2); if (Math.random() < dt * 2.2 && w.place === 'kitchen') w.hooks.sound?.('munch-one'); this.#fill() } if (p.t < 0) { if (this.food > 0.02 && p.full < 0.95) p.t = 2; else { p.state = 'groom'; p.t = 5; w.keep() } } }
    else if (p.state === 'petted') { // side on to you, its head to your left, so that your hand can go the length of it
      const A = w.body.act, from = w.seat ? w.cam.position : m, f = Math.atan2(from.x - p.x, from.z - p.z); if (!p.asleep) p.yaw += turn(p.yaw, f - 1.15) * (1 - Math.exp(-4.5 * dt)); if (A?.p !== p || A.t > A.end || w.place !== p.room || w.hands.full || (w.seat && !p.by)) { p.state = p.asleep ? 'nap' : 'sit'; p.t = 14; if (A?.p === p || w.kneel) this.still() }
    }
    else if (p.t < 0) { p.was = p.state; if (p.state === 'watch' && w.hands.thrown?.fly) p.t = 0.2; else this.#think(p) }
    // seen only from rooms you can see; the rest just goes on
    if (!sc || !w.seen?.some((r) => r.id === p.room)) { g.visible = false; if (p.item?.room === null) p.item.g.visible = false; this.#box(p); return }
    if (g.parent !== sc) sc.add(g); g.visible = true
    const held = p === this.arms, nap = p.state === 'nap' || (p.state === 'petted' && p.asleep), eat = p.state === 'eat' || p.state === 'munch', roll = p.state === 'roll' && p.t > 0.5, fly = p.leap || p.air > 0 || p.state === 'binky', y = this.#floor(p), P = m_.poses
    p.v = damp(p.v, v, 10, dt); const go = clamp(p.v / (s.speed * 0.5)), pace = p.v / s.speed, stride = s.stride * (0.75 + 0.35 * Math.min(2.2, pace)); p.ph += s.hop ? p.v * dt * 15 : (p.v * dt * PI) / (2 * stride)
    p.lie = damp(p.lie, nap ? 1 : p.state === 'loaf' ? 0.8 : 0, 3.5, dt); p.over = damp(p.over ?? 0, roll ? 1 : 0, 4.5, dt)
    // which drawing to go towards, and then a little of the way there
    const pose = held ? 'held' : nap ? 'nap' : fly ? 'leap' : roll ? 'roll' : eat ? 'eat' : p.state === 'stretch' ? (p.t > 0.45 ? 'stretch' : 'stand') : p.state === 'bat' ? 'bat' : p.state === 'groom' ? 'groom' : p.state === 'loaf' ? 'loaf' : p.state === 'play' ? (go > 0.4 ? 'stand' : 'crouch') : ['sit', 'watch', 'pose'].includes(p.state) || (p.state === 'petted' && s.hop) ? 'sit' : 'stand', want = P[pose], now_ = (m_.now ??= Float32Array.from(want)), e = 1 - Math.exp(-(fly || p.state === 'bat' ? 18 : nap ? 4.5 : 8.5) * dt); for (let i = 0; i < want.length; i++) now_[i] += (want[i] - now_[i]) * e
    p.up = damp(p.up ?? 0, held || pose === 'roll' ? 0 : m_.deep(pose), 6, dt)
    if (held) this.#hold(p, g, dt); else {
      const roll_ = p.over * 2.75 + (p.over > 0.5 ? Math.sin(now * 2.6) * 0.1 : 0), hy = s.hips[1], lift = hy + (s.r[1] + 0.014 - hy) * p.over - Math.cos(roll_) * hy, x = Math.sin(roll_) * hy, bk = p.state === 'binky' ? Math.abs(Math.sin(p.t * 6.3)) * 0.17 : 0
      g.position.set(p.x + Math.cos(p.yaw) * x, y + p.up + (p.air ?? 0) + bk + (p.over > 0.001 ? lift : 0), p.z - Math.sin(p.yaw) * x); g.rotation.set(0, p.yaw + (p.state === 'binky' ? Math.sin(p.t * 12.6) * 0.5 : 0), roll_, 'YXZ')
    }
    m_.shade.visible = !held && p.over < 0.2 && !(p.air > 0.02)
    // the head: towards you if you are near, down to food, washing, asleep
    const gz = p.gaze && p.gaze[2] > performance.now() ? p.gaze : null, to = held ? 0.9 : clamp(turn(p.yaw, gz ? Math.atan2(gz[0] - p.x, gz[1] - p.z) : Math.atan2(m.x - p.x, m.z - p.z)), -1.1, 1.1), d = Math.hypot(m.x - p.x, m.z - p.z), busy = nap || eat || roll || p.state === 'groom' || p.state === 'stretch', care = !busy && (d < 3 || gz) && p.state !== 'walk' && p.state !== 'play' ? 1 : 0, up = held ? 0.55 + Math.sin(now * 0.6) * 0.3 : gz ? 0 : clamp(Math.atan2(w.eyeAt - y - s.neck[1], d), -0.4, 0.95)
    p.look = damp(p.look, busy ? 0 : care ? to * 0.8 : Math.sin(now * 0.7) * 0.25 * (1 - go), 4, dt); p.nod = damp(p.nod, p.state === 'petted' && !nap ? -0.3 + Math.sin(now * 3) * 0.07 : care ? -up * 0.62 : 0, 6, dt)
    // at rest they are redrawn twelve times a second, the way a drawn film is; on the move, always
    p.tick = (p.tick ?? 1) + dt * 12; const quick = go > 0.05 || fly || held || p.state === 'bat' || p.state === 'play' || w.shot === 'pet' || p.state === 'petted', A = p.state === 'petted' && w.body.act?.p === p ? w.body.act : null
    if (quick || p.tick >= 1) {
      p.tick = quick ? 1 : p.tick % 1; const q = (m_.out ??= new Float32Array(want.length)); q.set(now_); const br = Math.sin(now * (nap ? 1.7 : 2.8))
      q[4] += br * 0.0011; q[7] += br * (nap ? 0.0026 : 0.0012); q[12] += p.nod; q[13] += p.look; q[14] += p.state === 'petted' && !nap ? Math.sin(now * 2.2) * 0.16 : p.state === 'watch' ? 0.22 : 0
      if (A?.u >= 0) { const b = (c) => Math.max(0, 1 - Math.abs(A.u - c) / 0.3); q[10] += b(0) * 0.006; q[12] -= b(0.05) * 0.12; q[4] -= b(0.4) * 0.006; q[1] += b(0.9) * (nap ? 0.002 : 0.012) } // it pushes up into your hand
      m_.wave = s.hop ? null : { t: now * (nap ? 0.5 : go > 0.1 ? 3.2 : 1.5), a: nap ? 0.015 : p.kind === 'kitten' ? 0.1 : 0.03 }
      if (go > 0.01) for (let i = 0; i < 4; i++) { const b = i > 1, a = s.hop ? p.ph + (b ? 0.5 : 0) : p.ph + ((i === 0) === (i === 3) || i === 0 || i === 3 ? 0 : PI), k = 15 + i * 3; if (s.hop) { q[k + 1] += Math.max(0, Math.sin(p.ph)) * 0.05 * go; q[k + 2] += Math.cos(p.ph + (b ? 0.4 : 0)) * (b ? -0.03 : 0.03) * go } else { q[k + 1] += Math.max(0, -Math.sin(a)) * 0.026 * go * Math.min(1.6, 0.7 + pace * 0.4); q[k + 2] += Math.cos(a) * stride * go } }
      if (s.hop) { const h = Math.max(0, Math.sin(p.ph)) * go; q[1] += h * 0.052 + Math.cos(p.ph) * 0.012 * go; q[4] += h * 0.052 - Math.cos(p.ph) * 0.004 * go } else { const b = Math.abs(Math.sin(p.ph)) * 0.005 * go; q[1] += b; q[4] += 0.004 * go - b; q[0] += Math.sin(p.ph) * 0.004 * go; q[3] -= Math.sin(p.ph) * 0.003 * go; q[10] += b * 0.6; if (pace > 1.7) { q[10] -= 0.03; q[11] += 0.012; q[27] -= 0.5 } }
      if (p.state === 'groom') { const k = Math.sin(now * 6); q[16] += k * 0.012; q[12] += k * 0.13 } if (eat) q[12] += Math.sin(now * 13) * 0.05; if (p.air > 0 || p.state === 'play') { q[17] += Math.sin(now * 20) * 0.012; q[20] -= Math.sin(now * 20) * 0.012 } if (pose === 'crouch') q[0] += Math.sin(now * 15) * 0.006
      if (roll) for (const k of [15, 18, 21, 24]) q[k + 1] += Math.sin(now * 4 + k) * 0.012
      if (p.kind === 'puppy') { const wag = nap ? 0 : p.state === 'petted' || d < 1.6 ? 1 : d < 2.5 ? 0.6 : 0.2; q[29] += Math.sin(now * (wag === 1 ? 17 : 10)) * 0.55 * wag; q[0] += Math.sin(now * 17) * 0.005 * (wag === 1 ? 1 : 0) } else if (!s.hop && !nap) { q[30] += Math.sin(now * 0.9) * 0.08; q[28] += Math.sin(now * 0.7 + 1) * 0.05 }
      m_.set(q)
      // ears listen on their own now and then
      const alert = p.state === 'watch' || p.state === 'play'; m_.ears.forEach((o, i) => { const f = i ? -1 : 1, tw = nap || quick ? 0 : Math.max(0, Math.sin(now * 0.83 + i * 2.1) - 0.965) * 28; const under = w.body.act?.p === p && w.body.act.u > -1 && w.body.act.u < 0.3 ? 1 : 0; p.flat = damp(p.flat ?? 0, under, 9, dt / 2); o.rotation.set(-p.flat * (s.hop ? 1.4 : 0.55) + (s.hop ? -go * 0.35 + (nap ? -0.9 : 0) : p.kind === 'puppy' ? Math.sin(p.ph) * 0.1 * go : 0), 0, f * (-tw * 0.35 + (alert ? 0.1 : 0) - (pose === 'stretch' || p.state === 'petted' ? 0.3 : 0))) })
      const blink = (now * 0.31) % 1 < 0.04, yawn = p.state === 'stretch' && p.t > 0.5 && p.t < 1.9, mood = nap ? 'shut' : yawn ? 'yawn' : p.state === 'groom' ? 'lick' : p.state === 'petted' || roll || (held && w.body.act?.rub > 0.2) ? 'happy' : p.state === 'stretch' ? 'shut' : blink ? 'shut' : p.state === 'loaf' ? ['sleepy', 'shut', 'open'][Math.floor(now / 7) % 3] : p.kind === 'puppy' && (p.state === 'pose' || d < 2.2 || go > 0.3) ? 'pant' : alert || p.state === 'bat' ? 'wide' : 'open'
      m_.U.uMood.value = MOODS[mood]; m_.U.uJaw.value.x = damp(m_.U.uJaw.value.x, yawn ? 0.013 : 0, 14, 0.08)
    }
    this.mark(p, A || (held && w.body.act?.rub > 0.2) ? 'heart' : nap && Math.hypot(m.x - p.x, m.z - p.z) < 3 ? 'z' : null, dt)
    this.tag(p, !held && p.state !== 'petted' && p.state !== 'play' && !w.shot && !w.free && !w.doll.out && w.opt.hud !== 'off' && Math.hypot(m.x - p.x, m.z - p.z) < 4.5, dt)
    this.light(p, sc, dt); if (held || p.over > 0.05 || p.state === 'stretch' || p.state === 'binky') w.wake()
    if (p.item?.room === null) { const it = p.item, a = head.localToWorld((this.mv ??= V()).set(0, -0.004, 0.105)); if (it.g.parent !== sc) sc.add(it.g); it.g.visible = true; it.g.position.copy(a).sub((this.mo ??= V()).copy(it.c).applyQuaternion(it.g.quaternion)) }
    this.#box(p)
  }
  /** Two tones: the light there is, and the same with the lamp behind them. Never so dark that you lose them, never so bright that they glow. */
  light(p, sc, dt) {
    const U = p.m.U, L = (p.light ??= { c: C('#fff'), d: V(0, 1, 0), t: 0, w: C('#fff'), u: V(0, 1, 0) }); inkFor(this.w.w, this.w.h)
    if ((L.t -= dt) < 0) { L.t = 0.12; lightAt(sc, lt.copy(p.m.g.position).setY(p.m.g.position.y + 0.14).clone(), L); const l = LUM(L.c) || 0.01, to = clamp(GLOW[0] + l * GLOW[1], GLOW[0], GLOW[2]); L.w.copy(L.c).multiplyScalar(1 / l).lerp(lc.setRGB(1.05, 0.98, 0.9), 0.62).multiplyScalar(to); L.u.copy(L.d); L.u.y = Math.max(L.u.y, 0.35); L.u.normalize() }
    const u = U.uLit.value, n = U.uSun.value; if (!(u.r + u.g + u.b > 0.02) || !(n.lengthSq() > 0.1)) { p.lamp = false; u.setRGB(1, 1, 1); n.set(0.4, 0.8, 0.5) } // it is blended from the last one, so one bad frame would stay for good
    const e = p.lamp ? 1 - Math.exp(-5 * dt) : 1; p.lamp = true; U.uLit.value.lerp(L.w, e); U.uDim.value.copy(U.uLit.value).multiply(SHADE); U.uSun.value.lerp(lt.copy(this.w.cam.position).sub(p.m.g.position).setY(0.6).normalize().multiplyScalar(0.8).add(L.u).normalize(), e).normalize()
  }
  #box(p) { const s = p.m.s, r = s.size * 0.85, b = p.T.target, big = p.m.g.scale.y; if (p === this.arms) { const q = p.m.g.position; b.min.set(q.x - r, q.y, q.z - r); b.max.set(q.x + r, q.y + s.neck[1], q.z + r); return } const y = this.#floor(p); b.min.set(p.x - r, y, p.z - r); b.max.set(p.x + r, y + (s.neck[1] + 0.1 - p.lie * s.hip * 0.9) * big, p.z + r) }
}
