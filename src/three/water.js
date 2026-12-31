// Water, in one place: standing in a bath or a pond, running from a tap, landing, going down a drain, and the light it throws.
import * as THREE from 'three'
import { time } from './fx'
import { wx, rip, RINGS, GUST, SKY } from './weather'

const PI = Math.PI
/**
 * Standing water on a disc. It is clear looked straight down into and a mirror along the surface, deeper in the middle
 * than at the rim, and answers to whatever touches it. out: wind and rain reach it. fall: it is always being rained on (a shower).
 * Everything that differs is a uniform, so the whole house shares one program.
 */
export function water(color, opacity, scale = 1, out = false, { deep = color, fall = 0, shiver = 1 } = {}) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.035, transparent: true, opacity, envMapIntensity: 1.7, side: out ? THREE.DoubleSide : THREE.FrontSide }) // the pond is also seen from under it
  const u = { uTime: time, uWind: wx.uWind, uFall: wx.uFall, uDap: wx.uDap, uRip: { value: rip }, uScale: { value: scale }, uOut: { value: out ? 1 : 0 }, uPour: { value: fall }, uShiver: { value: shiver }, uDeep: { value: new THREE.Color(deep) }, uHit: { value: new THREE.Vector2(1e4, 1e4) }, uIce: wx.uIce, ...(out && { uGust: wx.uGust, uDay: wx.uDay, uSnow: wx.uSnow, uTall: wx.uTall, uTop: {}, uLow: {}, uStars: {}, uCloud: {}, uSun: {}, uSunC: {} }) }
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u)
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vQ; varying vec2 vW;').replace('#include <project_vertex>', '#include <project_vertex>\nvQ = (modelMatrix * vec4(transformed, 1.)).xyz; vW = uv * 2. - 1.;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vQ; varying vec2 vW; float swell; uniform float uTime, uFall, uScale, uOut, uPour, uShiver, uDap; uniform vec3 uDeep; uniform vec2 uHit; uniform float uIce; uniform vec4 uRip[6];' + RINGS + (out ? GUST + SKY : 'uniform vec3 uWind;'))
      .replace('#include <color_fragment>', `#include <color_fragment>
        float rim = length(vW); ${out ? 'float shallow = smoothstep(.52, .78, rim) * .65 + smoothstep(.86, .97, rim) * .35; diffuseColor.rgb = mix(uDeep, diffuseColor.rgb, shallow); diffuseColor.a *= mix(4.6, .4, shallow);' : 'diffuseColor.rgb = mix(uDeep, diffuseColor.rgb, smoothstep(.15, .95, rim)); diffuseColor.a *= mix(1.25, .7, smoothstep(.2, 1., rim));'}`)
      .replace('#include <normal_fragment_maps>', `
      { vec2 q = vQ.xz * uScale; float t = uTime * .55; vec2 g = vec2(0.), g0;
        // each wave bends the next, so no pattern can be picked out
        for (int i = 0; i < 6; i++) { float fi = float(i), a = fi * 2.4 + .4, f = 3.4 * pow(1.55, fi); vec2 d = vec2(cos(a), sin(a)); float c = cos(dot(q, d) * f + t * (1. + fi * .45)); g += d * c * .024 / (1. + fi * .35); q += d.yx * c * .11 / (1. + fi); }
        g *= uShiver * mix(1., .45 + uWind.z * 1.4, uOut);
        ${out ? `{ // the wind runs over it in patches: small quick ridges across its path, smooth water between them
          float gu = smoothstep(.25, .85, gustAt(vQ.xz)) * (.35 + uWind.z), w = dot(vQ.xz, uWind.xy), s = dot(vQ.xz, vec2(-uWind.y, uWind.x)), k = 26., x = w * k + sin(s * 7. + w * 3.) * .9 - uGust.z * 3.2;
          g += uWind.xy * (cos(x) + .5 * cos(x * 1.73 + s * 9.)) * .16 * gu * (1. - smoothstep(.02, .09, fwidth(w))); }` : ''}
        g0 = g; for (int i = 0; i < 6; i++) { vec2 d = vQ.xz - uRip[i].xy; float r = length(d), a = uTime - uRip[i].z; if (a < 5.) { float p = r - a * .62; g += d / max(r, .02) * (sin(p * 34.) + .5 * sin(p * 61. + 1.)) * exp(-abs(p) * 7.) * exp(-a * 1.1) * uRip[i].w * .45 / (1. + r * 1.5); } }
        g *= 1. - uIce * uOut; g0 = (g - g0) * (1. - uIce * uOut); swell = clamp(dot(g0, vec2(.5, .86)), -1., 1.); // a ring is seen by its bright and its dark side
        { vec2 d = vQ.xz - uHit; float r = length(d); g += d / max(r, .05) * sin(r * 24. - uTime * 8.) * exp(-r * 1.7) * .11 * uOut; } // rings going out from where the fall lands
        float fall = uOut * uFall + uPour; if (fall > .01) g += rings(vQ.xz * (1. + uPour * 2.2), uTime * (1. + uPour * .8)) * fall * .24;
        normal = normalize((viewMatrix * vec4(normalize(vec3(-g.x, 1., -g.y)), 0.)).xyz); }`)
      .replace('#include <opaque_fragment>', `{ float e = .02 + .98 * pow(1. - clamp(abs(dot(normal, normalize(vViewPosition))), 0., 1.), 5.); diffuseColor.a = mix(diffuseColor.a, 1., e); // Schlick: water gives back two parts in a hundred looked straight down on, and nearly all along the surface
        outgoingLight = min(outgoingLight, vec3(1.5)) * (1. + swell * 2.4); diffuseColor.a = min(1., diffuseColor.a + abs(swell) * .5);
        ${out ? `{ // it gives back the sky, whatever the sky is doing: the deep of it from above, the bright edge of it along the surface
          vec3 to = normalize(cameraPosition - vQ), nw = normalize((vec4(normal, 0.) * viewMatrix).xyz), rd = reflect(-to, nw); rd.y = abs(rd.y) + .02; float f = mix(.2, 1., pow(1. - clamp(dot(nw, to), 0., 1.), 3.2)); // little of the sky looking down, so the floor shows; all of it along the surface
          vec3 up = skyAt(normalize(rd)); outgoingLight = mix(min(outgoingLight, vec3(1.1)) * mix(vec3(1.), uLow / max(max(uLow.r, uLow.g), max(uLow.b, .05)), .9), up / max(1., max(up.r, max(up.g, up.b)) / .92), f); diffuseColor.a = mix(diffuseColor.a, 1., f * .8); }` : ''}
        ${out ? 'if (!gl_FrontFacing) { outgoingLight = uDeep * 1.6 + uLow * .25 + swell * .7; diffuseColor.a = .42 + abs(swell) * .4; } // from underneath: a bright moving ceiling you can see the sky through' : ''}
        ${out ? `{ // foam, broken, where it laps the stones
          float w1 = sin(vQ.x * 13. + sin(vQ.z * 7. + uTime * .6) * 2.), w2 = sin(vQ.z * 11. + sin(vQ.x * 9. - uTime * .5) * 2.);
          float foam = smoothstep(.945, .982, rim + w1 * .012) * smoothstep(.15, .75, w1 * w2 + .5 * sin(vQ.x * 41. + w2 * 3.) * sin(vQ.z * 37. + w1 * 3.));
          outgoingLight = mix(outgoingLight, vec3(.82, .9, .88) * (uLow * .6 + .35), foam * .55); diffuseColor.a = max(diffuseColor.a, foam * .5); }` : ''}
        // where it climbs the side a little
        float lip = smoothstep(.972, .994, rim); outgoingLight += lip * .10; diffuseColor.a = max(diffuseColor.a, lip * .35);
        ${out ? `// frozen over when the snow lies: milky ice, frost in patches, a few cracks
        if (uOut * uIce > .001) { float frost = .5 + .5 * sin(vQ.x * 2.3 + sin(vQ.z * 3.1) * 2.) * sin(vQ.z * 1.9 + sin(vQ.x * 2.7) * 2.);
          float crack = 1. - smoothstep(.006, .02, abs(vQ.x * .8 + vQ.z * .35 - floor(vQ.x * .8 + vQ.z * .35) - .5 + .16 * sin(vQ.z * 4.) + .05 * sin(vQ.z * 17.)));
          vec3 ice = mix(vec3(.42, .56, .66), vec3(.86, .91, .96), smoothstep(.35, .95, frost + smoothstep(.7, 1., rim) * .6)) + crack * .18;
          outgoingLight = mix(outgoingLight, ice * (uLow * .65 + .3), uIce * .93); diffuseColor.a = mix(diffuseColor.a, .97, uIce); }
        ` : ''} }
        #include <opaque_fragment>`)
  }
  m.forceSinglePass = true // both sides in one go: drawn twice, it changes programs in the middle of every frame, and could miss its turn
  m.customProgramCacheKey = () => (out ? 'pond' : 'water')
  m.userData.u = u
  return m
}

