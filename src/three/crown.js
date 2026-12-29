// The leaves of trees, hedges and climbers. Not leaf by leaf: painted sprigs of about forty leaves on slightly domed cards,
// laid over round clumps. Every card is lit as if it were the clump itself, so a crown has one bright side, one shaded side
// and a ragged leafy edge, the way a painter lays it in. It is also a tenth of the corners single leaves would take.
import * as THREE from 'three'
import { rng } from './geo'
import { wx, GUST, DAYLIT } from './weather'

let art
/** Two sprigs side by side. Red: how light the paint is. Green: where there is a leaf at all (kept out of the alpha, which would leave dark rims). */
function sprigs() {
  if (art) return art
  const S = 512, c = document.createElement('canvas'); c.width = S * 2; c.height = S
  const g = c.getContext('2d'); g.fillStyle = 'rgb(128,0,0)'; g.fillRect(0, 0, S * 2, S)
  for (let v = 0; v < 2; v++) {
    // twigs that fork out from the middle, with leaves all along them: gaps show between, as on a real branch
    const r = rng(41 + v * 7), list = [], twigs = []
    for (let i = 0; i < 13; i++) { const a = i * 2.39996 + r(-0.2, 0.2), l = r(0.3, 0.45), bend = r(-0.7, 0.7); twigs.push([a, l, bend]); for (let j = 0; j < 30; j++) { const q = 0.06 + 0.94 * (j / 29), b = a + bend * q * q, s = j % 2 ? 1 : -1; list.push([Math.cos(b) * l * q, Math.sin(b) * l * q, b + s * r(0.5, 1.15), r(0.046, 0.07) * (1.1 - q * 0.3), r(1) - q * 0.35]) } }
    for (let i = 0; i < 90; i++) { const q = Math.sqrt(r()) * 0.27, a = r(6.283); list.push([Math.cos(a) * q, Math.sin(a) * q, a + r(-1, 1), r(0.05, 0.07), -1]) } // and the ones underneath, in the shade
    list.sort((p, q) => p[4] - q[4])
    g.strokeStyle = 'rgb(60,255,0)'; g.lineWidth = 3; for (const [a, l, bend] of twigs) { g.beginPath(); g.moveTo((v + 0.5) * S, S / 2); for (let q = 0.1; q <= 0.95; q += 0.1) g.lineTo((v + 0.5 + Math.cos(a + bend * q * q) * l * q) * S, (0.5 + Math.sin(a + bend * q * q) * l * q) * S); g.stroke() }
    list.forEach(([x, y, a, l], n) => {
      const tone = 62 + (n / list.length) * 112 + r(-26, 26), w = l * r(0.27, 0.36)
      g.save(); g.translate((v + 0.5 + x) * S, (0.5 + y) * S); g.rotate(a); g.scale(S, S)
      const half = (s, t) => { g.fillStyle = `rgb(${Math.round(Math.max(0, Math.min(255, t)))},255,0)`; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(l * 0.25, s * w * 1.3, l * 0.6, s * w * 1.05, l, 0); g.closePath(); g.fill() }
      half(1, tone - 16); half(-1, tone + 16); g.restore()
    })
  }
  art = new THREE.CanvasTexture(c); art.colorSpace = THREE.NoColorSpace; art.anisotropy = 4; art.generateMipmaps = true; art.minFilter = THREE.LinearMipmapLinearFilter
  return art
}
const VERT = /* glsl */ `
vec4 mvPosition = instanceMatrix * vec4(transformed, 1.);
{ vec3 b = instanceMatrix[3].xyz; float own = fract(sin(dot(b.xz + b.y, vec2(12.98, 78.23))) * 437.5) * 6.283, wv = gustAt(b.xz), s = uWind.z;
  mvPosition.xz += uWind.xy * s * (.012 + .05 * wv) * uSwing; mvPosition.y -= s * wv * .02 * uSwing;
  mvPosition.xyz += aOut * sin(uGust.z * (1.6 + own * .12) + own + position.x * 5.) * s * .035 * length(instanceMatrix[0].xyz);
  vSprig = vec2((uv.x + step(.5, fract(own * 7.1))) * .5, uv.y); vDeep = aDeep; }
mvPosition = modelViewMatrix * mvPosition; gl_Position = projectionMatrix * mvPosition;`
const HOLES = /* glsl */ `
vec4 sp = texture2D(uArt, vSprig); vec2 spx = fwidth(vSprig) * vec2(1024., 512.); diffuseColor.a = sp.g * (1. + .18 * max(0., log2(max(spx.x, spx.y)) - .6)); // far off the holes close, so a crown never thins out`
const head = (kind) => `${kind === 'depth' ? GUST.replace('uniform vec4 uDay;', '') : GUST}attribute vec3 aOut; attribute float aDeep; uniform float uSwing; varying vec2 vSprig; varying float vDeep;\n`

