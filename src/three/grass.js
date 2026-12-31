// The lawn. One blade, drawn many thousand times, and worked out entirely on the graphics chip: where it stands, how it
// bends and what shade it is all follow from its number and two small maps of the ground. Nothing is stored per blade.
//   · the garden is cut into squares; a square out of sight costs nothing. All squares of one level go to the chip in one call
//   · near you every blade is there, with a real curve; further off there are fewer, wider and simpler ones. The extra
//     ones sink into the ground as you walk away and grow back as you come, so there is no line where it changes
//   · blades grow in clumps that share a height, a lean and a shade, as real grass does
//   · wind is two layers of drifting noise, one bending the other, so gusts roll across it
import * as THREE from 'three'
import { fbm } from './geo'
import { wx, foot, GUST, DAYLIT, WHITE, DAPPLE, DOWN } from './weather'
import { GRASS } from './look'

const TILE = 1.5, CLUMP = GRASS.clump, TALL = GRASS.tall
const DENSE = [1275, 1725, 2250] // blades to a square metre at each level; fewer, and a little wider for it
const LODS = [[[3, 5, 5], 1], [[2, 3, 4], 0.62], [[2, 2, 3], 0.38], [[1, 2, 2], 0.23], [[1, 1, 1], 0.14], [[1, 1, 1], 0.09]] // pieces along a blade at each level, share of the blades
const keep = (d) => 1 / (1 + Math.max(0, d - 1.2) * 0.62)
const hash = (i, j, k) => { const s = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return s - Math.floor(s) }

function blade(n) { // x: which edge, y: how far up
  const p = [], ix = []; for (let i = 0; i < n; i++) p.push(-1, i / n, 0, 1, i / n, 0); p.push(0, 1, 0)
  for (let i = 0; i < n - 1; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2) } ix.push(n * 2 - 2, n * 2 - 1, n * 2)
  const g = new THREE.InstancedBufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(p.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3))
  g.setIndex(ix)
  return g
}

