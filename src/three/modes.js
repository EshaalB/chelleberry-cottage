import * as THREE from 'three'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'

/** What a lens and film do to a picture, folded into the one step that every frame ends with anyway:
 *  a breath of red round the brightest light, highlights that turn warm instead of clipping, slightly darker corners, and
 *  a grain too fine to see that keeps smooth walls from showing bands. The grain holds still: moving grain would shimmer.
 *  The last step of every frame. The film curve washes colour out, so this puts it back, and shadows go warm instead of black. */
export function graded(tier = 1) {
  const p = new OutputPass(), full = tier > 0
  Object.assign(p.uniforms, { uSoft: { value: 0 }, uFocus: { value: new THREE.Vector4(1, 0.2, 0.05, 60) }, tDepth: { value: null }, uAspect: { value: 1.6 }, uLook: { value: new THREE.Vector4(1, 0, 1, 0) }, uPrint: { value: new THREE.Vector2(1, 1) }, uInk: { value: 0 }, uFade: { value: 1 } })
  p.material.uniforms = p.uniforms
  p.material.fragmentShader = p.material.fragmentShader.replace('void main() {', `
    uniform float uSoft, uAspect, uFade; uniform vec2 uPrint; uniform float uInk; uniform vec4 uLook, uFocus; uniform highp sampler2D tDepth; // uFocus: how far off, how deep the sharp part is, near, far. uInk: 1 for the painted house
    float metres(vec2 q){ return uFocus.z * uFocus.w / (uFocus.w - texture2D(tDepth, q).r * (uFocus.w - uFocus.z)); }
    float blur(float z){ return uSoft * clamp((abs(z - uFocus.x) - uFocus.y) / z * 1.5, 0., 1.); }
    // // saturation, warmth, contrast, black and white; brightness, grain
    float speck(vec2 q){ vec3 a = fract(vec3(q.xyx) * .1031); a += dot(a, a.yzx + 33.33); return fract((a.x + a.y) * a.z); }
    void main() {`)
  if (full) p.material.fragmentShader = p.material.fragmentShader.replace('// tone mapping', `
    { vec3 hot = vec3(0.); // the red round bright light is a photograph's, so a painted room goes without
      if (uInk < .5) for (int i = 0; i < 8; i++) { float a = float(i) * .7854 + .3; vec2 d = vec2(cos(a) / uAspect, sin(a)); hot += min(max(texture2D(tDiffuse, vUv + d * .0075).rgb - 1.1, 0.), 3.); }
      // close up: how soft something is depends on how far it is from what you are looking at, as it does through a lens
      if (uSoft > 0.) { float z = metres(vUv), c = blur(z); if (c > .02) { vec4 sum = vec4(min(gl_FragColor.rgb, 6.), 1.);
        for (int i = 1; i < 29; i++) { float a = float(i) * 2.39996, r = sqrt(float(i) / 28.) * c; vec2 q = vUv + vec2(cos(a) / uAspect, sin(a)) * r * .013; float zz = metres(q), w = zz < z - .04 ? smoothstep(r - .15, r + .1, blur(zz)) : 1.; // what is sharp in front doesn't smear over what is behind it
          sum += vec4(min(texture2D(tDiffuse, q).rgb, 6.), 1.) * w; }
        gl_FragColor.rgb = sum.rgb / sum.a; } }
      gl_FragColor.rgb += vec3(1., .2, .05) * dot(hot, vec3(.04)) ; }
    // tone mapping`)
  p.material.fragmentShader = p.material.fragmentShader.replace('// color space', `
    vec3 c = gl_FragColor.rgb; float l = dot(c, vec3(.2126, .7152, .0722)), hi = max(c.r, max(c.g, c.b)), sat = hi > 0. ? 1. - min(c.r, min(c.g, c.b)) / hi : 0.;
    if (uInk > .5) { // painted, after The Garden of Words: greens that look wet and new, shade that is blue-violet and never black, light that spreads
      float green = clamp((c.g - max(c.r, c.b)) / max(c.g, 1e-3) * 3.2, 0., 1.);
      c *= mix(vec3(1.), vec3(1.02, 1.07, .92), green);
      float dark = 1. - smoothstep(0., .2, l); c = mix(c, l * vec3(.86, .98, 1.42), dark * .3) + vec3(.004, .0055, .012) * dark;
      l = dot(c, vec3(.2126, .7152, .0722)); c = max(vec3(0.), mix(vec3(l), c, 1.02 - .16 * green)); c = mix(c, c * vec3(1.03, 1.02, .94) + .01, smoothstep(.45, 1., l)); c = pow(max(c, 0.) / .45, vec3(1.05)) * .45; c = c * .98 + .02 * sqrt(c); // shade is air, not ink: the darks are lifted and keep their colour
    } else {
    c *= mix(vec3(1.0, .99, 1.05), vec3(.985, .99, 1.12), smoothstep(0., .3, l)); // lamplight alone would turn every white yellow
    l = dot(c, vec3(.2126, .7152, .0722));
    float hue = c.r > c.b ? (c.g - c.b) / max(c.r - c.b, 1e-4) : 0., tan_ = c.r > c.g ? smoothstep(.1, .3, hue) : 0.; // wood, cream and lamplight are orange already; the paint box is for everything else
    c = max(vec3(0.), mix(vec3(l), c, mix(1.2 + .66 * smoothstep(.2, .55, sat) * (1.15 - sat), .98, tan_))); // whites stay clean, real colours sing
    c = c * 1.06 + vec3(.0045, .003, .0028) * (1. - smoothstep(0., .1, l));
    c = mix(c, c * vec3(1.02, 1., .955), smoothstep(.55, 1., l)); }
    c *= uPrint.x; l = dot(c, vec3(.2126, .7152, .0722)); c = max(vec3(0.), mix(vec3(l), c, uLook.x)); c *= vec3(1. + uLook.y, 1., 1. - uLook.y * 1.4);
    c = pow(max(c, 0.) / .35, vec3(uLook.z)) * .35; if (uLook.w > .5) c = mix(c, c * c * (3. - 2. * min(c, 1.)), .5);
    vec2 e = (vUv - .5) * vec2(min(uAspect, 1.4), 1.); c *= 1. - mix(.3, .1, uInk) * smoothstep(.3, 1.05, length(e));
    gl_FragColor.rgb = max(vec3(0.), c + (speck(gl_FragCoord.xy) - .5) * .011 * uPrint.y * sqrt(max(l, .02)));`)
  return p
}

