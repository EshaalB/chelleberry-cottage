// One wind and one wetness for the whole place. Rain, grass, leaves, the pond, the paving, the panes,
// the fire's draught, the sound outside and what grows all read from here, so they always agree.
import * as THREE from 'three'
import { time } from './fx'
import { noise } from './geo'

const HEADING = [0.83, 0.56] // where the wind blows to: across the garden and down the lane
export const wx = {
  uWind: { value: new THREE.Vector3(...HEADING, 0.3) }, // direction, strength
  uTall: { value: 1 }, uMist: { value: 1 }, uDense: { value: 1 }, uAmbient: { value: 0.55 }, uRelief: { value: 1.2 }, uWave: { value: 1 }, // how big the clouds stand, how thick the mist lies in the valley, how brightly a gust shows in the grass
  uGust: { value: new THREE.Vector3() }, // how far the slow gusts, the quick ones and the flutter have come. Added up as they go: multiplying the clock by a wind that changes would throw every blade about
  uDay: { value: new THREE.Vector4(1, 1, 1, 0) }, // what the light outside does to anything green, and how much of its colour is left
  uDap: { value: 0 }, // how strongly the light falls through leaves in the place being drawn: 0 indoors
  uWet: { value: 0 }, // how wet things outdoors are: 0 dry, 1 soaked
  beds: Array.from({ length: 6 }, () => ({ value: 0 })), // the soil, which can also be wetted from the can
  uFall: { value: 0 }, // rain landing right now
  uIce: { value: 0 }, // how far the pond has frozen over
  uSnow: { value: 0 }, // how much snow lies
  uFlake: { value: 0 }, // snow in the air right now
  uPix: { value: 0.002 }, // how wide one pixel is, a metre away
}
/** Someone in the garden: where they stand (x, z), how far it reaches, how much. The second lags behind, so what was pushed aside comes back slowly. */
export const foot = [new THREE.Vector4(0, 0, 0.36, 0), new THREE.Vector4(0, 0, 0.42, 0)]
/** Rings on water: x, z, when, how strong. */
export const rip = Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, -99, 0))
let last = 0
export const ripple = (x, z, k = 1) => rip[last++ % rip.length].set(x, z, time.value, k)
export const DRY = { value: 0 }

/** The state behind those numbers. */
export class Weather {
  constructor() { this.k = 1; this.push = this.shove = 0; this.wet = this.snow = 0; this.first = true; this.can = [0, 0, 0, 0, 0, 0] }
  /** As it is when you arrive: it has been raining, or snowing, for a while. */
  begin(sky) { this.first = false; this.wet = sky === 'rain' ? 0.9 : 0; this.snow = sky === 'snow' ? 1 : 0 }
  get wind() { return wx.uWind.value.z }
  step(dt, c, still) {
    // gusts come and go slowly, and never on a beat
    const t = time.value, g = still ? 0.4 : Math.max(0, 0.45 + noise(t * 0.11, 3.7) * 0.75 + noise(t * 0.37, 9.1) * 0.3)
    this.push = Math.max(0, this.push - dt * 0.35); this.shove += (this.push - this.shove) * Math.min(1, dt * 4)
    const s = (wx.uWind.value.z = c.wind * (0.35 + g) * this.k + this.shove), u = wx.uGust.value; u.x += dt * s * 0.95; u.y += dt * s * 1.9; u.z += dt * (0.5 + s * 2.2)
    // it takes under a minute to get wet and a good while to dry, less in the sun
    this.wet = c.rain > 0.3 ? Math.min(1, this.wet + (dt * c.rain) / 45) : Math.max(0, this.wet - dt / (c.sun > 5 ? 420 : 1100))
    this.snow = c.snow > 0.3 ? Math.min(1, this.snow + dt / 16) : Math.max(0, this.snow - dt / (c.rain > 0.3 ? 14 : 40)); if (c.snow < 0.3 && this.snow > 0.02) this.wet = Math.max(this.wet, 0.5) // it melts
    wx.uWet.value = this.wet * (1 - this.snow); wx.uFall.value = c.rain; wx.uSnow.value = this.snow; wx.uFlake.value = c.snow
    wx.beds.forEach((b, i) => { b.value = Math.max(this.wet, this.can[i]) })
  }
  save() { return { wet: Math.round(this.wet * 100) / 100, at: Date.now() } }
  /** Things have gone on drying while you were away. */
  restore(s) { if (s?.at) this.wet = Math.max(0, s.wet - (Date.now() - s.at) / 1.1e6) }
}

