// Makes your body (src/assets/models/you.bin) out of the MakeHuman base mesh, which is CC0: hands and arms, lower legs and feet as
// skin, and one smooth suit from the collar to the ankles that every piece of clothing is cut from. Nothing else of it is kept.
//   npm run body
// The originals are not in the repository. Put them in assets-src/makehuman/ from github.com/makehumancommunity/makehuman:
//   makehuman/data/3dobjs/base.obj, makehuman/data/rigs/default.mhskel, makehuman/data/rigs/default_weights.mhw
import fs from 'node:fs'
import { Matrix4, Quaternion, Vector3 } from 'three'

const SRC = 'assets-src/makehuman/', OUT = 'src/assets/models/you.bin', V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), smooth = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k) }
const P = [], groups = {}; { let g; for (const l of fs.readFileSync(SRC + 'base.obj', 'utf8').split('\n')) { if (l.startsWith('v ')) P.push(V(...l.slice(2).trim().split(/\s+/).map((q) => q * 0.1))); else if (l.startsWith('g ')) g = groups[l.slice(2).trim()] ??= []; else if (l.startsWith('f ')) g.push(l.slice(2).trim().split(/\s+/).map((q) => parseInt(q) - 1)) } }
const rig = JSON.parse(fs.readFileSync(SRC + 'default.mhskel')), joint = (n) => { const q = rig.joints[n]; return q.reduce((t, i) => t.add(P[i]), V()).divideScalar(q.length) }, head = (b) => joint(rig.bones[b].head), tail = (b) => joint(rig.bones[b].tail)
const W = P.map(() => ({})); for (const [b, l] of Object.entries(JSON.parse(fs.readFileSync(SRC + 'default_weights.mhw')).weights)) for (const [i, w] of l) if (w > 0) W[i][b] = w
{ // the suit has no weights of its own: it takes them from the skin nearest to it
  const skin = [...new Set(groups.body.flat())]
  for (const i of new Set(groups['helper-tights'].flat())) { const l = []; for (const j of skin) { const d = P[i].distanceToSquared(P[j]); if (l.length < 6 || d < l[5][0]) { l.push([d, j]); l.sort((a, b) => a[0] - b[0]); l.length = Math.min(6, l.length) } } let t = 0; const w = {}; for (const [d, j] of l) { const k = 1 / (d + 1e-6); t += k; for (const b in W[j]) w[b] = (w[b] ?? 0) + W[j][b] * k } for (const b in w) w[b] /= t; W[i] = w }
}

