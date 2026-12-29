// The skeleton under your clothes. A sleeve or a trouser leg is one piece of cloth from the shoulder to the wrist, or the hip to the
// ankle: every point of it follows the bones nearest to it, so it bends at the elbow and the knee without a seam or a gap.
// On top of that the cloth has a life of its own: it creases where the joint shuts, and it hangs, lags and settles on a spring.
import * as THREE from 'three'
import { V, fbm } from './geo'
import { kit } from './fittings'
import { wx } from './weather'

const PI = Math.PI, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), smooth = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k) }
/** How each cloth moves, all in one place. stiff: how hard it pulls back. damp: how soon it stops. sag: how far it hangs, in metres. wind: how much of the wind it takes. */
export const FEEL = {
  linen: { stiff: 130, damp: 11, sag: 0.007, wind: 0.016 },
  knit: { stiff: 80, damp: 11, sag: 0.011, wind: 0.006 },
  painted: { stiff: 170, damp: 19, sag: 0.004, wind: 0.004 },
}
export const feel = (mat) => FEEL[mat] ?? FEEL.linen

/** The same mesh, hung on bones. weigh(x, y, z) → up to four [bone, how much]. rest: where along -z each bone starts. */
export function skinned(mesh, names, rest, weigh) {
  const g = mesh.geometry, p = g.attributes.position, si = new Uint16Array(p.count * 4), sw = new Float32Array(p.count * 4)
  for (let i = 0; i < p.count; i++) { const w = weigh(p.getX(i), p.getY(i), p.getZ(i)).filter((q) => q[1] > 0.001).slice(0, 4), sum = w.reduce((t, q) => t + q[1], 0) || 1; w.forEach(([b, k], j) => { si[i * 4 + j] = b; sw[i * 4 + j] = k / sum }) }
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4))
  const bones = names.map((n, i) => { const b = new THREE.Bone(); b.name = n; b.position.z = -rest[i]; return b }), m = new THREE.SkinnedMesh(g, mesh.material)
  m.add(...bones); m.bind(new THREE.Skeleton(bones, rest.map((z) => new THREE.Matrix4().makeTranslation(0, 0, z))), new THREE.Matrix4()); m.frustumCulled = false; m.castShadow = false; m.userData.moves = true
  return m
}