function material(swing) {
  const u = { uArt: { value: sprigs() }, uWind: wx.uWind, uGust: wx.uGust, uDay: wx.uDay, uSnow: wx.uSnow, uSwing: { value: swing } }
  const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, alphaTest: 0.5, alphaToCoverage: true })
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u)
    s.vertexShader = head() + s.vertexShader.replace('#include <defaultnormal_vertex>', 'vec3 transformedNormal = normalMatrix * aOut;').replace('#include <project_vertex>', VERT)
    s.fragmentShader = 'uniform sampler2D uArt; uniform vec4 uDay; uniform float uSnow; varying vec2 vSprig; varying float vDeep;\n' + s.fragmentShader
      .replace('#include <map_fragment>', HOLES + `
{ vec3 f = cross(dFdx(vViewPosition), dFdy(vViewPosition)); diffuseColor.a *= smoothstep(.04, .26, abs(dot(normalize(f), normalize(vViewPosition)))); } // a card seen edge on is a line, not a leaf`)
      .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.; vec3 normal = normalize(vNormal), nonPerturbedNormal = normal;')
      .replace('#include <color_fragment>', `#include <color_fragment>
{ float up = (vec4(normalize(vNormal), 0.) * viewMatrix).y, l = up * .5 + .5;
#if NUM_DIR_LIGHTS > 0
  l = smoothstep(-.55, .75, dot(normalize(vNormal), directionalLights[0].direction) + (sp.r - .5) * .7);
#endif
  // the shaded side leans to blue green and the lit side to yellow: two washes of paint, the leaves breaking the edge between them
  diffuseColor.rgb *= mix(vec3(.64, .76, .78), vec3(1.06, 1.04, .9), l) * (.4 + 1.2 * sp.r) * mix(.66, 1.04, vDeep);
  ${DAYLIT}
  diffuseColor.rgb = mix(diffuseColor.rgb * mix(vec3(1.), vec3(.72, .8, .95), uSnow), vec3(.56, .63, .76) * (.8 + .4 * sp.r), uSnow * smoothstep(-.3, .3, up + (sp.r - .5) * .7) * (.55 + .45 * vDeep)); }`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
reflectedLight.indirectDiffuse += diffuseColor.rgb * .34 * uDay.g; // light that has come through the other leaves: the inside is never black
#if NUM_DIR_LIGHTS > 0
{ float toward = max(0., dot(-normalize(vViewPosition), directionalLights[0].direction)); reflectedLight.directDiffuse += directionalLights[0].color * diffuseColor.rgb * vec3(1.1, 1., .62) * RECIPROCAL_PI * (1. - .75 * uSnow) * (.05 * vDeep + .3 * pow(toward, 5.) * vDeep); } // sun coming through from behind
#endif`)
  }
  m.customProgramCacheKey = () => 'sprig'
  const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide, alphaTest: 0.5 })
  d.onBeforeCompile = (s) => { Object.assign(s.uniforms, u); s.vertexShader = head('depth') + s.vertexShader.replace('#include <project_vertex>', VERT); s.fragmentShader = 'uniform sampler2D uArt; varying vec2 vSprig; varying float vDeep;\n' + s.fragmentShader.replace('#include <map_fragment>', HOLES) }
  d.customProgramCacheKey = () => 'sprig-depth'
  return [m, d]
}
/** A card: domed a little, so it never looks like a sheet of paper. */
function card(n) {
  const g = new THREE.PlaneGeometry(1, 1, n, n), p = g.attributes.position; g.deleteAttribute('normal')
  if (n > 1) for (let i = 0; i < p.count; i++) p.setZ(i, -(p.getX(i) ** 2 + p.getY(i) ** 2) * 0.42)
  return g
}
/**
 * clumps: [[x, y, z], [rx, ry, rz], shaded colour, lit colour]. size: how wide a sprig is, in metres. thick: how many times over the clump is covered.
 * swing: how far the wind carries them.
 */