/** Light bent by the surface and dancing on the bottom. k: how strong. */
export function caustic(r, k = 0.5, scale = 5, far = false) {
  const u = { uTime: time, uK: { value: k }, uS: { value: scale } }
  const m = new THREE.Mesh(new THREE.CircleGeometry(r, 40).rotateX(-PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: u,
    vertexShader: 'varying vec2 vP, vW; void main(){ vW = uv * 2. - 1.; vP = (modelMatrix * vec4(position, 1.)).xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: /* glsl */ `varying vec2 vP, vW; uniform float uTime, uK, uS;
      void main(){
        vec2 p = ${far ? 'mod(vP * uS, 6.28318) - 250.' : 'vP * uS'}, i = p; float c = 0., t = uTime * .5; // far from the middle of the world the plain sum comes out solid white
        for (int n = 0; n < 4; n++) { float f = t * (1. - 3.2 / float(n + 1)); i = p + vec2(cos(f - i.x) + sin(f + i.y), sin(f - i.y) + cos(f + i.x)); c += 1. / length(vec2(p.x / (sin(i.x + f) * ${far ? '200.' : '90.'}), p.y / (cos(i.y + f) * ${far ? '200.' : '90.'})) + 1e-4) * ${far ? '1.' : '.004'}; }
        c = clamp(pow(abs(1.17 - pow(${far ? '(c + 1.) * .25' : 'c * 1.6'}, 1.4)), ${far ? '8.' : '6.'}), 0., 1.);
        gl_FragColor = vec4(vec3(.75, .95, .9) * c * uK * (1. - smoothstep(.55, 1., length(vW))), 1.);
      }` }))
  m.userData.air = true; m.userData.k = u.uK; m.renderOrder = 1
  return m
}

/**
 * Water on the move, lit like everything else in the room. What it does is written in the uv: along a stream (v below 1.5),
 * spreading in rings from where it lands (v from 2), turning round a drain (v from 4), hopping up as drops (v from 6).
 */
export function running() {
  const m = new THREE.MeshStandardMaterial({ color: '#f2f8f8', roughness: 0.06, transparent: true, depthWrite: false, envMapIntensity: 1.8, side: THREE.DoubleSide })
  m.onBeforeCompile = (s) => {
    s.uniforms.uTime = time
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vS; uniform float uTime;').replace('#include <begin_vertex>', `#include <begin_vertex>
      vS = uv;
      if (uv.y < 1.5) { // a rope of water: twisted, drawn thinner as it speeds up, never quite still
        float d = 1. - uv.y, tw = d * 5. + uv.x * 6.283; transformed.xz *= mix(1.12, .74, sqrt(d)) * (1. + .16 * sin(tw * 2. - uTime * 14.) * d + .08 * sin(d * 40. - uTime * 31.)); transformed.xz += .1 * d * vec2(sin(uTime * 7. + d * 6.), cos(uTime * 6. + d * 5.)) * length(position.xz); }
      if (uv.y > 5.5) { float f = fract(uTime * (1.5 + uv.x * .9) + uv.x * 17.3), a = uv.x * 47.1 + floor(uTime * (1.5 + uv.x * .9) + uv.x * 17.3) * 2.4; transformed *= (.6 + uv.x * .7) * step(.02, f) * (1. - f * .5); transformed += vec3(cos(a), 0., sin(a)) * f * (.4 + uv.x * .7) + vec3(0., f * (1. - f) * (1.3 + uv.x * 1.8), 0.); }`)
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec2 vS; uniform float uTime;
      float rn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); vec4 h = fract(sin(vec4(dot(i, vec2(12.99, 78.2)), dot(i + vec2(1., 0.), vec2(12.99, 78.2)), dot(i + vec2(0., 1.), vec2(12.99, 78.2)), dot(i + 1., vec2(12.99, 78.2)))) * 43758.5); return mix(mix(h.x, h.y, f.x), mix(h.z, h.w, f.x), f.y); }`)
      .replace('#include <opaque_fragment>', `{ float a;
        if (vS.y > 5.5) a = .75;
        else if (vS.y > 3.5) { float r = vS.y - 4., w = r * 15. + vS.x * 12.566 + uTime * 9.; a = pow(.5 + .5 * sin(w + rn(vec2(r * 9., uTime * 2.)) * 1.6), 4.) * (1. - smoothstep(.5, 1., r)) * .42 + (1. - smoothstep(.06, .3, r)) * .35; }
        else if (vS.y > 1.5) { float r = vS.y - 2., wob = rn(vec2(cos(vS.x * 6.283) * 2.4 + uTime * 2., sin(vS.x * 6.283) * 2.4)), w = r * 30. - uTime * 17. + wob * 5.; a = pow(.5 + .5 * sin(w), 5.) * (1. - smoothstep(.2, 1., r + wob * .3)) * .5 + (1. - smoothstep(.05, .34 + wob * .12, r)) * .5; }
        else { float n = rn(vec2(vS.x * 9. + vS.y * 3., vS.y * 7. - uTime * 11.)), e = 1. - abs(dot(normalize(normal), normalize(vViewPosition))); a = .14 + .4 * smoothstep(.5, .9, n) + .62 * e * e; }
        diffuseColor.a *= clamp(a, 0., .92); }
        #include <opaque_fragment>`)
  }
  m.customProgramCacheKey = () => 'running'
  return m
}
/** A flat disc of it: at 2, rings; at 4, a whirl. */
export const pool = (at, inner = 0.02) => {
  const g = new THREE.RingGeometry(inner, 1, 40, 5), p = g.attributes.position, u = g.attributes.uv
  for (let i = 0; i < p.count; i++) u.setXY(i, ((i % 41) / 40), at + Math.hypot(p.getX(i), p.getY(i)))
  return g.rotateX(-PI / 2)
}
// drops thrown up where it lands, all in one mesh; in units of the pool they hop out of
let hop = null
export const hops = () => (hop ??= (() => {
  const n = 16, one = new THREE.IcosahedronGeometry(0.05, 0), c = one.attributes.position.count, pos = new Float32Array(n * c * 3), nor = new Float32Array(n * c * 3), uv = new Float32Array(n * c * 2)
  for (let i = 0; i < n; i++) {
    pos.set(one.attributes.position.array, i * c * 3)
    nor.set(one.attributes.normal.array, i * c * 3)
    for (let q = 0; q < c; q++) uv.set([(i * 0.618) % 1, 6], (i * c + q) * 2)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3))
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  return g
})())
/** A stream from a spout, and where it lands. drop: how far it falls. */
export function jet(p, drop, r = 0.0075) {
  const g = new THREE.Group(), mat = running(), s = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 1, 14, 18, true).translate(0, -0.5, 0), mat), f = new THREE.Mesh(pool(2), mat), h = new THREE.Mesh(hops(), mat)
  h.frustumCulled = false
  g.add(s, f, h)
  g.position.set(...p); g.visible = false; g.userData.air = true; let d = drop
  const lay = () => { s.scale.y = d; f.position.y = 0.0035 - d; h.position.y = 0.004 - d }
  Object.defineProperty(g.userData, 'drop', { get: () => d, set: (v) => { d = v; lay() }, enumerable: true }); lay()
  g.userData.run = (k) => { g.visible = k > 0.02; const w = 0.4 + 0.6 * k; s.scale.x = s.scale.z = w; f.scale.setScalar(r * 6.5 * w); h.scale.setScalar(r * 3.4 * w) }
  return g
}
