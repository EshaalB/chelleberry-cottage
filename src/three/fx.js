// Things that are light rather than matter: flames, fire, steam, wet glass, the view.
import * as THREE from 'three'
import { wx } from './weather'

export const N2 = /* glsl */ `
float hh(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float no(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(hh(i), hh(i+vec2(1,0)), f.x), mix(hh(i+vec2(0,1)), hh(i+vec2(1,1)), f.x), f.y); }
float fb(vec2 p){ return no(p)*.5 + no(p*2.1+3.)*.27 + no(p*4.3+7.)*.15 + no(p*8.7)*.08; }
`
const OUT = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n'
// upright billboard: turns to face the viewer around the vertical axis only
const BILL = /* glsl */ `
varying vec2 vUv; uniform float uSeed;
void main(){ vUv = uv;
  vec4 c = modelMatrix * vec4(0., 0., 0., 1.);
  vec3 sc = vec3(length(modelMatrix[0].xyz), length(modelMatrix[1].xyz), 1.);
  vec3 right = normalize(vec3(viewMatrix[0][0], 0., viewMatrix[2][0]));
  vec3 w = c.xyz + right * position.x * sc.x + vec3(0., 1., 0.) * position.y * sc.y;
  gl_Position = projectionMatrix * viewMatrix * vec4(w, 1.); }`

export const time = { value: 0 }
const add = { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }
const upQuad = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0)

export function flame(h = 0.045, seed = Math.random() * 10) {
  const u = { uTime: time, uSeed: { value: seed }, uLit: { value: 1 } }
  const m = new THREE.Mesh(upQuad, new THREE.ShaderMaterial({ ...add, uniforms: u, vertexShader: BILL, fragmentShader: N2 + /* glsl */ `
    varying vec2 vUv; uniform float uTime, uSeed, uLit;
    void main(){
      vec2 p = vec2((vUv.x - .5) * 2., vUv.y);
      float t = uTime + uSeed * 13.;
      float sway = (no(vec2(t * 1.1, uSeed)) - .5) * .7 + (no(vec2(t * 4.3, uSeed + 4.)) - .5) * .18;
      p.x += sway * p.y * p.y;
      float tall = .84 + (no(vec2(t * 2.3, 9. + uSeed)) - .5) * .2;
      float y = p.y / tall;
      float w = .36 * pow(max(0., sin(3.14159 * pow(clamp(y, 0., 1.), .62))), .9) * (1. - y * .35);
      float d = abs(p.x) / max(w, .001);
      float body = (1. - smoothstep(.25, 1., d)) * step(y, 1.);
      float core = (1. - smoothstep(.0, .75, d)) * smoothstep(.08, .3, y) * (1. - smoothstep(.45, 1., y));
      float wick = (1. - smoothstep(.0, .16, length(vec2(p.x * 1.4, y - .13))));
      vec3 c = mix(vec3(1., .28, .03), vec3(1., .72, .3), core) * (body * 1.5 + core * 7.);
      c += vec3(.05, .16, .6) * (1. - smoothstep(.02, .22, y)) * body;
      c *= 1. - wick * .75;
      gl_FragColor = vec4(c * uLit, 1.); ${OUT}
    }` }))
  m.scale.set(h * 0.75, h, 1)
  m.userData.u = u
  m.renderOrder = 5
  return m
}

/** Candlelight soaking down through wax: a soft skin of light over the same shape, strongest at the rim. */
export function waxGlow(geo, h) {
  const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ ...add, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, uniforms: { uH: { value: h } },
    vertexShader: 'uniform float uH; varying float vY; varying float vF; void main(){ vY = clamp(position.y / uH, 0., 1.); vec4 p = modelViewMatrix * vec4(position, 1.); vF = max(0., dot(normalize(normalMatrix * normal), normalize(-p.xyz))); gl_Position = projectionMatrix * p; }',
    fragmentShader: `varying float vY; varying float vF; void main(){ gl_FragColor = vec4(mix(vec3(.5, .13, .025), vec3(1., .5, .18), vY) * pow(clamp(vY, .001, 1.), 2.2) * (.35 + .65 * clamp(vF, 0., 1.)) * 1.1 + vec3(.05, .018, .006) * vF, 1.); ${OUT} }` }))
  m.renderOrder = 4
  return m
}
export const waxStick = (r, h) => waxGlow(new THREE.CylinderGeometry(r * 1.012, r * 1.02, h, 28, 1, true).translate(0, h / 2, 0), h)

