import * as THREE from 'three'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js'

/** What a lens and film do to a picture, folded into the one step that every frame ends with anyway:
 *  a breath of red round the brightest light, highlights that turn warm instead of clipping, slightly darker corners, and
 *  a grain too fine to see that keeps smooth walls from showing bands. The grain holds still: moving grain would shimmer.
 *  The last step of every frame. The film curve washes colour out, so this puts it back, and shadows go warm instead of black. */
export function graded(tier = 1, near = false) { // near: work the corner shading out here, for when nothing else does it
  const p = new OutputPass(), full = tier > 0
  Object.assign(p.uniforms, { uSoft: { value: 0 }, uAuto: { value: 0 }, uRays: { value: 0 }, uRayC: { value: new THREE.Color(1, 0.86, 0.6) }, uSunUv: { value: new THREE.Vector2(0.5, 1.2) }, uTan: { value: new THREE.Vector2(1, 0.6) }, uFocus: { value: new THREE.Vector4(1, 0.2, 0.05, 60) }, tDepth: { value: null }, uAspect: { value: 1.6 }, uLook: { value: new THREE.Vector4(1, 0, 1, 0) }, uPrint: { value: new THREE.Vector2(1, 1) }, uDark: { value: new THREE.Vector3(1, 1, 1) }, uLight: { value: new THREE.Vector3(1, 1, 1) }, uShade: { value: 1 }, uInk: { value: new THREE.Vector4(0, 0, 0, 12) } })
  p.material.uniforms = p.uniforms
  p.material.fragmentShader = p.material.fragmentShader.replace('void main() {', `
    uniform float uSoft, uAuto, uAspect, uShade; uniform vec3 uRayC; uniform vec2 uTan, uSunUv; uniform float uRays;
    float gK = 0., gF = 1., gD = .2, gBack = 0.; uniform vec4 uInk; uniform vec2 uPrint; uniform vec3 uDark, uLight; uniform vec4 uLook, uFocus; uniform highp sampler2D tDepth; // uFocus: how far off, how deep the sharp part is, near, far
    float metres(vec2 q){ return uFocus.z * uFocus.w / (uFocus.w - texture2D(tDepth, q).r * (uFocus.w - uFocus.z)); }
    // one over the distance runs straight across anything flat, so wherever it bends there is an edge: strong round a shape, fine along a fold
    float far1(vec2 q){ return (uFocus.w - texture2D(tDepth, q).r * (uFocus.w - uFocus.z)) / (uFocus.z * uFocus.w); }
    float inkAt(vec2 q){ vec2 x = vec2(uInk.x, 0.), y = vec2(0., uInk.y); float c = far1(q), l = far1(q - x), r = far1(q + x), u = far1(q + y), d = far1(q - y), z = 1. / max(c, max(max(l, r), max(u, d))), h = l + r - 2. * c, v = u + d - 2. * c, e = max(max(-h, h * .4), max(-v, v * .4)) * z; // drawn on the nearer side; a gap too thin to draw would only come out as dashes
     
      return max(smoothstep(.012, .05, e), .5 * smoothstep(uInk.y * 1.1, uInk.y * 3., e)) * (1. - smoothstep(uInk.w * .3, uInk.w, z)) * uInk.z; }
    float blur(float z){ return gK * clamp(((gBack > .5 ? z - gF : abs(z - gF)) - gD) / z * 1.5, 0., 1.); }
    // // saturation, warmth, contrast, black and white; brightness, grain
    float speck(vec2 q){ vec3 a = fract(vec3(q.xyx) * .1031); a += dot(a, a.yzx + 33.33); return fract((a.x + a.y) * a.z); }
${near ? 'uniform sampler2D tShade; uniform vec2 uShadeAt;' : ''}
    void main() {`)
  if (full) p.material.fragmentShader = p.material.fragmentShader.replace('// tone mapping', `
      // close up: how soft something is depends on how far it is from what you are looking at, as it does through a lens
      gK = uSoft; gF = uFocus.x; gD = uFocus.y;
      // walking about: what is in the middle of the picture is in focus, and only what lies well behind it softens
      if (gK <= 0. && uAuto > 0.) { float f = min(metres(vec2(.5)), min(metres(vec2(.485, .5)), metres(vec2(.515, .5)))); gF = f; gD = max(.6, f * .45); gBack = 1.; gK = uAuto * (1. - smoothstep(2.6, 5., f)); }
      // shafts of light: walk from each dot towards the sun and count how much open sky lies on the way, so trunks and leaves cut it into beams
      if (uRays > 0.) { vec2 step1 = (uSunUv - vUv) / 24.; vec2 q = vUv + step1 * speck(gl_FragCoord.xy); float lit = 0., w = 1.;
        for (int i = 0; i < 24; i++) { if (q.x > 0. && q.x < 1. && q.y > 0. && q.y < 1.) lit += w * smoothstep(30., 55., metres(q)); w *= .93; q += step1; }
        gl_FragColor.rgb += uRayC * lit / 12. * uRays * (1. - smoothstep(.2, 1.1, length((uSunUv - vUv) * vec2(uAspect, 1.)))); }
      if (gK > 0.) { float z = metres(vUv), c = blur(z); if (c > .02) { vec4 sum = vec4(min(gl_FragColor.rgb, 6.), 1.);
        for (int i = 1; i < 29; i++) { float a = float(i) * 2.39996, r = sqrt(float(i) / 28.) * c; vec2 q = vUv + vec2(cos(a) / uAspect, sin(a)) * r * .013; float zz = metres(q), w = zz < z - .04 ? smoothstep(r - .15, r + .1, blur(zz)) : 1.; // what is sharp in front doesn't smear over what is behind it
          sum += vec4(min(texture2D(tDiffuse, q).rgb, 6.), 1.) * w; }
        gl_FragColor.rgb = sum.rgb / sum.a; } }
    // tone mapping`)
  if (near) p.material.fragmentShader = p.material.fragmentShader.replace('// tone mapping', `{ float h = texture2D(tShade, vUv + uShadeAt * .5).r * .85; gl_FragColor.rgb *= mix(vec3(1.), vec3(.24, .2, .22), h * uShade); }\n    // tone mapping`)
  // sunlight on a pale floor is many times brighter than the room: it is rolled off like film does it, so the stone is still there inside the light
  p.material.fragmentShader = p.material.fragmentShader.replace('// tone mapping', `{ float L = max(gl_FragColor.r, max(gl_FragColor.g, gl_FragColor.b)); if (L > .62) gl_FragColor.rgb *= (.62 + log2(1. + (L - .62) * 1.35) * .21) / L; }
    // tone mapping`)
  p.material.fragmentShader = p.material.fragmentShader.replace('// color space', `
    vec3 c = gl_FragColor.rgb; float l = dot(c, vec3(.2126, .7152, .0722));
    { // painted, after the cottage kitchens on the pin board: olive greens, shade that borrows the blue of the sky and is never black, light the colour of butter
      float green = clamp((c.g - max(c.r, c.b)) / max(c.g, 1e-3) * 3.2, 0., 1.);
      c *= mix(vec3(1.), vec3(1.03, .985, .95), green);
      float hi = max(c.r, max(c.g, c.b)), strong = (hi - min(c.r, min(c.g, c.b))) / max(hi, 1e-3); c = mix(c, vec3(l), .16 * smoothstep(.6, .98, strong) * (1. - smoothstep(.35, .9, l))); // one palette: whatever is much stronger in colour than the rest steps back a little, unless it is a light
      // wood is most of what you see indoors, and all of it was orange: that one range of colour goes to honey, quieter and a touch lighter, so greens, reds and white stand beside it
      float wide = max(c.r - c.b, 1e-4), at = (c.r - c.g) / wide, wood = step(c.b, c.g) * smoothstep(.12, .34, at) * (1. - smoothstep(.62, .86, at)) * smoothstep(.34, .62, wide / max(c.r, 1e-3));
      c = mix(c, mix(vec3(l), c, .95) * vec3(1.05, 1.05, .93), wood); l = dot(c, vec3(.2126, .7152, .0722));
      c *= mix(uDark, uLight, smoothstep(.04, .55, l)); // shade and light each have a colour of their own, and it changes with the hour
      float dark = 1. - smoothstep(0., .2, l); c = mix(c, l * vec3(.96, .97, 1.1), dark * .35) + vec3(.006, .006, .009) * dark;
      l = dot(c, vec3(.2126, .7152, .0722)); c = max(vec3(0.), mix(vec3(l), c, .98 - .06 * green)); c = mix(c, c * vec3(1.02, 1.01, .95) + .006, smoothstep(.45, 1., l)); c = pow(max(c, 0.) / .38, vec3(1.07)) * .38; c = c * .98 + .02 * sqrt(c); // shade is air, not ink: the darks are lifted and keep their colour
    }
    if (uInk.z > .01) c = mix(c, c * vec3(.26, .17, .15) + vec3(.012, .006, .005), inkAt(vUv)); // a line of brown ink, never black
    c *= uPrint.x; l = dot(c, vec3(.2126, .7152, .0722)); c = max(vec3(0.), mix(vec3(l), c, uLook.x)); c *= vec3(1. + uLook.y, 1., 1. - uLook.y * 1.4);
    c = pow(max(c, 0.) / .35, vec3(uLook.z)) * .35; if (uLook.w > .5) c = mix(c, c * c * (3. - 2. * min(c, 1.)), .5);
    vec2 e = (vUv - .5) * vec2(min(uAspect, 1.4), 1.); c *= 1. - .17 * smoothstep(.35, 1.1, length(e));
    gl_FragColor.rgb = max(vec3(0.), c + (speck(gl_FragCoord.xy) - .5) * .011 * uPrint.y * sqrt(max(l, .02)));`)
  if (near) shaded(p)
  return p
}
/** Corner shading for next to nothing, worked out at half the size. One over the distance runs straight across anything flat, so two opposite points average to the
 *  middle one exactly; where they are nearer than that, the middle lies in a hollow. No normals are needed. */
