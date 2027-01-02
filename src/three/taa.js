// Temporal anti-aliasing and the traced sun shadows. The lens is nudged by part of a dot each frame and the frames are
// averaged, which settles shimmering edges. The shadow rays are thrown here too, a different one each frame, so the average is soft.
import * as THREE from 'three'
import { Pass, FullScreenQuad } from 'three/addons/postprocessing/Pass.js'

const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b) } return r }
const JITTER = Array.from({ length: 8 }, (_, i) => [halton(i + 1, 2) - 0.5, halton(i + 1, 3) - 0.5])
const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }'

export class TAAPass extends Pass {
  /** cam: the lens that is nudged. depth: the uniform that holds this frame's distances. */
  constructor(cam, depth) {
    super(); this.needsSwap = false; this.cam = cam; this.frame = 0; this.smooth = true; this.fresh = true
    const target = () => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false })
    this.a = target(); this.b = target()
    this.u = { tNow: { value: null }, tPast: { value: null }, tDepth: depth, uTexel: { value: new THREE.Vector2() }, uBack: { value: new THREE.Matrix4() }, uPast: { value: new THREE.Matrix4() }, uKeep: { value: 0 },
      uBody: { value: 0 }, uToLight: { value: new THREE.Vector3(0, 1, 0) }, uFeet: { value: new THREE.Vector4() }, uSide: { value: new THREE.Vector2(1, 0) }, uContact: { value: 0 }, uSunV: { value: new THREE.Vector3(0, 1, 0) }, uTan: { value: new THREE.Vector2(1, 0.6) }, uRange: { value: new THREE.Vector2(0.05, 60) }, uFrame: { value: 0 } }
    this.last = new THREE.Matrix4(); this.now = new THREE.Matrix4(); this.held = new THREE.Vector2()
    this.mix = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: this.u, vertexShader: VERT, depthTest: false, depthWrite: false, fragmentShader: /* glsl */ `
      varying vec2 vUv; uniform sampler2D tNow, tPast; uniform highp sampler2D tDepth; uniform vec2 uTexel, uTan, uRange; uniform mat4 uBack, uPast; uniform vec3 uSunV; uniform float uKeep, uContact, uFrame, uBody; uniform vec3 uToLight; uniform vec4 uFeet; uniform vec2 uSide;
      float noise(vec2 q){ vec3 a = fract(vec3(q.xyx) * .1031); a += dot(a, a.yzx + 33.33); return fract((a.x + a.y) * a.z); }
      float metres(vec2 q){ return uRange.x * uRange.y / (uRange.y - texture2D(tDepth, q).r * (uRange.y - uRange.x)); }
      // one ray a frame towards somewhere on the sun's face, reaching most of a metre, asked of what is already on screen
      float shadow(){ float z = metres(vUv); if (z > 12.) return 0.; vec3 p = vec3((vUv * 2. - 1.) * uTan * z, -z); vec2 at = gl_FragCoord.xy + uFrame * 17.31;
        vec3 d = normalize(uSunV + (vec3(noise(at), noise(at + 19.19), noise(at + 41.7)) - .5) * .11); float j = noise(at + 7.3);
        for (int i = 0; i < 14; i++) { float k = (float(i) + j) / 14., t = .012 + k * k * .8; vec3 q = p + d * t; if (q.z > -uRange.x) break; vec2 s = q.xy / -q.z / uTan * .5 + .5; if (s.x < 0. || s.x > 1. || s.y < 0. || s.y > 1.) break;
          float in1 = -q.z - metres(s); if (in1 > .008 + z * .004 && in1 < .05 + t * .22) return (1. - k * .6) * (1. - smoothstep(7., 12., z)); }
        return 0.; }
      // how much of the light a rounded limb from a to b keeps from the point p
      float limb(vec3 p, vec3 a, vec3 b, float r){ float o = 0.; for (int i = 0; i < 10; i++) { vec3 s = mix(a, b, float(i) / 9.) - p; float k = dot(s, uToLight); if (k <= 0.) continue; float soft = r * .3 + k * .05; o = max(o, (1. - smoothstep(r - soft, r + soft, length(s - uToLight * k))) / (1. + k * k * .05)); } return o; }
      // your shadow: two legs, a trunk and a head, and the dark just under your feet
      float body(){ float d = texture2D(tDepth, vUv).r; if (d >= 1.) return 0.; vec4 w = uBack * vec4(vUv * 2. - 1., d * 2. - 1., 1.); vec3 p = w.xyz / w.w; vec3 f = uFeet.xyz; float h = uFeet.w, off = length(p.xz - f.xz);
        if (off > 4. || (off < .3 && p.y > f.y + .06)) return 0.; /* not on yourself */
        vec3 side = vec3(uSide.x, 0., uSide.y) * .11, up = vec3(0., h, 0.);
        float o = max(limb(p, f + side + up * .04, f + side + up * .85, .085), limb(p, f - side + up * .04, f - side + up * .85, .085));
        o = max(o, max(limb(p, f + up * .9, f + up * 1.35, .18), limb(p, f + up * 1.55, f + up * 1.62, .12)));
        return max(o, .8 * exp(-off * off / .06) * (1. - smoothstep(.02, .25, abs(p.y - f.y)))); }
      void main(){
        vec4 now = texture2D(tNow, vUv); float dark = uContact > 0. ? 1. - uContact * shadow() : 1.; if (uBody > 0.) dark *= 1. - uBody * body(); now.rgb *= dark;
        if (uKeep <= 0.) { gl_FragColor = now; return; }
        float d = texture2D(tDepth, vUv).r; vec4 w = uBack * vec4(vUv * 2. - 1., d * 2. - 1., 1.), c = uPast * (w / w.w); vec2 was = c.xy / c.w * .5 + .5;
        if (c.w <= 0. || was.x < 0. || was.x > 1. || was.y < 0. || was.y > 1.) { gl_FragColor = now; return; }
        vec3 lo = now.rgb, hi = now.rgb; for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) { vec3 n = texture2D(tNow, vUv + vec2(x, y) * uTexel).rgb; lo = min(lo, n); hi = max(hi, n); }
        // what was here before may only be as different as this dot's neighbours are now, or moving things leave ghosts
        vec3 past = clamp(texture2D(tPast, was).rgb, lo * (1. - max(uContact, uBody)), hi);
        float a = (1. - uKeep) / (1. + max(now.r, max(now.g, now.b))), b = uKeep / (1. + max(past.r, max(past.g, past.b)));
        gl_FragColor = vec4((now.rgb * a + past * b) / (a + b), now.a);
      }` }))
    this.copy = new FullScreenQuad(new THREE.ShaderMaterial({ uniforms: { tNow: { value: null } }, vertexShader: VERT, depthTest: false, depthWrite: false, fragmentShader: 'varying vec2 vUv; uniform sampler2D tNow; void main(){ gl_FragColor = texture2D(tNow, vUv); }' }))
  }
  setSize(w, h) { this.a.setSize(w, h); this.b.setSize(w, h); this.u.uTexel.value.set(1 / w, 1 / h); this.fresh = true }
  /** Nudges the lens for this frame. Call before anything is drawn, and settle() afterwards. */
  nudge() {
    const e = this.cam.projectionMatrix.elements
    this.cam.updateMatrixWorld(); this.now.multiplyMatrices(this.cam.projectionMatrix, this.cam.matrixWorldInverse); this.held.set(e[8], e[9]); this.frame = (this.frame + 1) % 64
    if (!this.smooth) return
    const [x, y] = JITTER[this.frame % 8]; e[8] += x * 2 * this.u.uTexel.value.x; e[9] += y * 2 * this.u.uTexel.value.y
  }
  settle() { const e = this.cam.projectionMatrix.elements; e[8] = this.held.x; e[9] = this.held.y }
  render(r, _, read) {
    const u = this.u, depth = u.tDepth.value
    if (!depth) { this.fresh = true; return }
    u.tNow.value = read.texture; u.tPast.value = this.a.texture; u.uKeep.value = this.smooth && !this.fresh ? (this.moving ? 0.5 : 0.88) : 0 /* a swinging door leaves a trail if too much of the last frame is kept */; u.uFrame.value = this.smooth ? this.frame : 0
    u.uBack.value.copy(this.now).invert(); u.uPast.value.copy(this.last); u.uRange.value.set(this.cam.near, this.cam.far)
    r.setRenderTarget(this.b); this.mix.render(r)
    this.copy.material.uniforms.tNow.value = this.b.texture; r.setRenderTarget(read); this.copy.render(r); r.setRenderTarget(null)
    const t = this.a; this.a = this.b; this.b = t; this.last.copy(this.now); this.fresh = false
  }
  dispose() { this.a.dispose(); this.b.dispose(); this.mix.material.dispose(); this.mix.dispose(); this.copy.material.dispose(); this.copy.dispose() }
}