export function fire(w, h) {
  const g = new THREE.Group()
  for (let i = 0; i < 3; i++) {
    const m = new THREE.Mesh(upQuad, new THREE.ShaderMaterial({ ...add, uniforms: { uTime: time, uSeed: { value: i * 7.3 } }, vertexShader: BILL, fragmentShader: N2 + /* glsl */ `
      varying vec2 vUv; uniform float uTime, uSeed;
      void main(){
        vec2 p = vec2((vUv.x - .5) * 2., vUv.y); float t = uTime * .5 + uSeed; // slow and steady: fast tongues read as a fault
        vec2 q = vec2(p.x * 1.7 + uSeed, p.y * 1.5 - t * 1.25);
        q.x += (fb(q * 1.3 + 4.) - .5) * .7;
        float n = fb(q * 1.9);
        float tongues = .55 + .45 * no(vec2(p.x * 2.6 + uSeed, t * .7));
        float shape = (1. - pow(abs(p.x), 1.7)) * tongues - p.y * 1.02;
        float f = smoothstep(.02, .55, shape + (n - .52) * .75);
        f *= smoothstep(0., .07, p.y) * (1. - smoothstep(.72, 1., abs(p.x)));
        vec3 c = mix(vec3(.75, .07, .005), vec3(1., .36, .05), smoothstep(.1, .55, f));
        c = mix(c, vec3(1., .78, .4), smoothstep(.6, 1., f));
        gl_FragColor = vec4(c * f * (.7 + f * 1.25), 1.); ${OUT}
      }` }))
    m.scale.set(w * [1, 0.72, 0.62][i], h * [1, 0.78, 0.6][i], 1)
    m.position.set([0, -0.09, 0.1][i], 0, [0, 0.05, 0.07][i])
    m.renderOrder = 5
    g.add(m)
  }
  return g
}

export function steam(w = 0.07, h = 0.2, a = 0.16) {
  const u = { uTime: time, uSeed: { value: Math.random() * 20 }, uA: { value: a } }
  const m = new THREE.Mesh(upQuad, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: u, vertexShader: BILL, fragmentShader: N2 + /* glsl */ `
    varying vec2 vUv; uniform float uTime, uSeed, uA;
    void main(){
      vec2 p = vec2((vUv.x - .5) * 2., vUv.y); float t = uTime * .22 + uSeed;
      p.x += (fb(vec2(p.y * 1.6 - t * 1.6, uSeed)) - .5) * 1.5 * p.y;
      float n = fb(vec2(p.x * 1.6 + uSeed, p.y * 2.4 - t * 2.6));
      float s = smoothstep(.42, .75, n) * (1. - smoothstep(.1, .95, abs(p.x) / (.35 + p.y * .6))) * smoothstep(0., .12, p.y) * (1. - smoothstep(.3, 1., p.y));
      gl_FragColor = vec4(vec3(.62, .6, .58), s * uA); ${OUT}
    }` }))
  m.scale.set(w, h, 1)
  m.userData.u = u; m.userData.air = true
  m.renderOrder = 6
  return m
}