// How the light falls in each kind of weather. Every room reads from the same settings, so they always agree.
export const MODES = {
  rain: { wind: 0.95, lantern: 2.1, lamp: 14, stand: 11, pendant: 9.5, hall: 9.5, bath: 12, porch: 6, under: 1.4, fire: 13, fairy: 2.6, sky: [0.72, 0.95, 0.92, 120], sun: 0, fill: 5.5, env: 1.05, exp: 1.2, fog: [0.3, 0.38, 0.36], fogD: 0.012, bulb: 1, rain: 1, snow: 0, mist: 0.4, leaf: [1, 1.16, 0.86, 0], soap: 0.7,
    view: { top: [0.3, 0.45, 0.52], low: [0.72, 0.88, 0.82], town: [0.13, 0.2, 0.2], lit: 0.6, mist: 1 },
    out: { top: [0.32, 0.48, 0.56], low: [0.74, 0.92, 0.8], stars: 0, cloud: 1, sunC: [0.1, 0.12, 0.08], dir: [0.92, 1, 0.8, 4.6], env: 1.25, lamp: 5, fogD: 0.022, fog: [0.5, 0.66, 0.55], fly: 0, dap: 0.45 } },
  night: { wind: 0.42, lantern: 2.6, lamp: 8, stand: 6, pendant: 6, hall: 6, bath: 7.5, porch: 6, under: 0.9, fire: 14, fairy: 1.5, sky: [0.36, 0.48, 1, 36], sun: 0, fill: 2.6, env: 0.85, exp: 1.2, fog: [0.05, 0.055, 0.09], fogD: 0.012, bulb: 0.85, rain: 0, snow: 0, mist: 0.24, leaf: [0.62, 0.95, 0.95, 0.08], soap: 0.45,
    view: { top: [0.016, 0.03, 0.09], low: [0.09, 0.12, 0.24], town: [0.014, 0.02, 0.045], lit: 1, mist: 0.8 },
    out: { top: [0.02, 0.04, 0.12], low: [0.11, 0.17, 0.3], stars: 1, cloud: 0.15, sunC: [0.2, 0.25, 0.34], dir: [0.5, 0.68, 1, 1.9], env: 1.3, lamp: 7, fogD: 0.014, fog: [0.06, 0.1, 0.17], fly: 1, dap: 0.35 } },
  day: { wind: 0.3, lantern: 0.6, lamp: 5, stand: 3, pendant: 3, hall: 9, bath: 9, porch: 2, under: 0.6, fire: 3, fairy: 0, sky: [0.98, 1, 0.92, 120], sun: 44, fill: 10, env: 1.7, exp: 1.08, fog: [0.6, 0.66, 0.54], fogD: 0.006, bulb: 0.8, rain: 0, snow: 0, mist: 0.12, leaf: [1.04, 1.16, 0.74, 0], soap: 0.95,
    view: { top: [0.24, 0.52, 0.9], low: [1.05, 1.1, 0.86], town: [0.26, 0.32, 0.26], lit: 0, mist: 1.1 },
    out: { top: [0.16, 0.42, 0.82], low: [0.86, 1, 0.78], stars: 0, cloud: 0.62, sunC: [1, 0.92, 0.62], dir: [1, 0.9, 0.62, 7.4], env: 1.95, lamp: 5, fogD: 0.012, fog: [0.7, 0.86, 0.62], fly: 0, dap: 1 } },
  sunset: { wind: 0.35, lantern: 1.8, lamp: 9, stand: 8, pendant: 6.5, hall: 8, bath: 10, porch: 5, under: 1, fire: 10, fairy: 2.2, sky: [1, 0.6, 0.4, 110], sun: 34, fill: 5, env: 1.1, exp: 1.14, fog: [0.5, 0.34, 0.32], fogD: 0.009, bulb: 0.95, rain: 0, snow: 0, mist: 0.16, leaf: [1.2, 1.02, 0.74, 0], soap: 0.8,
    view: { top: [0.3, 0.3, 0.58], low: [1.3, 0.62, 0.36], town: [0.22, 0.14, 0.2], lit: 0.7, mist: 1 },
    out: { top: [0.26, 0.32, 0.66], low: [1.2, 0.62, 0.4], stars: 0.1, cloud: 0.72, sunC: [1.9, 0.82, 0.28], dir: [1, 0.56, 0.26, 7.6], env: 1.75, lamp: 6, fogD: 0.013, fog: [0.74, 0.44, 0.36], fly: 0.4, dap: 0.8 } },
}
export const mix = (a, b, e) => (Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * e) : typeof a === 'object' ? Object.fromEntries(Object.keys(a).map((q) => [q, mix(a[q], b[q], e)])) : a + (b - a) * e)

