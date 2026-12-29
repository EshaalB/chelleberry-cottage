// The valley the cottage stands in. One height map for the whole of it, made once at the start: foothills with forest on them, then mountains
// with ridges, gullies and snow. The ridges come from noise folded at zero (ridged noise); the gullies from adding less detail where the slope
// is already steep, which is what running water does to rock. About fifteen thousand points, one draw call; the trees on it are another.
import * as THREE from 'three'
import { noise, rng } from './geo'
import { wx } from './weather'
import { forest } from './fir'

const C = [3, 8], IN = 9, OUT = 400, step = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t) }
/** Ridges worn by water: each finer layer counts for less where it is steep already. */
function worn(x, z) {
  let a = 0.55, s = 0, dx = 0, dz = 0; const e = 0.03
  for (let i = 0; i < 7; i++) {
    const f = (u, v) => { const n = 1 - Math.abs(noise(u, v, i * 3.7)); return n * n }, n = f(x, z); dx += f(x + e, z) - n; dz += f(x, z + e) - n
    s += (a * n) / (1 + (dx * dx + dz * dz) * 260); a *= 0.47; const t = x * 1.62 + z * 1.18; z = z * 1.62 - x * 1.18 + 5.3; x = t + 1.7
  }
  return s
}
/** How high the land is, anywhere, in metres above the garden. World x and z. */
export function height(x, z) {
  const dx = x - C[0], dz = z - C[1], r = Math.hypot(dx, dz), a = Math.atan2(dx, dz)
  const hills = step(15, 80, r) * (1 - 0.72 * view(a)) * (7 + 11 * noise(x * 0.021 + 4, z * 0.021, 2) + 4 * noise(x * 0.06, z * 0.06, 5)), near = noise(x * 0.11, z * 0.11, 9) * 0.5 * step(14, 22, r)
  const tall = 0.72 + 0.28 * Math.sin(a * 3 + 1.1) * Math.sin(a * 2 - 0.4), peaks = step(58, 175, r) * (1 - 0.35 * step(280, 400, r)) * tall * (1 - Math.exp((0.12 - worn(x * 0.0092 + 3.1, z * 0.0092 + 1.4)) * 3.4)) * 178 * (0.8 + 0.2 * view(a))
  const below = z < 0 ? (1 - step(38, 58, r)) * 9 * step(0, -10, z) : 0 // in front of the house the hill has its own ground
  return -0.7 + hills + near + Math.max(0, peaks) - below
}
/** The two ways you look out: straight down the garden, and from the bench on the deck. There the hills stay low and the mountains come forward. 0 … 1 */
function view(a) { let m = 0; for (const [q, w] of [[-0.12, 0.42], [3.03, 0.4]]) { const d = Math.atan2(Math.sin(a - q), Math.cos(a - q)) / w; m = Math.max(m, Math.exp(-d * d)) } return m }
let shape, trees
const A = 280, R = 60
function mesh() {
  if (shape) return shape
  const pos = new Float32Array(A * (R + 1) * 3), ao = new Float32Array(A * (R + 1)), ix = [], at = (i, j) => j * A + (i % A)
  for (let j = 0; j <= R; j++) for (let i = 0; i < A; i++) { const r = IN * (OUT / IN) ** (j / R), a = (i / A) * 6.28319, x = C[0] + Math.sin(a) * r, z = C[1] + Math.cos(a) * r; pos.set([x, height(x, z), z], at(i, j) * 3) }
  for (let j = 0; j < R; j++) for (let i = 0; i < A; i++) ix.push(at(i, j), at(i, j + 1), at(i + 1, j), at(i + 1, j), at(i, j + 1), at(i + 1, j + 1))
  // hollows are darker: how far a point lies below what is round it
  const H = (i, j) => pos[at((i + A * 2) % A, Math.min(R, Math.max(0, j))) * 3 + 1]
  for (let j = 0; j <= R; j++) for (let i = 0; i < A; i++) { let s = 0; for (const [u, v] of [[-3, 0], [3, 0], [0, -2], [0, 2], [-2, -1], [2, 1], [-2, 1], [2, -1]]) s += H(i + u, j + v); const r = IN * (OUT / IN) ** (j / R); ao[at(i, j)] = Math.min(1.25, Math.max(0.35, 1 - (s / 8 - H(i, j)) / (r * 0.05))) }
  shape = new THREE.BufferGeometry(); shape.setAttribute('position', new THREE.BufferAttribute(pos, 3)); shape.setAttribute('aOpen', new THREE.BufferAttribute(ao, 1)); shape.setIndex(ix); shape.computeVertexNormals()
  return shape
}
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
  for (let i = 0; i < 14000 && l.length < 5200; i++) {
    const d = 21 + 165 * r() ** 0.8, a = r(6.28319), x = C[0] + Math.sin(a) * d, z = C[1] + Math.cos(a) * d; if (z < -2 && d < 52) continue
    const [h, steep] = read(d, a), open = noise(x * 0.035, z * 0.035, 40); if (steep > 0.42 || h > r(46, 72) || open < -0.34 - 0.3 * r() || (d < 48 && view(a) > r(0.12, 0.5))) continue
    l.push([x, h - 0.4, z, r(4.5, 8.5) * (r() < 0.2 ? 1.55 : 1) * (0.72 + 0.28 * step(24, 60, d)) * (1 - 0.35 * step(30, 58, h)), r(6.28), r()])
  }
  return l
}
export const AIR = `uniform vec3 uTop, uLow, uSun, uSunC;
vec3 air(vec3 c, vec3 to, float y){ float d = length(to); vec3 haze = mix(uLow, uTop, .32) + uSunC * .14 * pow(max(0., dot(to / d, normalize(uSun))), 4.); return mix(c, haze, 1. - exp(-d * .0021 * mix(1.5, .62, smoothstep(0., 90., y)))); }
`
const FRAG = AIR + /* glsl */ `
varying vec3 vP, vN; varying float vOpen; uniform vec3 uHere; uniform float uSnow;
float h1(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float nn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h1(i), h1(i+vec2(1,0)), f.x), mix(h1(i+vec2(0,1)), h1(i+vec2(1,1)), f.x), f.y); }
void main(){
  vec3 to = vP - cameraPosition; float d = length(to), px = d * .0012; vec3 N = normalize(vN);
  float a = nn(vP.xz * .07), b = nn(vP.xz * .31 + a * 3.) * .7 + .3 * nn(vP.xz * 1.3), e = nn(vec2(vP.x + vP.z, vP.y * 1.9) * .24), g = nn(vec2(vP.x - vP.z, vP.y * .6) * 1.1);
  float steep = 1. - N.y, rocky = smoothstep(.3, .52, steep + (b - .5) * .3 + smoothstep(50., 90., vP.y) * .34);
  N = normalize(N + vec3(b - .5, 0., e - .5) * (.25 + .95 * rocky)); // the small shapes the mesh is too coarse for
  vec3 meadow = mix(vec3(.15, .165, .07), vec3(.27, .25, .12), a), wood = vec3(.055, .085, .052) * (.55 + .9 * nn(vP.xz * .9)), rock = mix(vec3(.2, .195, .195), vec3(.42, .39, .36), e * .6 + g * .4) * (.72 + .5 * b);
  float trees = smoothstep(.36, .56, a + .25 * b) * (1. - smoothstep(44., 62., vP.y + (b - .5) * 26.)) * smoothstep(20., 60., length(vP.xz - vec2(3., 8.)));
  vec3 c = mix(mix(meadow, wood, max(trees, smoothstep(70., 120., d) * (1. - smoothstep(40., 58., vP.y + (b - .5) * 30.)) * .85)), rock, rocky);
  float snow = smoothstep(78., 100., vP.y + (b - .5) * 34. + (a - .5) * 20.) * smoothstep(.62, .3, 1. - N.y + (g - .5) * .16);
  c = mix(c, vec3(.78, .82, .88), max(snow, uSnow * smoothstep(.75, .3, steep) * (.7 + .3 * b)));
  float sun = max(0., dot(N, normalize(uSun))), sky = .5 + .5 * N.y; vec3 day = uSunC * 2.7 * sun * smoothstep(.45, 1., vOpen) + (uTop * .62 + uLow * .34) * sky * vOpen;
  c *= day;
  // the air between: it takes the light of what is behind it and gives the sky's instead, more in the valley than on the tops
  c = air(c, to, vP.y);
  gl_FragColor = vec4(c, 1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`
/** sky: the uniforms of the sky over it. p: where the room it is seen from stands, so every room sees the same mountains. */
export function valley(sky, p = [0, 0]) {
  const g = new THREE.Group(), u = { uSnow: wx.uSnow }; for (const k of ['uTop', 'uLow', 'uSun', 'uSunC']) u[k] = sky[k]
  const m = new THREE.Mesh(mesh(), new THREE.ShaderMaterial({ uniforms: u, fog: false, vertexShader: 'attribute float aOpen; varying vec3 vP, vN; varying float vOpen; void main(){ vP = position; vN = normal; vOpen = aOpen; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: FRAG.replace('cameraPosition', '(cameraPosition - uHere)') }))
  u.uHere = { value: new THREE.Vector3() }; m.onBeforeRender = () => u.uHere.value.setFromMatrixPosition(m.matrixWorld)
  const f = forest(stand(), u); f.name = 'far trees'; m.userData.air = f.userData.air = true; m.raycast = f.raycast = () => {}; g.add(m, f); g.position.set(-p[0], 0, -p[1]); g.name = 'valley'
  return g
}