/** Sparks rising out of the bowl. `burst()` restarts them. */
export function sparks(n = 70) {
  const g = new THREE.BufferGeometry()
  const p = new Float32Array(n * 3), s = new Float32Array(n * 4)
  for (let i = 0; i < n; i++) {
    const a = Math.random() * 6.28, r = Math.random() * 0.06
    p.set([Math.cos(a) * r, 0, Math.sin(a) * r], i * 3)
    s.set([Math.random(), Math.random(), Math.random(), Math.random()], i * 4)
  }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('s', new THREE.BufferAttribute(s, 4))
  const u = { uTime: time, uT0: { value: -100 }, uPx: { value: 1 } }
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ ...add, uniforms: u, vertexShader: N2 + /* glsl */ `
    attribute vec4 s; uniform float uTime, uT0, uPx; varying float vL;
    void main(){
      float t = (uTime - uT0 - s.x * 1.5) / (1.7 + s.y * 1.6); vL = step(0., t) * step(t, 1.) * pow(1. - clamp(t, 0., 1.), 1.4);
      vec3 q = position; float k = clamp(t, 0., 1.);
      q.y += k * (.26 + s.z * .4); q.x += (no(vec2(k * 3. + s.w * 40., 1.)) - .5) * .2 * k; q.z += (no(vec2(k * 3. + s.w * 40., 7.)) - .5) * .2 * k;
      vec4 mv = modelViewMatrix * vec4(q, 1.); gl_Position = projectionMatrix * mv;
      gl_PointSize = max(1., uPx * (.0016 + s.z * .0022) / -mv.z);
    }`, fragmentShader: `varying float vL; void main(){ float d = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(vec3(1., .42, .1) * 9. * vL * (1. - smoothstep(.2, 1., d)), 1.); ${OUT} }` }))
  m.frustumCulled = false
  m.userData.burst = () => (u.uT0.value = time.value)
  m.userData.u = u
  return m
}

/* ------------------------------------------------------------------ view + glass */
const VIEW = /* glsl */ `
varying vec2 vUv; uniform vec3 uTop, uLow, uTrees; uniform float uMist, uSnow; // uTrees: the green of the trees
// one row of treetops, firs and round crowns mixed: how high it stands at x
float wood(float x, float n, float seed){ float h = 0.;
  for (int k = -1; k < 2; k++) { float i = floor(x * n) + float(k), f = x * n - i - .5 - (hh(vec2(i, seed)) - .5) * .5, tall = .5 + .5 * hh(vec2(i, seed + 3.));
    float fir = tall * max(0., 1. - abs(f) * 1.75 - .1 * abs(fract(abs(f) * 7.) - .5)), crown = tall * .72 * sqrt(max(0., 1. - f * f * 1.7)); h = max(h, hh(vec2(i, seed + 7.)) > .45 ? fir : crown); }
  return h + fb(vec2(x * n * 3., seed)) * .09; }
void main(){
  vec2 p = vUv;
  vec3 c = mix(uLow, uTop, smoothstep(.3, .95, p.y));
  c *= .9 + fb(p * vec2(3., 6.)) * .24;
  // hills, then three rows of trees, each a little less lost in the mist
  float hill = .46 + fb(vec2(p.x * 3., 2.)) * .14;
  c = mix(c, mix(uTrees, uLow, .72 * uMist), (1. - smoothstep(-.012, .012, p.y - hill)));
  for (int k = 0; k < 3; k++) {
    float fk = float(k), n = 17. - fk * 4.5, y = .36 - fk * .15 + wood(p.x + fk * .37, n, 3. + fk * 5.) * (.15 + fk * .04);
    vec3 leaf = uTrees * (1. - fk * .12) * (.86 + .3 * smoothstep(.12, 0., y - p.y) + (fb(vec2(p.x * n * 2.2, p.y * 34.)) - .5) * .5); // lit from above, darker inside
    leaf = mix(leaf, uLow, (.5 - fk * .2) * uMist + .16 * smoothstep(.05, .22, y - p.y)); // mist gathers round the trunks
    leaf = mix(leaf, uLow * .92 + .03, uSnow * smoothstep(.05, .0, y - p.y) * .85);
    c = mix(c, leaf, 1. - smoothstep(-.003, .003, p.y - y));
  }
  gl_FragColor = vec4(c, 1.);
}`
export class View {
  constructor(renderer) {
    this.r = renderer
    this.rt = new THREE.WebGLRenderTarget(1024, 768, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, depthBuffer: false })
    this.u = { uTop: { value: new THREE.Color() }, uLow: { value: new THREE.Color() }, uTrees: { value: new THREE.Color() }, uMist: { value: 1 }, uSnow: { value: 0 } }
    this.scene = new THREE.Scene()
    this.scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: this.u, depthTest: false, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: N2 + VIEW })))
    this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  }
  paint({ top, low, trees, mist }, snow) {
    this.u.uSnow.value = snow
    this.u.uTop.value.set(...top); this.u.uLow.value.set(...low); this.u.uTrees.value.set(...trees); this.u.uMist.value = mist
    const prev = this.r.getRenderTarget()
    this.r.setRenderTarget(this.rt); this.r.render(this.scene, this.cam); this.r.setRenderTarget(prev)
  }
}

