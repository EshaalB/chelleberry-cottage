// Your body: one real human model (MakeHuman, CC0; tools/build-body.mjs makes the file), moved by body.js.
// Every bone is given as a frame: where it starts, which way it runs, which way its joint points. The same frame is known for the model as
// it was made, and the way from one to the other moves the skin and every piece of clothing alike, so nothing can come apart.
import * as THREE from 'three'
import { V, fbm, clamp, smooth } from './geo'
import url from '../assets/models/you.bin?url'

/** The model, once it is here: { names, joints, hand, parts }. */
export let you = null
let asked
export const fetchYou = () => (asked ??= fetch(url).then((r) => { if (!r.ok) throw new Error(`you.bin: ${r.status}`); return r.arrayBuffer() }).then((b) => {
  const n = new DataView(b).getUint32(0, true), info = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), at = 4 + n, v3 = (a) => V(...a), read = (A, [o, l]) => new A(b, at + o, l)
  for (const k in info.joints) info.joints[k] = v3(info.joints[k])
  for (const p of Object.values(info.parts)) { p.pos = Float32Array.from(read(Int16Array, p.pos), (v) => v / 32767); p.nor = Float32Array.from(read(Int8Array, p.nor), (v) => v / 127); if (p.uv) p.uv = Float32Array.from(read(Int16Array, p.uv), (v) => v / 4096); if (p.more) p.more = Float32Array.from(read(Int16Array, p.more), (v) => v / 8192); if (p.in) p.in = read(Uint8Array, p.in); p.si = read(Uint8Array, p.si); { const w = read(Uint8Array, p.sw), o = (p.sw = new Float32Array(w.length)); for (let i = 0; i < w.length; i += 4) { const s = w[i] + w[i + 1] + w[i + 2] + w[i + 3] || 1; for (let j = 0; j < 4; j++) o[i + j] = w[i + j] / s } } /* they have to add up to one exactly: metres from the middle of the world, a hundredth too much is a spike */ p.ix = read(Uint16Array, p.ix) }
  const h = info.hand; h.bones = h.bones.map((o) => ({ ...o, p: v3(o.p), x: o.x && v3(o.x) })); h.joints = h.joints.map((J) => ({ ...J, p: J.p.map(v3), tip: v3(J.tip), x: v3(J.x) })); h.pl = v3(h.pl); h.pu = v3(h.pu); h.roll = Math.atan2(h.pl.x, h.pl.y) // from the back of the hand round to where the elbow points, about the line of the arm
  return (you = info)
}))

const A = V(), B = V(), C = V()
/** Turns the model's frame (o, a along, b towards) into yours. flip: a right limb made into a left one. long, wb, wc: how much longer, deeper, wider. */
export function frame(out, rest, o, a, b, { flip = false, long = 1, wb = 1, wc = 1 } = {}) {
  A.copy(a).normalize(); B.copy(b).addScaledVector(A, -b.dot(A)).normalize(); C.crossVectors(A, B); if (flip) C.negate()
  return out.makeBasis(A.multiplyScalar(long), B.multiplyScalar(wb), C.multiplyScalar(wc)).setPosition(o).multiply(rest)
}
/** The model's own frame, the other way round. */
export const rest = (o, a, b) => { A.copy(a).normalize(); B.copy(b).addScaledVector(A, -b.dot(A)).normalize(); C.crossVectors(A, B); return new THREE.Matrix4().makeBasis(A, B, C).setPosition(o).invert() }
export const loose = (n) => Array.from({ length: n }, () => new THREE.Bone()) // bones that belong to nothing: their place in the world is written straight in
export const hang = (mesh, bones, inverse) => { mesh.bind(new THREE.Skeleton(bones, inverse ?? bones.map(() => new THREE.Matrix4())), new THREE.Matrix4()); mesh.frustumCulled = false; mesh.castShadow = false; mesh.userData.moves = true; return mesh }

