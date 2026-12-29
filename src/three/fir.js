// Firs and pines. A stem with whorls of real boughs on it: each bough a small tent of two cards, painted once with a twig, its side twigs and their needles.
// Close by a tree is about five hundred triangles; up the mountainsides it is two crossed cards with the same tree painted on them.
import * as THREE from 'three'
import { rng } from './geo'
import { wx, GUST, DAYLIT } from './weather'
import { AIR } from './land'

const paper = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.fillStyle = 'rgb(110,0,0)'; g.fillRect(0, 0, w, h); return [c, g] }
const tex = (c) => { const t = new THREE.CanvasTexture(c); t.anisotropy = 4; t.colorSpace = THREE.NoColorSpace; return t }
const ink = (t, b = 0) => `rgb(${Math.round(Math.max(0, Math.min(255, t)))},255,${b})`
let art
/** Red: light or dark. Green: is there anything here. Blue: bark rather than needles. */
function paint() {
  if (art) return art
  const r = rng(17), [c, g] = paper(512, 256); g.lineCap = 'round'
  // one bough, seen from above: it leaves the stem at the left edge and points right
  const twig = (x, y, a, l, w) => {
    const n = Math.ceil(l / 2.1), at = (q) => { const b = a * (1 - q * 0.25); return [x + Math.cos(b) * l * q, y + Math.sin(b) * l * q] }
    for (let i = 0; i < n; i++) { const q = i / n, [px, py] = at(q), s = i % 2 ? 1 : -1, b = a + s * r(0.5, 0.95), k = w * (1 - q * 0.45) * r(0.8, 1.15); g.strokeStyle = ink(70 + q * 95 + r(-34, 34)); g.lineWidth = r(1.7, 2.6); g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(b) * k, py + Math.sin(b) * k); g.stroke() }
    g.strokeStyle = ink(84, 200); g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, y); g.lineTo(...at(0.9)); g.stroke()
  }
  for (let i = 0; i < 15; i++) for (const s of [-1, 1]) { const q = 0.05 + i * 0.062 + r(0.02), l = 128 * Math.sin(Math.PI * Math.min(1, 0.2 + q * 0.83)) ** 0.75 * r(0.82, 1.08); twig(q * 500, 128, s * r(0.78, 1), l, 15) }
  twig(0, 128, 0, 494, 19)
  // the whole tree, standing: the same boughs from the side, back ones first
  const [d, f] = paper(256, 512), rr = rng(5)
  f.lineCap = 'round'; f.strokeStyle = ink(70, 255); f.lineWidth = 7; f.beginPath(); f.moveTo(128, 512); f.lineTo(128, 60); f.stroke()
  for (let k = 0; k < 1500; k++) { const q = 1 - (k / 1500) ** 0.9, y = 14 + (1 - q) * 470, wide = 4 + 108 * (1 - q) ** 0.95 * (0.52 + 0.48 * Math.abs(Math.sin((1 - q) ** 0.8 * 38))) * (0.85 + 0.15 * Math.sin(y * 0.05)), x = rr(-1, 1), e = Math.abs(x), px = 128 + x * wide, py = y + e * wide * 0.24 + rr(-5, 5), l = rr(9, 19); f.strokeStyle = ink(58 + 74 * (1 - e * 0.3) * rr(0.6, 1.4) + (x < 0 ? 18 : -10)); f.lineWidth = rr(2, 4); f.beginPath(); f.moveTo(px, py); f.lineTo(px + Math.sign(x) * l, py + l * rr(0.2, 0.8)); f.stroke() }
  // a pine bough: a bent grey twig with a brush of long needles at the end of every fork, and a strip of bark along the foot of the picture
  const [e, h] = paper(512, 256), q = rng(23), M = 113; h.lineCap = 'round'
  for (let i = 0; i < 700; i++) { h.strokeStyle = ink(q(40, 190), 255); h.lineWidth = q(2, 5); const x = q(512), y = q(232, 256); h.beginPath(); h.moveTo(x, y); h.lineTo(x + q(12, 46), y + q(-2, 2)); h.stroke() } h.fillStyle = 'rgb(110,0,0)'; h.fillRect(0, 226, 512, 5)
  const brush = (x, y, a, n) => { for (let i = 0; i < n; i++) { const b = a + q(-0.8, 0.8) + q(-0.15, 0.15), l = q(36, 70), o = q(0, 58); h.strokeStyle = ink(70 + (i / n) * 90 + q(-34, 34)); h.lineWidth = q(1.1, 1.7); const px = x - Math.cos(a) * o, py = y - Math.sin(a) * o; h.beginPath(); h.moveTo(px, py); h.lineTo(px + Math.cos(b) * l, py + Math.sin(b) * l); h.stroke() } }
  h.strokeStyle = ink(80, 255); h.lineWidth = 6; h.beginPath(); h.moveTo(0, M); h.lineTo(250, M + 4); h.stroke(); h.lineWidth = 4; h.beginPath(); h.moveTo(250, M + 4); h.lineTo(445, M); h.stroke()
  for (const [x, s, l] of [[110, 1, 62], [165, -1, 74], [235, 1, 80], [290, -1, 78], [345, 1, 66], [385, -1, 52]]) { const a = s * q(0.6, 0.85), X = x + Math.cos(a) * l, Y = M + Math.sin(a) * l; h.strokeStyle = ink(80, 255); h.lineWidth = 3; h.beginPath(); h.moveTo(x, M + 2); h.lineTo(X, Y); h.stroke(); brush(X, Y, a, 40); brush(x + Math.cos(a) * l * 0.55, M + Math.sin(a) * l * 0.55, a, 14) }
  brush(446, M, 0, 48); brush(400, M, 0, 22); brush(340, M, 0, 16)
  return (art = { bough: tex(c), tree: tex(d), pine: tex(e) })
}
function material(map, size, far) { // far: the uniforms of the sky, for the air in front of a tree a long way off
  const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, alphaTest: 0.5, alphaToCoverage: true, fog: !far })
  const u = { ...far, uArt: { value: map }, uDay: wx.uDay, uSnow: wx.uSnow, uWind: wx.uWind, uGust: wx.uGust }
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u)
    s.vertexShader = GUST + 'varying vec2 vQ; varying float vIn; varying vec3 vFrom;\n' + s.vertexShader
      .replace('#include <begin_vertex>', `vec3 transformed = position; vQ = uv; vIn = ${far ? '.75' : 'color.r'};`)
      .replace('#include <project_vertex>', `vec4 mvPosition = instanceMatrix * vec4(transformed, 1.); { float g = gustAt(instanceMatrix[3].xz * .4), t = position.y * position.y; mvPosition.xz += uWind.xy * uWind.z * t * (.1 + .32 * g); ${far ? '' : 'mvPosition.y += sin(uGust.z * 1.3 + position.x * 40. + position.z * 31.) * uWind.z * .05 * length(position.xz) * 4.;'} }
vFrom = mvPosition.xyz; mvPosition = modelViewMatrix * mvPosition; gl_Position = projectionMatrix * mvPosition;`).replace('#include <color_vertex>', '#ifdef USE_INSTANCING_COLOR\n vColor = instanceColor;\n#endif')
    s.fragmentShader = (far ? AIR : '') + 'uniform sampler2D uArt; uniform vec4 uDay; uniform float uSnow; varying vec2 vQ; varying float vIn; varying vec3 vFrom;\n' + s.fragmentShader
      .replace('#include <opaque_fragment>', far ? 'outgoingLight = air(outgoingLight, vFrom - cameraPosition, vFrom.y);\n#include <opaque_fragment>' : '#include <opaque_fragment>')
      .replace('#include <map_fragment>', `vec4 sp = texture2D(uArt, vQ); { vec2 q = fwidth(vQ) * vec2(${size}); diffuseColor.a = sp.g * (1. + ${far ? '.1' : '.2'} * max(0., log2(max(q.x, q.y)))); }`)
      .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.; vec3 normal = normalize(vNormal), nonPerturbedNormal = normal;')
      .replace('#include <color_fragment>', `diffuseColor.rgb *= vColor;
{ float up = (vec4(normalize(vNormal), 0.) * viewMatrix).y; vec3 bark = vec3(.13, .095, .07) * (.5 + 1.4 * sp.r);
  diffuseColor.rgb = mix(diffuseColor.rgb * (.35 + 1.5 * sp.r), bark, sp.b) * mix(.32, 1.12, vIn); // dark in by the stem, where no light gets
  ${DAYLIT}
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.6, .67, .78), uSnow * smoothstep(.35, .75, sp.r + up * .3) * (.3 + .6 * vIn)); }`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
#if NUM_DIR_LIGHTS > 0
{ float t = pow(max(0., dot(-normalize(vViewPosition), directionalLights[0].direction)), 4.); reflectedLight.directDiffuse += directionalLights[0].color * diffuseColor.rgb * RECIPROCAL_PI * vec3(1.1, 1., .6) * .5 * t * vIn; }
#endif`)
  }
  m.customProgramCacheKey = () => 'fir' + (far ? 1 : 0)
  return m
}
const made = new Map()
/** One tree a metre tall, foot at the origin. */
function shape(seed, tier) {
  const key = seed + '/' + tier; if (made.has(key)) return made.get(key)
  const r = rng(seed), pos = [], nor = [], uv = [], col = [], put = (p, n, u, v, c) => { pos.push(...p); const l = Math.hypot(...n) || 1; nor.push(n[0] / l, n[1] / l, n[2] / l); uv.push(u, v); col.push(c, c, c) }
  const levels = [17, 20, 24][tier]
  for (let k = 0; k < levels; k++) {
    const q = k / (levels - 1), y = 0.1 + 0.86 * q ** 0.92, R = 0.235 * (1 - q) ** 0.82 * r(0.86, 1.1) + 0.016, n = Math.round(8 - 4 * q), a0 = r(6.28)
    for (let i = 0; i < n; i++) {
      const a = a0 + (i / n) * 6.283 + r(-0.25, 0.25), l = R * r(0.78, 1.14), tilt = -0.42 + 0.95 * q ** 1.6 + r(-0.12, 0.12), w = l * 0.3 + 0.006, C = Math.cos(a), S = Math.sin(a), Y = y + r(-0.014, 0.014)
      const P = (t, s) => { const d = l * t; return [C * d - S * w * s, Y + d * Math.sin(tilt) - l * 0.16 * t * t - Math.abs(s) * w * 0.42, S * d + C * w * s] }, N = (t, s) => [C * (0.5 + 0.4 * t) - S * s * 0.45, 0.72, S * (0.5 + 0.4 * t) + C * s * 0.45]
      for (const s of [-1, 1]) { const v = (t, e) => put(P(t, e), N(t, e), t * 0.98 + 0.01, 0.5 + e * 0.49, 0.18 + 0.82 * t); v(0, 0); v(1, 0); v(1, s); v(0, 0); v(1, s); v(0, s) }
    }
  }
  for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283, b = ((i + 1) / 6) * 6.283, p = (t, y) => { const k = 0.019 * (1 - y * 0.96) * (y < 0.02 ? 1.5 : 1); return [[Math.cos(t) * k, y, Math.sin(t) * k], [Math.cos(t), 0.2, Math.sin(t)], 0.3, 0.5, 0.75] }; for (const [y0, y1] of [[0, 0.03], [0.03, 0.98]]) { put(...p(a, y0)); put(...p(a, y1)); put(...p(b, y1)); put(...p(a, y0)); put(...p(b, y1)); put(...p(b, y0)) } }
  const g = new THREE.BufferGeometry(); for (const [n, a, s] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', col, 3]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, s))
  made.set(key, g); return g
}
/** A pine: bare for two fifths of its height, then whorls of long boughs with sky between them, each lifting at its tip. */
function tall(seed, tier) {
  const key = 'pine' + seed + '/' + tier; if (made.has(key)) return made.get(key)
  const r = rng(seed), pos = [], nor = [], uv = [], col = [], put = (p, n, u, v, c) => { pos.push(...p); const l = Math.hypot(...n) || 1; nor.push(n[0] / l, n[1] / l, n[2] / l); uv.push(u, v); col.push(c, c, c) }
  const rows = [12, 15, 18][tier], bend = r(6.28), stem = (y) => [Math.cos(bend) * 0.012 * Math.sin(y * 3), Math.sin(bend) * 0.012 * Math.sin(y * 3)]
  for (let k = 0; k < rows; k++) { const q = k / (rows - 1), n = Math.round(5.4 - 2.2 * q), a0 = r(6.28)
    for (let i = 0; i < n; i++) {
      const y = 0.4 + 0.585 * q ** 0.9 + r(-0.014, 0.014), a = a0 + (i / n) * 6.283 + r(-0.35, 0.35), l = (0.165 * (1 - q) ** 0.6 * (0.72 + 0.9 * q * (1 - q) * 1.6) + 0.03) * r(0.7, 1.2), tilt = -0.02 + 0.75 * q * q + r(-0.18, 0.18), w = l * 0.46, C = Math.cos(a), S = Math.sin(a), [sx, sz] = stem(y)
      const mid = (t) => { const d = l * t; return [sx + C * d, y + d * Math.sin(tilt) - l * 0.2 * t + l * 0.3 * t * t, sz + S * d] }
      const card = (side, lift) => { const P = (t, s) => { const m = mid(t); return [m[0] - S * w * s * side, m[1] + w * s * lift, m[2] + C * w * s * side] }, N = (t, s) => [C * (0.4 + 0.5 * t) - S * s * side * 0.5, 0.75, S * (0.4 + 0.5 * t) + C * s * side * 0.5]
        for (const [t0, t1] of [[0, 0.5], [0.5, 1]]) { const v = (t, s) => put(P(t, s), N(t, s), t * 0.98 + 0.01, 0.558 + s * 0.43, 0.3 + 0.7 * t * (0.75 + 0.25 * q)); v(t0, -1); v(t1, -1); v(t1, 1); v(t0, -1); v(t1, 1); v(t0, 1) } }
      card(1, 0.22); card(0.15, 0.8)
    }
  }
  for (let i = 0; i < 7; i++) { const A = [i, i + 1].map((j) => (j / 7) * 6.283), p = (t, y, u) => { const k = 0.0125 * (1 - y * 0.9) * (y < 0.02 ? 1.5 : 1), [x, z] = stem(y); return [[x + Math.cos(t) * k, y, z + Math.sin(t) * k], [Math.cos(t), 0.2, Math.sin(t)], u, 0.012 + ((t / 6.283) % 0.5) * 0.16, 0.8] }, Y = [0, 0.03, 0.2, 0.37, 0.54, 0.7, 0.85, 0.99]
    for (let j = 1; j < Y.length; j++) { const a = Y[j - 1], b = Y[j], u = j % 2, w = 1 - u; put(...p(A[0], a, u)); put(...p(A[0], b, w)); put(...p(A[1], b, w)); put(...p(A[0], a, u)); put(...p(A[1], b, w)); put(...p(A[1], a, u)) } }
  const g = new THREE.BufferGeometry(); for (const [n, a, s] of [['position', pos, 3], ['normal', nor, 3], ['uv', uv, 2], ['color', col, 3]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, s))
  made.set(key, g); return g
}
const deep = new THREE.Color('#456042'), pale = new THREE.Color('#84915c'), blue = new THREE.Color('#527467')
const plant = (geo, mat, list) => {
  const m = new THREE.InstancedMesh(geo, mat, list.length), o = new THREE.Object3D(), c = new THREE.Color()
  list.forEach(([x, y, z, h, turn, t], i) => { const w = h * (0.82 + t * 0.4); o.position.set(x, y, z); o.rotation.set(0, turn, 0); o.scale.set(w, h, w); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.copy(deep).lerp(pale, t * t).lerp(blue, (turn * 7) % 1 * 0.5)) })
  m.computeBoundingSphere(); m.userData.air = true; return m
}
/** list: [x, y, z, height, turn, tone 0..1] for each tree. */
export function firs(M, list, tier = 2, pine = false) {
  const g = new THREE.Group(), mat = material(paint()[pine ? 'pine' : 'bough'], '512., 256.'), half = [[], []]; mat.vertexColors = true; list.forEach((t, i) => half[i % 2].push(t))
  half.forEach((l, i) => l.length && g.add(plant((pine ? tall : shape)(9 + i * 4, tier), mat, l))); g.userData.air = true
  return g
}
/** The same for hundreds a long way off. */
export function forest(list, sky) {
  const p = [], n = [], u = [], q = (a) => { const C = Math.cos(a) * 0.25, S = Math.sin(a) * 0.25; for (const [s, y] of [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]]) { p.push(C * s, y, S * s); n.push(C * s * 3, 0.6, S * s * 3); u.push(s * 0.5 + 0.5, y) } }
  q(0); q(Math.PI / 2); const g = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', p, 3], ['normal', n, 3], ['uv', u, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s))
  return plant(g, material(paint().tree, '256., 512.', sky), list)
}