function shaded(p) {
  const rt = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false }), even = rt.clone(), u = { tDepth: p.uniforms.tDepth, uFocus: p.uniforms.uFocus, uAspect: p.uniforms.uAspect, uLens: { value: 1 } }
  Object.assign(p.uniforms, { tShade: { value: even.texture }, uShadeAt: { value: new THREE.Vector2() } })
  const v = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }', smooth = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: { t: { value: rt.texture }, e: p.uniforms.uShadeAt }, depthTest: false, depthWrite: false, vertexShader: v,
    fragmentShader: 'varying vec2 vUv; uniform sampler2D t; uniform vec2 e; void main(){ gl_FragColor = vec4((texture2D(t, vUv + e * vec2(-1.5, -1.5)).r + texture2D(t, vUv + e * vec2(.5, -1.5)).r + texture2D(t, vUv + e * vec2(-1.5, .5)).r + texture2D(t, vUv + e * .5).r) * .25); }' })) // four looks, each between four dots, take in exactly the sixteen the pattern repeats over, so none of it is left
  const quad = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, vertexShader: v, fragmentShader: `varying vec2 vUv; uniform highp sampler2D tDepth; uniform vec4 uFocus; uniform float uAspect, uLens;
    float inv(vec2 q){ return (uFocus.w - texture2D(tDepth, q).r * (uFocus.w - uFocus.z)) / (uFocus.z * uFocus.w); }
    void main(){ float c = inv(vUv), z = 1. / c, s = 0.; gl_FragColor = vec4(0.); if (z > 30.) return;
      vec2 g = mod(floor(gl_FragCoord.xy), 4.); float turn = (g.x + g.y * 4. + mod(g.x * 5. + g.y * 3., 16.)) / 16., j = fract(turn * 7.3);
      for (int i = 0; i < 6; i++) { float k = (float(i) + j) / 6., a = (float(i) + turn) * 2.39996, R = .04 + .3 * k * k, r = min(R * uLens / z, .14); vec2 o = vec2(cos(a) / uAspect, sin(a)) * r; float l = inv(vUv + o), m = inv(vUv - o);
        float w = (1. - smoothstep(.15, .5, z - 1. / l)) * (1. - smoothstep(.15, .5, z - 1. / m)); s += w * clamp((l + m - 2. * c) * z * z / R * 1.25 - .06, 0., 1.); }
      gl_FragColor = vec4(min(.8, s / 6. * 1.9) * (1. - smoothstep(16., 30., z))); }` }))
  const was = p.render.bind(p)
  p.render = (r, write, read, ...more) => {
    const w = Math.ceil(read.width / 2), h = Math.ceil(read.height / 2); if (rt.width !== w || rt.height !== h) { rt.setSize(w, h); even.setSize(w, h); p.uniforms.uShadeAt.value.set(1 / w, 1 / h) }
    if (p.uniforms.tDepth.value && p.uniforms.uShade.value > 0.01) { r.setRenderTarget(rt); quad.render(r); r.setRenderTarget(even); smooth.render(r) } else { const k = p.uniforms.uShade.value; p.uniforms.uShade.value = 0; was(r, write, read, ...more); p.uniforms.uShade.value = k; return }
    was(r, write, read, ...more)
  }
  const gone = p.dispose.bind(p); p.dispose = () => { rt.dispose(); even.dispose(); smooth.material.dispose(); quad.material.dispose(); quad.dispose(); gone() }; p.lens = u.uLens
}

