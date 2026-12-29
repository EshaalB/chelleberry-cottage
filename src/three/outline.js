// A soft line of light around the thing you are looking at.
// Its shape is drawn white into a small picture of its own; the edge of that shape, blurred, goes over the finished
// frame. Only the part of the screen the thing covers is touched, so it costs next to nothing.
import * as THREE from 'three'

/** Whether it can be seen: a towel is both folded and hanging, and only one of them shows. */
const shown = (q) => { for (; q?.parent; q = q.parent) if (!q.visible) return false; return true }
export class Outline {
  constructor() {
    this.scene = new THREE.Scene(); this.scene.matrixWorldAutoUpdate = false
    this.white = new THREE.MeshBasicMaterial({ color: '#fff', side: THREE.DoubleSide, toneMapped: false, depthTest: false, depthWrite: false })
    this.rt = new THREE.WebGLRenderTarget(2, 2, { depthBuffer: false })
    this.u = { tMask: { value: this.rt.texture }, uPx: { value: new THREE.Vector2() }, uK: { value: 0 }, uHit: { value: 0 }, uC: { value: new THREE.Color('#fff0cf').convertLinearToSRGB() } }
    this.over = new THREE.Scene()
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3))
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({
      transparent: true, depthTest: false, depthWrite: false, toneMapped: false, uniforms: this.u,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: /* glsl */ `
        varying vec2 vUv; uniform sampler2D tMask; uniform vec2 uPx; uniform float uK, uHit; uniform vec3 uC;
        void main(){
          float c = texture2D(tMask, vUv).r, near = 0., far = 0.;
          for (int i = 0; i < 12; i++) { float a = float(i) * .5236; vec2 d = vec2(cos(a), sin(a)) * uPx; near += texture2D(tMask, vUv + d * 1.7).r; far += texture2D(tMask, vUv + d * 6.).r; }
          float line = (1. - c) * smoothstep(.02, .36, near / 12.), glow = (1. - c) * far / 12.;
          gl_FragColor = vec4(uC, uK * min(1., max(max(line, glow * (.6 + uHit)), c * (.07 + .2 * uHit))));
        }` }))
    m.frustumCulled = false; this.over.add(m); this.flat = new THREE.Camera()
    this.k = 0; this.hit = 0; this.of = null; this.pairs = []
  }
  /** What to draw a line around: one or more groups, or nothing. Says whether there was any shape to draw. */
  set(list) {
    const key = list?.map((g) => g.uuid).join() || null
    if (key === this.of) return this.pairs.length > 0
    if (!key) { this.of = null; this.leaving = true; return false }
    this.of = key; this.leaving = false; this.roots = list; this.pairs = []; this.scene.clear(); this.k = 0
    // see-through things are left out, unless the whole of it is glass
    for (const clear of [false, true]) if (!this.pairs.length) for (const g of list) g.traverse((q) => {
      if (!q.isMesh || q.isInstancedMesh || (clear ? q.material.isShaderMaterial || q.parent.userData.air : q.material.transparent) || q.material.blending === THREE.AdditiveBlending) return
      const m = q.isSkinnedMesh ? new THREE.SkinnedMesh(q.geometry, this.white) : new THREE.Mesh(q.geometry, this.white); if (q.isSkinnedMesh) m.bind(q.skeleton, q.bindMatrix); m.matrixAutoUpdate = m.matrixWorldAutoUpdate = false; m.frustumCulled = false; this.scene.add(m); this.pairs.push([m, q])
    })
    return this.pairs.length > 0
  }
  box(b) { b.makeEmpty(); for (const g of this.roots) b.expandByObject(g); return b }
  /** rect: the part of the picture it covers, −1…1 both ways. */
  draw(r, cam, rect, dt, px) {
    this.k = Math.min(1, Math.max(0, this.k + (this.leaving ? -dt : dt) * 7)); this.hit = Math.max(0, this.hit - dt * 4); if (!this.k || !this.pairs.length) return
    const W = r.domElement.width, H = r.domElement.height, w = Math.ceil(W / 2), h = Math.ceil(H / 2), pad = 9 * px
    if (this.rt.width !== w || this.rt.height !== h) this.rt.setSize(w, h)
    const x0 = Math.max(0, Math.floor((rect[0] * 0.5 + 0.5) * W - pad)), y0 = Math.max(0, Math.floor((rect[1] * 0.5 + 0.5) * H - pad)), x1 = Math.min(W, Math.ceil((rect[2] * 0.5 + 0.5) * W + pad)), y1 = Math.min(H, Math.ceil((rect[3] * 0.5 + 0.5) * H + pad))
    if (x1 <= x0 || y1 <= y0) return
    for (const [m, q] of this.pairs) { m.matrixWorld.copy(q.matrixWorld); if (q.isSkinnedMesh) m.bindMatrixInverse.copy(q.bindMatrixInverse); m.visible = shown(q) }
    const auto = r.autoClear, ratio = r.getPixelRatio(); r.autoClear = false
    this.rt.scissorTest = true; const M = Math.ceil(px * 4) + 2 // the blur reads a little past the edge, so that much more is wiped clean
    this.rt.scissor.set((x0 >> 1) - M, (y0 >> 1) - M, ((x1 - x0) >> 1) + M * 2, ((y1 - y0) >> 1) + M * 2)
    r.setRenderTarget(this.rt); r.clear(true, false, false); r.render(this.scene, cam)
    this.u.uHit.value = this.hit * this.hit; this.u.uPx.value.set(px / W, px / H); this.u.uK.value = this.k * this.k * (3 - 2 * this.k)
    r.setRenderTarget(null); r.setScissorTest(true); r.setScissor(x0 / ratio, y0 / ratio, (x1 - x0) / ratio, (y1 - y0) / ratio)
    r.render(this.over, this.flat); r.setScissorTest(false); r.autoClear = auto
  }
  get fading() { return this.hit > 0 || this.leaving ? this.k > 0 : this.k < 1 && this.pairs.length > 0 }
  dispose() { this.rt.dispose() }
}
