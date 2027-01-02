// The valley the cottage stands in: foothills with forest on them, then mountains with sharp ridges, branching gullies and snow. The land was worn down by water
// once, by tools/build-valley.mjs, and arrives as a list of heights and one picture of the finer shape. Fifty-seven thousand points, one draw call; the trees are another.
import * as THREE from 'three'
import { noise, rng } from './geo'
import { wx } from './weather'
import { forest, firs } from './fir'
import { detail } from './geo'
import { nature } from './nature'
import { C, IN, OUT, A, R, HIGH, view } from './valley'
import { GARDEN } from './garden'
import { toWorld } from './plan'

const step = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t) }
let shape, trees
function mesh() {
  if (shape) return shape
  const pos = new Float32Array(A * (R + 1) * 3), ix = [], at = (i, j) => j * A + (i % A), h = nature.heights
  for (let j = 0; j <= R; j++) { const r = IN * (OUT / IN) ** (j / R); for (let i = 0; i < A; i++) { const a = (i / A) * 6.283185, q = at(i, j); pos[q * 3] = C[0] + Math.sin(a) * r; pos[q * 3 + 1] = (h[q] / 65535) * (HIGH + 20) - 20; pos[q * 3 + 2] = C[1] + Math.cos(a) * r } }
  // this land runs on under the garden, 0.7 m down: it dips below the pond, or it lies across it like a lid
  { const [px, pz, a, b] = GARDEN.pond, [wx0, wz0] = toWorld('garden', px, pz), R0 = Math.max(a, b) * 1.25; for (let q = 0; q < pos.length; q += 3) { const d = Math.hypot(pos[q] - wx0, pos[q + 2] - wz0); if (d < R0 + 0.7) pos[q + 1] -= 2 * (1 - step(R0, R0 + 0.7, d)) } }
  for (let j = 0; j < R; j++) for (let i = 0; i < A; i++) ix.push(at(i, j), at(i, j + 1), at(i + 1, j), at(i + 1, j), at(i, j + 1), at(i + 1, j + 1))
  shape = new THREE.BufferGeometry(); shape.setAttribute('position', new THREE.BufferAttribute(pos, 3)); shape.setIndex(ix); shape.computeVertexNormals()
  return shape
}
/** How high the land is, anywhere, in metres above the garden. World x and z. */
export const height = (x, z) => { mesh(); const dx = x - C[0], dz = z - C[1]; return read(Math.max(IN, Math.hypot(dx, dz)), (Math.atan2(dx, dz) + 6.283185) % 6.283185)[0] }
/** The same land read off the mesh, which costs nothing: [height, how steep]. */
function read(d, a) {
  const p = shape.attributes.position.array, n = shape.attributes.normal.array, j = Math.min(R - 1, Math.max(0, Math.log(d / IN) / Math.log(OUT / IN) * R)), i = (a / 6.28319) * A, j0 = Math.floor(j), i0 = Math.floor(i), u = i - i0, v = j - j0
  const H = (x, y) => p[((j0 + y) * A + ((i0 + x) % A)) * 3 + 1]
  return [(H(0, 0) * (1 - u) + H(1, 0) * u) * (1 - v) + (H(0, 1) * (1 - u) + H(1, 1) * u) * v, 1 - n[(j0 * A + (i0 % A)) * 3 + 1]]
}
/** Where the forest grows: on what is neither too steep nor too high, thick in the hollows, with meadows left open. */
function stand() {
  if (trees) return trees
  const r = rng(202), l = []; trees = l
  const most = detail.k >= 1 ? 20000 : 12000
  for (let i = 0; i < most * 3 && l.length < most; i++) {
    const d = 21 + 165 * r() ** 0.85, a = r(6.28319), x = C[0] + Math.sin(a) * d, z = C[1] + Math.cos(a) * d
    const [h, steep] = read(d, a), open = noise(x * 0.035, z * 0.035, 40); if (steep > 0.36 || h > r(40, 66) || open < -0.72 - 0.2 * r() || (d < 48 && view(a) > r(0.12, 0.5))) continue
    if (d > 44 && Math.sin((d + 26 * noise(x * 0.018, z * 0.018, 40)) * 0.185) < -0.35) continue // rows of forest, with gaps between for the mist to lie in
    l.push([x, h - 0.4, z, r(5, 10) * (r() < 0.18 ? 1.7 : 1) * (0.72 + 0.28 * step(24, 60, d)) * (1 - 0.35 * step(30, 58, h)), r(6.28), r()])
  }
  return l
}
export const AIR = `uniform vec3 uTop, uLow, uSun, uSunC; uniform float uMist, uDense;
float fog1(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float fog3(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(fog1(i), fog1(i + vec2(1., 0.)), f.x), mix(fog1(i + vec2(0., 1.)), fog1(i + vec2(1., 1.)), f.x), f.y); }
vec3 air(vec3 c, vec3 to, float y){ float d = length(to), toSun = max(0., dot(to / d, normalize(uSun)));
  // distance has colour: cool blue between the near ridges, turning to the light of the horizon far off
  vec3 horizon = mix(uLow, uTop, .14) + uSunC * .17 * pow(toSun, 3.), deep = mix(uTop, uLow, .08) * vec3(.62, .76, 1.08);
  vec3 haze = mix(deep, horizon, smoothstep(100., 260., d));
  float thin = 1. - exp(-max(0., d - 22.) * .0036 * uDense * mix(1.45, .3, smoothstep(5., 85., y))); // the peaks stay sharp
  c = mix(c, haze, thin);
  // and it pools in the valleys, so each line of trees stands dark against the pale one behind it
  vec2 at = to.xz, q = at * .03 + vec2(y * .02, -y * .015); float puff = fog3(q) * .65 + fog3(q * 2.6 + 7.1) * .35;
  float pool = (1. - smoothstep(-2., 17. + 20. * puff, y)) * smoothstep(40., 105., d);
  return mix(c, mix(deep, horizon, .42), clamp(pool * uDense * (.24 + uMist), 0., .6)); }
`
const FRAG = AIR + /* glsl */ `
varying vec3 vP, vN; uniform vec3 uHere; uniform float uSnow, uCover; uniform sampler2D tShape, tRock;
float h1(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float nn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h1(i), h1(i+vec2(1,0)), f.x), mix(h1(i+vec2(0,1)), h1(i+vec2(1,1)), f.x), f.y); }
void main(){
  vec3 to = vP - cameraPosition; float d = length(to); vec2 rel = vP.xz - vec2(${C[0]}., ${C[1]}.); float r = length(rel);
  // the finer shape: which way it faces and how much sky it sees. The seam where the circle closes would blur, so the slopes are worked out by hand
  vec2 uv = vec2(atan(rel.x, rel.y) / 6.283185, log(r / ${IN}.) / ${Math.log(OUT / IN).toFixed(5)}); float w = fwidth(fract(uv.x)), w2 = fwidth(fract(uv.x + .5)); vec3 s = textureGrad(tShape, uv, vec2(min(w, w2), 0.), vec2(0., fwidth(uv.y))).xyz;
  vec2 n = (s.xy - .502) * 2.; vec3 N = normalize(vec3(n.x, sqrt(max(.02, 1. - dot(n, n))), n.y)); N = normalize(mix(normalize(vN), N, smoothstep(24., 46., r))); float open = mix(1., s.z, smoothstep(24., 46., r));
  float a = nn(vP.xz * .05), b = nn(vP.xz * .21 + a * 3.), steep = 1. - N.y;
  // real rock, laid on from the three sides, twice over at different sizes so that it never repeats
  vec3 k = pow(abs(N), vec3(4.)); k /= k.x + k.y + k.z; vec3 q = vP * .034, q2 = vP.yzx * .0113 + .37;
  vec3 rk = texture2D(tRock, q.zy).rgb * k.x + texture2D(tRock, q.xz).rgb * k.y + texture2D(tRock, q.xy).rgb * k.z, rl = texture2D(tRock, q2.xy).rgb * k.x + texture2D(tRock, q2.yz * 1.1).rgb * k.y + texture2D(tRock, q2.zx).rgb * k.z;
  float g = mix(.38, dot(rk, vec3(.333)), .45), g2 = mix(.38, dot(rl, vec3(.333)), .45), bump = g * .6 + g2 * .4; 
  N = normalize(N + normalize(vec3(rk.r - rl.g, 0., rk.g - rl.r) + 1e-4) * (g - g2) * .9); // small ledges catch the light on their own
  float rocky = smoothstep(.17, .36, steep + (g2 - .38) * .5 + smoothstep(58., 100., vP.y) * .16);
  vec3 stone = mix(vec3(.15, .155, .17), vec3(.40, .385, .37), smoothstep(.12, .62, bump)) * (.8 + .4 * a);
  vec3 meadow = mix(vec3(.105, .135, .045), vec3(.215, .215, .085), a * .6 + b * .4) * (.55 + 1.1 * g), wood = vec3(.036, .058, .034) * (.5 + 1. * nn(vP.xz * .9));
  float trees = smoothstep(.3, .5, a + .3 * b) * (1. - smoothstep(38., 58., vP.y + (b - .5) * 26.)) * smoothstep(20., 60., r);
  vec3 c = mix(mix(meadow, wood, max(trees, smoothstep(90., 160., r) * (1. - smoothstep(34., 54., vP.y + (b - .5) * 26.)) * .9) * (1. - smoothstep(.3, .42, steep))), stone, rocky);
  // snow lies on the ledges and in the gullies high up, and slides off whatever is steep
  float snow = smoothstep(66., 96., vP.y + (b - .5) * 30. + (g2 - .4) * 60. + (1. - open) * 34.) * smoothstep(.46, .26, steep + (g - .4) * .34);
  c = mix(c, vec3(.74, .79, .87), max(snow, uSnow * smoothstep(.62, .3, steep) * (.7 + .3 * b)));
  float cloud = mix(1., smoothstep(.3, .62, nn(vP.xz * .009 + vec2(2.3, 7.1)) * .7 + .3 * nn(vP.xz * .03)), .5 * uCover); // the shadows of clouds lie across it
  float sun = max(0., dot(N, normalize(uSun))), sky = .5 + .5 * N.y; vec3 day = uSunC * 3.3 * sun * cloud * smoothstep(.3, .75, open) + (uTop * .62 + uLow * .26) * sky * open * open;
  c = air(c * day, to, vP.y); // the air between takes the light of what is behind it and gives the sky's instead, more in the valley than on the tops
  gl_FragColor = vec4(c, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`