/* ---- a mesh: points { p, w: { bone: weight } } and faces ---- */
const cut = (group, keep) => { const at = new Map(), pts = [], faces = []; for (const f of groups[group]) if (keep(f)) faces.push(f.map((i) => { if (!at.has(i)) { at.set(i, pts.length); pts.push({ p: P[i].clone(), w: W[i] }) } return at.get(i) })); return { pts, faces } }
const mix = (l) => { const w = {}, p = V(); for (const [q, k] of l) { p.addScaledVector(q.p, k); for (const b in q.w) w[b] = (w[b] ?? 0) + q.w[b] * k } return { p, w } }
const edges = ({ faces }) => { const E = new Map(); faces.forEach((f, n) => f.forEach((a, i) => { const b = f[(i + 1) % f.length], k = a < b ? a * 1e6 + b : b * 1e6 + a; if (!E.has(k)) E.set(k, { a, b, f: [] }); E.get(k).f.push(n) })); return E }
/** Catmull and Clark: every face in four, and all of it rounder. */
function round(m) {
  const E = edges(m), mid = m.faces.map((f) => mix(f.map((i) => [m.pts[i], 1 / f.length]))), pts = [], at = m.pts.map(() => ({ f: [], e: [], rim: [] }))
  m.faces.forEach((f, n) => f.forEach((i) => at[i].f.push(n))); for (const e of E.values()) for (const [i, o] of [[e.a, e.b], [e.b, e.a]]) { at[i].e.push(o); if (e.f.length === 1) at[i].rim.push(o) }
  m.pts.forEach((q, i) => { const { f, e, rim } = at[i], n = f.length; pts.push(rim.length ? mix([[q, 0.75], ...rim.slice(0, 2).map((o) => [m.pts[o], 0.125])]) : mix([[q, (n - 2) / n], ...e.map((o) => [m.pts[o], 1 / n / n]), ...f.map((k) => [mid[k], 1 / n / n])])) })
  const F = pts.length; pts.push(...mid); for (const e of E.values()) { e.i = pts.length; pts.push(e.f.length === 1 ? mix([[m.pts[e.a], 0.5], [m.pts[e.b], 0.5]]) : mix([[m.pts[e.a], 0.25], [m.pts[e.b], 0.25], ...e.f.map((k) => [mid[k], 0.5 / e.f.length])])) }
  const faces = [], eg = (a, b) => E.get(a < b ? a * 1e6 + b : b * 1e6 + a).i; m.faces.forEach((f, n) => f.forEach((a, i) => faces.push([a, eg(a, f[(i + 1) % f.length]), F + n, eg(f[(i + f.length - 1) % f.length], a)])))
  return { pts, faces }
}
/** Cloth lies over hollows: every point goes some of the way to the middle of its neighbours. */
const relax = (m, n, k) => { const E = [...edges(m).values()], rim = new Set(E.filter((e) => e.f.length === 1).flatMap((e) => [e.a, e.b])); for (let t = 0; t < n; t++) { const s = m.pts.map(() => [V(), 0]); for (const e of E) { s[e.a][0].add(m.pts[e.b].p); s[e.a][1]++; s[e.b][0].add(m.pts[e.a].p); s[e.b][1]++ } m.pts.forEach((q, i) => { if (!rim.has(i)) q.p.lerp(s[i][0].divideScalar(s[i][1]), k(q)) })
  if (t % 2) { const w = m.pts.map((q) => ({ ...q.w })), c = m.pts.map(() => 1), add = (a, b) => { for (const k in w[b]) m.pts[a].w[k] = (m.pts[a].w[k] ?? 0) + w[b][k]; c[a]++ }; m.pts.forEach((q, i) => (q.w = { ...w[i] })); for (const e of E) { add(e.a, e.b); add(e.b, e.a) } m.pts.forEach((q, i) => { for (const k in q.w) q.w[k] /= c[i] }) } } }
const normals = (m) => { for (const q of m.pts) q.n = V(); for (const f of m.faces) { const [a, b, c, d = c] = f.map((i) => m.pts[i].p), n = c.clone().sub(a).cross(d.clone().sub(b)); if (f.length === 3) n.copy(b).sub(a).cross(c.clone().sub(a)); for (const i of f) m.pts[i].n.add(n) } for (const q of m.pts) q.n.normalize() }
/** An edge with some thickness: the open ends that `on` picks are laid flat, and the cloth turns in there. */
function hem(m, on, flat, into) {
  normals(m); const open = [...edges(m).values()].filter((e) => e.f.length === 1 && on(m.pts[e.a]) && on(m.pts[e.b])), twin = new Map(), add = (i) => { if (!twin.has(i)) { const q = m.pts[i]; flat(q.p); const l = m.pts.length; m.pts.push({ ...q, p: q.p.clone(), in: 1 }, { ...q, p: q.p.clone().add(into(q.p)), in: 1 }); twin.set(i, l) } return twin.get(i) }
  for (const e of open) { const f = m.faces[e.f[0]], i = f.indexOf(e.a), [a, b] = f[(i + 1) % f.length] === e.b ? [e.a, e.b] : [e.b, e.a], A = add(a), B = add(b); m.faces.push([b, a, A, B], [B, A, A + 1, B + 1]) }
}
/** Writes points out as numbers. uv(q) → across, down (metres), going round `turn` metres before it starts again. */
function pack(m, bones, uv, more) {
  const pos = [], nor = [], tex = [], si = [], sw = [], inn = [], ext = [], ix = [], seen = new Map(), T = m.pts.map((q) => uv?.(q) ?? [0, 0, 0])
  for (const f of m.faces) {
    const u0 = T[f[0]][0], q = f.map((i) => { const [u, v, turn] = T[i], n = turn ? Math.round((u0 - u) / turn) : 0, k = `${i}_${n}`; if (!seen.has(k)) { seen.set(k, pos.length / 3); const o = m.pts[i]; pos.push(...o.p.toArray()); nor.push(...o.n.toArray()); tex.push((u + n * turn) * 4, v * 4); inn.push(o.in ?? 0); if (more) ext.push(...more(o)); const w = {}; for (const b in o.w) { const t = bones(b, o.p); if (t !== undefined) w[t] = (w[t] ?? 0) + o.w[b] } const l = Object.entries(w).sort((a, b) => b[1] - a[1]).slice(0, 4), s = l.reduce((t, a) => t + a[1], 0) || 1; for (let j = 0; j < 4; j++) { si.push(+(l[j]?.[0] ?? 0)); sw.push((l[j]?.[1] ?? 0) / s) } } return seen.get(k) })
    for (let i = 2; i < q.length; i++) ix.push(q[0], q[i - 1], q[i])
  }
  return { pos, nor, uv: uv && tex, in: inn.some(Boolean) && inn, more: more && ext, si, sw, ix }
}

