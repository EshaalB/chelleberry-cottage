// What the air shows: sunbeams with dust in them, and mist lying in the woods.
import * as THREE from 'three'
import { N2, time } from './fx'
import { wx } from './weather'

const inv = new THREE.Matrix4(), at = new THREE.Vector3()

/**
 * Sun through a window. win: the opening in the wall z = 0. dir: which way the light travels. The beam is a slanted box, and
 * every pixel asks how far it looks through that box, so it is right from any side without tracing steps through the air.
 */
export function beam(win, dir) {
  const g = new THREE.Group(), long = win.y1 / -dir[1], w = win.x1 - win.x0, h = win.y1 - win.y0
  const M = new THREE.Matrix4().set(w, 0, dir[0] * long, win.x0, 0, h, dir[1] * long, win.y0, 0, 0, dir[2] * long, 0, 0, 0, 0, 1)
  const u = { uK: { value: 0 }, uTime: time, uFrom: { value: at.clone() }, uLong: { value: new THREE.Vector3(w, h, Math.hypot(...dir) * long) }, uColor: { value: new THREE.Color(1, 0.6, 0.26) } }
  const opts = { uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }
  const box = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1).translate(0.5, 0.5, 0.5), new THREE.ShaderMaterial({ ...opts,
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: N2 + /* glsl */ `varying vec3 vP; uniform vec3 uFrom, uLong, uColor; uniform float uK, uTime;
      void main(){
        vec3 d = vP - uFrom; d /= length(d * uLong); vec3 a = -uFrom / d, b = (1. - uFrom) / d, lo = min(a, b), hi = max(a, b);
        float t0 = max(0., max(lo.x, max(lo.y, lo.z))), t1 = min(hi.x, min(hi.y, hi.z)); vec3 q = uFrom + d * mix(t0, t1, .5);
        // three panes with bars between them, and the light thins out as it goes
        float bars = smoothstep(.02, .14, .5 - abs(fract(q.x * 3.) - .5)), drift = .35 + 1.3 * fb(vec2(q.x * 5. + q.z * 2., q.y * 4. - uTime * .03));
        float k = max(0., t1 - t0) * uK * mix(1.2, .15, q.z) * mix(.25, 1., bars) * drift;
        gl_FragColor = vec4(uColor * k, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }))
  const n = 90, p = new Float32Array(n * 3), s = new Float32Array(n); for (let i = 0; i < n; i++) { p.set([Math.random(), Math.random(), Math.random() * 0.8], i * 3); s[i] = Math.random() }
  const dots = new THREE.BufferGeometry(); dots.setAttribute('position', new THREE.BufferAttribute(p, 3)); dots.setAttribute('own', new THREE.BufferAttribute(s, 1))
  const dust = new THREE.Points(dots, new THREE.ShaderMaterial({ ...opts,
    vertexShader: 'attribute float own; uniform float uTime; varying float vA; void main(){ float t = uTime * .012 * (.5 + own); vec3 q = fract(position + vec3(t * .7, -t, t * .5) + .03 * sin(uTime * .3 * own + position.zxy * 40.)); vec4 v = modelViewMatrix * vec4(q, 1.); vec3 e = min(q, 1. - q); vA = smoothstep(0., .06, min(e.x, min(e.y, e.z))) * (.4 + .6 * pow(.5 + .5 * sin(uTime * (.4 + own) + own * 50.), 2.)) * smoothstep(.25, .8, -v.z); gl_Position = projectionMatrix * v; gl_PointSize = clamp(5. / -v.z, 1.5, 5.); }',
    fragmentShader: 'uniform float uK; uniform vec3 uColor; varying float vA; void main(){ gl_FragColor = vec4(uColor * vA * uK * 9. * (1. - smoothstep(.1, .5, length(gl_PointCoord - .5))), 1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }))
  for (const m of [box, dust]) { m.matrixAutoUpdate = false; m.matrix.copy(M); m.frustumCulled = false; m.renderOrder = 4; g.add(m) }
  g.userData.air = true; g.visible = false
  g.userData.step = (k, cam) => {
    g.visible = k > 0.001; if (!g.visible) return
    u.uK.value = k; u.uFrom.value.copy(cam).applyMatrix4(inv.copy(box.matrixWorld).invert())
    // from inside there is no near side to draw, so the far one is, over everything
    const f = u.uFrom.value, m = box.material, inside = Math.min(f.x, f.y, f.z) > -0.12 && Math.max(f.x, f.y, f.z) < 1.12
    m.side = inside ? THREE.BackSide : THREE.FrontSide; m.depthTest = !inside
  }
  return g
}

/** Mist lying on the ground: a few wide sheets that fade as you look along them. */
export function mist(cx, cz, r, y) {
  const g = new THREE.Group(), u = { uK: { value: 0 }, uTime: time, uWind: wx.uWind, uColor: { value: new THREE.Color() }, tDepth: { value: null }, uLens: { value: new THREE.Vector4() } } // uLens: the picture's size, near, far
  const m = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: 'varying vec3 vP; varying vec2 vR; void main(){ vR = uv * 2. - 1.; vP = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.); }',
    fragmentShader: N2 + /* glsl */ `varying vec3 vP; varying vec2 vR; uniform float uK, uTime; uniform vec3 uColor, uWind; uniform vec4 uLens; uniform highp sampler2D tDepth;
      float metres(float z){ return uLens.z * uLens.w / (uLens.w - z * (uLens.w - uLens.z)); }
      void main(){ vec3 d = vP - cameraPosition; float l = length(d); vec2 q = vP.xz * .21 + vP.y * 3. + uWind.xy * uTime * .02;
        float a = smoothstep(.38, .72, fb(q)) * (1. - smoothstep(.55, 1., length(vR))) * smoothstep(.02, .22, abs(d.y) / l) * smoothstep(1., 4., l) * (1. - smoothstep(9., 20., l));
        if (uLens.x > 0.) a *= smoothstep(0., .9, metres(texture2D(tDepth, gl_FragCoord.xy / uLens.xy).r) - metres(gl_FragCoord.z)); // it thins out before it touches a trunk or the ground
        gl_FragColor = vec4(uColor, a * uK);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` })
  const disc = new THREE.CircleGeometry(r, 24).rotateX(-Math.PI / 2)
  for (let i = 0; i < 3; i++) { const s = new THREE.Mesh(disc, m); s.position.set(cx, y + 0.25 + i * 0.3, cz); s.renderOrder = 3; g.add(s) }
  g.userData.air = true; g.visible = false
  /** With a picture of how far away everything is, the mist can fade where it meets things. Without one it is cut off at them. */
  g.userData.soft = (depth, w, h, cam) => { m.depthTest = !depth; u.tDepth.value = depth; u.uLens.value.set(depth ? w : 0, h, cam.near, cam.far) }
  g.userData.step = (k, c) => { g.visible = k > 0.001; u.uK.value = k; u.uColor.value.setRGB(...c) }
  return g
}