/** The sky in one direction: the dome is painted with it, and the pond gives it back. Needs uTime. */
export const SKY = /* glsl */ `uniform vec3 uTop, uLow, uSun, uSunC; uniform float uStars, uCloud, uSnow, uTall;
      float h(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
      float f5(vec2 p){ float a = .5, s = 0.; for (int i = 0; i < 5; i++) { s += a * n(p); p = p * 2.07 + 3.1; a *= .5; } return s; }
      vec3 skyAt(vec3 d){ float y = max(d.y, 0.); vec3 c = mix(uLow, uTop, pow(y, .55));
        vec2 q = d.xz / (y + .16); float cl = smoothstep(.62 - uCloud * .32, .95 - uCloud * .2, f5(q * 1.1 + uTime * .006)); 
        vec2 sp = d.xz / (y + .3) * 46., s = floor(sp); float r0 = h(s + 3.);
        float st = step(.93, h(s)) * (1. - smoothstep(0., .02 + .07 * r0 * r0, length(fract(sp) - .2 - .6 * vec2(h(s + 7.), h(s + 11.))))) * smoothstep(.05, .3, y);
        c += mix(vec3(1., .86, .7), vec3(.8, .9, 1.), h(s + 5.)) * st * uStars * (1. - cl) * (.6 + 2.4 * r0);
        float sd = max(0., dot(d, normalize(uSun))); c += uSunC * (smoothstep(.9988, .9993, sd) * 9. + pow(sd, 90.) * .5 + pow(sd, 9.) * .12) * (1. - cl * .8);
        c = mix(c, mix(uLow * 1.12, uTop * 1.3 + uSunC * .12 * pow(sd, 3.), .4), cl * .75);
        // great heaped clouds standing over the ridges: flat underneath, piled above, bright where the sun is on them
        { vec2 a = normalize(d.xz + 1e-4) * 3.2; vec2 p = vec2(a.x + a.y * .6, d.y * 7.) + vec2(uTime * .002, 0.);
          float heap = f5(p + f5(p * 2.3) * .7), band = smoothstep(.12, .3, d.y) * (1. - smoothstep(.45, .85, d.y + (f5(p * 1.3 + 5.) - .5) * .5));
          float m = smoothstep(.43, .6, heap) * band * min(1., uTall * uCloud * 1.3), top = clamp((heap - f5(p + vec2(0., .35))) * 3. + .5, 0., 1.);
          vec3 lit = uLow * 1.2 + uSunC * (.1 + .3 * pow(sd, 3.)), shade = mix(uTop, uLow, .55) * .9;
          c = mix(c, mix(shade, lit, top), clamp(m * .9, 0., 1.)); }
        c = mix(c, uLow * vec3(.2, .24, .2) + uTop * .06, (1. - smoothstep(.1, .24, d.y + (n(normalize(d.xz + 1e-4) * 9.) - .5) * .12)) * .8); // the wood, as the pond sees it: the land itself stands in front of this
        return c; }`
/** Little rings where drops land. Returns a slope to tilt a surface by. */
export const RINGS = /* glsl */ `
float rh(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec2 rings(vec2 p, float t){ vec2 g = vec2(0.);
  for (int i = 0; i < 2; i++) { float k = float(i); vec2 q = p * (4.5 + k * 3.) + k * 3.7, c = floor(q), f = fract(q) - .5; float h = rh(c + k * 17.), n = floor(t * .9 + h), a = fract(t * .9 + h);
    vec2 d = f - (vec2(rh(c + n), rh(c + n + 5.)) - .5) * .5; float r = length(d), w = (r - a * .42) * 13.;
    g += d / max(r, .001) * sin(w * 3.) * exp(-w * w) * (1. - a) * step(rh(c + n * 3.), .75); }
  return g; }
`
/** The same gusts for grass, leaves and flowers: slow noise bends quick noise, and both travel with the wind. 0 … about 1.1 */
export const GUST = /* glsl */ `
uniform vec3 uWind, uGust; uniform vec4 uDay;
float g2(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float gn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(g2(i), g2(i + vec2(1., 0.)), f.x), mix(g2(i + vec2(0., 1.)), g2(i + 1.), f.x), f.y); }
float gustAt(vec2 p){ float a = gn(p * .42 - uWind.xy * uGust.x * .42), b = gn(p * 1.15 + a * 1.7 - uWind.xy * uGust.y * 1.15); 
  float w = dot(p, uWind.xy) * .85 + (a - .5) * 4.2 - uGust.y * .8, roll = pow(.5 + .5 * sin(w), 2.4); return a * a * .5 + b * .28 + roll * .5; }
`
/** Sun through leaves: pools of light with round edges, and shade that is blue and not grey. Needs a noise: N(vec2) → 0 … 1. p: a place on the ground, along the light. */
export const DAPPLE = /* glsl */ `
vec3 dappled(vec2 p, float k){ float t = uGust.z * .11, a = N(p * 1.9 + vec2(t, -t * .7)) * .62 + N(p * 4.6 - vec2(t * .6, t)) * .38, open = N(p * .37 + 7.);
  return mix(vec3(1.), mix(vec3(.5, .66, .94), vec3(1.2, 1.18, .98), smoothstep(.4, .56, a + (open - .5) * .5)), k); }
`
export const DOWN = 'vec2(-1.31, 1.07)' // how far along the ground the light travels for each metre it falls
/** Green by daylight, by rain and by night. */
export const DAYLIT = 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(.2126, .7152, .0722))), uDay.w) * uDay.rgb;'
/** … and under snow, from 0 to 1. */
export const WHITE = (k) => `diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.4, .46, .57) * (.8 + .4 * dot(diffuseColor.rgb, vec3(2.))), uSnow * ${k});`