/* ---- which of our bones each of theirs is ---- */
const CORE = ['pelvis', 'waist', 'chest'], SIDE = ['clav', 'upper', 'lower', 'twist', 'end', 'thigh', 'shin', 'foot', 'toe'], names = [...CORE, ...SIDE.map((q) => q + '.R'), ...SIDE.map((q) => q + '.L')]
const own = (b) => { const s = b.slice(-1), q = b.replace(/\.[LR]$/, ''), a = { root: 0, pelvis: 0, spine05: 0, spine04: 1, spine03: 1 }[q]; if (a !== undefined) return a; const k = { clavicle: 0, shoulder01: 0, upperarm01: 1, upperarm02: 1, lowerarm01: 2, lowerarm02: 3, wrist: 4, upperleg01: 5, upperleg02: 5, lowerleg01: 6, lowerleg02: 6, foot: 7 }[q] ?? (/^(finger|metacarpal)/.test(q) ? 4 : /^toe/.test(q) ? 8 : null); return k === null ? 2 : 3 + k + (s === 'L' ? 9 : 0) }
const share = (q, r) => { let t = 0; for (const b in q.w) if (r.test(b)) t += q.w[b]; return t }, all = (f, r, k = 0.5) => f.every((i) => share({ w: W[i] }, r) > k)
const ARM = /^(upperarm|lowerarm|wrist|metacarpal|finger)/, LEG = /^(upperleg|lowerleg|foot|toe)/
const S = { shoulder: head('upperarm01.R'), elbow: head('lowerarm01.R'), wrist: head('wrist.R'), hip: head('upperleg01.R'), knee: head('lowerleg01.R'), ankle: head('foot.R'), ball: tail('foot.R'), clav: head('clavicle.R'), pelvis: V(0, head('upperleg01.R').y, head('upperleg01.R').z), waist: head('spine03'), collar: head('neck01'), eye: P.slice(14670, 14742).reduce((t, p) => t.add(p), V()).divideScalar(72).setX(0) }
const along = (p, a, b) => { const d = b.clone().sub(a), L = d.length(); return p.clone().sub(a).dot(d.divideScalar(L)) / L }, parts = {}