const HEAD = GUST + 'uniform float uDap;\n#define N gn' + DAPPLE + /* glsl */ `
uniform float uPix, uN, uWide, uWave; uniform vec4 uFoot[2]; uniform sampler2D tLand, tClump; uniform vec3 uRoot; uniform vec4 uBox;
varying vec3 vTint; varying float vUp, vFar; attribute vec3 aTile; // the square's corner, and how many blades each square has at this level
float gh(float n){ return fract(sin(n) * 43758.5453); }
`
const GROW = /* glsl */ `
vec3 grown = vec3(0.); vec3 objectNormal = vec3(0., 1., 0.); vTint = vec3(0.); vUp = position.y; vFar = 1.;
{ vec2 tile = aTile.xy; float id = float(gl_InstanceID % int(aTile.z)), seed = gh(dot(tile, vec2(12.9898, 78.233)));
  vec2 q = fract(vec2(id * .7548776662, id * .5698402910) + vec2(seed, gh(seed * 91.7))) * ${TILE.toFixed(2)}, at = tile + q, uv0 = (at - uBox.xy) / uBox.zw;
  vec4 land = texture2D(tLand, uv0), cl = texture2D(tClump, uv0);
  float r1 = gh(id * 1.13 + seed * 7.), r2 = gh(id * 2.71 + seed * 3.), r3 = gh(id * 3.37 + seed * 5.), r4 = gh(id * 4.91 + seed * 11.);
  at += (cl.xy - .5) * ${(CLUMP * 2 * 0.4).toFixed(3)} * r3;
  vec3 base = vec3(at.x, land.g * .5 - .25 - .012, at.y), eye = cameraPosition - uRoot, to = eye - base; float d = length(to);
  float k = 1. / (1. + max(0., d - 1.2) * .62), live = smoothstep(0., .14, k * 1.14 - (id + .5) / uN), H = land.r * ${TALL.toFixed(2)} * (.62 + .62 * r1 * r1 + .22 * r2) * (.68 + .64 * cl.a) * live * smoothstep(-.05, .05, land.a - gh(id * 5.77 + seed * 13.)); // where the lawn is thin, some blades never come up
  if (H > .012) {
    float t = position.y, a = cl.b * 6.2832 + (r2 - .5) * 2.4, s = uWind.z; vec2 f = vec2(sin(a), cos(a));
    // gusts: the slow noise bends the quick one, and both drift the way the wind blows
    float gust = gustAt(at);
    vec2 o = f * (.16 + .5 * r3) + uWind.xy * s * (.1 + .95 * gust) + f.yx * sin(uGust.z * (1. + r4 * .6) + r4 * 6.283 + t * 1.8) * .05 * min(1., s);
    for (int i = 0; i < 2; i++) { vec2 aw = at - uFoot[i].xy; float l = length(aw), p = uFoot[i].w * (1. - smoothstep(.06, uFoot[i].z, l)); o = mix(o, aw / max(l, .03) * .95, p); }
    float L = length(o); if (L > .93) { o *= .93 / L; L = .93; } float up = sqrt(1. - L * L);
    vec3 b = vec3(o.x * .22, up * .64, o.y * .22) * H, c = vec3(o.x, up, o.y) * H, along = normalize(mix(b, c - b, t) + vec3(0., 1e-4, 0.));
    // a blade seen edge-on turns a little to show itself, or the lawn would thin out where you look along it
    vec3 side = vec3(f.y, 0., -f.x), cs = normalize(vec3(to.z, 0., -to.x)); float e = dot(side, cs); side = normalize(mix(side, cs * (e < 0. ? -1. : 1.), .65 * (1. - smoothstep(.1, .75, abs(e)))));
    float w = max((.0024 + .0018 * r2) * uWide / pow(k, .66) * (.8 + H * 1.6), d * uPix * .85) * (1. - .55 * t * t); vFar = smoothstep(1.5, 8., d);
    grown = base + b * 2. * t * (1. - t) + c * t * t + side * position.x * w;
    vec3 n = cross(side, along); if (n.y < 0.) n = -n; n = normalize(n + side * position.x * .6);
    objectNormal = normalize(mix(n, vec3(0., 1., 0.), .62 + .34 * smoothstep(1.2, 7., d)));
    vec3 lush = mix(vec3(.070, .098, .044), vec3(.108, .138, .058), cl.a), sunny = vec3(.17, .235, .06), dry = vec3(.27, .235, .115);
    // four greens, in drifts and tufts: deep blue green, clover, olive, young yellow green. Now and then a dry one
    vec3 cool = vec3(.09, .15, .075), olive = vec3(.18, .198, .07); float drift = gn(at * .55 + 11.), tuft = cl.a + (r4 - .5) * .26 * (1. - .6 * vFar);
    lush *= 1.95; vTint = mix(lush, sunny, clamp(land.b * .75 + (r4 - .5) * .16 * (1. - vFar), 0., .9)); vTint = mix(vTint, cool, .75 * smoothstep(.52, .82, drift * .6 + tuft * .45)); vTint = mix(vTint, olive, .6 * (1. - smoothstep(.12, .38, drift * .5 + tuft * .5))); if (r1 * r2 > .8) vTint = mix(vTint, dry, .6 * (1. - .6 * vFar) * (.4 + .6 * position.y));
    vTint = mix(vTint, dry, .3 * (1. - land.a) * r3);
    float crest = smoothstep(.45, 1.05, gust) * min(1., s * 1.6) * uWave * t; // the back of a bent blade catches the light: that is the wave you see run over a field
    vTint = mix(vTint * (1. + .9 * crest), vec3(.42, .38, .17), .28 * min(1., crest));
    vTint = mix(vTint, vec3(.15, .19, .066), .5 * vFar); // further off the greens come together: a quiet place for the eye, and the detail stays near you
    vTint = mix(vTint, vec3(.15, .205, .066), ${GRASS.soft.toFixed(2)}); // one green, when a calm lawn is wanted
    if (uDap > .01) vTint *= dappled(at + uRoot.xz - base.y * ${DOWN}, uDap);
  } }
#ifdef USE_TANGENT
vec3 objectTangent = vec3(1., 0., 0.);
#endif`