/** Smoothing edges softens everything a little, and so does a picture stretched to fit the screen. This puts the fine detail back in the same step:
 *  each point is pushed away from its four neighbours, less where there is contrast already, and never past the brightest or darkest of them. */
export function crisp(pass, k = 0.55) {
  const m = pass.material; m.fragmentShader = m.fragmentShader.replace(/gl_FragColor = ([^;]+);(?=[^;]*$)/, (_, v) => `vec4 aa = ${v}; vec2 px = resolution; vec3 a = texture2D(tDiffuse, vUv + vec2(px.x, 0.)).rgb, b = texture2D(tDiffuse, vUv - vec2(px.x, 0.)).rgb, d = texture2D(tDiffuse, vUv + vec2(0., px.y)).rgb, e = texture2D(tDiffuse, vUv - vec2(0., px.y)).rgb, lo = min(aa.rgb, min(min(a, b), min(d, e))), hi = max(aa.rgb, max(max(a, b), max(d, e))), room = sqrt(clamp(min(lo, 1. - hi) / max(hi, vec3(.001)), 0., 1.));
    gl_FragColor = vec4(clamp(aa.rgb + (aa.rgb * 4. - a - b - d - e) * .25 * room * ${k.toFixed(2)} * 2., lo, hi), aa.a);`)
  return pass
}