/* ---- the suit ---- */
{
  const LO = -0.735, WAIST = 0.115, HEM = 0.012, NECK = 0.585, armS = (p, L) => { const m = L ? V(-p.x, p.y, p.z) : p; return along(m, S.elbow, S.wrist) }, isArm = (q) => share(q, ARM) > 0.5, left = (p) => p.x > 0
  const mean = (f, k) => f.reduce((t, i) => t + P[i][k], 0) / f.length, sleeve = (f) => !f.some((i) => isArm({ w: W[i] }) && armS(P[i], left(P[i])) > 0.93)
  const uvTorso = (q) => { const a = Math.atan2(q.p.z - 0.01, q.p.x), R = 0.15; return [a * R, 0.6 - q.p.y, Math.PI * 2 * R] }
  const uvLimb = (A, B, R) => (q) => { const L = left(q.p), p = L ? V(-q.p.x, q.p.y, q.p.z) : q.p, d = B.clone().sub(A).normalize(), o = p.clone().sub(A), s = o.dot(d); o.addScaledVector(d, -s); const x = V(0, 0, 1).cross(d).normalize(), y = d.clone().cross(x); return [Math.atan2(o.dot(y), o.dot(x)) * R, s, Math.PI * 2 * R] }
  // a sleeve is laid out round the arm as it bends: round one straight line from shoulder to wrist the weave folded back on itself. Its width is a whole number of repeats, so it meets at the seam
  const AR = 0.0382, up1 = uvLimb(S.shoulder, S.elbow, 1), up2 = uvLimb(S.elbow, S.wrist, 1), bis = S.wrist.clone().sub(S.elbow).normalize().add(S.elbow.clone().sub(S.shoulder).normalize()).normalize(), uvArm = (q) => { const p = left(q.p) ? V(-q.p.x, q.p.y, q.p.z) : q.p, k = smooth(-0.07, 0.07, p.clone().sub(S.elbow).dot(bis)), [a, s] = up1(q), [b, t] = up2(q); return [Math.atan2(Math.sin(a) * (1 - k) + Math.sin(b) * k, Math.cos(a) * (1 - k) + Math.cos(b) * k) * AR, s * (1 - k) + (t + S.shoulder.distanceTo(S.elbow)) * k, Math.PI * 2 * AR] }, uvLeg = uvLimb(S.hip, S.ankle, 0.07)
  const build = (keep) => { const m = cut('helper-tights', keep); relax(m, 8, (q) => 0.5 * (1 - 0.7 * clamp(share(q, ARM) + share(q, /^(lowerleg|foot|toe)/)))); return round(m) }
  { // from the collar to below the hip, and both sleeves
    const m = build((f) => mean(f, 'y') < NECK && (all(f, ARM, 0.3) || mean(f, 'y') > HEM) && sleeve(f)), end = (q) => isArm(q) && armS(q.p, left(q.p)) > 0.6 // the whole edge: with less, part of it stayed a hand's breadth short of the wrist
    for (const L of [false, true]) { const w = L ? V(-S.wrist.x, S.wrist.y, S.wrist.z) : S.wrist, d = w.clone().sub(L ? V(-S.elbow.x, S.elbow.y, S.elbow.z) : S.elbow).normalize(); hem(m, (q) => end(q) && left(q.p) === L, (p) => p.addScaledVector(d, -p.clone().sub(w).dot(d) - 0.012), () => d.clone().multiplyScalar(-0.03)) }
    hem(m, (q) => !isArm(q) && q.p.y < 0.2, (p) => p.setY(HEM), () => V(0, 0.03, 0)); hem(m, (q) => !isArm(q) && q.p.y > 0.4, () => {}, () => V(0, -0.02, 0)); normals2(m)
    // arms and body are laid out apart, so the weave runs along each
    const a = { pts: m.pts, faces: m.faces.filter((f) => f.every((i) => share(m.pts[i], ARM) > 0.5)) }, set = new Set(a.faces), b = { pts: m.pts, faces: m.faces.filter((f) => !set.has(f)) }
    const A = pack(a, own, uvArm), B = pack(b, own, uvTorso), n = A.pos.length / 3; A.in ||= Array(n).fill(0); B.in ||= Array(B.pos.length / 3).fill(0); parts.top = Object.fromEntries(['pos', 'nor', 'uv', 'in', 'si', 'sw'].map((k) => [k, [...A[k], ...B[k]]])); parts.top.ix = [...A.ix, ...B.ix.map((i) => i + n)]
  }
  { const m = build((f) => mean(f, 'y') < WAIST && mean(f, 'y') > LO && !all(f, ARM, 0.3)); for (const L of [false, true]) hem(m, (q) => q.p.y < -0.6 && left(q.p) === L, (p) => p.setY(LO), () => V(0, 0.03, 0)); normals2(m); parts.trousers = pack(m, own, uvLeg) }
  { const m = build((f) => mean(f, 'y') < -0.66 && f.every((i) => P[i].x < 0)); normals2(m); parts.sock = pack(m, own, uvLeg) }
}
function normals2(m) { const keep = m.pts.map((q) => (q.in ? q.n : null)); normals(m); m.pts.forEach((q, i) => { if (keep[i]) q.n = keep[i] }) }
/* ---- a right leg, from the top of the thigh to the toes (cut lower, you look down into the open end when a knee comes forward) ---- */
{ const m = round(cut('body', (f) => all(f, LEG) && f.every((i) => P[i].x < 0 && P[i].y < -0.06))); normals(m); const red = (q) => { const k = clamp(share(q, /^toe/) * 0.6 + Math.exp(-(((q.p.y - S.knee.y) / 0.045) ** 2)) * 0.5 * clamp(q.n.z)); return [1, 1 - 0.06 * k, 1 - 0.07 * k] }; parts.leg = pack(m, own, null, red) }