const HEM = 21, PI = Math.PI
export class Figure {
  constructor() {
    const J = you.joints, up = V(0, 1, 0), f = V(0, 0, 1), side = (s) => { const at = (k) => V(J[k].x * s, J[k].y, J[k].z), sh = at('shoulder'), el = at('elbow'), wr = at('wrist'), hip = at('hip'), kn = at('knee'), an = at('ankle'), a1 = el.clone().sub(sh), a2 = wr.clone().sub(el), pole = el.clone().sub(sh.clone().add(wr).multiplyScalar(0.5)), low = rest(el, a2, pole); return [rest(sh, up, f), rest(sh, a1, pole), low, low, low, rest(hip, kn.clone().sub(hip), f), rest(kn, an.clone().sub(kn), f), rest(an, f, up), rest(an, f, up)] }
    this.bones = loose(22); this.rest = [rest(J.pelvis, up, f), rest(J.waist, up, f), rest(J.collar, up, f), ...side(1), ...side(-1), rest(J.pelvis, up, f)]
    this.len = { up: J.shoulder.distanceTo(J.elbow), low: J.elbow.distanceTo(J.wrist), th: J.hip.distanceTo(J.knee), sh: J.knee.distanceTo(J.ankle), back: J.collar.y - J.pelvis.y, waist: (J.waist.y - J.pelvis.y) / (J.collar.y - J.pelvis.y) }
  }
  set(i, o, a, b, opt) { frame(this.bones[i].matrixWorld, this.rest[i], o, a, b, opt) }
  /** n: 0 right, 1 left. */
  side(n, k, o, a, b, opt) { this.set(3 + n * 9 + k, o, a, b, opt) }
  /** Something to wear, cut from the model. push: how far off the skin, or a function of the place. keep: how far inside the pattern a place is, in metres; it is cut where that is nothing. bound: with a binding sewn over that edge. */
  wear(part, mat, colour, { push = 0.01, thick = 0.004, fold = 0.004, keep, bound = false, left = false, hem = false, seed = 1 } = {}) {
    const g = this.cut(part, left), p = g.attributes.position, n = g.attributes.normal, inn = you.parts[part].in, c = new THREE.Color(colour), col = new Float32Array(p.count * 3), si = g.attributes.skinIndex, sw = g.attributes.skinWeight
    for (let i = 0; i < p.count; i++) {
      A.fromBufferAttribute(p, i); B.fromBufferAttribute(n, i); const y = A.y, d = (typeof push === 'function' ? push(A) : push) + (fbm(A.x * 6 + seed, y * 10, A.z * 6, 2) + Math.sin(y * 42 + A.x * 16 + seed) * 0.25) * fold - (inn?.[i] ? thick : 0)
      A.addScaledVector(B, d); p.setXYZ(i, A.x, A.y, A.z); col.set([c.r, c.g, c.b], i * 3)
      if (hem) { const k = smooth(0.17, 0.01, y) * 0.75; if (k > 0) for (let j = 0; j < 4; j++) if (si.getComponent(i, j) === 0) { const w = sw.getComponent(i, j); let e = 0; while (e < 4 && sw.getComponent(i, e) > 0) e++; if (e < 4) { si.setComponent(i, e, HEM); sw.setComponent(i, e, w * k); sw.setComponent(i, j, w * (1 - k)) } else si.setComponent(i, j, k > 0.4 ? HEM : 0); break } } // the hem hangs from a bone that swings
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3))
    if (part === 'top') this.#sleeves(g)
    const rim = keep ? this.#clip(g, keep) : []; g.computeVertexNormals(); this.#seams(g, inn); if (bound) this.#bind(g, rim)
    return hang(new THREE.SkinnedMesh(g, mat), this.bones)
  }
  /** A forearm turns along its whole length, so the sleeve does too, and by as much as the arm inside it: where cloth turned further than skin it drew in, and the arm came through. */
  #sleeves(g) {
    const p = g.attributes.position, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, el = you.joints.elbow, d = you.joints.wrist.clone().sub(el), L = d.length(); d.divideScalar(L)
    for (let i = 0; i < p.count; i++) {
      A.fromBufferAttribute(p, i); if (Math.abs(A.x) < 0.22 || A.y < 0.17) continue; const m = A.x > 0 ? 9 : 0, t = B.set(-Math.abs(A.x), A.y, A.z).sub(el).dot(d) / L; if (t < 0.2) continue
      const k = 0.64 * smooth(0.15, 0.95, t), l = [1 - k, k, 0, 0]; for (let j = 0; j < 4; j++) { si.setComponent(i, j, j < 3 ? 5 + j + m : 0); sw.setComponent(i, j, l[j]) }
    }
  }
  /** Cuts cloth along a line, through the triangles and not round them. f: how far inside a place is. Answers the new edge, as pairs of points. */
  #clip(g, f) {
    const at = g.attributes, L = Object.fromEntries(Object.entries(at).map(([k, a]) => [k, Array.from(a.array)])), v = [], mid = new Map(), ix = g.index.array, out = [], rim = []
    for (let i = 0; i < at.position.count; i++) v.push(f(A.fromBufferAttribute(at.position, i)))
    const split = (a, b) => {
      if (a > b) [a, b] = [b, a]; const key = a * 1e6 + b; if (mid.has(key)) return mid.get(key)
      const n = L.position.length / 3, t = v[a] / (v[a] - v[b]), w = new Map()
      for (const k in L) if (!k.startsWith('skin')) { const s = at[k].itemSize; for (let j = 0; j < s; j++) L[k].push(L[k][a * s + j] * (1 - t) + L[k][b * s + j] * t) }
      for (const [i, q] of [[a, 1 - t], [b, t]]) for (let j = 0; j < 4; j++) { const o = L.skinIndex[i * 4 + j]; w.set(o, (w.get(o) ?? 0) + L.skinWeight[i * 4 + j] * q) }
      const l = [...w].sort((x, y) => y[1] - x[1]).slice(0, 4), sum = l.reduce((s, q) => s + q[1], 0); for (let j = 0; j < 4; j++) { L.skinIndex.push(l[j]?.[0] ?? 0); L.skinWeight.push((l[j]?.[1] ?? 0) / sum) }
      mid.set(key, n); return n
    }
    for (let i = 0; i < ix.length; i += 3) {
      const T = [ix[i], ix[i + 1], ix[i + 2]], q = []; let from, to
      for (let j = 0; j < 3; j++) { const a = T[j], b = T[(j + 1) % 3], x = v[a] > 0, y = v[b] > 0; if (x) q.push(a); if (x !== y) { const s = split(a, b); q.push(s); if (x) from = s; else to = s } }
      for (let j = 2; j < q.length; j++) out.push(q[0], q[j - 1], q[j]); if (from !== undefined) rim.push([from, to])
    }
    this.#write(g, L, out); return rim
  }
  #write(g, L, ix) { for (const k in L) { const a = g.attributes[k]; g.setAttribute(k, new THREE.BufferAttribute(new a.array.constructor(L[k]), a.itemSize)) } g.setIndex(ix) }
  /** A binding sewn over a cut edge: the cloth folded round it, a shade deeper. */
  #bind(g, rim) {
    const p = g.attributes.position, n = g.attributes.normal, L = Object.fromEntries(Object.entries(g.attributes).map(([k, a]) => [k, Array.from(a.array)])), ix = Array.from(g.index.array), at = new Map(), start = p.count
    const key = (i) => [p.getX(i), p.getY(i), p.getZ(i)].map((q) => Math.round(q * 2e4)).join(), point = (i) => { const k = key(i); if (!at.has(k)) at.set(k, { i, t: V(), n: V() }); return at.get(k) }
    for (const [a, b] of rim) { const x = point(a), y = point(b); C.subVectors(A.fromBufferAttribute(p, b), B.fromBufferAttribute(p, a)); x.t.add(C); y.t.add(C); x.n.add(A.fromBufferAttribute(n, a)); y.n.add(A.fromBufferAttribute(n, b)) }
    const FOLD = [[-0.011, 0.0002], [-0.0095, 0.0022], [-0.003, 0.003], [0.001, 0.0016], [0.0012, -0.003], [-0.004, -0.005]]
    for (const q of at.values()) {
      q.n.normalize(); C.crossVectors(q.t.normalize(), q.n).normalize(); q.o = L.position.length / 3
      for (const [o, h] of FOLD) { A.fromBufferAttribute(p, q.i).addScaledVector(C, o).addScaledVector(q.n, h); L.position.push(A.x, A.y, A.z); L.normal.push(...q.n.toArray()); for (const [k, m] of [['uv', 1], ['color', 0.84], ['skinIndex', 1], ['skinWeight', 1]]) { const s = g.attributes[k].itemSize; for (let j = 0; j < s; j++) L[k].push(L[k][q.i * s + j] * m + (k === 'uv' && j ? o * 4 : 0)) } }
    }
    for (const [a, b] of rim) { const x = point(a).o, y = point(b).o; if (x !== y) for (let j = 0; j < FOLD.length - 1; j++) ix.push(x + j, x + j + 1, y + j + 1, x + j, y + j + 1, y + j) }
    const was = L.normal.slice(0, start * 3); this.#write(g, L, ix); g.computeVertexNormals(); g.attributes.normal.array.set(was)
  }
  /** Where the weave starts again two points lie in one place: they have to agree which way they face. */
  #seams(g, inn) {
    const p = g.attributes.position, n = g.attributes.normal, at = new Map()
    for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map((q) => Math.round(q * 1e5)).join() + (inn?.[i] ?? 0); (at.get(k) ?? at.set(k, []).get(k)).push(i) }
    for (const l of at.values()) if (l.length > 1) { A.set(0, 0, 0); for (const i of l) A.add(B.fromBufferAttribute(n, i)); A.normalize(); for (const i of l) n.setXYZ(i, A.x, A.y, A.z) }
  }
  /** A bath towel, wrapped once round you and tucked in at the side: from the collar to below the knee, wide enough for your legs to move in it. */
  wrap(mat, colour) {
    const N = 84, R = 64, TOP = 0.57, LOW = -0.5, pos = [], uv = [], si = [], sw = [], ix = [], round = PI * 2 * 1.12, SHAPE = [[-0.5, 0.262, 0.165, -0.13], [-0.3, 0.245, 0.15, -0.115], [-0.1, 0.24, 0.158, -0.108], [0.05, 0.186, 0.15, -0.105], [0.2, 0.158, 0.174, -0.075], [0.32, 0.148, 0.182, -0.058], [0.47, 0.158, 0.162, -0.075], [0.57, 0.118, 0.112, -0.05]] // height, half as wide, front, back
    const shape = (y) => { let i = 1; while (i < SHAPE.length - 1 && SHAPE[i][0] < y) i++; const a = SHAPE[i - 1], b = SHAPE[i], k = smooth(a[0], b[0], y); return [1, 2, 3].map((j) => a[j] + (b[j] - a[j]) * k) }
    for (let r = 0; r <= R + 4; r++) for (let c = 0; c <= N; c++) { // the last rows turn in at the top, so there is some thickness to it
      const inside = Math.max(0, r - R), y = r <= R ? LOW + (TOP - LOW) * (r / R) : TOP - inside * 0.012 + 0.004, a = 1.05 + (c / N) * round, [hw, zf, zb] = shape(y), low = clamp((0.1 - y) / 0.45)
      const lie = 0.006 * (c / N) + Math.sin(a * 9 + y * 3) * 0.006 * low + fbm(Math.cos(a) * 3, y * 7, Math.sin(a) * 3, 2) * 0.007 - (inside ? 0.006 : 0) - Math.cos((y - TOP + 0.045) * 90) * 0.0012 * (y > TOP - 0.09 ? 1 : 0), box = 1 - 0.38 * smooth(0.16, -0.06, y), [x, z] = [Math.cos(a), Math.sin(a)].map((q) => Math.sign(q) * Math.abs(q) ** box) // round the chest it is round, round two legs it is not
      pos.push(x * (hw + lie), y + (r === R ? 0.003 : 0), (zf + zb) / 2 + z * ((zf - zb) / 2 + lie)); uv.push((a * 0.17) * 4, y * 4)
      const k = smooth(0.06, -0.12, y) * 0.92 + smooth(-0.2, -0.34, y) * 0.08, fall = smooth(-0.34, -0.5, y) * 0.5, s = smooth(-0.13, 0.13, pos.at(-3)), up = smooth(0.1, 0.42, y); if (y < -0.34) { si.push(8, 17, 9, 18); sw.push((1 - s) * (1 - fall), s * (1 - fall), (1 - s) * fall, s * fall) } else if (y < 0.08) { si.push(0, 8, 17, 0); sw.push(1 - k, k * (1 - s), k * s, 0) } else { si.push(0, 1, 2, 0); const m = 1 - Math.abs(1 - up * 2); sw.push(Math.max(0, 1 - up * 2), m, Math.max(0, up * 2 - 1), 0) }
    }
    for (let r = 0; r < R + 4; r++) for (let c = 0; c < N; c++) { const i = r * (N + 1) + c, j = i + N + 1; ix.push(i, j, i + 1, i + 1, j, j + 1) }
    const g = new THREE.BufferGeometry(), n = pos.length / 3, q = new THREE.Color(colour).multiplyScalar(0.62); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n * 3 }, (_, i) => [q.r, q.g, q.b][i % 3]), 3)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4)); g.setIndex(ix); g.computeVertexNormals()
    return hang(new THREE.SkinnedMesh(g, mat), this.bones)
  }
  /** A piece of the model as it is. left: a right one in a mirror. */
  cut(part, left = false) {
    const q = you.parts[part], g = new THREE.BufferGeometry(), pos = q.pos.slice(), nor = q.nor.slice(), si = Uint16Array.from(q.si), ix = Uint16Array.from(q.ix)
    if (left) { for (let i = 0; i < pos.length; i += 3) { pos[i] *= -1; nor[i] *= -1 } for (let i = 0; i < si.length; i++) if (si[i] > 2) si[i] += si[i] < 12 ? 9 : -9; for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]] }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); if (q.uv) g.setAttribute('uv', new THREE.BufferAttribute(q.uv, 2)); g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(q.sw.slice(), 4)); g.setIndex(new THREE.BufferAttribute(ix, 1))
    return paint(g, q)
  }
}
/** The skin's own colours, and what the shader needs to draw the creases of a hand. */
function paint(g, q) {
  const n = q.pos.length / 3, along = new Float32Array(n * 2).fill(-3), col = new Float32Array(n * 3).fill(1); if (!q.more) return g
  const w = q.more.length / n; for (let i = 0; i < n; i++) { const e = q.more.subarray(i * w, i * w + w); if (w === 5) { along[i * 2] = e[0]; along[i * 2 + 1] = e[1] } col.set(e.subarray(w - 3), i * 3) }
  g.setAttribute('along', new THREE.BufferAttribute(along, 2)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g
}
/** A right hand with its arm: { g all of it, cuffed only as far as a sleeve hides, bones, joints, rest }. */
export function handOf() {
  const h = you.hand, g = Figure.prototype.cut('arm'), cuffed = new THREE.BufferGeometry(), a = V(0, 0, -1); for (const [k, v] of Object.entries(g.attributes)) cuffed.setAttribute(k, v); cuffed.setIndex(g.index); cuffed.setDrawRange(0, h.near)
  // sleeves turned up: the arm as far as a little way under the fold at the elbow. More of it would come through the cloth
  const rolled = new THREE.BufferGeometry(), z = g.attributes.position, ix = []; for (const [k, v] of Object.entries(g.attributes)) rolled.setAttribute(k, v); for (let i = 0; i < g.index.count; i += 3) { const t = [0, 1, 2].map((j) => g.index.getX(i + j)); if (Math.min(...t.map((j) => z.getZ(j))) < h.lo * 0.9 + 0.025) ix.push(...t) } rolled.setIndex(ix)
  const low = rest(V(0, 0, h.lo), a, h.pl); return { g, cuffed, rolled, bones: h.bones, joints: h.joints, roll: h.roll, rest: [low, low, low, rest(V(0, 0, h.lo + h.hi), a, h.pu)], lo: h.lo, hi: h.hi }
}
