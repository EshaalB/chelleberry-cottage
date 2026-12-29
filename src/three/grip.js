// How a hand closes on a thing. The thing's surface is turned into points in the hand's own space; the palm is laid against it,
// then every finger bends a little at a time and each joint stops when the flesh in front of it touches. Worked out once a grip.
import * as THREE from 'three'
import { rng } from './geo'

const FULL = [1.55, 1.75, 1.1], THUMB = [0.75, 1.0, 1.1], STEPS = 30, REACH = 0.19, PALM = -0.0178
const m = new THREE.Matrix4(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), u = new THREE.Vector3(), v = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Quaternion(), P = [0, 1, 2, 3].map(() => new THREE.Vector3())

/** The surface near the hand, as points about 3 mm apart. H: where the hand is. A left hand is a right one in a mirror. */
function surface(g, H, left) {
  const out = [], inv = H.clone().invert(), r = rng(3)
  g.traverseVisible((o) => {
    if (!o.isMesh || o.isInstancedMesh || !o.geometry?.attributes.position) return
    const p = o.geometry.attributes.position, ix = o.geometry.index, n = ix ? ix.count : p.count; m.multiplyMatrices(inv, o.matrixWorld)
    for (let i = 0; i < n && out.length < 75000; i += 3) {
      a.fromBufferAttribute(p, ix ? ix.getX(i) : i).applyMatrix4(m); b.fromBufferAttribute(p, ix ? ix.getX(i + 1) : i + 1).applyMatrix4(m); c.fromBufferAttribute(p, ix ? ix.getX(i + 2) : i + 2).applyMatrix4(m)
      const size = Math.max(a.distanceTo(b), a.distanceTo(c)); if (Math.hypot(a.x, a.y, a.z + 0.09) - size > REACH) continue
      const k = Math.min(400, Math.ceil(u.subVectors(b, a).cross(v.subVectors(c, a)).length() / 2 / 1.4e-5))
      for (let j = 0; j < k; j++) { let s = r(), t = r(); if (s + t > 1) { s = 1 - s; t = 1 - t } const x = a.x + (b.x - a.x) * s + (c.x - a.x) * t, y = a.y + (b.y - a.y) * s + (c.y - a.y) * t, z = a.z + (b.z - a.z) * s + (c.z - a.z) * t; if (Math.hypot(x, y, z + 0.09) < REACH) out.push(left ? -x : x, y, z) }
    }
  })
  return out
}
/** The same for something alive, every frame: it is a few balls [x, y, z, r], so nothing has to be measured. The palm comes to rest on them and the fingers follow the curve. */
const scaled = new WeakMap()
export function lay(balls, H, left, joints, { cap = 0.6, size, room = 0.002 } = {}) {
  m.copy(H).invert(); const S = balls.map(([x, y, z, r]) => { a.set(x, y, z).applyMatrix4(m); return [left ? -a.x : a.x, a.y, a.z, r + room] }).filter(([x, y, z, r]) => Math.hypot(x, y, z + 0.09) < REACH + r)
  if (size) {
    const key = `${size.x.toFixed(3)}_${size.y.toFixed(3)}_${size.z.toFixed(3)}`
    let c = scaled.get(joints); if (!c || c.key !== key) { c = { key, list: joints.map((J) => ({ ...J, p: J.p.map((p) => p.clone().multiply(size)), tip: J.tip.clone().multiply(size), R: J.R * size.x })) }; scaled.set(joints, c) }
    joints = c.list
  }
  let push = -Infinity; const under = (x, z, y0) => { for (const [bx, by, bz, r] of S) { const q = r * r - (x - bx) ** 2 - (z - bz) ** 2; if (q > 0) push = Math.max(push, by + Math.sqrt(q) - y0) } }
  for (const x of [-0.026, 0, 0.026]) for (const z of [-0.02, -0.05, -0.08]) under(x, z, PALM)
  if (push === -Infinity) push = 0; push = Math.min(0.07, Math.max(-0.07, push)); for (const s of S) s[1] -= push
  const touches = (A, B, R) => { const dx = B.x - A.x, dy = B.y - A.y, dz = B.z - A.z, L = dx * dx + dy * dy + dz * dz; for (const [x, y, z, r] of S) { const X = x - A.x, Y = y - A.y, Z = z - A.z, t = Math.min(1, Math.max(0, (X * dx + Y * dy + Z * dz) / L)); if ((X - dx * t) ** 2 + (Y - dy * t) ** 2 + (Z - dz * t) ** 2 < (R + r) ** 2) return true } return false }
  const angles = joints.flatMap((J, f) => {
    const most = f === 4 ? THUMB : FULL, from = f === 4 ? 0 : -0.42, A = [from, 0, 0]; let held = -1 // a finger may lift off a round head a good way before it has to bend into it
    for (let s = 0; s <= 10; s++) {
      const k = s / 10; if (held < 0 && k > cap) break; const was = [...A]; for (let j = held + 1; j < 3; j++) A[j] = (j ? 0 : from) + k * (most[j] - (j ? 0 : from))
      q.identity(); P[0].copy(J.p[0]); for (let j = 0; j < 3; j++) { q.multiply(e.setFromAxisAngle(J.x, -A[j])); P[j + 1].copy(j < 2 ? J.p[j + 1] : J.tip).sub(J.p[j]).applyQuaternion(q).add(P[j]) }
      for (let j = 2; j > held; j--) if (touches(P[j], P[j + 1], J.R * 0.96)) { for (let i = held + 1; i <= j; i++) A[i] = was[i]; held = j; break }
      if (held === 2) break
    }
    return A
  })
  return { push, angles }
}
/** joints: per digit { p: [three joints], tip, x: the axis they bend about, R }. cap: how far they close on nothing, 0 to 1. */
export function grasp(g, H, left, joints, { cap = 0.6, thumb = null, size } = {}) {
  if (size) joints = joints.map((J) => ({ ...J, p: J.p.map((p) => p.clone().multiply(size)), tip: J.tip.clone().multiply(size), R: J.R * size.x })) // the hand as it is drawn
  const S = surface(g, H, left), n = S.length; let top = -Infinity
  for (let i = 0; i < n; i += 3) if (Math.abs(S[i]) < 0.032 && S[i + 2] < -0.028 && S[i + 2] > -0.085 && S[i + 1] < 0.05) top = Math.max(top, S[i + 1])
  let push = top > -Infinity ? Math.min(0.045, Math.max(-0.05, top - PALM)) : 0; for (let i = 1; i < n; i += 3) S[i] -= push
  // how far the thing is from the bone between A and B; it need not look on once it is nearer than R
  const apart = (A, B, R) => { const dx = B.x - A.x, dy = B.y - A.y, dz = B.z - A.z, L = dx * dx + dy * dy + dz * dz, RR = R * R; let least = Infinity; for (let i = 0; i < n && least >= RR; i += 3) { const x = S[i] - A.x, y = S[i + 1] - A.y, z = S[i + 2] - A.z, t = Math.min(1, Math.max(0, (x * dx + y * dy + z * dz) / L)), X = x - dx * t, Y = y - dy * t, Z = z - dz * t; least = Math.min(least, X * X + Y * Y + Z * Z) } return Math.sqrt(least) }, touches = (A, B, R) => apart(A, B, R) < R
  // no finger may begin inside it: the whole hand backs off until all four lie clear
  const straight = joints.slice(0, 4).map((J) => { const at = [J.p[0].clone()], A = [-0.12, 0, 0], Q = new THREE.Quaternion(); for (let j = 0; j < 3; j++) { Q.multiply(e.setFromAxisAngle(J.x, -A[j])); at.push((j < 2 ? J.p[j + 1] : J.tip).clone().sub(J.p[j]).applyQuaternion(Q).add(at[j])) } return [at, J.R] })
  for (let i = 0; i < 12 && straight.some(([at, R]) => [1, 2].some((j) => touches(at[j], at[j + 1], R * 0.9))); i++) { push += 0.003; for (let k = 1; k < n; k += 3) S[k] -= 0.003 }
  const bent = (J, A) => { q.identity(); P[0].copy(J.p[0]); for (let j = 0; j < 3; j++) { q.multiply(e.setFromAxisAngle(J.x, -A[j])); P[j + 1].copy(j < 2 ? J.p[j + 1] : J.tip).sub(J.p[j]).applyQuaternion(q).add(P[j]) } }, on = (J, j) => touches(P[j], P[j + 1], J.R * (1.06 - j * 0.05))
  const off = (J, A) => { bent(J, A); return [0, 1, 2].reduce((t, j) => t + Math.min(0.03, Math.max(0, apart(P[j], P[j + 1], 0) - J.R)), 0) } // what is left between a finger and the thing
  /** From the knuckle outwards: each joint goes as far as it can before the next one starts. */
  const wrap = (J, most) => { const A = [-0.12, 0, 0]; for (let j = 0; j < 3; j++) for (let s = 1; s <= STEPS; s++) { const was = A[j]; A[j] = (j ? 0 : -0.12) + (s / STEPS) * (most[j] + (j ? 0 : 0.12)); bent(J, A); if ([2, 1, 0].some((i) => i >= j && on(J, i))) { A[j] = was; break } } return A }
  const curl = (J, most) => { // all three together, as a hand closes on nothing
    const A = [-0.12, 0, 0]; let held = -1
    for (let s = 0; s <= STEPS; s++) {
      const k = s / STEPS; if (held < 0 && k > cap) break
      for (let j = held + 1; j < 3; j++) A[j] = (j ? 0 : -0.12) + k * (most[j] + (j ? 0 : 0.12))
      bent(J, A); for (let j = 2; j > held; j--) if (on(J, j)) { held = j; break }
      if (held === 2) break
    }
    return A
  }
  const angles = joints.flatMap((J, f) => { if (f === 4 && thumb) return thumb; const most = f === 4 ? THUMB : FULL, A = curl(J, most); if (cap < 0.7) return A; const B = wrap(J, most); return off(J, B) < off(J, A) ? B : A }) // whichever lies closer round it
  return { push, angles, touching: n > 0 }
}
