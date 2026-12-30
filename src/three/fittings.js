// Things that move on hinges, runners and spindles. A part is a group plus set(k), k going from 0 (at rest) to 1.
import * as THREE from 'three'
import { V, box, cyl, lathe, tube, sheet, fbm, rng, Kit } from './geo'
import { time } from './fx'
export { running, pool, jet, hops } from './water'

const PI = Math.PI
export const kit = (M, fn, o) => { const K = new Kit(M); fn(K); return K.build(o) }
/** opts: sec, on / off (sound names), live (casts a moving shadow) */
export const part = (g, set, opts = {}) => { set(0); return { sec: 0.55, live: true, ...opts, g, set, k: 0 } }

/** A framed cupboard front, x from 0 to w, y from 0 to h, face at z = 0. */
export function front(K, w, h, col, { x = 0, y = 0, z = 0, f = 0.05, knob, pull, mat = 'painted', panel = mat } = {}) {
  const g = 0.003, W = w - g * 2, H = h - g * 2, cx = x + w / 2, cy = y + h / 2
  K.add(box(W - f, H - f, 0.01, { r: 0.001 }), panel, col, { p: [cx, cy, z - 0.013] })
  for (const s of [-1, 1]) {
    K.add(box(f, H, 0.02, { r: 0.0012, seg: 1, grain: 'y' }), mat, col, { p: [cx + s * (W / 2 - f / 2), cy, z - 0.01] })
    K.add(box(W - f * 2, f, 0.02, { r: 0.0012, seg: 1 }), mat, col, { p: [cx, cy + s * (H / 2 - f / 2), z - 0.01] })
  }
  if (knob) K.add(lathe([[0, 0], [0.007, 0], [0.006, 0.01], [0.013, 0.019], [0, 0.026]], { seg: 16 }), 'brass', '#96764a', { p: [x + knob[0], y + knob[1], z], r: [PI / 2, 0, 0] })
  if (pull) K.add(new THREE.SphereGeometry(0.03, 18, 9, 0, PI, 0, PI / 2), 'brass', '#96764a', { p: [cx, cy, z], s: [1.2, 0.8, 0.75] })
}
/** A door on a hinge at `at`. dir: 1 opens to the right of its hinge, -1 to the left. draw(K) works in x 0…w. */
export function hinged(M, at, dir, w, max, draw, opts) {
  const g = new THREE.Group(), b = kit(M, draw)
  b.position.x = dir > 0 ? 0 : -w
  g.add(b); g.position.set(...at)
  return part(g, (k) => (g.rotation.y = -dir * max * k), { sec: 0.7, on: 'cupboard', off: 'cupboard-shut', ...opts })
}
export function drawer(M, at, travel, draw, opts) {
  const g = new THREE.Group(); g.add(kit(M, draw)); g.position.set(...at)
  return part(g, (k) => (g.position.z = at[2] + travel * k), { sec: 0.6, on: 'drawer', off: 'drawer-shut', ...opts })
}
/** The open box behind a drawer front. Origin at the middle of the front, going back to −z. */
export function tray(K, w, h, d, col = '@wood*0.9') {
  K.add(box(w, 0.008, d, { r: 0 }), 'wood', col, { p: [0, -h / 2 + 0.004, -d / 2] })
  for (const s of [-1, 1]) K.add(box(0.01, h, d, { r: 0 }), 'wood', col, { p: [(s * (w - 0.01)) / 2, 0, -d / 2] })
  K.add(box(w, h, 0.01, { r: 0 }), 'wood', col, { p: [0, 0, -d + 0.005] })
}
/** A cupboard you can see into: back, sides, top, bottom and shelves. Front open, at z = d. */
export function carcass(K, w, h, d, col, shelves = [], { mat = 'painted', t = 0.018 } = {}) {
  const inn = typeof col === 'string' && col[0] === '@' ? `${col}*0.82` : col
  K.add(box(w - 0.004, h - 0.002, 0.012, { r: 0 }), mat, inn, { p: [0, h / 2, 0.05] }) // proud of any panelling or tile behind
  for (const s of [-1, 1]) K.add(box(t, h, d, { r: 0.001, grain: 'y' }), mat, col, { p: [(s * (w - t)) / 2, h / 2, d / 2] })
  for (const y of [t / 2, h - t / 2]) K.add(box(w - t * 2, t, d, { r: 0.001 }), mat, inn, { p: [0, y, d / 2] })
  for (const y of shelves) K.add(box(w - t * 2, 0.014, d - 0.03, { r: 0.001 }), mat, inn, { p: [0, y, d / 2 - 0.01] })
}
/** Switch on the wall, facing +z: a brass plate and a rocker that tips. */
export function wallSwitch(M, p, ry = 0) {
  const g = new THREE.Group(), rock = new THREE.Group()
  g.add(kit(M, (K) => K.add(box(0.078, 0.078, 0.006, { r: 0.004 }), 'brass', '#96764a', { p: [0, 0, 0.003] })))
  rock.add(kit(M, (K) => K.add(box(0.022, 0.038, 0.012, { r: 0.003 }), 'enamel', '#e4dccb', { p: [0, 0, 0.004] })))
  rock.position.z = 0.006; g.add(rock); g.position.set(...p); g.rotation.y = ry
  return part(g, (k) => (rock.rotation.x = 0.2 - 0.4 * k), { sec: 0.12, on: 'switch', off: 'switch', live: false })
}
/** A plug on its chain. in: where it goes; out: where it lies; from: where the chain is fixed. All in one frame. */
export function plug(M, inn, out, from, size = 0.021, keep) { // keep: moves a point of the chain that would run into the side
  const g = new THREE.Group(), cork = kit(M, (K) => {
    K.add(lathe([[0, 0], [size * 0.86, 0], [size, 0.004], [size * 1.12, 0.011], [size * 1.1, 0.015], [0, 0.016]], { seg: 28 }), 'iron', '#2a2725')
    K.add(tube([[-0.006, 0.015, 0], [-0.005, 0.025, 0], [0.005, 0.025, 0], [0.006, 0.015, 0]], 0.0013, { seg: 10, rs: 6 }), 'chrome', '#d5dad9')
  })
  const mat = new THREE.MeshStandardMaterial({ color: '#c6cbca', metalness: 0.9, roughness: 0.35 }), chain = new THREE.Mesh(new THREE.BufferGeometry(), mat)
  chain.castShadow = true
  g.add(cork, chain)
  const A = V(...out), B = V(...inn), F = V(...from)
  // links: a thin line that swells and thins along its length
  return part(g, (k) => {
    cork.position.lerpVectors(A, B, k)
    cork.position.y += Math.sin(k * PI) * 0.05
    cork.rotation.x = Math.sin(k * PI) * 0.5 // it turns in your fingers on the way and lies flat at both ends
    const e = cork.position.clone().add(V(0, 0.024, 0)), mid = F.clone().lerp(e, 0.55)
    mid.y = Math.min(mid.y, Math.max(e.y, Math.min(F.y, e.y) - 0.002))
    chain.geometry.dispose()
    const line = new THREE.QuadraticBezierCurve3(F, mid.multiplyScalar(2).addScaledVector(F, -0.5).addScaledVector(e, -0.5), e).getPoints(14); if (keep) line.forEach(keep)
    chain.geometry = tube(line.map((p) => p.toArray()), 0.0019, { seg: 90, rs: 5, taper: (t) => 0.62 + 0.38 * Math.sin(t * 90 * PI * 0.5) })
  }, { sec: 0.5, on: 'knock', off: 'knock', live: false })
}
/** Brass waste with its grate. */
export const drain = (K, p, r = 0.022, mat = 'brass', c = '#a98652') => K.at({ p }, () => {
  K.add(lathe([[0, -0.002], [r * 0.72, -0.002], [r * 0.8, 0.0018], [r, 0.002], [r * 1.12, 0]], { seg: 32 }), mat, c)
  K.add(cyl(r * 0.7, r * 0.7, 0.001, 24), 'iron', '#141210', { p: [0, 0.0004, 0] })
  for (const a of [0, PI / 2]) K.add(box(r * 1.45, 0.002, r * 0.16, { r: 0 }), 'brass', '#a98652', { p: [0, 0.0014, 0], r: [0, a, 0] })
})
/** A soap film: clear in the middle, bright at the rim, with the colours a thin film has, a window in it and its reflection upside down. */
export const soap = { uTime: time, uLight: { value: 0.7 } }
export const film = (thick = 0) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, premultipliedAlpha: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { ...soap, uThick: { value: thick } },
  vertexShader: `uniform float uTime; varying vec3 vN, vV; varying float vS; void main(){ vec4 at = instanceMatrix * vec4(position, 1.); float s = length(instanceMatrix[0].xyz); vS = fract(dot(instanceMatrix[3].xyz, vec3(37.1, 0., 91.7)) + s * 400.);
    at.xyz += normal * s * .05 * sin(uTime * 3. + vS * 40. + position.y * 3.); vec4 p = modelViewMatrix * at; vN = normalize(normalMatrix * normal); vV = normalize(-p.xyz); gl_Position = projectionMatrix * p; }`,
  fragmentShader: `uniform float uTime, uLight, uThick; varying vec3 vN, vV; varying float vS;
    void main(){ vec3 n = normalize(vN); float c = clamp(dot(n, normalize(vV)), 0., 1.), rim = pow(1. - c, 2.6);
      float d = (1.4 + .5 * sin(n.y * 3. + n.x * 2. + uTime * .5 + vS * 6.) - n.y * .7) * (.55 + .45 * c); vec3 hue = .5 + .5 * cos(6.283 * (d * vec3(1., 1.18, 1.42) + vS));
      vec2 w = n.xy - vec2(-.42, .5), u = n.xy - vec2(.4, -.48); float pane = (1. - smoothstep(.12, .17, max(abs(w.x), abs(w.y) * .8))) * smoothstep(.008, .026, min(abs(w.x), abs(w.y))), echo = (1. - smoothstep(.07, .13, length(u)));
      vec3 col = mix(vec3(1.), hue, .62) * (rim * .85 + .05 + uThick * .35) + pane * 1.1 + echo * .28; float a = rim * .4 + .02 + uThick * .5;
      gl_FragColor = vec4(col * uLight, a);
    }` })