const M4 = new THREE.Matrix4(), T = [V(), V(), V()]
const aim = (q, a, b, up) => q.setFromRotationMatrix(M4.lookAt(a, b, up))
export class Limb {
  /** a, b: how long above and below the joint. prof: [how far along, how wide], from the top down; it may start above the root, for a shoulder. */
  constructor(M, mat, c, { name, a, b, prof, flat = 1, fold = 0.045, seed = 1 }) {
    Object.assign(this, { a, b, feel: feel(mat) })
    const n = 26, end = prof.at(-1)[0], S = [], wide = (s) => { let i = 1; while (i < prof.length - 1 && s > prof[i][0]) i++; const [p, q] = [prof[i - 1], prof[i]]; return p[1] + (q[1] - p[1]) * clamp((s - p[0]) / (q[0] - p[0])) }
    for (let s = prof[0][0]; s < end - 0.004; s += s < 0.03 ? 0.011 : Math.abs(s - a) < 0.09 ? 0.0085 : 0.021) S.push(s); S.push(end)
    const p = [], uv = [], ix = []
    S.forEach((s, i) => { const soft = smooth(0, 0.08, s), R = wide(s); for (let j = 0; j <= n; j++) { const t = (j / n) * PI * 2, k = 1 + soft * (fbm(Math.cos(t) * 1.3 + seed, s * 16, Math.sin(t) * 1.3, 3) * fold * 2 + Math.sin(s * 74 + Math.sin(t + seed) * 1.6) * fold * 0.3); p.push(Math.cos(t) * R * k, Math.sin(t) * R * k * flat, -s); uv.push(t * 0.24, s * 4) } if (i) for (let j = 0; j < n; j++) { const q = (i - 1) * (n + 1) + j, r = q + n + 1; ix.push(q, q + 1, r, q + 1, r + 1, r) } })
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals()
    const N = g.attributes.normal; for (let i = 0; i < S.length; i++) { const q = i * (n + 1), r = q + n, v = T[0].set(N.getX(q) + N.getX(r), N.getY(q) + N.getY(r), N.getZ(q) + N.getZ(r)).normalize(); N.setXYZ(q, v.x, v.y, v.z); N.setXYZ(r, v.x, v.y, v.z) }
    let src // darker towards the top, where the body or the shirt is over it
    kit(M, (K) => K.add(g, mat, c)).traverse((m) => { if (m.isMesh) src = m })
    // what the cloth does as the joint shuts: it gathers in ridges on the inside and is drawn tight over the outside
    const G = src.geometry, P = G.attributes.position, C = G.attributes.color; for (let i = 0; i < C.count; i++) { const k = 0.86 + 0.14 * smooth(0.02, 0.26, -P.getZ(i)); C.setXYZ(i, C.getX(i) * k, C.getY(i) * k, C.getZ(i) * k) }
    const d = new Float32Array(P.count * 3)
    for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), e = -P.getZ(i) - a, r = Math.hypot(x, y) || 1, near = Math.exp(-((e / 0.062) ** 2)), inside = smooth(0.35, -0.7, y / r), k = near * (inside * (Math.sin(e * 170 + x * 26) * 0.0075 - 0.003) + (1 - inside) * 0.003); d[i * 3] = (x / r) * k; d[i * 3 + 1] = (y / r) * k }
    G.morphAttributes.position = [new THREE.Float32BufferAttribute(d, 3)]; G.morphTargetsRelative = true
    this.mesh = skinned(src, ['upper', 'joint', 'lower', 'twist-1', 'twist-2', 'end', 'hang'].map((q) => `${name}-${q}`), [0, a, a, a, a, a, a], (x, y, z) => {
      // the turn of the wrist is shared out over four bones: over two, the sleeve would wring itself shut in the middle
      const e = -z - a, low = smooth(0, 0.08, e), far = smooth(b * 0.12, b, e), h = low * 0.85 * Math.sin(PI * clamp(e / b)) * (0.5 - (0.5 * y) / (Math.hypot(x, y) || 1))
      const f = far * 3, i = Math.min(2, Math.floor(f)); return e < 0 ? [[0, 1 - smooth(-0.08, 0, e)], [1, smooth(-0.08, 0, e)]] : [[1, (1 - low) * (1 - h)], [2 + i, low * (1 - f + i) * (1 - h)], [3 + i, low * (f - i) * (1 - h)], [6, h]]
    })
    this.p = V(); this.v = V(); this.on = false
  }
  /** From the root, through the joint, to the end. pole: which way the joint points. up: which way the top of the wrist faces, if the end is turned. */
  pose(A, J, E, pole, dt, { up, wide = 1, out = false } = {}) {
    const [b0, b1, b2, t1, t2, b3, b4] = this.mesh.skeleton.bones, la = A.distanceTo(J) / this.a, lb = J.distanceTo(E) / this.b, F = this.feel
    aim(b0.quaternion, A, J, pole); aim(b2.quaternion, J, E, pole); aim(b3.quaternion, J, E, up ?? pole); b1.quaternion.slerpQuaternions(b0.quaternion, b2.quaternion, 0.5)
    const shut = T[0].subVectors(J, A).normalize().dot(T[1].subVectors(E, J).normalize()), half = Math.sqrt(clamp(0.5 + shut / 2))
    b0.position.copy(A); for (const b of [b1, b2, t1, t2, b3]) b.position.copy(J); t1.quaternion.slerpQuaternions(b2.quaternion, b3.quaternion, 1 / 3); t2.quaternion.slerpQuaternions(b2.quaternion, b3.quaternion, 2 / 3); b0.scale.set(wide, wide, la); b1.scale.set(wide, wide / Math.max(0.78, half), 1); b2.scale.set(wide, wide, lb); for (const b of [t1, t2, b3]) b.scale.copy(b2.scale); this.mesh.morphTargetInfluences[0] = clamp(1.15 - half * 1.15) * 3.2
    // the loose of it: a weight on a spring, halfway down
    const mid = T[0].copy(J).lerp(E, 0.55), want = T[1].copy(mid); want.y -= F.sag; if (out) { const w = wx.uWind.value; want.x += w.x * w.z * F.wind; want.z += w.y * w.z * F.wind }
    if (!this.on || this.p.distanceTo(mid) > 0.4) { this.p.copy(want); this.v.set(0, 0, 0); this.on = true }
    for (let t = Math.min(dt, 0.05); t > 0; t -= 0.012) { const h = Math.min(t, 0.012); this.v.addScaledVector(T[2].subVectors(want, this.p), F.stiff * h).multiplyScalar(Math.exp(-F.damp * h)); this.p.addScaledVector(this.v, h) }
    const off = T[2].subVectors(this.p, mid).clampLength(0, 0.026); b4.position.copy(J).add(off); b4.quaternion.slerpQuaternions(b2.quaternion, b3.quaternion, 0.5); b4.scale.copy(b2.scale)
  }
  dispose() { this.mesh.removeFromParent(); this.mesh.geometry.dispose(); this.mesh.skeleton.dispose() }
}