/* ---- a right arm, laid out as grip.js wants it: wrist at the origin, palm down, fingers straight towards -z, thumb on the left, arm along +z ---- */
let hand
{
  const m = round(cut('body', (f) => all(f, ARM) && f.every((i) => P[i].x < 0))), H = (b) => head(b + '.R'), w = S.wrist, z = w.clone().sub(H('finger3-1')).normalize(), x = H('finger5-1').sub(H('finger2-1')); x.addScaledVector(z, -x.dot(z)).normalize(); const y = z.clone().cross(x), len = tail('finger3-3.R').sub(w).length(), k = 0.182 / len
  const M = new Matrix4().makeBasis(x, y, z).setPosition(w).invert().premultiply(new Matrix4().makeScale(k, k, k)), to = (p) => p.clone().applyMatrix4(M)
  // every bone: where it is now, how it has to turn, and where it goes
  const bones = [{ p: V(), up: -1 }], joints = [], T = [{ q: new Quaternion(), a: V(), b: V() }], id = {}
  for (const [f, n] of [2, 3, 4, 5, 1].entries()) {
    const p = [1, 2, 3].map((j) => to(H(`finger${n}-${j}`))), tip = to(tail(`finger${n}-3.R`)), thumb = n === 1, d = tip.clone().sub(p[0]); if (!thumb) d.y = 0; d.normalize(); const up = thumb ? V(-0.5, 0.85, 0.12) : V(0, 1, 0), ax = d.clone().cross(up).normalize(), at = [p[0].clone()], b0 = bones.length, seg = [p[1], p[2], tip].map((q, j) => q.clone().sub(p[j]))
    seg.forEach((s, j) => { const l = s.length(); T.push({ q: new Quaternion().setFromUnitVectors(s.normalize(), d), a: p[j], b: at[j] }); at.push(at[j].clone().addScaledVector(d, l)); id[`finger${n}-${j + 1}.R`] = b0 + j; bones.push({ p: at[j].clone(), up: j ? b0 + j - 1 : 0, x: ax.clone() }) })
    joints.push({ p: at.slice(0, 3), tip: at[3].clone(), x: ax, R: 0, d, b0 })
  }
  const E = to(S.elbow), Sh = to(S.shoulder), q1 = new Quaternion().setFromUnitVectors(E.clone().normalize(), V(0, 0, 1)), lo = E.length(), q2 = new Quaternion().setFromUnitVectors(Sh.clone().sub(E).normalize(), V(0, 0, 1)), hi = Sh.distanceTo(E)
  const pole = E.clone().sub(Sh.clone().multiplyScalar(0.5)), pl = pole.clone().applyQuaternion(q1).setZ(0).normalize(), pu = pole.clone().applyQuaternion(q2).setZ(0).normalize()
  T.push({ q: q1, a: V(), b: V() }, { q: q1, a: V(), b: V() }, { q: q1, a: E, b: V(0, 0, lo) }, { q: q2, a: E, b: V(0, 0, lo) }) // 16 the end of the forearm, 17 its middle, 18 its top, 19 the upper arm
  const own = (b) => id[b] ?? { 'lowerarm02.R': 17, 'lowerarm01.R': 18, 'upperarm02.R': 19, 'upperarm01.R': 19 }[b] ?? (/^(clav|should)/.test(b) ? 19 : /^(wrist|metacarpal|finger)/.test(b) ? 0 : undefined)
  for (const q of m.pts) { q.p = to(q.p); const o = V(); let t = 0; const w = {}; for (const b in q.w) { const i = own(b); if (i === undefined) continue; w[i] = (w[i] ?? 0) + q.w[b] } for (const i in w) { o.addScaledVector(q.p.clone().sub(T[i].a).applyQuaternion(T[i].q).add(T[i].b), w[i]); t += w[i] } if (t) q.p = o.divideScalar(t); q.w = w }
  normals(m)
  // the flat of the palm is a set way under the wrist, and each finger is as thick as it is
  const palm = m.pts.filter((q) => Math.abs(q.p.x) < 0.015 && Math.abs(q.p.z + 0.055) < 0.012 && q.n.y < -0.5).map((q) => q.p.y), drop = -0.0178 - palm.reduce((a, b) => a + b, 0) / palm.length
  for (const q of m.pts) q.p.y += drop * smooth(0.1, 0.02, q.p.z); for (const b of bones.slice(1)) b.p.y += drop; for (const J of joints) { J.tip.y += drop; J.p = J.p.map((p) => p.clone().setY(p.y + drop)) }
  for (const J of joints) { const r = m.pts.filter((q) => (q.w[J.b0 + 1] ?? 0) > 0.9).map((q) => { const o = q.p.clone().sub(J.p[1]); return o.addScaledVector(J.d, -o.dot(J.d)).length() }); J.R = r.reduce((a, b) => a + b, 0) / r.length; J.len = J.tip.distanceTo(J.p[0]) }
  const more = (q) => { // for the shader: how far along a finger, top or underside; and the colour
    let part = -1, J = null, best = 0; for (const j of joints) { const s = [0, 1, 2].reduce((t, i) => t + (q.w[j.b0 + i] ?? 0), 0); if (s > best) { best = s; J = j } } if (best > 0.5) part = clamp(q.p.clone().sub(J.p[0]).dot(J.d) / J.len)
    const up = J && best > 0.5 ? J.d.clone().cross(J.x).negate() : V(0, 1, 0), sa = q.n.dot(up), nail = part > 0.83 && part < 0.985 && sa > 0.62, knuckle = J ? Math.exp(-((q.p.distanceTo(J.p[0]) / 0.013) ** 2)) * clamp(sa) : 0, under = clamp(-sa * 1.4), red = knuckle * 0.05 + (part > 0.8 ? 0.05 : 0) + under * 0.02
    return [nail ? -3 : part, sa, ...(nail ? [1.1, 1.0, 0.98] : [1 + under * 0.05, 1 - red, 1 - red * 1.2])]
  }
  parts.arm = pack(m, (b) => +b, null, more); hand = { bones: bones.map((b) => ({ p: b.p.toArray(), up: b.up, x: b.x?.toArray() })), joints: joints.map((J) => ({ p: J.p.map((q) => q.toArray()), tip: J.tip.clone().addScaledVector(J.d, -0.005).toArray(), x: J.x.toArray(), R: J.R })), lo, hi, pl: pl.toArray(), pu: pu.toArray() }
  // skin up to here lies under a sleeve: those triangles come last, so they can be left out
  const A = parts.arm, near = [], far = []; for (let i = 0; i < A.ix.length; i += 3) { const t = A.ix.slice(i, i + 3); (t.every((j) => A.pos[j * 3 + 2] > 0.055) ? far : near).push(...t) } A.ix = [...near, ...far]; hand.near = near.length
  console.log('hand', len.toFixed(3), 'scale', k.toFixed(3), 'palm moved', drop.toFixed(4), 'finger radius', joints.map((j) => j.R.toFixed(4)).join(' '), 'elbow', lo.toFixed(3), hi.toFixed(3), 'pole', hand.pl.map((q) => q.toFixed(2)).join())
}