export function crowns(clumps, { size, thick = 1.5, tier = 2, cast = false, seed = 5, swing = 1, bend = 2 }) {
  const r = rng(seed), k = [0.6, 0.8, 1][tier], S = size / Math.sqrt(k), list = []
  for (const [c, R, a, b] of clumps) {
    const area = 4 * Math.PI * ((R[0] * R[1]) ** 1.6 / 3 + (R[0] * R[2]) ** 1.6 / 3 + (R[1] * R[2]) ** 1.6 / 3) ** (1 / 1.6), n = Math.max(3, Math.round((area / (size * size * 0.62)) * thick * k))
    for (let i = 0; i < n; i++) {
      const y = 1 - (2 * (i + 0.5)) / n, q = Math.sqrt(1 - y * y), t = i * 2.39996 + r(0.6), d = i % 4 ? r(0.78, 1.02) : r(0.02, 0.62) // a few right in the middle, so the limb that carries the clump never ends in thin air
      list.push([c, R, [Math.cos(t) * q, y, Math.sin(t) * q], d, a, b])
    }
  }
  const g = card(tier && bend > 1 ? 2 : 1), out = new Float32Array(list.length * 3), deep = new Float32Array(list.length), [mat, depth] = material(swing)
  const m = new THREE.InstancedMesh(g, mat, list.length), o = new THREE.Object3D(), n = new THREE.Vector3(), e = new THREE.Vector3(), col = new THREE.Color(), lit = new THREE.Color()
  list.forEach(([c, R, v, d, a, b], i) => {
    o.position.set(c[0] + v[0] * R[0] * d, c[1] + v[1] * R[1] * d, c[2] + v[2] * R[2] * d); n.set(v[0] / R[0], v[1] / R[1], v[2] / R[2]).normalize()
    e.copy(n).add(new THREE.Vector3(r(-0.62, 0.62), r(-0.5, 0.62), r(-0.62, 0.62))).add(o.position); o.lookAt(e); o.rotateZ(r(6.28)); o.scale.setScalar(S * r(0.82, 1.25)); o.updateMatrix(); m.setMatrixAt(i, o.matrix)
    n.y += 0.18; n.normalize().toArray(out, i * 3); deep[i] = Math.min(1, Math.max(0, (d - 0.3) / 0.6)) * (0.72 + 0.28 * Math.min(1, v[1] * 0.5 + 0.75))
    m.setColorAt(i, col.set(a).lerp(lit.set(b), Math.min(1, Math.max(0, 0.32 + v[1] * 0.3 + r(-0.28, 0.42)))))
  })
  g.setAttribute('aOut', new THREE.InstancedBufferAttribute(out, 3)); g.setAttribute('aDeep', new THREE.InstancedBufferAttribute(deep, 1))
  m.castShadow = cast; m.receiveShadow = false; m.customDepthMaterial = depth; m.userData.air = true; m.userData.whole = true; m.computeBoundingSphere(); m.frustumCulled = false; return m
}