/** land(x, z) → [how tall 0…1, the height of the ground, how sunny a shade 0…1, how thick it stands 0…1]. rect: x0, z0, x1, z1. root: where the garden is in the house. */
export function lawn({ rect: [x0, z0, x1, z1], land, tier, root, y = 0 }) {
  const g = new THREE.Group(); g.position.y = y
  const MAP = tier > 1 ? 256 : 128, W = x1 - x0, D = z1 - z0, a = new Uint8Array(MAP * MAP * 4), b = new Uint8Array(MAP * MAP * 4), byte = (v) => Math.max(0, Math.min(255, Math.round(v * 255)))
  for (let j = 0; j < MAP; j++) for (let i = 0; i < MAP; i++) {
    const x = x0 + ((i + 0.5) / MAP) * W, z = z0 + ((j + 0.5) / MAP) * D, q = (j * MAP + i) * 4, [h, y, s, thick = 1] = land(x, z)
    a[q] = byte(h); a[q + 1] = byte((y + 0.25) * 2); a[q + 2] = byte(s); a[q + 3] = byte(thick)
    // which clump it belongs to: the nearest of a scatter of points
    const ci = Math.floor(x / CLUMP), cj = Math.floor(z / CLUMP); let best = 9, m
    for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) {
      const px = (ci + u + hash(ci + u, cj + v, 1)) * CLUMP, pz = (cj + v + hash(ci + u, cj + v, 2)) * CLUMP, d = Math.hypot(px - x, pz - z)
      if (d < best) { best = d; m = [px - x, pz - z, ci + u, cj + v] }
    }
    b[q] = byte(m[0] / (CLUMP * 2) + 0.5)
    b[q + 1] = byte(m[1] / (CLUMP * 2) + 0.5)
    b[q + 2] = byte((fbm(m[2] * 0.21, m[3] * 0.21, 5, 2) + 0.5) * 0.8 + hash(m[2], m[3], 3) * 0.2)
    b[q + 3] = byte(hash(m[2], m[3], 4))
  }
  const tex = (data, f) => { const t = new THREE.DataTexture(data, MAP, MAP); t.minFilter = t.magFilter = f; t.needsUpdate = true; return t }
  const u = { uWave: wx.uWave, uGust: wx.uGust, uDap: wx.uDap, uDay: wx.uDay, uPix: wx.uPix, uWind: wx.uWind, uWet: wx.uWet, uSnow: wx.uSnow, uFoot: { value: foot }, tLand: { value: tex(a, THREE.LinearFilter) }, tClump: { value: tex(b, THREE.NearestFilter) }, uRoot: { value: new THREE.Vector3(root[0], y, root[1]) }, uBox: { value: new THREE.Vector4(x0, z0, W, D) }, uN: { value: 1 }, uWide: { value: 1 } }
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.8, side: THREE.DoubleSide, envMapIntensity: 0.9 }); mat.userData.alike = mat.userData.sways = true
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u)
    s.vertexShader = HEAD + s.vertexShader.replace('#include <beginnormal_vertex>', GROW).replace('#include <begin_vertex>', 'vec3 transformed = grown;')
    s.fragmentShader = 'uniform float uWet, uSnow; uniform vec4 uDay; varying vec3 vTint; varying float vUp, vFar;\n' + s.fragmentShader
      // dark between the blades, light at the tips; far off that would be finer than a pixel, so it evens out
      .replace('#include <color_fragment>', `diffuseColor.rgb = vTint * mix(mix(vec3(${GRASS.root}), vec3(.98, 1., .8), pow(max(vUp, 0.), 1.15)), vec3(.44, .5, .46) + .62 * vUp, vFar * .8) * mix(1., .92, uWet); ` + DAYLIT + WHITE('smoothstep(-.35, .3, vUp)'))
      .replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0'))
      // sun comes through it when you look toward the light
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
#if NUM_DIR_LIGHTS > 0
{ float toward = pow(max(0., dot(-geometryViewDir, directLight.direction)), 4.); reflectedLight.directDiffuse += directLight.color * diffuseColor.rgb * vec3(1., 1.12, .34) * RECIPROCAL_PI * mix(max(vUp, 0.), .5, vFar) * (.2 + .85 * toward); }
#endif`)
  }
  mat.customProgramCacheKey = () => 'lawn'
  let per = 0, geo = []; const dense = DENSE[tier] * 0.9
  const tiles = [], nx = Math.ceil(W / TILE), nz = Math.ceil(D / TILE)
  /** much: 0 none, 1 as this level has it, up to 1.5. */
  const plant = (much) => {
    geo.forEach((q) => q.dispose()); per = Math.round(dense * much * TILE * TILE); u.uN.value = Math.max(1, per); u.uWide.value = Math.sqrt(1900 / Math.max(1, dense * much)) * GRASS.wide
    geo = LODS.map(([n, k]) => { const q = blade(n[tier]); const n1 = Math.max(1, Math.ceil(per * k)), at = new THREE.InstancedBufferAttribute(new Float32Array(tiles.length * 3), 3, false, n1); at.setUsage(THREE.DynamicDrawUsage); q.setAttribute('aTile', at); q.userData.per = n1; q.instanceCount = 0; return q }); g.visible = much > 0
    geo.forEach((q, l) => { meshes[l].geometry = q }); shown = null; step(0, 0, 0)
  }
  // one mesh for each level of detail, and in it whichever squares are at that level and in view
  const meshes = LODS.map(() => { const m = new THREE.Mesh(undefined, mat); m.receiveShadow = true; m.frustumCulled = false; m.raycast = () => {}; g.add(m); return m })
  let shown = null; const view = new THREE.Frustum(), pv = new THREE.Matrix4(), ball = new THREE.Sphere(new THREE.Vector3(), TILE * 0.71 + 0.6)
  /** Once a frame: which squares to draw, and how finely. cam: leave it out to draw them all, whichever way anyone is looking. */
  const step = (x, h, z, cam) => {
    const up = h - y, seen = []; if (cam) { cam.updateMatrixWorld(); view.setFromProjectionMatrix(pv.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)) }
    tiles.forEach((t, i) => {
      ball.center.set(root[0] + t.x + TILE / 2, y + 0.15, root[1] + t.z + TILE / 2); if (cam && !view.intersectsSphere(ball)) return
      const d = Math.hypot(Math.max(t.x - x, 0, x - t.x - TILE), Math.max(t.z - z, 0, z - t.z - TILE), up), want = Math.min(1, keep(d) * 1.14)
      let l = 0
      while (l < LODS.length - 1 && LODS[l + 1][1] >= want) l++
      seen.push([i, l, d])
    })
    seen.sort((a, b) => a[2] - b[2]); const key = seen.map((s) => s[0] * 8 + s[1]).join(); if (key === shown) return
    shown = key; const n = LODS.map(() => 0)
    for (const [i, l] of seen) geo[l].attributes.aTile.setXYZ(n[l]++, tiles[i].x, tiles[i].z, geo[l].userData.per)
    geo.forEach((q, l) => { q.instanceCount = n[l] * q.userData.per; meshes[l].visible = n[l] > 0; q.attributes.aTile.needsUpdate = true })
  }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
    let any = false; for (let v = 0; v <= 6 && !any; v++) for (let w = 0; w <= 6 && !any; w++) any = land(x0 + (i + w / 6) * TILE, z0 + (j + v / 6) * TILE)[0] > 0.02
    if (!any) continue
    tiles.push({ x: x0 + i * TILE, z: z0 + j * TILE })
  }
  plant(1)
  /** Mown just here, or grown back: for what comes and goes on the lawn. */
  const cut = ([a0, b0, a1, b1], on) => { was ??= a.slice(); for (let j = 0; j < MAP; j++) for (let i = 0; i < MAP; i++) { const x = x0 + ((i + 0.5) / MAP) * W, z = z0 + ((j + 0.5) / MAP) * D, q = (j * MAP + i) * 4; if (x > a0 && x < a1 && z > b0 && z < b1) a[q] = on ? 0 : was[q] } u.tLand.value.needsUpdate = true }
  let was = null
  g.userData = { air: true, plant, cut, step }
  return g
}