/* ---- one file: how long the heading is, the heading, then the numbers ---- */
const chunks = []; let at = 0; const put = (a) => { const b = Buffer.from(a.buffer), o = at; chunks.push(b); at += b.length; const pad = (4 - (at % 4)) % 4; if (pad) { chunks.push(Buffer.alloc(pad)); at += pad } return [o, a.length] }
const info = { names, joints: Object.fromEntries(Object.entries(S).map(([k, p]) => [k, p.toArray()])), hand, parts: {} }
for (const [k, m] of Object.entries(parts)) {
  const o = (info.parts[k] = {}); o.pos = put(Int16Array.from(m.pos, (v) => Math.round(v * 32767))); o.nor = put(Int8Array.from(m.nor, (v) => Math.round(v * 127))); if (m.uv) o.uv = put(Int16Array.from(m.uv, (v) => Math.round(v * 4096))); if (m.in) o.in = put(Uint8Array.from(m.in)); if (m.more) o.more = put(Int16Array.from(m.more, (v) => Math.round(v * 8192))); o.si = put(Uint8Array.from(m.si)); o.sw = put(Uint8Array.from(m.sw, (v) => Math.round(v * 255))); o.ix = put(Uint16Array.from(m.ix)); if (m.pos.length / 3 > 65535) throw new Error(k)
  console.log(k, m.pos.length / 3, 'points', m.ix.length / 3, 'triangles')
}
let h = JSON.stringify(info, (k, v) => (typeof v === 'number' ? +v.toFixed(5) : v)); while ((Buffer.byteLength(h) + 4) % 4) h += ' '; const L = Buffer.alloc(4); L.writeUInt32LE(Buffer.byteLength(h)); fs.writeFileSync(OUT, Buffer.concat([L, Buffer.from(h), ...chunks])); console.log(OUT, (fs.statSync(OUT).size / 1024).toFixed(0), 'KB'); console.log(info.joints)