// a push along the wind, turned into the instance's own frame
const BEND = /* glsl */ `
{ vec3 w = (instanceMatrix * vec4(transformed, 1.)).xyz, b = (instanceMatrix * vec4(0., 0., 0., 1.)).xyz; float s = uWind.z;
  float wave = gustAt(b.xz), own = fract(sin(dot(b.xz, vec2(12.98, 78.23))) * 437.5) * 6.283;
  vec3 d = vec3(uWind.x, 0., uWind.y) * AMOUNT;
  for (int i = 0; i < 2; i++) { vec2 aw = b.xz - uFoot[i].xy; float l = length(aw), k = uFoot[i].w * (1. - smoothstep(.05, uFoot[i].z, l)); d += vec3(aw.x, 0., aw.y) / max(l, .02) * k * PUSH; }
  vTip = vec2(smoothstep(0., .07, uv.y), wave * s);
  transformed += vec3(dot(instanceMatrix[0].xyz, d) / dot(instanceMatrix[0].xyz, instanceMatrix[0].xyz), dot(instanceMatrix[1].xyz, d) / dot(instanceMatrix[1].xyz, instanceMatrix[1].xyz), dot(instanceMatrix[2].xyz, d) / dot(instanceMatrix[2].xyz, instanceMatrix[2].xyz)); }`
const PUSH = { leaf: '(1. - smoothstep(.7, 2.1, b.y)) * .13', plant: 'smoothstep(.02, .7, transformed.y) * .16' }
const AMOUNT = {
  // a whole plant: rooted at its foot
  plant: '(min(1., transformed.y * 1.6) * s * (.012 + .03 * wave + .007 * sin(uGust.z * 1.7 + own + transformed.y * 6.)))',
  // a leaf flutters by itself and rides on a branch that gives more the higher it is
  leaf: '(s * (.006 + .012 * max(0., b.y) * (.35 + wave) + .008 * sin(uGust.z * (1.5 + own * .16) + own)))',
}
/** A copy of a material whose instances move with the wind. */
export function windy(base, kind) {
  const m = base.clone(), old = base.onBeforeCompile; m.roughness = Math.max(m.roughness, 0.72) // a glossy leaf throws white sparks as it turns
  m.onBeforeCompile = (s) => {
    old(s); Object.assign(s.uniforms, { uWind: wx.uWind, uGust: wx.uGust, uDay: wx.uDay, uSnow: wx.uSnow, uFoot: { value: foot } })
    s.vertexShader = GUST + 'uniform vec4 uFoot[2]; varying vec2 vTip;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>' + BEND.replace('AMOUNT', AMOUNT[kind]).replace('PUSH', PUSH[kind]))
    // darker where it leaves the twig, lighter at the tip, and a gust shows the pale side
    s.fragmentShader = (/float[^;]*uSnow/.test(s.fragmentShader) ? '' : 'uniform float uSnow;\n') + 'uniform vec4 uDay; varying vec2 vTip;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= mix(.66, 1.16, vTip.x) * (1. + .3 * vTip.y);' + DAYLIT + WHITE(kind === 'leaf' ? 'mix(.55, .95, vTip.x)' : 'smoothstep(0., 1., vTip.x) * .8'))
    // a thin leaf lets some of the sun through, so seen against the light it glows
    s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
#if NUM_DIR_LIGHTS > 0
{ float thru = max(0., dot(-normal, directionalLights[0].direction)), toward = pow(max(0., dot(-geometryViewDir, directionalLights[0].direction)), 3.); reflectedLight.directSpecular *= .22; reflectedLight.directDiffuse += directionalLights[0].color * diffuseColor.rgb * vec3(1.1, 1.15, .55) * RECIPROCAL_PI * (.3 * thru + .13 * toward); }
#endif`)
    // and leaves far off settle toward one light, so a hedge doesn't glitter
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(mix(normal, normalize((viewMatrix * vec4(0., 1., 0., 0.)).xyz), .65 * smoothstep(2.5, 9., length(vViewPosition))));')
  }
  m.customProgramCacheKey = () => 'windy-' + kind
  return m
}