const over = (a, b) => ({ ...a, ...Object.fromEntries(Object.entries(b).map(([k, v]) => [k, v && typeof v === 'object' && !Array.isArray(v) ? over(a[k], v) : v])) })
/** The time and the weather together. Rain by day has a light of its own; everywhere else the weather is laid over the hour. */
export function light(time, sky) {
  const c = MODES[time]
  if (sky === 'rain') return time === 'day' ? MODES.rain : over(time === 'sunset' ? mix(c, MODES.rain, 0.45) : c, { rain: 1, snow: 0, wind: 0.95, mist: 0.4, out: { stars: 0, cloud: 1, fly: 0 } })
  if (sky !== 'snow') return c
  const k = { day: 0.62, sunset: 0.3, night: 0.12 }[time], pale = (v, to, e) => v.map((q, i) => (i > 2 ? q : q + (to[i] - q) * e))
  return over(c, { snow: 1, wind: 0.3, mist: 0.34, sun: c.sun * 0.5, sky: pale(c.sky, [0.86, 0.94, 1], 0.7),
    view: { top: pale(c.view.top, [0.62, 0.72, 0.84], k), low: pale(c.view.low, [0.95, 0.98, 1.04], k), mist: 1.2 },
    out: { top: pale(c.out.top, [0.42, 0.54, 0.72], k), low: pale(c.out.low, [0.72, 0.8, 0.92], k), fog: pale(c.out.fog, [0.56, 0.66, 0.8], k), stars: c.out.stars * 0.25, cloud: 0.95, fly: 0, dap: 0, fogD: 0.01, sunC: c.out.sunC.map((v) => v * 0.5), dir: [...pale(c.out.dir, [0.92, 0.97, 1], k), c.out.dir[3] * (time === 'day' ? 0.5 : 0.75)], env: c.out.env * (time === 'day' ? 0.55 : 0.8) } })
}

/** Where the sun stands, seen from the middle of the place. It never climbs to noon: low light and long shadows are what make an afternoon. */
export const sunAt = (id, time) => { const [x, y, z] = id === 'porch' ? [-8, 9, -11] : [-11, 8.4, 9]; return [x, time === 'sunset' ? 5.2 : y, z] }
/** Lamps you never touched look after themselves: on in the rain and once the sun is low, off by day. */
export const LAMPS = ['hall-light', 'stand-light', 'side-light', 'string-light', 'lamp-light', 'bath-light', 'kitchen-light', 'garden-light']
export const lampOn = (state, id, bright) => state[id] ?? !bright