/** sky: the uniforms of the sky over it. p: where the room it is seen from stands, so every room sees the same mountains. */
export function valley(sky, p = [0, 0]) {
  const g = new THREE.Group(), u = { uSnow: wx.uSnow, uMist: wx.uMist, uDense: wx.uDense, uCover: sky.uCloud, tShape: { value: nature.valley }, tRock: { value: nature.rock } }; for (const k of ['uTop', 'uLow', 'uSun', 'uSunC']) u[k] = sky[k]
  const m = new THREE.Mesh(mesh(), new THREE.ShaderMaterial({ uniforms: u, fog: false, vertexShader: 'varying vec3 vP, vN; void main(){ vP = position; vN = normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: FRAG.replace('cameraPosition', '(cameraPosition - uHere)') }))
  u.uHere = { value: new THREE.Vector3() }; m.onBeforeRender = () => u.uHere.value.setFromMatrixPosition(m.matrixWorld)
  // the ones nearest you are real trees with boughs; only those beyond are flat pictures
  const near = detail.k >= 1 /* High only */ ? stand().filter(([x, , z]) => Math.hypot(x - C[0], z - C[1]) < 32) : [], f = forest(near.length ? stand().filter((t) => !near.includes(t)) : stand(), u); f.name = 'far trees'; if (near.length) { for (const [level, some] of [[3, near.filter(([x, , z]) => Math.hypot(x - C[0], z - C[1]) < 24)], [1, near.filter(([x, , z]) => Math.hypot(x - C[0], z - C[1]) >= 24)]]) if (some.length) { const n = firs(null, some, level, false, u); n.traverse((o) => { o.raycast = () => {} }); g.add(n) } }; m.userData.air = f.userData.air = true; m.raycast = f.raycast = () => {}; g.add(m, f); g.position.set(-p[0], 0, -p[1]); g.name = 'valley'
  return g
}
