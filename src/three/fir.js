// Firs and pines. A stem with whorls of boughs on it: each bough a small tent of two cards that carry real twigs, photographed (tools/build-leaves.mjs).
// Close by a tree is about five hundred triangles. Up the mountainsides it is one card that turns to face you, with a picture of that same tree and which way
// each part of it faces (tools/build-forest.mjs), so the sun still finds its lit side.
import * as THREE from 'three'
import { nature } from './nature'
import { shape, tall } from './conifer'
import { wx, GUST, DAYLIT } from './weather'
import { AIR } from './land'

function material(map, size, far, card = Boolean(far)) { // far: the uniforms of the sky, for the air in front of a tree a long way off. card: a flat picture of one, not boughs
  const m = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide, alphaTest: 0.5, alphaToCoverage: true, fog: !far })
  const u = { ...far, uArt: { value: map }, uDay: wx.uDay, uSnow: wx.uSnow, uWind: wx.uWind, uGust: wx.uGust }
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u)
    s.vertexShader = GUST + 'varying vec2 vQ; varying float vIn; varying vec3 vFrom, vR, vU;\n' + s.vertexShader
      .replace('#include <begin_vertex>', `vec3 transformed = position; vQ = uv; ${card ? 'vQ.x = (vQ.x * .96 + .02 + floor(fract(sin(dot(instanceMatrix[3].xz, vec2(12.9898, 78.233))) * 437.585) * 4.)) * .25;' : ''} vIn = ${card ? '.75' : 'color.r'};`)
      .replace('#include <project_vertex>', `vec4 mvPosition = instanceMatrix * vec4(transformed, 1.); ${card ? `{ vec3 b = instanceMatrix[3].xyz, to = cameraPosition - (modelMatrix * vec4(b, 1.)).xyz, side = normalize(vec3(to.z, 0., -to.x)) * (fract(b.x * 3.7) < .5 ? 1. : -1.); mvPosition.xyz = b + side * position.x * length(instanceMatrix[0].xyz) + vec3(0., position.y * length(instanceMatrix[1].xyz), 0.); vR = (viewMatrix * vec4(side, 0.)).xyz; vU = viewMatrix[1].xyz; }` : 'vR = vU = vec3(0.);'} { float g = gustAt(instanceMatrix[3].xz * .4), t = position.y * position.y; mvPosition.xz += uWind.xy * uWind.z * t * (.1 + .32 * g); ${far ? '' : 'mvPosition.y += sin(uGust.z * 1.3 + position.x * 40. + position.z * 31.) * uWind.z * .05 * length(position.xz) * 4.;'} }
vFrom = mvPosition.xyz; mvPosition = modelViewMatrix * mvPosition; gl_Position = projectionMatrix * mvPosition;`).replace('#include <color_vertex>', '#ifdef USE_INSTANCING_COLOR\n vColor = instanceColor;\n#endif')
    s.fragmentShader = (far ? AIR : '') + 'uniform sampler2D uArt; uniform vec4 uDay; uniform float uSnow; varying vec2 vQ; varying float vIn; varying vec3 vFrom, vR, vU;\n' + s.fragmentShader
      .replace('#include <opaque_fragment>', far ? 'outgoingLight = air(outgoingLight, (vFrom - cameraPosition) * 1.08, vFrom.y);' + (card ? ' outgoingLight = mix(outgoingLight, mix(uLow, uTop, .4) * vec3(.9, .95, 1.08), (1. - smoothstep(.05, .7, vQ.y)) * smoothstep(38., 85., length(vFrom - cameraPosition)) * min(.55, .42 * uDense)); /* mist about their feet: each row stands dark against the one behind */' : '') + '\n#include <opaque_fragment>' : '#include <opaque_fragment>')
      .replace('#include <map_fragment>', `vec4 sp = texture2D(uArt, vQ); { vec2 q = fwidth(vQ) * vec2(${size}); diffuseColor.a = sp.g * (1. + ${card ? '.1' : '.09'} * max(0., log2(max(q.x, q.y)))); }
vec3 nn = ${card ? 'vec3(0.); { float x = sp.b * 2. - 1.; vec3 f = cross(vR, vU); f *= sign(dot(f, vViewPosition)); nn = normalize(vR * x + vU * .42 + f * sqrt(max(0., 1. - x * x))); sp.b = 0.; }' : 'normalize(vNormal);'}`)
      .replace('#include <normal_fragment_begin>', 'float faceDirection = 1.; vec3 normal = nn, nonPerturbedNormal = normal;')
      .replace('#include <color_fragment>', `diffuseColor.rgb *= vColor;
{ float up = (vec4(nn, 0.) * viewMatrix).y; vec3 bark = vec3(.13, .095, .07) * (.5 + 1.4 * sp.r);
  float lit = up * .5 + .5;
#if NUM_DIR_LIGHTS > 0
  lit = smoothstep(-.7, .8, dot(nn, directionalLights[0].direction) + (sp.r - .4) * .5);
#endif
  diffuseColor.rgb = mix(diffuseColor.rgb * mix(vec3(.82, .92, .96), vec3(.96, .97, .92), lit) * (.72 + .66 * sp.r), bark, sp.b) * mix(.5, 1.1, vIn); // darker in by the stem, and blue rather than black where the sun is behind it
  ${DAYLIT}
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.6, .67, .78), uSnow * smoothstep(.35, .75, sp.r + up * .3) * (.3 + .6 * vIn)); }`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
reflectedLight.indirectDiffuse += diffuseColor.rgb * vec3(.6, .8, 1.05) * uDay.g; // what the sky and the other boughs send in
#if NUM_DIR_LIGHTS > 0
{ float t = pow(max(0., dot(-normalize(vViewPosition), directionalLights[0].direction)), 4.); reflectedLight.directDiffuse += directionalLights[0].color * diffuseColor.rgb * RECIPROCAL_PI * vec3(1.1, 1., .7) * .22 * t * vIn;
  float edge = smoothstep(.15, .85, dot(nn, directionalLights[0].direction)) * smoothstep(.45, .95, vIn); reflectedLight.directDiffuse += directionalLights[0].color * vec3(.022, .026, .004) * edge; } // the tips of the boughs that face the sun glow lime and gold
#endif`)
  }
  m.customProgramCacheKey = () => 'fir' + (far ? 1 : 0) + (card ? 1 : 0) + size
  return m
}
const deep = new THREE.Color('#2a4a3c'), pale = new THREE.Color('#5c8146'), blue = new THREE.Color('#2f5552') // dark and cool in the mass: the sun picks out the edges
const plant = (geo, mat, list, wide = 1.18) => {
  const m = new THREE.InstancedMesh(geo, mat, list.length), o = new THREE.Object3D(), c = new THREE.Color()
  list.forEach(([x, y, z, h, turn, t], i) => { const own = (turn * 13.7) % 1, w = h * (0.82 + t * 0.4) * (0.8 + own * 0.42) * wide; o.position.set(x, y, z); o.rotation.set((own - 0.5) * 0.09, turn, ((own * 7) % 1 - 0.5) * 0.09); // slim ones and broad ones, none quite upright
     o.scale.set(w, h, w); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.copy(deep).lerp(pale, t * t).lerp(blue, (turn * 7) % 1 * 0.5)) })
  m.computeBoundingSphere(); m.userData.air = true; return m
}
/** list: [x, y, z, height, turn, tone 0..1] for each tree. */
export function firs(M, list, tier = 2, pine = false, sky) {
  const g = new THREE.Group(), mat = material(nature[pine ? 'pine' : 'bough'], '512., 256.', sky, false), kinds = [[], [], []]; mat.vertexColors = true; list.forEach((t, i) => kinds[i % 3].push(t))
  kinds.forEach((l, i) => l.length && g.add(plant((pine ? tall : shape)(9 + i * 4, tier), mat, l, sky ? 0.86 : 1))); g.userData.air = true
  return g
}
/** The same for hundreds a long way off. */
export function forest(list, sky) {
  const p = [], n = [], u = [], q = (a) => { const C = Math.cos(a) * 0.27, S = Math.sin(a) * 0.27; for (const [s, y] of [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]]) { p.push(C * s, y, S * s); n.push(C * s * 3, 0.6, S * s * 3); u.push(s * 0.5 + 0.5, y) } }
  q(0); const g = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', p, 3], ['normal', n, 3], ['uv', u, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s))
  return plant(g, material(nature.trees, '1024., 512.', sky), list, 0.82) // narrow spires
}