// port: the sky's own light through the windows, its colour and strength (linear)
// amb: how much of a room's soft light comes in from outside. The rest of it is lamplight coming back off the walls, so it goes when the lamps do.
// How the light falls in each kind of weather. Every room reads from the same settings, so they always agree.
export const MODES = {
  rain: { tint: [0.95, 1, 1.09, 1, 1.01, 1], wb: -0.2, port: [0.36, 0.42, 0.52], amb: 0.7, wind: 0.95, lamp: 14, stand: 11, pendant: 9.5, hall: 9.5, bath: 12, under: 1.4, fire: 13, fairy: 2.6, sky: [0.74, 0.9, 1, 120], sun: 0, fill: 3.6, env: 0.95, exp: 1.2, fog: [0.3, 0.36, 0.41], fogD: 0.012, bulb: 1, rain: 1, snow: 0, mist: 0.4, leaf: [0.92, 1, 0.92, 0.1], soap: 0.7,
    view: { top: [0.33, 0.44, 0.56], low: [0.7, 0.82, 0.87], trees: [0.09, 0.2, 0.18], mist: 1 },
    out: { top: [0.34, 0.46, 0.58], low: [0.7, 0.82, 0.87], stars: 0, cloud: 1, sunC: [0.1, 0.12, 0.08], dir: [0.86, 0.95, 1, 4.6], env: 1.25, lamp: 5, fogD: 0.022, fog: [0.5, 0.61, 0.67], fly: 0, dap: 0.45 } },
  night: { tint: [0.96, 0.98, 1.1, 1.05, 1.01, 0.91], wb: -0.02, port: [0.012, 0.022, 0.06], amb: 0.05, wind: 0.42, lamp: 8.5, stand: 5.2, pendant: 6, hall: 5.5, bath: 6.5, under: 0.9, fire: 14, fairy: 1.5, sky: [0.36, 0.48, 1, 36], sun: 0, fill: 4, env: 0.65, exp: 1.2, fog: [0.05, 0.055, 0.09], fogD: 0.012, bulb: 0.85, rain: 0, snow: 0, mist: 0.24, leaf: [0.4, 0.58, 0.66, 0.2], soap: 0.45,
    view: { top: [0.016, 0.03, 0.09], low: [0.09, 0.12, 0.24], trees: [0.012, 0.028, 0.045], mist: 0.8 },
    out: { top: [0.02, 0.04, 0.12], low: [0.11, 0.17, 0.3], stars: 1, cloud: 0.15, sunC: [0.2, 0.25, 0.34], dir: [0.5, 0.68, 1, 3.2], env: 1.3, lamp: 7, fogD: 0.014, fog: [0.06, 0.1, 0.17], fly: 1, dap: 0.35 } },
  day: { tint: [0.97, 1, 1.05, 1.01, 1.005, 1], wb: -0.2, port: [0.62, 0.66, 0.72], amb: 1, wind: 0.3, lamp: 5, stand: 3, pendant: 3, hall: 9, bath: 9, under: 0.6, fire: 3, fairy: 0, sky: [0.98, 1, 0.92, 180], sun: 25, fill: 5.4, env: 1.75, exp: 1.12, fog: [0.6, 0.66, 0.54], fogD: 0.006, bulb: 0.8, rain: 0, snow: 0, mist: 0.12, leaf: [1, 1, 0.88, 0.04], soap: 0.95,
    view: { top: [0.24, 0.46, 0.76], low: [0.92, 1, 1.02], trees: [0.08, 0.3, 0.07], mist: 0.85 },
    out: { top: [0.1, 0.265, 0.57], low: [0.5, 0.66, 0.78], stars: 0, cloud: 0.62, sunC: [1, 0.9, 0.7], dir: [1, 0.89, 0.72, 10.5], env: 3.4, lamp: 5, fogD: 0.007, fog: [0.5, 0.62, 0.7], fly: 0, dap: 0.7 } },
  sunset: { tint: [0.97, 0.96, 1.1, 1.06, 1, 0.9], wb: -0.07, port: [0.44, 0.23, 0.12], amb: 0.55, wind: 0.35, lamp: 9, stand: 8, pendant: 6.5, hall: 8, bath: 10, under: 1, fire: 10, fairy: 2.2, sky: [0.86, 0.68, 0.62, 110], sun: 27, fill: 2.7, env: 0.82, exp: 1.14, fog: [0.5, 0.34, 0.32], fogD: 0.009, bulb: 0.95, rain: 0, snow: 0, mist: 0.16, leaf: [1.2, 1.02, 0.74, 0], soap: 0.8,
    view: { top: [0.3, 0.3, 0.58], low: [1.3, 0.62, 0.36], trees: [0.2, 0.2, 0.17], mist: 1 },
    out: { top: [0.26, 0.32, 0.66], low: [1.2, 0.62, 0.4], stars: 0.1, cloud: 0.72, sunC: [1.9, 0.82, 0.28], dir: [1, 0.54, 0.24, 13], env: 1.0, lamp: 6, fogD: 0.013, fog: [0.74, 0.44, 0.36], fly: 0.4, dap: 0.8 } },
}
export const mix = (a, b, e) => (Array.isArray(a) ? a.map((v, i) => v + (b[i] - v) * e) : typeof a === 'object' ? Object.fromEntries(Object.keys(a).map((q) => [q, mix(a[q], b[q], e)])) : a + (b - a) * e)

