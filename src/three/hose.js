// The garden hose: a reel on the wall, a nozzle you can carry, the length of hose between them, and what comes out.
import * as THREE from 'three'
import { kit } from './fittings'
import { V, cyl, lathe, box, tube } from './geo'
import { GARDEN, POND, footing } from './garden'

export const REEL = [1.06, 0.92, 0.02], LENGTH = 15.5
const PI = Math.PI, N = 56, FINE = 3, SIDES = 7, R = 0.0105, RUBBER = '#3f6b4c'
/** Which raised bed is this point over, or -1? */
const bed = (x, z, m = 0) => GARDEN.beds.findIndex(([a, b]) => Math.abs(x - a) < 0.86 + m && Math.abs(z - b) < 0.48 + m)

export function hose(M) {
  const root = new THREE.Group(), [X, Y, Z] = REEL
  root.add(kit(M, (K) => {
    K.add(box(0.3, 0.06, 0.02, { r: 0.004 }), 'iron', '#3a3d40', { p: [X, Y, Z] })
    for (const s of [-1, 1]) K.add(tube([V(X + s * 0.1, Y, Z), V(X + s * 0.1, Y - 0.02, Z + 0.09), V(X + s * 0.1, Y + 0.045, Z + 0.15)], 0.007, { seg: 10, rs: 8 }), 'iron', '#3a3d40')
    K.add(cyl(0.013, 0.013, 0.09, 14), 'brass', '#b08a50', { p: [X - 0.24, 0.62, Z + 0.045], r: [PI / 2, 0, 0] })
    K.add(cyl(0.011, 0.014, 0.05, 14), 'brass', '#b08a50', { p: [X - 0.24, 0.6, Z + 0.085] })
    K.add(box(0.05, 0.008, 0.014, { r: 0.003 }), 'enamel', '#a5473a', { p: [X - 0.24, 0.645, Z + 0.06] })
    K.add(tube([V(X - 0.24, 0.58, Z + 0.085), V(X - 0.23, 0.46, Z + 0.09), V(X - 0.12, 0.42, Z + 0.09), V(X - 0.05, 0.62, Z + 0.085)], R, { seg: 18, rs: 8 }), 'enamel', RUBBER)
  }))
  // the loops still on the wall; fewer as you walk off with it
  const coils = kit(M, (K) => {
    for (let i = 0; i < 9; i++) K.add(new THREE.TorusGeometry(0.17 + (i % 3) * 0.014, R, 8, 48).scale(1, 1.12, 1), 'enamel', RUBBER, { p: [0, -0.16, 0.05 + Math.floor(i / 3) * 0.022 + (i % 3) * 0.004], r: [0.02 * (i % 4) - 0.03, 0, i] })
  })
  coils.position.set(X, Y + 0.02, Z)
  root.add(coils)
  const nozzle = kit(M, (K) => { // brass, pointing along -z
    K.add(lathe([[0, 0], [0.013, 0], [0.014, 0.05], [0.017, 0.056], [0.018, 0.09], [0.013, 0.1], [0.011, 0.15], [0.0125, 0.16], [0.007, 0.163], [0, 0.156]], { seg: 24 }), 'brass', '#b8915a', { r: [-PI / 2, 0, 0] })
    for (let i = 0; i < 12; i++) K.add(box(0.003, 0.003, 0.03, { r: 0.001 }), 'brass', '#9a7743', { p: [Math.cos(i * PI / 6) * 0.018, Math.sin(i * PI / 6) * 0.018, -0.073] })
    K.add(cyl(R * 1.15, R * 1.15, 0.05, 12), 'enamel', RUBBER, { p: [0, 0, 0.022], r: [PI / 2, 0, 0] })
  })
  nozzle.position.set(X + 0.02, Y - 0.1, Z + 0.17)
  nozzle.rotation.x = -PI / 2
  nozzle.name = 'hose'
  nozzle.userData.loose = { id: 'hose', name: 'hose', up: 'can', down: 'can-down', aim: true, level: true }

  // the rope of it: points that fall, drag on the ground and keep their distance from one another
  const P = Array.from({ length: N }, () => ({ p: V(X, 0.3, Z + 0.2), o: V(X, 0.3, Z + 0.2) })), rings = (N - 1) * FINE + 1, pos = new Float32Array(rings * SIDES * 3), nor = new Float32Array(rings * SIDES * 3), ix = []
  for (let i = 0; i < rings - 1; i++) for (let j = 0; j < SIDES; j++) { const a = i * SIDES + j, b = i * SIDES + ((j + 1) % SIDES); ix.push(a, b, a + SIDES, b, b + SIDES, a + SIDES) }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage))
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3).setUsage(THREE.DynamicDrawUsage))
  geo.setIndex(ix)
  const line = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: RUBBER, roughness: 0.5 }))
  line.frustumCulled = false
  line.visible = false
  line.userData.air = true
  line.receiveShadow = true
  root.add(line)
  let out = 0.8, still = 9, was = 1 / 60
  const a = V(0, 0, 0), b = V(0, 0, 0), t = V(0, 0, 0), s = V(0, 0, 0), u = V(0, 0, 0), start = V(X - 0.02, 0.5, Z + 0.1)
  const spline = new THREE.CatmullRomCurve3(P.map((q) => q.p))
  function skin() {
    for (let i = 0; i < rings; i++) {
      const k = i / (rings - 1)
      spline.getPoint(k, a)
      spline.getPoint(Math.min(1, k + 0.004), b)
      if (k > 0.995) { b.copy(a); spline.getPoint(k - 0.004, t); t.subVectors(b, t) } else t.subVectors(b, a)
      if (t.lengthSq() < 1e-9) t.set(0, 0, 1); t.normalize(); s.set(-t.z, 0, t.x); if (s.lengthSq() < 0.01) s.set(1, 0, 0); s.normalize(); u.crossVectors(t, s)
      for (let j = 0; j < SIDES; j++) {
        const q = j / SIDES * 6.2832, c = Math.cos(q), d = Math.sin(q), o = (i * SIDES + j) * 3
        for (const [n, m] of [[0, 'x'], [1, 'y'], [2, 'z']]) { const v = s[m] * c + u[m] * d; nor[o + n] = v; pos[o + n] = a[m] + v * R }
      }
    }
    geo.attributes.position.needsUpdate = geo.attributes.normal.needsUpdate = true
  }
  /** end: where the nozzle's tail is, in the garden's metres, or null when it hangs on the wall. True while it moves. */
  function rope(dt, end, tail) {
    if (!end) { if (line.visible) { line.visible = false; coils.scale.set(1, 1, 1); out = 0.8; for (const q of P) { q.p.copy(start); q.o.copy(start) } return true } return false }
    const far = start.distanceTo(end), want = Math.min(LENGTH + 0.8, Math.max(out, far * 1.06 + 0.5)); out = want; const first = !line.visible; line.visible = true
    if (first) P.forEach((q, i) => { q.p.lerpVectors(start, end, i / (N - 1)); q.o.copy(q.p) })
    if (P[N - 1].p.distanceToSquared(end) > 1e-6) still = 0; else still += dt
    if (still > 1.5) return false
    const h = Math.min(dt, 1 / 30), seg = want / (N - 1), n60 = h * 60, side = (h / was) * 0.94 ** n60, fall = (h / was) * 0.96 ** n60, grip = 1 - 0.25 ** n60 // drag for the time that passed, not for each picture
    was = h; for (const q of P) { a.copy(q.p); q.p.x += (q.p.x - q.o.x) * side; q.p.y += (q.p.y - q.o.y) * fall - 9.8 * h * h; q.p.z += (q.p.z - q.o.z) * side; q.o.copy(a) }
    for (let n = 0; n < 14; n++) {
      P[0].p.copy(start); P[N - 1].p.copy(end); P[N - 2].p.copy(tail)
      for (let i = 0; i < N - 2; i++) {
        const p = P[i].p, q = P[i + 1].p
        a.subVectors(q, p)
        const d = a.length() || 1e-5
        if (d <= seg) continue
        a.multiplyScalar((d - seg) / d / (i === 0 || i === N - 3 ? 1 : 2))
        if (i) p.add(a)
        if (i < N - 3) q.sub(a)
      }
    }
    for (let i = 1; i < N - 2; i++) {
      const { p, o } = P[i], w = bed(p.x, p.z, 0.03); if (p.z < 0.06) p.z = 0.06
      if (w >= 0 && p.y < 0.42) {
        const [m, n] = GARDEN.beds[w], dx = p.x - m, dz = p.z - n
        if (0.89 - Math.abs(dx) < 0.51 - Math.abs(dz)) p.x = m + Math.sign(dx) * 0.9; else p.z = n + Math.sign(dz) * 0.52
      }
      const f = footing(p.x, p.z) + R + 0.004; if (p.y < f) { p.y = f; o.y = f; o.x += (p.x - o.x) * grip; o.z += (p.z - o.z) * grip }
    }
    const left = 1 - 0.8 * Math.min(1, out / LENGTH); coils.scale.set(1, 1, left); skin(); return true
  }

  // the water: streaks that leave together, spread, fall, and come apart where they land
  const n = 190, D = Array.from({ length: n }, () => ({ p: V(0, 0, 0), v: V(0, 0, 0), on: false })), drops = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.0042, 0.06, 2, 5).rotateX(PI / 2), new THREE.MeshStandardMaterial({ color: '#e4f0f1', roughness: 0.05, transparent: true, opacity: 0.55, envMapIntensity: 2, depthWrite: false }), n), m = new THREE.Matrix4(), q = new THREE.Quaternion(), z = V(0, 0, 1), sc = V(1, 1, 1)
  drops.frustumCulled = false; drops.visible = false; drops.userData.air = true; root.add(drops); let due = 0, next = 0
  /** tip and dir: where it leaves and which way, while it is running. land(p, bed, inPond) for each streak that comes down. */
  function spray(dt, tip, dir, land, cups = []) {
    if (tip) for (due += dt * 150; due >= 1; due--) {
      const d = D[next++ % n], k = Math.random() * dt
      d.on = true
      d.v.copy(dir).multiplyScalar(8.4 + Math.random() * 0.8)
      d.v.x += (Math.random() - 0.5) * 0.42
      d.v.y += (Math.random() - 0.5) * 0.42
      d.v.z += (Math.random() - 0.5) * 0.42
      d.p.copy(tip).addScaledVector(d.v, k)
      d.t = 0
    }
    let live = false
    D.forEach((d, i) => {
      if (d.on) {
        live = true
        d.t += dt
        d.v.y -= 9.8 * dt
        d.v.multiplyScalar(1 - 0.25 * dt)
        d.p.addScaledVector(d.v, dt); const c = d.v.y < 0 && cups.find((c) => d.p.y < c.y && d.p.y > c.y - 0.24 && Math.hypot(d.p.x - c.x, d.p.z - c.z) < c.r); if (c) { d.on = false; c.hit() }
        const w = bed(d.p.x, d.p.z), pond = ((d.p.x - GARDEN.pond[0]) / GARDEN.pond[2]) ** 2 + ((d.p.z - GARDEN.pond[1]) / GARDEN.pond[3]) ** 2 < 1, f = pond ? POND.top : w >= 0 ? 0.4 : footing(d.p.x, d.p.z)
        if (d.p.y < f || d.p.z < 0.03) { d.on = false; d.p.y = Math.max(f, d.p.y); land(d.p, w, pond) } else if (d.t > 3) d.on = false
      }
      if (!d.on) return drops.setMatrixAt(i, m.makeScale(0, 0, 0))
      const w = 1 + d.t * 0.9
      m.compose(d.p, q.setFromUnitVectors(z, t.copy(d.v).normalize()), sc.set(w, w, 1.5 - Math.min(0.9, d.t)))
      drops.setMatrixAt(i, m)
    })
    if (live || drops.visible) drops.instanceMatrix.needsUpdate = true
    return (drops.visible = live)
  }
  return { root, nozzle, rope, spray, start }
}