// marker on the inside of the glass: lit by the room at night and by the sky behind it in the day
const PEN = 'if (uPenOn > .5) { vec4 pen = texture2D(uPen, vUv); o = o * (1. - pen.a * .94) + pen.rgb * (.34 + min(1., dot(textureLod(uView, vec2(.5, .62), 7.).rgb, vec3(.33)) * uGlow) * .3); }'
export function wetGlass(view, w, h, writing, at = [0, 1.6]) {
  const u = { uFlake: wx.uFlake, uAt: { value: new THREE.Vector2(...at) }, uTime: time, uThru: { value: 0 }, uView: { value: view.rt.texture }, uSize: { value: new THREE.Vector2(w, h) }, uRain: { value: 1 }, uFog: { value: 0.45 }, uInk: { value: writing ?? null }, uPen: { value: null }, uPenOn: { value: 0 }, uInkOn: { value: 0 }, uGlow: { value: 1 }, uRoom: { value: new THREE.Color(0.1, 0.06, 0.03) } }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.ShaderMaterial({ uniforms: u, vertexShader: 'varying vec2 vUv; varying vec3 vW, vC; void main(){ vUv = uv; vW = position; vC = (inverse(modelMatrix) * vec4(cameraPosition, 1.)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: N2 + /* glsl */ `
    varying vec2 vUv; varying vec3 vW, vC; uniform vec2 uAt; uniform float uTime, uFlake, uRain, uFog, uInkOn, uGlow, uPenOn, uThru; uniform vec2 uSize; uniform sampler2D uView, uInk, uPen; uniform vec3 uRoom;
    // beads that grow, hold, and dry
    vec3 beads(vec2 p, float n, float t, float keep){
      vec2 g = p * n, id = floor(g), f = fract(g) - .5; float r0 = hh(id + 7.);
      vec2 c = (vec2(hh(id + 1.), hh(id + 3.)) - .5) * .6; vec2 d = f - c; d.x += (no(p * n * 3.) - .5) * .12;
      float life = fract(t * .03 * (.4 + r0) + r0 * 9.); float R = (.08 + .2 * r0 * r0) * smoothstep(0., .12, life) * (1. - smoothstep(.75, 1., life)) * step(r0, keep);
      float k = (1. - smoothstep(R * .55, R, length(d))); return vec3(-d / max(R, .02) * k, k);
    }
    // heavier drops that gather, run, catch, and leave a cleared track
    vec3 runs(vec2 p, float n, float t){
      float col = floor(p.x * n); float s = hh(vec2(col, 5.)); float x = fract(p.x * n) - .5;
      float per = 1.; float yy = p.y * 1.1 + s * 7.; float cell = floor(yy + t * (.05 + s * .09)); float cs = hh(vec2(col, cell));
      float f = fract(yy + t * (.05 + s * .09));
      float tt = fract(t * (.05 + s * .06) + cs); float drop = 1. - (tt + sin(tt * 18.) * .025);
      float wig = (no(vec2(p.y * 7., col)) - .5) * .5 + (no(vec2(p.y * 23., col + 5.)) - .5) * .16; x -= wig + (cs - .5) * .3;
      float on = step(cs, .62 * uRain);
      vec2 d = vec2(x / n, (f - drop) / 1.1); d.y *= d.y > 0. ? .55 : 1.; float R = .0085 + cs * .006;
      float k = (1. - smoothstep(R * .45, R, length(d))) * on;
      float above = smoothstep(0., .03, f - drop) * (1. - smoothstep(.1, .75, f - drop));
      float track = (1. - smoothstep(.002, .0062, abs(x / n))) * above * on;
      vec2 b = vec2(x / n, (fract(p.y * 34.) - .5) / 34.); float kb = (1. - smoothstep(.0015, .0036, length(b))) * above * on * step(.45, hh(vec2(floor(p.y * 34.), col)));
      return vec3(-d / R * k - b / .0036 * kb * .8, 0.) + vec3(0., 0., max(max(k, kb), track * .75));
    }
    void main(){
      vec2 p = (vUv - .5) * uSize; float t = uTime;
      vec3 a = beads(p, 26., t, .5 + uRain * .4), b = beads(p + 4.3, 58., t * 1.4, .35 + uRain * .5);
      vec3 c = runs(p, 13., t * 1.2), d = runs(p + 2.7, 21., t * .9);
      vec2 n = a.xy + b.xy * .7 + c.xy + d.xy * .9; float clear = clamp(max(max(a.z, b.z * .8), max(c.z, d.z)), 0., 1.);
      // breath and cold: fog hugs the bottom and the corners
      float e = max(abs(vUv.x - .5) * 1.5, .82 - vUv.y); float patchy = fb(p * 5.) * .5;
      float fog = clamp(uFog * (.45 + smoothstep(.1, .95, e + patchy * .6) * .75), 0., 1.);
      float ink = 0.;
      if (uInkOn > .001) { ink = texture2D(uInk, vUv).r; float blob = (1. - smoothstep(.5, .76, length((vUv - vec2(.5, .5)) * vec2(1.04, 1.2)) + (fb(p * 7.) - .5) * .16)); fog = mix(fog, max(fog, .93 * blob), uInkOn); fog *= 1. - ink * uInkOn * .97; }
      fog *= 1. - clear * .92;
      vec3 dir = normalize(vW - vC); vec2 far = vW.xy + uAt + dir.xy * (8.85 / max(-dir.z, .05));
      vec2 uvv = vec2(far.x / 15. + .5, (far.y + 2.1) / 10.5) - n * .055;
      float lod = mix(.6, 5.2, fog); vec3 o = vec3(0.); float rad = exp2(lod) / 1024. * .75; float ja = hh(gl_FragCoord.xy) * 6.28;
      for (int i = 0; i < 8; i++) { float an = ja + float(i) * 2.4; o += textureLod(uView, clamp(uvv + vec2(cos(an), sin(an)) * rad * sqrt((float(i) + .5) / 8.), .002, .998), max(0., lod - 1.4)).rgb; }
      o /= 8.; o *= uGlow;
      float milk = fog * mix(.5, .8, uInkOn); float lum = dot(textureLod(uView, vec2(.5, .62), 7.).rgb, vec3(.33)) * uGlow;
      if (uFlake > .01) for (int i = 0; i < 3; i++) { float k = float(i); vec2 g = far * (1.5 + k * .8) + vec2(sin(t * .35 + k * 2. + far.y) * .3, t * (.75 + .12 * k)), id = floor(g); o += (lum * .9 + .05) * uFlake * (1. - smoothstep(.04, .075, length(fract(g) - .5 - (vec2(hh(id + k), hh(id + k + 9.)) - .5) * .7))) * step(.35, hh(id + 4.)); }
      o = mix(o, vec3(lum) * vec3(.95, 1., 1.04) * mix(1.15, 1.75, uInkOn * fog) + uRoom * .5, milk);
      o *= 1. - ink * uInkOn * .45;
      // the lit room, faintly, in the pane and in every drop
      float fr = .03 + .5 * pow(1. - abs(dir.z), 4.);
      o += uRoom * fr * (1. - fog) * 2.; o += uRoom * pow(max(0., dot(normalize(vec3(n, .6)), normalize(vec3(.4, .65, .6)))), 26.) * clear * 7.;
      ${PEN}
      // a real place behind it: only the mist, the drops and the pen stay on the pane
      float a1 = max(max(milk, clear * .55), .07); if (uPenOn > .5) a1 = max(a1, texture2D(uPen, vUv).a * .94);
      gl_FragColor = vec4(o, mix(1., a1, uThru)); ${OUT}
    }` }))
  m.userData.u = u
  // the same pane with nothing running down it, for drawing without a graphics chip
  m.material.userData.plain = `varying vec2 vUv; varying vec3 vW, vC; uniform vec2 uAt; uniform float uFog, uInkOn, uGlow, uPenOn, uThru; uniform sampler2D uView, uInk, uPen; uniform vec3 uRoom;
    void main(){
      float fog = clamp(uFog * (.45 + smoothstep(.1, .95, max(abs(vUv.x - .5) * 1.5, .82 - vUv.y)) * .75), 0., 1.), ink = 0.;
      if (uInkOn > .001) { ink = texture2D(uInk, vUv).r; fog = mix(fog, max(fog, .93 * (1. - smoothstep(.5, .76, length((vUv - .5) * vec2(1.04, 1.2))))), uInkOn) * (1. - ink * uInkOn * .97); }
      vec3 dir = normalize(vW - vC); vec2 far = vW.xy + uAt + dir.xy * (8.85 / max(-dir.z, .05));
      vec3 o = textureLod(uView, clamp(vec2(far.x / 15. + .5, (far.y + 2.1) / 10.5), .002, .998), mix(1.4, 5.2, fog)).rgb * uGlow;
      o = mix(o, vec3(dot(o, vec3(.33))) * mix(1.15, 1.75, uInkOn * fog) + uRoom * .5, fog * mix(.5, .8, uInkOn)) * (1. - ink * uInkOn * .45);
      o += uRoom * .06 * (1. - fog); ${PEN}
      float a1 = max(fog * mix(.5, .8, uInkOn), .07); if (uPenOn > .5) a1 = max(a1, texture2D(uPen, vUv).a * .94);
      gl_FragColor = vec4(o, mix(1., a1, uThru)); ${OUT}
    }`
  return m
}

/** A canvas-backed
 texture that can be redrawn. */
export function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas')
  c.width = w; c.height = h
  const t = new THREE.CanvasTexture(c)
  if (srgb) t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  t.userData = { redraw: (...a) => { const g = c.getContext('2d'); g.clearRect(0, 0, w, h); draw(g, w, h, ...a); t.needsUpdate = true } }
  t.userData.redraw()
  return t
}

/** A ring of gas: small blue flames that lean outward and never stand quite still. `set(k)` turns it up. */
export function gas(r = 0.05, n = 26, h = 0.034) {
  const u = { uTime: time, uK: { value: 0 }, uH: { value: h } }
  const m = new THREE.InstancedMesh(new THREE.ConeGeometry(0.0085, 1, 9, 5, true).translate(0, 0.5, 0), new THREE.ShaderMaterial({ ...add, side: THREE.DoubleSide, uniforms: u,
    vertexShader: /* glsl */ `varying float vY; uniform float uTime, uK, uH;
      void main(){
        vec4 at = instanceMatrix * vec4(0., 0., 0., 1.); float id = float(gl_InstanceID); vec2 out2 = normalize(at.xz);
        float f = (.86 + .16 * sin(uTime * 19. + id * 2.4) + .1 * sin(uTime * 31. + id * 5.7)) * uK; vY = position.y;
        vec3 p = position; p.xz *= 1. - .35 * vY; p.y *= uH * f; p += at.xyz; p.xz += out2 * vY * vY * uH * .75 * f;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
      }`,
    fragmentShader: `varying float vY; uniform float uK; void main(){ vec3 c = mix(vec3(.05, .22, 1.7), vec3(.35, 1., 2.4), smoothstep(.0, .5, vY)) * (1. - smoothstep(.35, 1., vY)); gl_FragColor = vec4(c * uK * 1.25, 1.); ${OUT} }` }), n)
  const q = new THREE.Matrix4(); for (let i = 0; i < n; i++) { const a = (i / n) * 6.2832; m.setMatrixAt(i, q.makeTranslation(Math.cos(a) * r, 0, Math.sin(a) * r)) }
  m.frustumCulled = false; m.renderOrder = 5; m.visible = false
  // its light on the dark plate underneath
  const pool = new THREE.Mesh(new THREE.CircleGeometry(r * 3, 32).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ ...add, uniforms: u, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `varying vec2 vUv; uniform float uK; void main(){ float d = length(vUv - .5) * 2.; gl_FragColor = vec4(vec3(.05, .2, .8) * uK * .55 * pow(max(0., 1. - d), 1.6), 1.); ${OUT} }` }))
  pool.visible = false; pool.renderOrder = 4
  const g = new THREE.Group(); g.add(pool, m); g.userData.set = (k) => { u.uK.value = k; m.visible = pool.visible = k > 0.01 }
  return g
}