const over = (a, b) => ({ ...a, ...Object.fromEntries(Object.entries(b).map(([k, v]) => [k, v && typeof v === 'object' && !Array.isArray(v) ? over(a[k], v) : v])) })
/** The time and the weather together. Rain by day has a light of its own; everywhere else the weather is laid over the hour. */
export function light(time, sky) {
  const c = MODES[time]
  if (sky === 'rain') return time === 'day' ? MODES.rain : over(time === 'sunset' ? mix(c, MODES.rain, 0.45) : c, { rain: 1, snow: 0, sun: 0, wind: 0.95, mist: 0.4, out: { stars: 0, cloud: 1, fly: 0, dap: 0, dir: [...c.out.dir.slice(0, 3), c.out.dir[3] * (time === 'sunset' ? 0.3 : 0.7)] } })
  if (sky !== 'snow') return c
  const k = { day: 0.62, sunset: 0.3, night: 0.12 }[time], pale = (v, to, e) => v.map((q, i) => (i > 2 ? q : q + (to[i] - q) * e))
  return over(c, { snow: 1, wind: 0.3, mist: 0.34, sun: c.sun * 0.5, sky: pale(c.sky, [0.86, 0.94, 1], 0.7),
    view: { top: pale(c.view.top, [0.62, 0.72, 0.84], k), low: pale(c.view.low, [0.95, 0.98, 1.04], k), mist: 1.2 },
    out: { top: pale(c.out.top, [0.42, 0.54, 0.72], k), low: pale(c.out.low, [0.72, 0.8, 0.92], k), fog: pale(c.out.fog, [0.56, 0.66, 0.8], k), stars: c.out.stars * 0.25, cloud: 0.95, fly: 0, dap: 0, fogD: 0.01, sunC: c.out.sunC.map((v) => v * 0.5), dir: [...pale(c.out.dir, [0.92, 0.97, 1], k), c.out.dir[3] * (time === 'day' ? 0.5 : 0.75)], env: c.out.env * (time === 'day' ? 0.55 : 0.8) } })
}

/** Where the sun stands, seen from the middle of the place. It never climbs to noon: low light and long shadows are what make an afternoon. */
export const sunAt = (time) => [-11, time === 'sunset' ? 5.2 : 8.4, 9]
/** Lamps you never touched look after themselves: on in the rain and once the sun is low, off by day. */
export const LAMPS = ['hall-light', 'stand-light', 'string-light', 'lamp-light', 'bath-light', 'bath-candle', 'kitchen-light', 'garden-light']
export const lampOn = (state, id, bright) => state[id] ?? !bright
