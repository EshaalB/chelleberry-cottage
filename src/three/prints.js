// The marks your feet leave: pressed into snow and wet earth, and wet soles on a floor indoors, which dry while you watch.
import * as THREE from 'three'
import { wx } from './weather'
import { ROOMS } from './plan'

const N = 40, now = { value: 0 }
let mat = null
const material = () => (mat ??= new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, blending: THREE.MultiplyBlending, premultipliedAlpha: true, toneMapped: false, uniforms: { uNow: now },
  vertexShader: 'attribute vec4 aMark; attribute float aLife; uniform float uNow; varying vec2 q; varying vec4 m; void main(){ q = uv * 2. - 1.; float a = (uNow - aMark.w) / max(aLife, .01); m = vec4(aMark.rgb, aLife > 0. ? 1. - smoothstep(.35, 1., a) : 0.); gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.); }',
  // a heel and the ball of the foot, joined along the outer side; the tread shows as faint bars
  fragmentShader: `varying vec2 q; varying vec4 m; void main(){ vec2 p = q * vec2(.5, 1.); float f = fwidth(p.y) * 1.5 + .03, ball = length((p - vec2(0., .4)) * vec2(1.05, .82)) - .36, heel = length((p - vec2(.02, -.62)) * vec2(1.15, 1.)) - .27, waist = max(abs(p.x - .06) - .17, abs(p.y + .15) - .4);
    float s = 1. - smoothstep(-f, f, min(min(ball, heel), waist)), bars = 1. - .28 * smoothstep(.1, .5, sin(p.y * 34.)) * (1. - smoothstep(.02, .08, fwidth(p.y))); gl_FragColor = vec4(mix(vec3(1.), m.rgb, s * bars * m.a), 1.); }`,
}))
export class Prints {
  constructor(w) { this.w = w; this.by = {} }
  step(dt) { now.value += dt }
  /** A foot comes down at this place in the world. */
  add(x, y, z, yaw, side) {
    const w = this.w, room = w.place, out = ROOMS[room].out, on = w.surface(), snow = out ? wx.uSnow.value : 0, wet = out ? (on === 'grass' ? 0 : wx.uWet.value) : on === 'rug' ? 0 : w.soles
    if (w.wet || w.up > 0.05 || (snow < 0.25 && wet < 0.08) || !w.rooms[room]?.scene) return
    let g = this.by[room]
    if (g?.parent !== w.rooms[room].scene) {
      g = this.by[room] = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.15, 0.27).rotateX(-Math.PI / 2), material(), N); g.geometry.setAttribute('aMark', new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4)); g.geometry.setAttribute('aLife', new THREE.InstancedBufferAttribute(new Float32Array(N), 1))
      Object.assign(g.userData, { n: 0, air: true, moves: true }); g.frustumCulled = false; g.raycast = () => {}; g.renderOrder = 1; w.rooms[room].scene.add(g)
    }
    const i = g.userData.n++ % N, a = g.geometry.attributes, k = 1 - 0.42 * Math.min(1, wet), q = new THREE.Matrix4().makeRotationY(yaw + Math.PI + side * 0.12).setPosition(x, y + 0.006, z)
    g.setMatrixAt(i, q); a.aMark.setXYZW(i, ...(snow >= 0.25 ? [0.6, 0.68, 0.84] : [k, k, k * 1.02]), now.value); a.aLife.setX(i, snow >= 0.25 ? 120 : 16); a.aMark.needsUpdate = a.aLife.needsUpdate = g.instanceMatrix.needsUpdate = true
  }
}