/** Soap bubbles: they wander up, and are gone. */
export function bubbles(n = 46) {
  const m = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 22, 16), film(), n), a = Array.from({ length: n }, () => ({ p: V(0, 0, 0), t: 9, life: 1, r: 0.01, w: 0 })), x = new THREE.Matrix4()
  let next = 0
  m.visible = false; m.frustumCulled = false; m.userData.air = true
  m.userData.burst = (p, k, wide = 0.12) => {
    for (let i = 0; i < k; i++) {
      const b = a[next++ % n]
      b.p.set(p[0] + (Math.random() - 0.5) * wide, p[1] + (Math.random() - 0.5) * wide * 0.4, p[2] + (Math.random() - 0.5) * wide)
      b.t = -Math.random() * 1.6
      b.life = 2 + Math.random() * 3.5
      b.r = 0.005 + Math.pow(Math.random(), 2) * 0.02
      b.w = Math.random() * 6
    }
    m.visible = true
  }
  m.userData.step = (dt) => {
    if (!m.visible) return false
    let live = false
    a.forEach((b, i) => {
      b.t += dt
      if (b.t < b.life) live = true
      const on = b.t > 0 && b.t < b.life
      if (on) { b.p.y += dt * (0.05 + b.r * 2); b.p.x += Math.sin(b.t * 1.3 + b.w) * dt * 0.04; b.p.z += Math.cos(b.t * 1.1 + b.w) * dt * 0.04 }
      const s = on ? b.r * Math.min(1, b.t * 5) : 0
      m.setMatrixAt(i, x.makeScale(s, s, s).setPosition(b.p))
    })
    m.instanceMatrix.needsUpdate = true
    m.visible = live
    return true
  }
  return m
}
/** A disc that rises in a few low mounds and lies flat at its rim. */
const heaped = () => { const g = new THREE.RingGeometry(0.001, 1, 44, 12).rotateX(-PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, 0.034 * (0.5 + 0.5 * Math.sin(x * 7 + 1) * Math.cos(z * 4.6 + x * 2)) * (1 - Math.hypot(x, z) ** 4)) } return g }
/** Foam lying on water: a raft of cells, every one a small bubble, heaped up in soft mounds, that spreads and thins out. set(0…1) */
export function raft() {
  const u = { ...soap, uK: { value: 0 } }, m = new THREE.Mesh(heaped(), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: u,
    vertexShader: 'varying vec2 vP, vE; varying float vH; uniform float uK; void main(){ vE = position.xz; vH = position.y / .034; vP = (modelMatrix * vec4(position, 1.)).xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position * vec3(1., uK, 1.), 1.); }',
    fragmentShader: `varying vec2 vP, vE; varying float vH; uniform float uTime, uLight, uK;
      vec2 h2(vec2 p){ vec3 q = fract(vec3(p.xyx) * vec3(.1031, .103, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy); }
      float no(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h2(i).x, h2(i + vec2(1., 0.)).x, f.x), mix(h2(i + vec2(0., 1.)).x, h2(i + 1.).x, f.x), f.y); }
      vec3 cell(vec2 p){ vec2 i = floor(p), f = fract(p); float a = 9., b = 9.; vec2 q; for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 g = vec2(x, y), o = g + h2(i + g) * .8 + .1 - f; float d = dot(o, o); if (d < a) { b = a; a = d; q = o; } else b = min(b, d); } return vec3(q, sqrt(b) - sqrt(a)); }
      void main(){ vec2 s = vP + vec2(sin(uTime * .11), cos(uTime * .09)) * .02; float lie = no(s * 5.) * .65 + no(s * 13.) * .35, on = smoothstep(1. - uK * 1.15, 1.12 - uK * 1.15, lie) * (1. - smoothstep(.93, 1., length(vE))); if (on < .01) discard;
        vec3 big = cell(s * 46.), small = cell(s * 120. + 7.); float wall = max((1. - smoothstep(.0, .16, big.z)), (1. - smoothstep(.02, .2, small.z)) * .55), shine = (1. - smoothstep(.04, .16, length(big.xy - vec2(.16, .18))));
        gl_FragColor = vec4(mix(vec3(.6, .58, .55), vec3(1., .95, .87), vH) * (.66 + .3 * wall + .3 * shine) * uLight, on * (.62 + .3 * wall + .2 * shine)); }` }))
  m.userData.air = true; m.userData.set = (k) => { u.uK.value = k; m.visible = k > 0.02 }; m.userData.set(0)
  return m
}
/** Fine falling water: many short streaks between a small disc above and a larger one below. */
export function spray(n, r0, r1, h, size = 0.05, nozzles) {
  const g = new THREE.BufferGeometry(), a = new Float32Array(n * 6), s = new Float32Array(n * 8), r = rng(5)
  for (let i = 0; i < n; i++) {
    const [angle, radius] = nozzles?.[i % nozzles.length] ?? [r(6.283), Math.sqrt(r()) * r0]
    const q = [angle, radius / r0, r(), r(0.8, 1.25)]
    s.set([...q, ...q], i * 8)
    a[i * 6 + 4] = 1
  }
  g.setAttribute('position', new THREE.BufferAttribute(a, 3)); g.setAttribute('seed', new THREE.BufferAttribute(s, 4))
  const u = { uTime: time, uK: { value: 0 }, uL: { value: 0.4 } }
  const m = new THREE.LineSegments(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: u,
    vertexShader: `attribute vec4 seed; uniform float uTime, uK; varying float vA; void main(){ float f = fract(uTime * 1.9 * seed.w + seed.z); float t = min(1., f + position.y * ${size.toFixed(3)}); float q = seed.y * mix(${r0.toFixed(3)}, ${r1.toFixed(3)}, t); vec3 p = vec3(cos(seed.x) * q, -t * t * ${h.toFixed(3)} * .6 - t * ${h.toFixed(3)} * .4, sin(seed.x) * q); vA = (1. - position.y * .7) * step(seed.z * .98, uK) * (1. - smoothstep(.9, 1., f)); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.); }`,
    fragmentShader: 'varying float vA; uniform float uL; void main(){ if (vA < .01) discard; gl_FragColor = vec4(vec3(.72, .8, .82) * uL, vA * .5); }' }))
  m.frustumCulled = false; m.visible = false
  m.userData.run = (k) => { u.uK.value = k; m.visible = k > 0.01 }
  m.userData.light = u.uL
  return m
}
/** Drops of water, or crumbs of soil, thrown up and falling back. burst(point, how many, colour, how high). */
export function spill(n = 90, foamy) {
  const mat = foamy ? film(0.3) : new THREE.MeshStandardMaterial({ roughness: 0.25 }); mat.color ??= new THREE.Color()
  const m = new THREE.InstancedMesh(new THREE.SphereGeometry(1, foamy ? 12 : 6, foamy ? 9 : 5), mat, n), a = Array.from({ length: n }, () => ({ p: V(0, 0, 0), v: V(0, 0, 0), y: 0, s: 1, on: false })), x = new THREE.Matrix4()
  let next = 0; const UP = V(0, 1, 0), dir = V(0, 0, 0), size = V(0, 0, 0), turn = new THREE.Quaternion()
  m.frustumCulled = false; m.visible = false; m.userData.air = true
  m.userData.burst = (p, k, col, up, floor = p[1] - 0.03) => {
    m.material.color.set(col)
    for (let i = 0; i < k; i++) {
      const d = a[next++ % n], t = Math.random() * 6.283, q = Math.random()
      d.on = true; d.long = 0
      d.y = floor
      d.s = 0.008 * (0.4 + Math.random() * 1.1)
      d.p.set(p[0] + Math.cos(t) * q * 0.1 * up, p[1] + 0.01, p[2] + Math.sin(t) * q * 0.1 * up)
      d.v.set(Math.cos(t) * (0.2 + q * 0.55) * up, (0.9 + Math.random() * 0.9) * Math.sqrt(up), Math.sin(t) * (0.2 + q * 0.55) * up)
    }
    m.visible = true
  }
  /** One way: a mouthful, or a squirt. v: how fast, metres a second. */
  m.userData.squirt = (p, v, k, col, floor, wide = 0.12) => { m.material.color.set(col); for (let i = 0; i < k; i++) { const d = a[next++ % n], q = () => (Math.random() - 0.5) * wide; Object.assign(d, { on: true, y: floor, s: 0.0024 * (0.4 + Math.random()), long: 1.4 }); d.p.set(...p); d.v.set(v[0] + q(), v[1] + q(), v[2] + q()) } m.visible = true }
  /** Moves them on; true while there is anything to see. */
  m.userData.step = (dt) => {
    if (!m.visible) return false
    let live = false
    a.forEach((d, i) => {
      if (d.on) { live = true; d.v.y -= 9.8 * dt; d.p.addScaledVector(d.v, dt); if (d.p.y < d.y) d.on = false }
      if (d.on && d.long) x.compose(d.p, turn.setFromUnitVectors(UP, dir.copy(d.v).normalize()), size.set(d.s, d.s * (1 + d.long * d.v.length()), d.s)) // thrown water is drawn out along its way
      else x.makeScale(d.on ? d.s : 0, d.on ? d.s : 0, d.on ? d.s : 0).setPosition(d.p)
      m.setMatrixAt(i, x)
    })
    m.instanceMatrix.needsUpdate = true
    m.visible = live
    return true
  }
  return m
}
/** A quarter-turn tap handle on a horizontal spindle facing +z, or upright. */
export function tapHead(M, p, { up = true, col = '#a98652', cross = true } = {}) {
  const g = new THREE.Group()
  g.add(kit(M, (K) => {
    K.add(cyl(0.011, 0.014, 0.03, 16), 'brass', col, { p: [0, 0.015, 0] })
    for (const q of cross ? [0, 1] : [0]) K.add(cyl(0.005, 0.005, 0.062, 10), 'brass', col, { p: [0, 0.034, 0], r: [q ? PI / 2 : 0, 0, q ? 0 : PI / 2] })
    K.add(new THREE.SphereGeometry(0.009, 14, 10), 'brass', col, { p: [0, 0.037, 0] })
  }))
  const h = new THREE.Group(); h.add(g); h.position.set(...p); if (!up) h.rotation.x = PI / 2
  return part(h, (k) => (g.rotation.y = 0.2 + k * 1.9), { sec: 0.35, on: 'tap', off: 'tap', live: false })
}
/** Lift-out bottle. */
/** A bottle's skin: rings of [height, half its width, half its depth, how square]. 2 is round, 5 is a box with soft corners. */
export const flask = (rings, { wide = 0.1, seg = 48 } = {}) => {
  const n = (rings.length - 1) * 5, at = (v) => { const i = Math.min(rings.length - 2, Math.floor(v * (rings.length - 1))), t = v * (rings.length - 1) - i; return rings[i].map((q, j) => q + (rings[i + 1][j] - q) * t) }
  return sheet(seg, n, (u, v) => { const [y, a, b, p] = at(v), t = u * PI * 2, c = Math.cos(t), s = Math.sin(t), k = Math.pow(Math.abs(c) ** p + Math.abs(s) ** p, -1 / p); return V(c * k * a, y, s * k * b) }, { lu: wide * 3, lv: wide * 2 })
}
/** Firm plastic: a foot, straight sides, a shoulder, a neck with a collar, and a cap with a lid that flips. */
export function bottle(K, [x, y, z], h, r, c, cap = '#e4dccb', { square, label = '#e6dcc9', ry = 0, ink = '#5d5148' } = {}) {
  K.at({ p: [x, y, z], r: [0, ry, 0] }, () => {
    const d = square ? 0.7 : 1, p = square ? 4.6 : 2, neck = r * 0.44, body = h * 0.8, ring = (u, k, q = p) => [u * body, r * k, r * k * d, q]
    K.add(flask([ring(0, 0.001), ring(0, 0.86), ring(0.012, 0.95), ring(0.035, 1), ring(0.76, 1), ring(0.83, 0.975), ring(0.89, 0.88), ring(0.94, 0.7), [body * 0.975, neck * 1.08, neck * 1.08, 2], [body, neck, neck, 2]], { wide: r * 2 }), 'plastic', c)
    K.add(lathe([[0, 0], [neck * 1.22, 0], [neck * 1.26, 0.0012], [neck * 1.26, h * 0.105], [neck * 1.2, h * 0.112], [neck * 1.2, h * 0.118], [neck * 1.26, h * 0.125], [neck * 1.24, h * 0.185], [neck * 1.1, h * 0.198], [0, h * 0.2]], { seg: 32 }), 'plastic', cap, { p: [0, body - 0.001, 0] })
    if (!label) return
    // the label is printed: a panel, a name and two lines too small to read
    const strip = (at, tall, wide, col, lift) => K.add(square ? box(r * 2 * wide, tall, 0.0006, { r: 0 }) : new THREE.CylinderGeometry(r + lift, r + lift, tall, 24, 1, true, -wide * 1.25, wide * 2.5), 'paper', col, { p: [0, at, square ? r * d + lift : 0] })
    strip(h * 0.36, h * 0.36, 0.72, label, 0.0006); strip(h * 0.44, h * 0.034, 0.44, ink, 0.0012); strip(h * 0.35, h * 0.018, 0.5, ink, 0.0012)
  })
}
/** Water left behind: beads that lie where they fell. list: position and which way is out of what they lie on. */
export function beads(list) {
  const m = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 5, 0, PI * 2, 0, PI / 2), new THREE.MeshStandardMaterial({ color: '#b7c4c1', roughness: 0.03, transparent: true, opacity: 0.5, depthWrite: false, envMapIntensity: 2.2 }), list.length), o = new THREE.Object3D(), up = V(0, 1, 0)
  list.forEach(([p, n, s], i) => { o.position.set(...p); o.quaternion.setFromUnitVectors(up, V(...n)); o.scale.set(s, Math.min(s * 0.32, 0.0028), s * (0.8 + (i % 5) * 0.12)); o.updateMatrix(); m.setMatrixAt(i, o.matrix) })
  m.visible = false; m.frustumCulled = false; m.userData.air = true; m.castShadow = false
  /** k: how wet it still is. They go one by one. */
  m.userData.set = (k) => { m.visible = k > 0.01; m.count = Math.round(list.length * Math.min(1, k * 1.15)); m.material.opacity = 0.5 * Math.min(1, k * 3) }
  return m
}
/** Cloth hanging over a bar or a hook; origin at the top, falls to −y. */
export const hanging = (w, h, seed, fold = 13, depth = 0.012) => sheet(30, 34, (u, v) => V((u - 0.5) * w * (1 - v * 0.05), -v * h, Math.sin(u * fold + seed) * depth * (0.5 + v) + fbm(u * 3, v * 2, seed, 2) * 0.015), { lu: w, lv: h })
/** A garment on a hanger: shoulders, body, sleeves. Origin at the rail. Seen side on along x. */
export function garment(K, x, y, z, c, { len = 0.72, w = 0.4, mat = 'linen', seed = 1 } = {}) {
  K.add(tube([[x, y, z], [x, y - 0.03, z + 0.012], [x, y - 0.055, z]], 0.0018, { seg: 10, rs: 5 }), 'iron', '#8a857d')
  // one closed tube of cloth: thin at the hanger, fuller at the hem, with folds that deepen as they fall
  const body = sheet(44, 24, (u, v) => {
    const a = u * Math.PI * 2, t = Math.cos(a), hem = Math.max(0, (v - 0.94) / 0.06), sh = Math.pow(Math.abs(t), 2.2) * 0.06
    const ww = w * (0.94 + v * 0.14) * (v < 0.02 ? 0.96 : 1), th = (0.013 + 0.013 * v) * (v < 0.02 ? 0.4 : 1)
    return V(Math.sin(a) * th + Math.sin(t * 9 + seed + v * 1.6) * 0.007 * v, -0.05 - sh * (1 - v) - v * len + Math.sin(t * 5 + seed) * 0.004 * hem, (t * ww) / 2)
  }, { lu: w * 2, lv: len })
  K.at({ p: [x, y, z] }, () => {
    K.add(body, mat, c)
    for (const s of [-1, 1]) K.add(tube([[0, -0.09, s * w * 0.4], [0.004, -0.2, s * w * 0.5], [0.006, -0.36, s * w * 0.53], [0.002, -0.53, s * w * 0.52]], 0.03, { seg: 18, rs: 12, taper: (t) => Math.min(1, 0.55 + t * 6) * (1 - t * 0.28) }), mat, c)
  })
}
export function mixer(M, at, rot, h, spout) {
  const g = new THREE.Group(), turn = new THREE.Group(), lever = new THREE.Group(), R = 0.021
  g.position.set(...at); g.rotation.set(...rot); turn.position.y = h
  g.add(kit(M, (K) => {
    K.add(lathe([[0, 0], [R + 0.009, 0], [R + 0.009, 0.004], [R + 0.004, 0.008], [R, 0.009], [R, h - 0.0015], [R - 0.0015, h], [0, h]], { seg: 40 }), 'chrome', '#d5dad9')
    if (spout) { K.add(tube(spout, 0.0125, { seg: 40, rs: 18 }), 'chrome', '#d5dad9'); const e = spout.at(-1); K.add(cyl(0.0137, 0.0137, 0.01, 24), 'chrome', '#d5dad9', { p: [e[0], e[1] + 0.004, e[2]] }); K.add(cyl(0.0095, 0.0095, 0.002, 20), 'iron', '#35322d', { p: [e[0], e[1] - 0.0016, e[2]] }) }
    for (const [s, c] of [[-1, '#c23a2c'], [1, '#2f74b5']]) K.add(new THREE.CircleGeometry(0.0048, 20, s < 0 ? PI / 2 : -PI / 2, PI), 'plastic', c, { p: [s * 0.0002, h - 0.014, R + 0.0004] }) // half red, half blue
  }), turn)
  turn.add(kit(M, (K) => K.add(lathe([[0, 0.0012], [R - 0.0015, 0.0012], [R, 0.0028], [R, 0.017], [R * 0.9, 0.0225], [R * 0.55, 0.0265], [0, 0.0275]], { seg: 40 }), 'chrome', '#d5dad9')), lever)
  lever.position.set(0, 0.021, -0.008)
  lever.add(kit(M, (K) => { K.add(box(0.03, 0.0085, 0.088, { r: 0.004, seg: 4 }), 'chrome', '#d5dad9', { p: [0, 0.006, 0.036] }); K.add(box(0.022, 0.014, 0.026, { r: 0.005, seg: 3 }), 'chrome', '#d5dad9', { p: [0, 0, 0.008] }) }))
  return { g, flow: (k) => { lever.rotation.x = -k * 0.4 }, heat: (k) => { turn.rotation.y = 0.5 - k } }
}
