// The things you can touch. Each builder returns a Group with its own small controls.
import * as THREE from 'three'
import { V, rng, box, cyl, lathe, tube, sheet, pillow, fbm, leaf, xf, Kit } from './geo'
import { bowlGeo, mug, plantPot, trailing, log, HEARTH, SHELF, OAKD, WALNUT } from './set'
import { TOOL, eater } from './cook'
import { tasty } from './materials'
import { flame, waxGlow, waxStick, fire, steam, canvasTex } from './fx'

export const HAND = '"M Hut Hand", "Alegreya Sans", sans-serif'
export const SERIF = HAND
const kit = (M, fn, o) => { const K = new Kit(M); fn(K); return K.build(o) }
const flat = (M, w, h, tex, { curl = 0.004, ...o } = {}) => {
  const m = new THREE.MeshStandardMaterial({ map: tex, normalMap: M.paper.normalMap, roughness: 0.85, side: THREE.DoubleSide, ...o })
  const g = sheet(10, 10, (u, v) => V((u - 0.5) * w, (0.5 - v) * h, Math.pow(Math.abs(u - 0.5) * 2, 3) * curl + Math.pow(v, 5) * curl * 1.6))
  const uv = g.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i))
  const me = new THREE.Mesh(g, m)
  me.castShadow = me.receiveShadow = true
  return me
}

/* ------------------------------------------------------------------ lantern */
export function lantern(M) {
  const g = kit(M, (K) => {
    const c = '#4a443c'
    K.add(lathe([[0, 0], [0.058, 0], [0.06, 0.004], [0.06, 0.016], [0.05, 0.024], [0.045, 0.026], [0.045, 0.04], [0.036, 0.046], [0, 0.046]], { seg: 40 }), 'iron', c)
    K.add(lathe([[0.05, 0.196], [0.052, 0.2], [0.046, 0.212], [0.028, 0.232], [0.026, 0.246], [0.034, 0.25], [0.03, 0.258], [0.012, 0.268], [0, 0.27]], { seg: 40 }), 'iron', c)
    K.add(lathe([[0, 0.2], [0.05, 0.197]], { seg: 40 }), 'iron', c)
    for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.785; K.add(cyl(0.0022, 0.0022, 0.16, 8), 'iron', c, { p: [Math.cos(a) * 0.05, 0.118, Math.sin(a) * 0.05] }) }
    for (const y of [0.085, 0.15]) K.add(new THREE.TorusGeometry(0.05, 0.0016, 6, 40), 'iron', c, { p: [0, y, 0], r: [Math.PI / 2, 0, 0] })
    K.add(tube([[-0.05, 0.2, 0], [-0.058, 0.25, 0], [-0.03, 0.318, 0], [0, 0.33, 0], [0.03, 0.318, 0], [0.058, 0.25, 0], [0.05, 0.2, 0]], 0.002, { seg: 40, rs: 6 }), 'iron', c)
    K.add(cyl(0.02, 0.021, 0.055, 28), 'wax', '#e8dcc2', { p: [0, 0.074, 0] })
    K.add(cyl(0.001, 0.0008, 0.01, 6), 'soil', '#1a1410', { p: [0, 0.105, 0] })
    K.add(lathe([[0.041, 0.046], [0.0435, 0.08], [0.0435, 0.15], [0.039, 0.196]], { seg: 40 }), 'glass', '#fff')
  })
  const f = flame(0.05, 2)
  { const w = waxStick(0.0208, 0.054); w.position.y = 0.047; g.add(w) }
  f.position.y = 0.101
  g.add(f)
  // 0 = small, 1 = full: the breath
  g.userData.breathe = (v) => { f.scale.set(0.028 + v * 0.026, 0.034 + v * 0.05, 1); f.userData.u.uLit.value = 0.65 + v * 0.75 }
  g.userData.breathe(0.45)
  return g
}

/* ------------------------------------------------------------------ broom, bowl */
export function broom(M) {
  return kit(M, (K) => {
    K.add(tube([[0, 0.3, 0], [0.004, 0.8, 0], [-0.002, 1.38, 0]], 0.0115, { seg: 20, rs: 12 }), 'wood', '#b08a5e')
    const r = rng(6)
    for (let i = 0; i < 190; i++) {
      const u = r(-1, 1), w = r(-1, 1)
      K.add(tube([[u * 0.014, 0.36, w * 0.012], [u * 0.05, 0.27, w * 0.02], [u * 0.085 + r(-0.012, 0.012), 0.15, w * 0.028], [u * 0.12 + r(-0.022, 0.022), r(0.0, 0.03), w * 0.034 + r(-0.012, 0.012)]], 0.0017, { seg: 6, rs: 4 }), 'wicker', '#e0c488')
    }
    for (const [y, a] of [[0.35, 0.02], [0.27, 0.052], [0.25, 0.058]]) K.add(new THREE.TorusGeometry(1, 0.05, 6, 30), 'linen', '#7a4b40', { p: [0, y, 0], r: [Math.PI / 2, 0, 0], s: [a + 0.004, a * 0.25 + 0.013, 0.06] })
  })
}
export function worryBowl(M) {
  const g = kit(M, (K) => K.add(lathe([[0, 0.006], [0.036, 0.006], [0.04, 0], [0.044, 0.008], [0.082, 0.038], [0.1, 0.078], [0.0965, 0.08], [0.078, 0.042], [0.04, 0.016], [0, 0.013]], { smooth: 0, seg: 64, wobble: 0.022 }), 'ceramic', '#b08d80'))
  const coal = new THREE.Mesh(new THREE.CircleGeometry(0.066, 32), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uK: { value: 0 } }, vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'varying vec2 vUv; uniform float uK; void main(){ float d = length(vUv - .5) * 2.; float a = atan(vUv.y - .5, vUv.x - .5); float n = sin(a * 5. + d * 9.) * sin(a * 3. - d * 14.) * .5 + .5; gl_FragColor = vec4(vec3(1., .24, .03) * uK * (.25 + n) * (1. - smoothstep(.1, 1., d)), 1.); }' }))
  coal.rotation.x = -Math.PI / 2
  coal.position.y = 0.034
  g.add(coal)
  g.userData.glow = (k) => (coal.material.uniforms.uK.value = k)
  return g
}

/* ------------------------------------------------------------------ fire */
export function hearthFire(M) {
  const { cx } = HEARTH
  const g = kit(M, (K) => {
    log(K, [cx, 0.185, 0.24], [0.02, 0.3, Math.PI / 2 + 0.06], 0.42, 0.042)
    log(K, [cx + 0.01, 0.18, 0.15], [0, 1.2, Math.PI / 2 - 0.05], 0.4, 0.045)
    log(K, [cx - 0.03, 0.255, 0.195], [0.25, 0.7, Math.PI / 2 + 0.28], 0.34, 0.036)
  })
  // heat in the cracks of the logs
  g.children.forEach((c) => {
    if (c.name !== 'bark' && c.name !== 'wood') return
    c.material = c.material.clone()
    c.material.onBeforeCompile = (s) => {
      s.uniforms.uTime = g.userData.time ?? { value: 0 }
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vLp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLp = position;')
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        varying vec3 vLp; uniform float uTime;
        float eh(vec3 p){ p = fract(p * .3183 + .1); p *= 17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
        float en(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f); return mix(mix(mix(eh(i),eh(i+vec3(1,0,0)),f.x),mix(eh(i+vec3(0,1,0)),eh(i+vec3(1,1,0)),f.x),f.y),mix(mix(eh(i+vec3(0,0,1)),eh(i+vec3(1,0,1)),f.x),mix(eh(i+vec3(0,1,1)),eh(i+vec3(1,1,1)),f.x),f.y),f.z); }`)
        .replace('#include <emissivemap_fragment>', `
        float crack = 1. - abs(en(vLp * 46.) * 2. - 1.); crack = smoothstep(.72, 1., crack);
        float ash = en(vLp * 21.); float puls = .7 + .3 * sin(uTime * 1.3 + ash * 9.);
        diffuseColor.rgb = mix(diffuseColor.rgb * .16, vec3(.32, .3, .28), smoothstep(.62, .8, ash) * .6);
        totalEmissiveRadiance += vec3(1., .2, .025) * (crack * 3.4 + (1. - smoothstep(.2, .55, ash)) * .5) * puls;`)
    }
    c.material.customProgramCacheKey = () => 'coal'
  })
  const f = fire(0.44, 0.44)
  f.position.set(cx, 0.185, 0.2)
  g.add(f)
  return g
}

/* ------------------------------------------------------------------ desk things (origin on the desktop) */
export function deskLamp(M) {
  const g = new THREE.Group()
  const c = '#3f5148'
  g.add(kit(M, (K) => {
    K.add(lathe([[0, 0], [0.078, 0], [0.081, 0.004], [0.08, 0.014], [0.03, 0.024], [0.012, 0.03], [0, 0.03]], { seg: 48 }), 'enamel', c)
    K.add(tube([[0, 0.028, 0], [0.006, 0.05, 0], [0.066, 0.24, 0]], 0.0052, { seg: 18, rs: 10 }), 'brass', '#96764a')
    K.add(cyl(0.012, 0.012, 0.026, 20), 'enamel', c, { p: [0.066, 0.245, 0], r: [Math.PI / 2, 0, 0] })
    K.add(tube([[0.066, 0.245, 0], [0, 0.35, 0.012], [-0.088, 0.432, 0.03]], 0.0052, { seg: 18, rs: 10 }), 'brass', '#96764a')
    K.at({ p: [-0.1, 0.426, 0.034], r: [0.22, 0, -0.5] }, () => {
      K.add(lathe([[0.014, 0.05], [0.022, 0.046], [0.026, 0.02], [0.036, 0.006], [0.062, -0.034], [0.069, -0.054], [0.0675, -0.054], [0.06, -0.034], [0.034, 0.004], [0.022, 0.018], [0, 0.03]], { seg: 48 }), 'enamel', c)
      K.add(cyl(0.006, 0.006, 0.022, 14), 'brass', '#96764a', { p: [0, 0.058, 0] })
    })
    K.add(tube([[-0.07, 0.006, -0.02], [-0.12, 0.004, -0.06], [-0.1, 0.004, -0.13], [-0.16, 0.004, -0.2]], 0.0024, { seg: 30, rs: 6 }), 'linen', '#2c2622')
  }))
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.019, 20, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.72, 0.42).multiplyScalar(9) }))
  bulb.position.set(-0.106, 0.402, 0.042)
  bulb.name = 'bulb'
  g.add(bulb)
  return g
}
export function succulent(M) {
  return kit(M, (K) => {
    plantPot(K, [0, 0, 0], 0.046, 0.066, '#c1b49c')
    const r = rng(17)
    for (let ring = 0; ring < 6; ring++) {
      const n = 9 - ring, len = 0.052 - ring * 0.0068, tilt = -0.12 - ring * 0.25
      for (let i = 0; i < n; i++) K.add(leaf(len, len * 0.62, { droop: -0.2, cup: 0.5, prof: (t) => Math.pow(Math.sin(Math.PI * Math.pow(t, 1.25)), 0.55), nu: 6, nv: 8 }), 'leaf', new THREE.Color('#76906f').lerp(new THREE.Color('#b9b894'), ring / 7 + r(0.1)), { p: [0, 0.06 + ring * 0.0042, 0], r: [tilt, (i / n) * 6.283 + ring * 0.7, 0] })
    }
  })
}
export function pens(M) {
  return kit(M, (K) => {
    K.add(lathe([[0, 0.003], [0.034, 0.003], [0.036, 0], [0.038, 0.01], [0.037, 0.096], [0.034, 0.097], [0.034, 0.012], [0, 0.01]], { seg: 40, wobble: 0.015 }), 'ceramic', '#5d6b66')
    const r = rng(4), cs = ['#b98a5a', '#8b5648', '#3e4652', '#c9a24f', '#75846f', '#2c2622']
    cs.forEach((c, i) => {
      const a = i * 1.05, t = r(0.1, 0.2)
      K.at({ p: [Math.cos(a) * 0.017, 0.008, Math.sin(a) * 0.017], r: [Math.sin(a) * t, 0, -Math.cos(a) * t] }, () => {
        const L = r(0.13, 0.17)
        if (i === 5) { K.add(cyl(0.004, 0.0036, L, 12), 'enamel', c, { p: [0, L / 2, 0] }); K.add(cyl(0.0042, 0.0042, 0.03, 12), 'brass', '#96764a', { p: [0, L * 0.72, 0] }) }
        else {
          K.add(cyl(0.0036, 0.0036, L, 6), 'enamel', c, { p: [0, L / 2, 0] })
          K.add(new THREE.ConeGeometry(0.0036, 0.013, 6), 'wood', '#d9b88c', { p: [0, L + 0.0065, 0] })
          K.add(new THREE.ConeGeometry(0.0012, 0.0045, 6), 'soil', '#201d1c', { p: [0, L + 0.012, 0] })
        }
      })
    })
  })
}
export function focusCandle(M) {
  const g = new THREE.Group()
  g.add(kit(M, (K) => {
    K.add(lathe([[0, 0.003], [0.05, 0.003], [0.056, 0.006], [0.064, 0.016], [0.0665, 0.016], [0.058, 0.002], [0.05, 0], [0, 0]].reverse(), { seg: 48 }), 'brass', '#96764a')
    K.add(tube([[0.06, 0.012, 0], [0.085, 0.02, 0], [0.095, 0.006, 0], [0.072, 0.001, 0]], 0.0034, { seg: 22, rs: 8 }), 'brass', '#96764a')
  }))
  const H = 0.17
  const wax = kit(M, (K) => {
    const body = lathe([[0, 0], [0.0215, 0], [0.0208, 0.4], [0.0205, 0.94], [0.0185, 1], [0.0125, 0.985], [0, 0.975]].map(([a, b]) => [a, b * H]), { seg: 40, wobble: 0.02 })
    K.add(body, 'wax', '#e6d8bb')
    const r = rng(2)
    for (let i = 0; i < 6; i++) {
      const a = r(6.28), l = r(0.25, 0.8) * H
      K.add(tube([[Math.cos(a) * 0.0195, H, Math.sin(a) * 0.0195], [Math.cos(a) * 0.0222, H - l * 0.5, Math.sin(a) * 0.0222], [Math.cos(a) * 0.022, H - l, Math.sin(a) * 0.022]], 0.0028, { seg: 14, rs: 8, taper: (t) => 0.55 + t * 0.75 }), 'wax', '#e6d8bb')
    }
  })
  wax.position.y = 0.004
  g.add(wax)
  const skin = []; wax.traverse((o) => o.isMesh && skin.push(o.geometry)); const glow = waxGlow(skin[0], H); wax.add(glow)
  const top = new THREE.Group()
  top.add(kit(M, (K) => K.add(tube([[0, -0.004, 0], [0, 0.006, 0], [0.002, 0.011, 0]], 0.0009, { seg: 6, rs: 5 }), 'soil', '#17120f')))
  const f = flame(0.05, 5)
  f.position.y = 0.007
  top.add(f)
  g.add(top)
  const pool = kit(M, (K) => K.add(lathe([[0, 0.004], [0.8, 0.004], [1, 0.0015], [1, 0], [0, 0]].reverse(), { seg: 40, wobble: 0.12 }), 'wax', '#e6d8bb'))
  pool.position.y = 0.0035
  g.add(pool)
  g.userData.set = (left, lit = true) => {
    const k = 0.1 + 0.9 * left
    wax.scale.y = k
    top.position.y = 0.004 + H * k * 0.985
    const s = 0.024 + (1 - left) * 0.02
    pool.scale.set(s, 1, s)
    f.visible = glow.visible = lit
    g.userData.flameY = top.position.y + 0.03
  }
  g.userData.set(0.82)
  return g
}
export function pencil(M) {
  return kit(M, (K) => K.at({ p: [0, 0.0038, 0], r: [0, 0, Math.PI / 2] }, () => {
    K.add(cyl(0.0037, 0.0037, 0.15, 6), 'enamel', '#a86a2e')
    K.add(new THREE.ConeGeometry(0.0037, 0.015, 6), 'wood', '#d9b88c', { p: [0, 0.0825, 0] })
    K.add(new THREE.ConeGeometry(0.0012, 0.005, 6), 'soil', '#201d1c', { p: [0, 0.0885, 0] })
    K.add(cyl(0.004, 0.004, 0.012, 14), 'brass', '#a98652', { p: [0, -0.081, 0] })
    K.add(cyl(0.0037, 0.0037, 0.009, 14), 'paper', '#b0685c', { p: [0, -0.0915, 0] })
  }))
}
export function tapeRoll(M) {
  return kit(M, (K) => {
    K.add(lathe([[0.021, 0], [0.033, 0], [0.033, 0.015], [0.021, 0.015], [0.021, 0]], { seg: 44 }), 'paper', '#8d9b86')
    K.add(lathe([[0.02, 0], [0.0215, 0], [0.0215, 0.0152], [0.02, 0.0152], [0.02, 0]], { seg: 36 }), 'cork', '#fff')
  })
}
const ruled = (g, w, h, c = 'rgba(70,90,110,.28)', gap = 34, top = 60) => {
  g.strokeStyle = c
  g.lineWidth = 1.5
  for (let y = top; y < h - 12; y += gap) { g.beginPath(); g.moveTo(14, y); g.lineTo(w - 14, y); g.stroke() }
}
const paperFill = (g, w, h, c) => {
  g.fillStyle = c
  g.fillRect(0, 0, w, h)
  for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(80,60,40,${Math.random() * 0.035})`; g.fillRect(Math.random() * w, Math.random() * h, Math.random() * 5, 1) }
}

export const CARE = ['Drink some water', 'Unclench your jaw', 'Stretch', 'Rest your eyes']
export function careNote(M) {
  const t = canvasTex(420, 440, (g, w, h, done = []) => {
    paperFill(g, w, h, '#d9c98e')
    g.fillStyle = '#2b2620'; g.font = `50px ${HAND}`; g.textBaseline = 'alphabetic'
    CARE.forEach((s, i) => {
      const y = 104 + i * 88
      g.strokeStyle = '#2b2620'; g.lineWidth = 3
      g.beginPath(); g.moveTo(32, y - 26); g.lineTo(58, y - 28); g.lineTo(60, y - 2); g.lineTo(33, y); g.closePath(); g.stroke()
      g.fillText(s, 80, y)
      if (done.includes(i)) { g.strokeStyle = '#39482f'; g.lineWidth = 6; g.lineCap = 'round'; g.beginPath(); g.moveTo(36, y - 18); g.lineTo(46, y - 5); g.lineTo(70, y - 42); g.stroke() }
    })
  })
  const g = new THREE.Group()
  const m = flat(M, 0.105, 0.11, t, { curl: 0.007 })
  m.rotation.x = -Math.PI / 2
  m.position.y = 0.0015
  g.add(m)
  g.userData.set = t.userData.redraw
  g.userData.tex = t
  return g
}

/* ---- diaries: real cloth-bound books with blocked titles ---- */
export const COVERS = { sage: '#5f705a', rose: '#91594d', lavender: '#675f72', oak: '#6d4a30', dusk: '#36424f', stone: '#8a7a5e', cream: '#bfae90' }
export const RIBBON = { rose: '#a8695c', amber: '#b98336', sage: '#75846f', lavender: '#8d8894', cream: '#d8ccb4' }
export const EMBLEM = {
  moon: 'M30 10A20 20 0 1 0 50 34A16 16 0 1 1 30 10Z', leaf: 'M14 46C14 22 30 12 48 12C48 34 36 46 14 46ZM14 46L40 22', star: 'M30 8L36 24L52 24L39 34L44 50L30 40L16 50L21 34L8 24L24 24Z',
  heart: 'M30 48C10 34 8 22 16 15C22 10 28 13 30 18C32 13 38 10 44 15C52 22 50 34 30 48Z', flower: 'M30 24A8 8 0 1 1 36 28A8 8 0 1 1 34 36A8 8 0 1 1 26 36A8 8 0 1 1 24 28A8 8 0 1 1 30 24Z',
  feather: 'M44 10C24 14 14 30 16 48C34 46 46 30 44 10ZM12 52L38 20', key: 'M11 20A9 9 0 1 0 29 20A9 9 0 1 0 11 20M27 27L48 48M40 40L46 34M44 44L50 38', cloud: 'M16 42A10 10 0 0 1 18 22A13 13 0 0 1 42 20A10 10 0 0 1 44 42Z',
  sun: 'M20 30A10 10 0 1 0 40 30A10 10 0 1 0 20 30M30 8V14M30 46V52M8 30H14M46 30H52M14 14L19 19M41 41L46 46M14 46L19 41M41 19L46 14', wave: 'M8 36C16 26 22 26 30 36C38 46 44 46 52 36M8 26C16 16 22 16 30 26C38 36 44 36 52 26',
}
export function diaryBook(M, d) {
  const w = 0.135, h = 0.19, t = 0.019, c = COVERS[d.color] ?? COVERS.sage
  const g = kit(M, (K) => {
    for (const y of [0.0012, t - 0.0012]) K.add(box(w, 0.0024, h, { r: 0.001, seg: 1 }), 'linen', c, { p: [0, y, 0] })
    K.add(box(0.0024, t, h, { r: 0.001, seg: 1 }), 'linen', c, { p: [-w / 2 + 0.0008, t / 2, 0] })
    K.add(box(w - 0.006, t - 0.005, h - 0.007, { r: 0, grain: 'z' }), 'paper', '#dccfb4', { p: [-0.001, t / 2, 0] })
    K.add(box(0.005, 0.0006, 0.04, { r: 0 }), 'linen', RIBBON[d.ribbon] ?? RIBBON.rose, { p: [0.02, t / 2, h / 2 + 0.014], r: [0.35, 0, 0] })
  })
  const light = d.color === 'cream'
  const tex = canvasTex(270, 380, (q, W, H) => {
    q.fillStyle = q.strokeStyle = light ? '#4b3222' : '#d8b878'
    q.lineWidth = 3.4; q.lineJoin = q.lineCap = 'round'
    q.save(); q.translate(W / 2 - 42, 84); q.scale(1.4, 1.4); q.stroke(new Path2D(EMBLEM[d.icon] ?? EMBLEM.moon)); q.restore()
    q.textAlign = 'center'; q.font = `500 32px ${SERIF}`
    const words = (d.title || 'Untitled').split(' '); const lines = ['']
    for (const x of words) { const n = (lines.at(-1) + ' ' + x).trim(); if (q.measureText(n).width > W - 60 && lines.at(-1)) lines.push(x); else lines[lines.length - 1] = n }
    lines.slice(0, 4).forEach((l, i) => q.fillText(l, W / 2, 218 + i * 36, W - 40))
  })
  const label = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, transparent: true, roughness: 0.34, polygonOffset: true, polygonOffsetFactor: -2 }))
  label.rotation.x = -Math.PI / 2
  label.position.y = t + 0.0004
  label.receiveShadow = true
  g.add(label)
  g.userData.dispose = () => { tex.dispose(); g.traverse((o) => o.geometry?.dispose()) }
  return g
}

/* ------------------------------------------------------------------ corkboard papers */
export function pinned(M) {
  const g = new THREE.Group()
  const put = (tex, w, h, x, y, r) => {
    const m = flat(M, w, h, tex, { curl: 0.01 })
    m.position.set(6.64 + x, 1.52 + y, 0.031)
    m.rotation.z = r
    g.add(m)
    return [6.64 + x + Math.sin(r) * -h * 0.44, 1.52 + y + h * 0.44]
  }
  const pins = []
  pins.push(put(canvasTex(300, 380, (q, w, h) => {
    paperFill(q, w, h, '#e6dcc5')
    ruled(q, w, h)
    q.fillStyle = '#2f3b4a'
    q.font = `40px ${HAND}`;
    ['Flour, eggs, oranges', 'Library by Friday', 'Ring Nani', 'Stamps', 'New bulb for the hall'].forEach((s, i) => q.fillText(s, 26, 88 + i * 68))
    q.strokeStyle = '#2f3b4a'
    q.lineWidth = 3
    q.beginPath()
    q.moveTo(22, 82)
    q.lineTo(272, 74)
    q.stroke()
  }), 0.15, 0.19, -0.33, 0.06, -0.04))
  // a photograph of the hills, printed small
  pins.push(put(canvasTex(360, 300, (q, w, h) => {
    q.fillStyle = '#e9e2d2'; q.fillRect(0, 0, w, h); const W = w - 32, H = h - 32
    const sk = q.createLinearGradient(0, 16, 0, H * 0.7); sk.addColorStop(0, '#8d9ba6'); sk.addColorStop(1, '#d6c7ae'); q.fillStyle = sk; q.fillRect(16, 16, W, H)
    for (let k = 0; k < 5; k++) {
      q.fillStyle = `rgb(${132 - k * 22},${140 - k * 19},${134 - k * 24})`
      q.beginPath()
      q.moveTo(16, 16 + H)
      for (let x = 0; x <= W; x += 3) q.lineTo(16 + x, 16 + H * (0.42 + k * 0.11) + fbm(x * 0.012 * (1 + k * 0.4), k * 5, 0, 5) * H * 0.26)
      q.lineTo(16 + W, 16 + H)
      q.fill()
    }
  }), 0.17, 0.142, -0.1, 0.12, 0.05))
  pins.push(put(canvasTex(300, 300, (q, w, h) => {
    paperFill(q, w, h, '#c9b9b0')
    q.fillStyle = '#3a2f2c'
    q.font = `46px ${HAND}`;
    ['the green one', 'from the market', '(ask about the', 'smaller size)'].forEach((s, i) => q.fillText(s, 28, 76 + i * 56))
  }), 0.115, 0.115, -0.12, -0.14, -0.06))
  pins.push(put(canvasTex(260, 400, (q, w, h) => {
    paperFill(q, w, h, '#ded6c4')
    q.strokeStyle = '#4f5f45'
    q.lineWidth = 3
    q.lineCap = 'round'
    const stem = new Path2D('M130 360C126 280 134 190 128 70')
    q.stroke(stem)
    for (let i = 0; i < 13; i++) {
      const y = 330 - i * 20, s = i % 2 ? 1 : -1, L = 62 - i * 2.6
      q.beginPath()
      q.moveTo(130, y)
      q.quadraticCurveTo(130 + s * L * 0.5, y - 34, 130 + s * L, y - 30)
      q.quadraticCurveTo(130 + s * L * 0.6, y - 4, 130, y)
      q.fillStyle = 'rgba(86,104,72,.55)'
      q.fill()
      q.stroke()
    }
  }), 0.1, 0.154, 0.12, 0.04, 0.03))
  pins.push(put(canvasTex(420, 200, (q, w, h) => {
    q.fillStyle = '#7c8a78'
    q.fillRect(0, 0, w, h)
    q.fillStyle = '#ece3cf'
    q.font = `500 40px ${SERIF}`
    q.fillText('Coast line', 30, 72)
    q.font = `400 27px ${SERIF}`
    q.fillText('Two, by the window', 30, 116)
    q.fillText('Change at the harbour', 30, 152)
    q.setLineDash([5, 7])
    q.strokeStyle = '#ece3cf'
    q.lineWidth = 3
    q.beginPath()
    q.moveTo(312, 0)
    q.lineTo(312, h)
    q.stroke()
  }), 0.15, 0.071, 0.31, 0.16, -0.05))
  pins.push(put(canvasTex(300, 300, (q, w, h) => {
    paperFill(q, w, h, '#e6dcc5')
    q.strokeStyle = '#4b4038'
    q.lineWidth = 3
    q.lineCap = 'round'
    q.stroke(new Path2D('M58 238L58 142L150 74L242 142L242 238ZM44 152L150 72L256 152M128 238L128 178L170 178L170 238M80 158L106 158L106 186L80 186ZM196 158L222 158L222 186L196 186ZM204 108L204 78L224 78L224 122M214 66C206 54 226 48 216 34'))
  }), 0.12, 0.12, 0.32, -0.08, 0.07))
  const r = rng(2)
  g.add(kit(M, (K) => pins.forEach(([x, y], i) => {
    const c = ['#8b5648', '#b98336', '#3e4652', '#75846f', '#8b5648', '#c0b096'][i]
    K.add(lathe([[0, 0], [0.0035, 0], [0.0028, 0.006], [0.0052, 0.0095], [0.004, 0.0125], [0, 0.013]], { seg: 16 }), 'enamel', c, { p: [x, y, 0.038], r: [Math.PI / 2 + r(-0.15, 0.15), 0, r(-0.2, 0.2)] })
  })))
  return g
}

/* ------------------------------------------------------------------ pocket guides on the shelf */
export function guides(M, list) {
  const g = new THREE.Group()
  const motif = {
    night: (q) => {
      q.beginPath()
      q.arc(170, 170, 74, 0, 7)
      q.fill()
      q.globalCompositeOperation = 'destination-out'
      q.beginPath()
      q.arc(200, 150, 64, 0, 7)
      q.fill()
      q.globalCompositeOperation = 'source-over'
      for (const [x, y] of [[80, 90], [262, 250], [70, 260], [250, 70]]) { q.beginPath(); q.arc(x, y, 4, 0, 7); q.fill() }
    },
    kind: (q) => {
      for (const s of [-1, 1]) {
        q.beginPath()
        q.moveTo(170, 262)
        q.bezierCurveTo(170 + s * 20, 210, 170 + s * 92, 200, 170 + s * 86, 118)
        q.bezierCurveTo(170 + s * 50, 130, 170 + s * 12, 170, 170, 262)
        q.fill()
      }
      q.lineWidth = 5
      q.beginPath()
      q.moveTo(170, 292)
      q.lineTo(170, 150)
      q.stroke()
    },
    reset: (q) => {
      q.lineWidth = 9
      q.lineCap = 'round'
      for (let k = 0; k < 6; k++) {
        q.beginPath()
        for (let x = 60; x <= 280; x += 4) { const y = 90 + k * 34 + Math.sin(x * 0.055) * (24 - k * 4.4); x === 60 ? q.moveTo(x, y) : q.lineTo(x, y) }
        q.stroke()
      }
    },
    boundaries: (q) => {
      q.lineWidth = 8
      for (let i = 0; i < 6; i++) { const x = 66 + i * 40; q.beginPath(); q.moveTo(x, 270); q.lineTo(x, 122); q.lineTo(x + 12, 104); q.lineTo(x + 24, 122); q.lineTo(x + 24, 270); q.fill() }
      q.fillRect(54, 158, 232, 12)
      q.fillRect(54, 226, 232, 12)
    },
  }
  const col = { night: ['#2f3645', '#cdb98f'], kind: ['#8b5648', '#e2d1b4'], reset: ['#5f705a', '#dcd2b4'], boundaries: ['#b7a27a', '#40382c'] }
  list.forEach((it, i) => {
    const [bg, fg] = col[it.id]
    const b = new THREE.Group()
    b.add(kit(M, (K) => { K.add(box(0.105, 0.15, 0.007, { r: 0.0012, seg: 1 }), 'paper', bg, { p: [0, 0.075, 0] }) }))
    const tex = canvasTex(340, 486, (q, w, h) => {
      q.fillStyle = bg; q.fillRect(0, 0, w, h); q.fillStyle = q.strokeStyle = fg
      q.save(); q.translate(0, 4); motif[it.id](q); q.restore()
      q.globalCompositeOperation = 'destination-over'; q.fillStyle = bg; q.fillRect(0, 0, w, h); q.globalCompositeOperation = 'source-over'
      q.fillStyle = fg
      q.font = `500 33px ${SERIF}`
      const ws = it.title.split(' ')
      const ls = ['']
      for (const x of ws) { const n = (ls.at(-1) + ' ' + x).trim(); if (q.measureText(n).width > 280 && ls.at(-1)) ls.push(x); else ls[ls.length - 1] = n }
      ls.forEach((l, k) => q.fillText(l, 30, 358 + k * 38))
    })
    const f = flat(M, 0.105, 0.15, tex, { curl: 0 })
    f.position.set(0, 0.075, 0.0038)
    b.add(f)
    b.position.set(SHELF.x0 + 0.105 + i * 0.128, SHELF.ys[3] + 0.001, 0.2)
    b.rotation.set(-0.16, [0.06, -0.03, 0.04, -0.05][i], 0)
    b.name = 'guide-' + it.id
    g.add(b)
  })
  g.add(kit(M, (K) => K.add(box(0.54, 0.014, 0.012, { r: 0.002 }), 'wood', WALNUT, { p: [SHELF.x0 + 0.3, SHELF.ys[3] + 0.007, 0.222] })))
  return g
}

/* ------------------------------------------------------------------ kitchen */
export const DRINKS = {
  tea: { cup: '#b99c8c', liquid: '#c98436' },
  cocoa: { cup: '#4c5158', liquid: '#7a4c30' },
  matcha: { cup: '#e2dccb', liquid: '#a9c65c' },
  ramen: { cup: '#d3c8b2', liquid: '#dfa866' },
  soup: { cup: '#8f9a88', liquid: '#e08740' },
  lemon: { cup: null, liquid: '#c9d2bd' },
  yogurt: { cup: '#d3c8b2', liquid: '#fbf3e4', dry: true },
  salad: { cup: '#a9786a', liquid: null, dry: true },
  milk: { cup: '#c8bca6', liquid: '#ece4d4' },
  toast: { cup: '#d8ccb6', liquid: null, dry: true },
}
const ease = (k) => k * k * (3 - 2 * k)
/** The top of a finished drink, drawn once: froth, bubbles round the edge, and what was poured into it. */
const skins = {}
function skin(kind) {
  if (skins[kind]) return skins[kind]
  const S = 384, h = S / 2, c = Object.assign(document.createElement('canvas'), { width: S, height: S }), x = c.getContext('2d'), r = rng(kind.length * 31), at = (R) => { const a = r(6.283); return [h + Math.cos(a) * R, h + Math.sin(a) * R] }
  const [mid, edge, froth, dark] = { matcha: ['#a3bf55', '#7d9c36', '#c9da8a', '#6c8a2c'], cocoa: ['#7a4c30', '#4a2a1a', '#b08562', '#3a2014'], tea: ['#a8641f', '#6f3a10', '#d9a868', '#5c2f0c'], milk: ['#f7f1e4', '#e9dfca', '#fffaf0', '#dccfb4'] }[kind]
  const g = x.createRadialGradient(h, h, 0, h, h, h); g.addColorStop(0, mid); g.addColorStop(0.8, mid); g.addColorStop(0.97, edge); g.addColorStop(1, dark); x.fillStyle = g; x.fillRect(0, 0, S, S)
  // the way it was stirred
  x.lineCap = 'round'; for (let i = 0; i < (kind === 'milk' ? 14 : 60); i++) { const R = h * Math.sqrt(r()) * 0.94, a = r(6.283); x.globalAlpha = r(0.05, 0.2); x.strokeStyle = r() > 0.45 ? froth : edge; x.lineWidth = r(1, 5); x.beginPath(); x.arc(h + r(-6, 6), h + r(-6, 6), R, a, a + r(0.3, 1.5)); x.stroke() }
  const bubble = (px, py, R) => { x.globalAlpha = 0.5; x.strokeStyle = froth; x.lineWidth = Math.max(0.7, R * 0.3); x.beginPath(); x.arc(px, py, R, 0, 7); x.stroke(); x.globalAlpha = 0.28; x.fillStyle = dark; x.fill(); x.globalAlpha = 0.8; x.fillStyle = '#fff'; x.fillRect(px - R * 0.4, py - R * 0.5, R * 0.35, R * 0.35) }
  for (let i = 0; i < (kind === 'tea' ? 40 : 420); i++) bubble(...at(h * (kind === 'tea' ? r(0.88, 0.96) : r() > 0.5 ? r(0.82, 0.97) : Math.sqrt(r()) * 0.95)), kind === 'tea' ? r(1.5, 4.5) : r(0.6, 2.6))
  if (kind === 'matcha' || kind === 'cocoa') { // milk poured slowly into the froth makes a fern: rows of leaves drawn together by one last pour
    const leafAt = (y, w, t, up) => { x.beginPath(); x.moveTo(h, y + t); x.bezierCurveTo(h + w * 0.45, y + t * 0.9, h + w, y - up * 0.2, h + w * 0.92, y - up); x.bezierCurveTo(h + w * 0.75, y - up * 0.45, h + w * 0.3, y - t * 0.4, h, y - t * 0.1); x.bezierCurveTo(h - w * 0.3, y - t * 0.4, h - w * 0.75, y - up * 0.45, h - w * 0.92, y - up); x.bezierCurveTo(h - w, y - up * 0.2, h - w * 0.45, y + t * 0.9, h, y + t); x.fill() }
    x.fillStyle = '#f6efdc'; x.shadowColor = '#f6efdc'; x.shadowBlur = 5; x.globalAlpha = 0.94
    for (let i = 0; i < 6; i++) { const k = i / 5; leafAt(h + 82 - i * 27, 98 * Math.sin(0.9 + k * 1.55) ** 1.2, 9 - k * 3, 26) }
    x.beginPath(); x.ellipse(h, h - 80, 13, 19, 0, 0, 7); x.fill(); x.shadowBlur = 0
    x.globalAlpha = 0.9; x.strokeStyle = '#f6efdc'; x.lineWidth = 3; x.beginPath(); x.moveTo(h, h - 80); x.lineTo(h, h + 104); x.stroke()
    if (kind === 'cocoa') for (let i = 0; i < 260; i++) { x.globalAlpha = r(0.4, 0.9); x.fillStyle = '#7a4522'; const [px, py] = at(h * Math.sqrt(r()) * 0.7); x.fillRect(px + 20, py - 14, r(0.8, 2.4), r(0.8, 2.4)) }
  }
  x.globalAlpha = 1; const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4
  return (skins[kind] = new THREE.MeshStandardMaterial({ map: t, roughness: kind === 'tea' ? 0.06 : 0.34 }))
}
/** How high what is in a bowl stands, and how wide it is there. */
const surface = ([r, h], fill) => { const y = 0.012 + fill * (h - 0.024); return [y, r * (0.44 + 0.54 * Math.pow(y / h, 0.62)) * 0.96] }
/** A blueberry with its little crown, or a raspberry. */
function berry(K, p, rasp) {
  if (rasp) for (let k = 0; k < 13; k++) { const a = k * 2.4, y = k / 13; K.add(new THREE.SphereGeometry(0.0027, 8, 6), 'wax', k % 3 ? '#e2405c' : '#f0647a', { p: [p[0] + Math.cos(a) * 0.0054 * Math.sqrt(1 - y * 0.8), p[1] - 0.003 + y * 0.0088, p[2] + Math.sin(a) * 0.0054 * Math.sqrt(1 - y * 0.8)] }) }
  else K.add(new THREE.SphereGeometry(0.0074, 16, 12), 'wax', '#4f62b4', { p }).add(new THREE.TorusGeometry(0.0022, 0.0008, 5, 10).rotateX(Math.PI / 2), 'wax', '#33407e', { p: [p[0], p[1] + 0.0072, p[2]] })
}
/** One slice, as it comes out of the toaster: a brown crust, a face that goes from gold to pale, a pat of butter going soft and a thread of honey. */
function toastSlice(K, i) {
  const S = 0.095, shape = (k) => { const w = (S / 2) * k, s = new THREE.Shape(); s.moveTo(-w * 0.9, -w); s.lineTo(w * 0.9, -w); s.quadraticCurveTo(w, -w, w, -w * 0.86); s.lineTo(w * 0.93, w * 0.3); s.bezierCurveTo(w * 1.18, w * 0.62, w * 0.86, w * 1.06, w * 0.4, w); s.quadraticCurveTo(0, w * 0.9, -w * 0.4, w); s.bezierCurveTo(-w * 0.86, w * 1.06, -w * 1.18, w * 0.62, -w * 0.93, w * 0.3); s.lineTo(-w, -w * 0.86); s.quadraticCurveTo(-w, -w, -w * 0.9, -w); return s }
  const slab = (k, h, y, m, c) => K.add(new THREE.ExtrudeGeometry(shape(k), { depth: h, bevelEnabled: true, bevelSize: 0.0018, bevelThickness: 0.0018, bevelSegments: 2, curveSegments: 14 }).rotateX(-Math.PI / 2), m, c, { p: [0, y, 0] })
  slab(1, 0.0095, -0.0058, 'wax', '#b8733a'); slab(0.92, 0.0006, 0.0042, 'wax', '#d99a4e'); slab(0.83, 0.0004, 0.0053, 'wax', '#ecbc72'); slab(0.68, 0.0002, 0.0063, 'wax', '#f6d597')
  const r = rng(50 + i); for (let k = 0; k < 40; k++) K.add(new THREE.CircleGeometry(r(0.0007, 0.0018), 7).rotateX(-Math.PI / 2), 'wax', '#d8a55c', { p: [r(-0.034, 0.034), 0.0086, r(-0.034, 0.034)] })
  if (!i) return
  K.add(new THREE.SphereGeometry(1, 24, 10), 'wax', '#ffe58a', { p: [-0.004, 0.0084, 0.002], s: [0.021, 0.0016, 0.018] }).add(box(0.02, 0.0065, 0.018, { r: 0.0026, seg: 3 }), 'wax', '#fff0a8', { p: [-0.005, 0.0118, 0.001], r: [0.06, 0.4, 0.05] })
  K.add(tube(Array.from({ length: 13 }, (_, k) => [-0.032 + k * 0.0053, 0.0094 + (Math.abs(k - 5) < 2 ? 0.0058 : 0), (k % 2 ? 1 : -1) * (0.022 - Math.abs(k - 6) * 0.0016)]), 0.0014, { seg: 90, rs: 7 }), 'liquid', '#f2a11e')
}
/** A cup or bowl whose level and toppings can change. */
export function vessel(M, kind) {
  const d = DRINKS[kind], g = new THREE.Group()
  const bowlR = { ramen: [0.088, 0.074], soup: [0.082, 0.062], yogurt: [0.07, 0.06], salad: [0.1, 0.066] }[kind]
  const tall = kind === 'lemon', plate = kind === 'toast'
  g.add(kit(M, (K) => (plate ? K.add(lathe([[0, 0.004], [0.06, 0.004], [0.064, 0], [0.07, 0.006], [0.1, 0.017], [0.099, 0.02], [0.068, 0.0105], [0, 0.009]], { seg: 44 }), 'ceramic', d.cup) : tall ? K.add(lathe([[0, 0], [0.03, 0], [0.033, 0.004], [0.037, 0.125], [0.0355, 0.125], [0.0315, 0.01], [0, 0.01]], { seg: 36 }), 'glass', '#fff') : bowlR ? K.add(bowlGeo(...bowlR), 'ceramic', d.cup) : mug(K, [0, 0, 0], d.cup, -0.5))))
  if (bowlR) g.add(kit(M, (K) => { // painted by hand: a line at the brim and a row of brush dabs under it
    const [R, h] = bowlR, c = { ramen: '#c9573c', soup: '#e9c46a', yogurt: '#5f8fa8', salad: '#f3ddb0' }[kind], y = h * 0.7, w = R * (0.44 + 0.54 * 0.7 ** 0.62) + 0.0045
    K.add(new THREE.TorusGeometry(R * 0.985, 0.0021, 8, 64).rotateX(Math.PI / 2), 'ceramic', c, { p: [0, h, 0] })
    for (let i = 0; i < 18; i++) { const a = i * 0.349; K.add(new THREE.SphereGeometry(1, 8, 6), 'ceramic', c, { p: [Math.cos(a) * w, y + (i % 2) * 0.004, Math.sin(a) * w], s: [0.0016, 0.0052, 0.0038], r: [0, -a, 0] }) }
  }))
  if (plate) g.add(kit(M, (K) => { K.add(new THREE.TorusGeometry(0.0985, 0.0018, 8, 64).rotateX(Math.PI / 2), 'ceramic', '#7ba08d', { p: [0, 0.019, 0] }); const r = rng(9); for (let i = 0; i < 5; i++) berry(K, [0.058 + r(-0.009, 0.009), 0.0165, -0.034 + i * 0.0125 + r(-0.003, 0.003)], i % 2) ; K.add(leaf(0.02, 0.013, { nu: 4, nv: 6, droop: 0.5, cup: 0.5 }), 'leaf', '#5f9a48', { p: [0.066, 0.017, 0.022], r: [-0.4, 2.2, 0] }) }))
  const liq = new THREE.Mesh(new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: d.liquid ?? '#000', roughness: d.dry ? 0.5 : 0.05 }))
  liq.receiveShadow = true; liq.scale.setScalar(0.001) // a plate has none; at full size it is a black disc two metres wide
  g.add(liq)
  const tops = {}
  const top = (n, fn) => { tops[n] = kit(M, fn); tops[n].visible = false; g.add(tops[n]) }
  const r = rng(kind.length * 7)
  const bit = (K, g, m, c, R, y = 0.004) => {
    const a = r(6.28), q = Math.sqrt(r()) * R
    K.add(g, m, c, { p: [Math.cos(a) * q, y + 0.004 + r(0.005), Math.sin(a) * q], r: [r(-0.6, 0.6), r(6.28), r(-0.6, 0.6)] })
  }
  if (kind === 'tea') top(1, (K) => {
    K.add(tube([[0.02, 0, 0.01], [0.034, 0.018, 0.018], [0.042, 0.017, 0.021], [0.046, -0.012, 0.024], [0.047, -0.03, 0.026]], 0.0006, { seg: 24, rs: 5 }), 'linen', '#d8ccb4')
    K.add(box(0.014, 0.018, 0.0008, { r: 0 }), 'paper', '#b98336', { p: [0.0478, -0.039, 0.0265], r: [0, 0.6, 0.06] })
    K.add(pillow(0.034, 0.04, 0.012, { seed: 3, n: 14 }), 'linen', '#8f7a4c', { p: [-0.006, -0.012, 0.0], r: [0.2, 0.5, 0] })
  })
  if (kind === 'cocoa') {
    top(1, (K) => K.add(new THREE.CircleGeometry(0.026, 24), 'soil', '#3d241a', { r: [-Math.PI / 2, 0, 0], p: [0, 0.001, 0] }))
    top(3, (K) => {
      K.add(cyl(0.0042, 0.0042, 0.075, 12), 'cork', '#8a5426', { p: [0.012, 0.012, 0.004], r: [0.5, 0, 1.1] })
    })
  }
  if (kind === 'matcha') {
    top(1, (K) => { for (let i = 0; i < 40; i++) K.add(new THREE.SphereGeometry(r(0.0012, 0.004), 6, 5), 'soil', '#66752f', { p: [r(-0.015, 0.015), 0, r(-0.015, 0.015)], s: [1, 0.5, 1] }) })
  }
  if (kind === 'ramen') {
    top(1, (K) => {
      for (let i = 0; i < 64; i++) {
        const a = r(6.28), q = r(0.012, 0.05), b = a + r(1.2, 3.2)
        K.add(tube([[Math.cos(a) * q, -0.004, Math.sin(a) * q], [Math.cos(a + 0.6) * q * 0.8, 0.003 + r(0.003), Math.sin(a + 0.6) * q * 0.8], [Math.cos(b) * r(0.01, 0.05), 0.001 + r(0.003), Math.sin(b) * r(0.01, 0.05)], [Math.cos(b + 0.7) * q, -0.004, Math.sin(b + 0.7) * q]], 0.0015, { seg: 18, rs: 6 }), 'wax', ['#f0cb74', '#e2b257', '#f7dc94'][i % 3])
      }
    })
    top(3, (K) => {
      for (const [x, z, a] of [[-0.03, 0.022, 0.3], [-0.006, 0.042, 1.1]]) K.at({ p: [x, 0.004, z], r: [0.18, a, 0.1] }, () => {
        K.add(new THREE.SphereGeometry(0.02, 28, 14, 0, 6.3, Math.PI / 2, Math.PI / 2), 'wax', '#fff6e4', { s: [1, 0.8, 1.25] })
        K.add(new THREE.CircleGeometry(0.02, 28), 'wax', '#fff6e4', { r: [-Math.PI / 2, 0, 0], s: [1, 1.25, 1] })
        K.add(new THREE.SphereGeometry(0.0098, 20, 12), 'liquid', '#f6a02e', { s: [1, 0.28, 1] })
      })
      for (const q of [0, 1]) K.add(sheet(6, 6, (u, v) => V((u - 0.5) * 0.04, v * 0.05, Math.sin(u * 3 + q) * 0.003 - v * v * 0.012), { lu: 0.04, lv: 0.05 }), 'cork', '#2f4a38', { p: [0.045 - q * 0.02, -0.012, 0.042 + q * 0.008], r: [0.25, 2.5 + q * 0.25, 0.1] })
      for (let i = 0; i < 20; i++) K.add(new THREE.SphereGeometry(0.0036, 10, 8), 'wax', i % 3 ? '#f8cf45' : '#ffe27a', { p: [-0.038 + r(-0.014, 0.014), 0.003 + r(0.004), -0.026 + r(-0.014, 0.014)], s: [1, 0.8, 1.25], r: [0, r(3), 0] })
      for (let i = 0; i < 26; i++) { const a = r(6.28), q = Math.sqrt(r(0.25, 1)) * 0.074; K.add(new THREE.CircleGeometry(r(0.0012, 0.0042), 14).rotateX(-Math.PI / 2), 'liquid', '#f3c67c', { p: [Math.cos(a) * q, 0.0006 + i * 0.00001, Math.sin(a) * q] }) } // drops of oil on the broth
      for (let i = 0; i < 40; i++) bit(K, new THREE.SphereGeometry(0.0013, 5, 4).scale(1.7, 0.6, 1), 'paper', i % 3 ? '#fff0cc' : '#54412c', 0.055, 0.003)
      for (let i = 0; i < 34; i++) K.add(new THREE.TorusGeometry(r(0.002, 0.0034), 0.0008, 5, 14), 'leaf', new THREE.Color('#5d8a3f').lerp(new THREE.Color('#b6c98a'), r()), { p: [0.022 + r(-0.022, 0.022), 0.005 + r(0.003), -0.018 + r(-0.022, 0.022)], r: [Math.PI / 2 + r(-0.6, 0.6), r(-0.6, 0.6), 0] })
    })
  }
  const lf = (l, w) => leaf(l, w, { nu: 4, nv: 6, droop: 0.6, cup: 0.5 })
  if (kind === 'soup') {
    top(1, (K) => { for (let i = 0; i < 16; i++) bit(K, box(0.013, 0.011, 0.013, { r: 0.002 }), 'paper', ['#f28a34', '#f6dd90', '#a3c95e'][i % 3], 0.05) })
    top(3, (K) => {
      K.add(tube(Array.from({ length: 34 }, (_, i) => { const a = i * 0.42, q = 0.008 + i * 0.00135; return [Math.cos(a) * q, 0.0012, Math.sin(a) * q] }), 0.0019, { seg: 150, rs: 6, taper: (q) => 0.5 + Math.sin(q * 9) * 0.25 + 0.5 * q }), 'wax', '#fff4dc', { s: [1, 0.35, 1] })
      for (let i = 0; i < 22; i++) bit(K, lf(0.012, 0.009), 'leaf', ['#6fa845', '#4f8a3c'][i % 2], 0.03, 0.006); for (let i = 0; i < 18; i++) bit(K, new THREE.SphereGeometry(0.0028, 8, 6).scale(1.5, 0.5, 0.8), 'paper', i % 2 ? '#86a35a' : '#f3e2b4', 0.05, 0.003)
    })
  }
  if (kind === 'lemon') {
    top(1, (K) => {
      for (let i = 0; i < 3; i++) K.at({ p: [0.008 * (i - 1), -0.012 - i * 0.026, 0.006 * (1 - i)], r: [1.2 + i * 0.3, i, 0.3] }, () => {
        K.add(cyl(0.023, 0.023, 0.0035, 28), 'paper', '#dcb832')
        K.add(cyl(0.0205, 0.0205, 0.0037, 28), 'paper', '#eedf94')
      })
    })
    top(3, (K) => { for (let i = 0; i < 7; i++) K.add(lf(0.024, 0.016), 'leaf', '#5c8a48', { p: [r(-0.012, 0.012), 0.002 + i * 0.003, r(-0.012, 0.012)], r: [r(-1, -0.2), i * 0.9, 0] }) })
  }
  if (kind === 'yogurt') {
    top(2, (K) => {
      for (let i = 0; i < 13; i++) { const a = 0.5 + i * 0.13, q = 0.012 + (i % 4) * 0.0115; berry(K, [Math.cos(a * 1.6) * q, 0.0068 + (i % 3) * 0.002, Math.sin(a * 1.6) * q], i % 3 === 1) }
      for (let i = 0; i < 5; i++) { const a = 3.5 + i * 0.42, p = [Math.cos(a) * 0.036, 0.004 + i * 0.0012, Math.sin(a) * 0.036]; K.add(cyl(0.0115, 0.0115, 0.004, 26), 'wax', '#fff0bf', { p, r: [0.22, 0, -0.2] }).add(cyl(0.0045, 0.0045, 0.0042, 14), 'wax', '#f0d88e', { p, r: [0.22, 0, -0.2] }) }
      K.add(tube(Array.from({ length: 11 }, (_, k) => [-0.04 + k * 0.008, 0.0055, (k % 2 ? 1 : -1) * (0.03 - Math.abs(k - 5) * 0.003)]), 0.0013, { seg: 80, rs: 6 }), 'liquid', '#f2a11e')
    })
    top(3, (K) => { for (let i = 0; i < 90; i++) bit(K, box(0.005, 0.0016, 0.0035, { r: 0 }), 'paper', ['#c9a56a', '#a87a42', '#e0c793'][i % 3], 0.045, 0.012) })
  }
  if (kind === 'salad') {
    top(1, (K) => { for (let i = 0; i < 44; i++) bit(K, lf(r(0.035, 0.055), r(0.025, 0.04)), 'leaf', ['#84b85a', '#a9d072', '#62974a', '#8f5a72'][i % 4], 0.06, 0.0) })
    top(2, (K) => {
      for (let i = 0; i < 9; i++) bit(K, new THREE.SphereGeometry(0.0115, 18, 14), 'liquid', '#e2503a', 0.055, 0.016)
      for (let i = 0; i < 9; i++) {
        const a = r(6.28), q = r(0.05)
        K.at({ p: [Math.cos(a) * q, 0.018 + r(0.006), Math.sin(a) * q], r: [r(-0.5, 0.5), 0, r(-0.5, 0.5)] }, () => {
          K.add(cyl(0.0145, 0.0145, 0.003, 22), 'leaf', '#4f7a3c')
          K.add(cyl(0.013, 0.013, 0.0033, 22), 'paper', '#d5e0ac')
        })
      }
    })
    top(3, (K) => { for (let i = 0; i < 9; i++) bit(K, box(0.011, 0.01, 0.011, { r: 0.0022, seg: 2 }), 'wax', '#fffaea', 0.058, 0.021); for (let i = 0; i < 7; i++) bit(K, new THREE.TorusGeometry(0.0046, 0.0027, 9, 18).rotateX(1.4), 'liquid', '#4a3a52', 0.058, 0.022); for (let i = 0; i < 70; i++) bit(K, new THREE.SphereGeometry(0.0024, 6, 5).scale(1, 0.5, 0.7), 'paper', i % 2 ? '#d9c08a' : '#6d7a45', 0.065, 0.026) })
  }
  const slices = plate && [0, 1].map((i) => {
    const q = kit(M, (K) => { toastSlice(K, i) })
    q.position.set(i ? 0.012 : -0.01, 0.018 + i * 0.014, i ? 0.008 : -0.006)
    q.rotation.y = i ? 0.5 : -0.2
    q.userData.at = q.position.clone(); g.add(q)
    return q
  })
  if (['tea', 'cocoa', 'matcha', 'milk'].includes(kind)) { tops[3] ??= new THREE.Group(); const m = new THREE.Mesh(new THREE.CircleGeometry(0.0366, 48).rotateX(-Math.PI / 2).rotateY(0.5), skin(kind)); m.receiveShadow = true; tops[3].add(m); tops[3].visible = false; g.add(tops[3]) }
  const st = steam(bowlR ? 0.13 : 0.08, 0.22, d.dry || tall ? 0 : 0.3)
  g.add(st)
  const rim = tall ? 0.125 : bowlR ? bowlR[1] : 0.09
  const tool = TOOL[kind] && eater(M, g, kind, { R: bowlR[0], rim: bowlR[1] }), full = bowlR && surface(bowlR, 0.85)[1]
  if (tool) g.userData.eat = (k, mouth) => tool.eat(k, mouth, liq.position.y)
  // toast goes up to your mouth by itself, and the plate stays where it is
  if (slices) g.userData.eat = (k, mouth) => {
    const q = slices[1].visible ? slices[1] : slices[0], e = ease(k < 0.4 ? k / 0.4 : k < 0.65 ? 1 : (1 - k) / 0.35); q.position.lerpVectors(q.userData.at, mouth, e); q.position.y += Math.sin(e * Math.PI) * 0.04
  }
  g.userData.set = (fill, stage = 3) => {
    if (slices) { slices.forEach((q, i) => { const k = Math.min(1, Math.max(0, ((fill - 0.15) / 0.7) * 2 - (1 - i))); q.visible = k > 0.05; q.scale.x = 0.35 + 0.65 * k }); st.visible = false; return }
    const [y, R] = bowlR ? surface(bowlR, fill) : [0.012 + fill * (rim - 0.024), tall ? 0.0345 : 0.0368]
    liq.position.y = y
    liq.visible = fill > 0.02 && Boolean(d.liquid)
    liq.scale.setScalar(R)
    for (const [n, t] of Object.entries(tops)) {
      t.visible = stage >= n && !(kind === 'cocoa' && n === '1' && fill > 0.1) && !(kind === 'matcha' && n === '1' && fill > 0.1)
      if (bowlR) t.scale.set(R / full, 1, R / full) // it lies closer together lower down
      t.position.y = (kind === 'tea' ? Math.max(y, 0.075) : y) + 0.001
    }
    if (tool) tool.tool.visible = stage >= 3
    st.visible = fill > 0.3 && !d.dry && !tall
    st.position.y = y
  }
  tasty(g); g.userData.set(0, 0)
  g.userData.dispose = () => g.traverse((o) => o.geometry?.dispose())
  return g
}
const jarOf = (K, fill, h = 0.1) => {
  K.add(lathe([[0, 0], [0.036, 0], [0.038, 0.004], [0.038, h * 0.8], [0.031, h * 0.92], [0.031, h]], { seg: 32 }), 'glass', '#fff')
  K.add(cyl(0.035, 0.034, h * 0.62, 28), 'soil', fill, { p: [0, 0.003 + h * 0.31, 0] })
  K.add(cyl(0.033, 0.031, 0.02, 28), 'cork', '#fff', { p: [0, h + 0.004, 0] })
}
/** What each step uses, set out beside the cup. */
export function ingredient(M, kind, step) {
  return tasty(kit(M, (K) => {
    if (['soup', 'lemon', 'yogurt', 'salad'].includes(kind)) {
      const r = rng(kind.length + step * 3), lf = (l, w) => leaf(l, w, { nu: 4, nv: 6, droop: 0.6, cup: 0.5 })
      const heap = (n, R, fn) => {
        K.add(bowlGeo(0.056, 0.034), 'ceramic', '#c8bca6')
        for (let i = 0; i < n; i++) {
          const a = r(6.28), q = Math.sqrt(r()) * R
          const [g, m, c] = fn(i)
          K.add(g, m, c, { p: [Math.cos(a) * q, 0.022 + r(0.016), Math.sin(a) * q], r: [r(3), r(3), r(3)] })
        }
      }
      const key = kind + step
      if (key === 'soup0') return heap(26, 0.034, (i) => [box(0.013, 0.011, 0.013, { r: 0.002 }), 'paper', ['#ef8a3a', '#f0dc9c', '#97bb5c'][i % 3]])
      if (key === 'soup2' || key === 'lemon2') return heap(20, 0.03, () => [lf(0.022, 0.015), 'leaf', '#5c8a48'])
      if (key === 'lemon0') return heap(6, 0.022, (i) => [cyl(0.021, 0.021, 0.0035, 26), 'paper', i % 2 ? '#dcb832' : '#eedf94'])
      if (key === 'yogurt0') {
        K.add(lathe([[0, 0], [0.034, 0], [0.036, 0.004], [0.036, 0.07], [0.033, 0.07], [0.033, 0.006], [0, 0.006]], { seg: 32 }), 'ceramic', '#d3c8b2')
        K.add(new THREE.CircleGeometry(0.0328, 28), 'wax', '#ece4d4', { p: [0, 0.062, 0], r: [-Math.PI / 2, 0, 0] })
        return
      }
      if (key === 'yogurt1') return heap(22, 0.032, (i) => [new THREE.SphereGeometry(0.0078, 14, 10), i % 2 ? 'cork' : 'liquid', i % 2 ? '#343a5e' : '#9c2338'])
      if (key === 'yogurt2' || key === 'salad2') return heap(120, 0.034, (i) => [box(0.006, 0.0022, 0.004, { r: 0 }), 'paper', ['#c9a56a', '#a87a42', '#6d7a45'][i % 3]])
      if (key === 'salad0') return heap(26, 0.04, (i) => [lf(0.05, 0.036), 'leaf', ['#6f9a4a', '#8fb35e', '#4f7a3c'][i % 3]])
      return heap(12, 0.03, () => [new THREE.SphereGeometry(0.0115, 18, 14), 'liquid', '#e2503a'])
    }
    if (step === 0 && kind !== 'ramen') return jarOf(K, { tea: '#c9ab58', cocoa: '#3d241a', matcha: '#66752f' }[kind])
    if (step === 0) {
      const r = rng(5)
      K.add(box(0.11, 0.012, 0.11, { r: 0.004 }), 'wood', '#a5774b', { p: [0, 0.006, 0] })
      for (let i = 0; i < 60; i++) {
        const a = r(6.28), q = r(0.006, 0.034)
        K.add(tube([[Math.cos(a) * q, 0.014, Math.sin(a) * q], [Math.cos(a + 1) * q, 0.022 + r(0.012), Math.sin(a + 1) * q], [Math.cos(a + 2.2) * q * 0.9, 0.018 + r(0.01), Math.sin(a + 2.2) * q * 0.9], [Math.cos(a + 3.2) * q, 0.014, Math.sin(a + 3.2) * q]], 0.0014, { seg: 16, rs: 5 }), 'wax', '#d8b364')
      }
      return
    }
    if (kind === 'tea') { jarOf(K, '#b06a14', 0.075); return }
    if (kind === 'cocoa') {
      jarOf(K, '#8a5426', 0.07)
      for (let i = 0; i < 3; i++) K.add(cyl(0.0042, 0.0042, 0.08, 12), 'cork', '#8a5426', { p: [0.075, 0.005 + (i > 1 ? 0.008 : 0), i > 1 ? 0 : (i - 0.5) * 0.01], r: [Math.PI / 2, 0, 0.1 * i] })
      return
    }
    if (kind === 'matcha') {
      K.add(cyl(0.0105, 0.0105, 0.045, 20), 'wood', '#cfac72', { p: [0, 0.082, 0] })
      for (let i = 0; i < 52; i++) {
        const a = (i / 52) * 6.28, q = i % 2 ? 1 : 0.7
        K.add(tube([[Math.cos(a) * 0.009, 0.062, Math.sin(a) * 0.009], [Math.cos(a) * 0.021 * q, 0.035, Math.sin(a) * 0.021 * q], [Math.cos(a) * 0.02 * q, 0.004, Math.sin(a) * 0.02 * q]], 0.0007, { seg: 8, rs: 4 }), 'wood', '#d9bb84')
      }
      return
    }
    K.add(bowlGeo(0.052, 0.03), 'ceramic', '#8f9a88')
    K.at({ p: [-0.012, 0.03, 0.004] }, () => { K.add(new THREE.SphereGeometry(0.02, 28, 18), 'wax', '#fff6e4', { s: [1, 0.86, 1.25] }) })
    const r = rng(9)
    for (let i = 0; i < 40; i++) K.add(new THREE.TorusGeometry(r(0.002, 0.0034), 0.0008, 5, 14), 'leaf', '#7fa055', { p: [0.022 + r(-0.012, 0.012), 0.02 + r(0.008), r(-0.02, 0.02)], r: [r(3), r(3), 0] })
  }))
}
export function pendant(M) {
  const g = kit(M, (K) => {
    K.add(lathe([[0.012, 0.075], [0.02, 0.07], [0.024, 0.045], [0.05, 0.03], [0.11, 0], [0.135, -0.03], [0.133, -0.0305], [0.108, -0.004], [0.048, 0.024], [0.02, 0.036], [0, 0.04]], { seg: 56 }), 'enamel', '#4f5f55')
    K.add(cyl(0.011, 0.012, 0.04, 20), 'brass', '#96764a', { p: [0, 0.092, 0] })
  })
  const b = new THREE.Mesh(new THREE.SphereGeometry(0.028, 24, 18), new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.72, 0.42).multiplyScalar(7) }))
  b.position.y = 0.004
  b.name = 'bulb'
  g.add(b)
  return g
}

/* ------------------------------------------------------------------ decorations */
const frame = (K, w, h, c, b = 0.018, dd = 0.018) => {
  for (const s of [-1, 1]) {
    K.add(box(w + b * 2, b, dd, { r: 0.002 }), 'wood', c, { p: [0, s * (h / 2 + b / 2), dd / 2] })
    K.add(box(b, h, dd, { r: 0.002 }), 'wood', c, { p: [s * (w / 2 + b / 2), 0, dd / 2] })
  }
}
const print = (M, w, h, tex, z = 0.008) => { const m = flat(M, w, h, tex, { curl: 0 }); m.position.z = z; return m }
// wall pieces: origin at their centre, facing +z. standing pieces: origin at their foot.
export const DECOR = {
  'fairy-lights': { name: 'String of lights', on: 'wall', build(M) {
    const g = new THREE.Group(), W = 1.5, n = 15
    const at = (t) => [(t - 0.5) * W, -0.17 * 4 * t * (1 - t) + 0.085 + Math.sin(t * 19) * 0.004, 0.012]
    g.add(kit(M, (K) => {
      K.add(tube(Array.from({ length: 24 }, (_, i) => at(i / 23)), 0.0013, { seg: 90, rs: 5 }), 'linen', '#3a322a')
      for (let i = 0; i < n; i++) { const [x, y, z] = at((i + 0.5) / n); K.add(cyl(0.0036, 0.0036, 0.011, 10), 'iron', '#3a322a', { p: [x, y - 0.006, z] }) }
      for (const s of [0, 1]) K.add(new THREE.SphereGeometry(0.005, 10, 8), 'brass', '#96764a', { p: at(s) })
    }))
    const geo = new THREE.SphereGeometry(0.0062, 12, 10).scale(1, 1.5, 1), mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.6, 0.27).multiplyScalar(5.5) })
    const im = new THREE.InstancedMesh(geo, mat, n), m = new THREE.Matrix4()
    for (let i = 0; i < n; i++) { const [x, y, z] = at((i + 0.5) / n); im.setMatrixAt(i, m.makeTranslation(x, y - 0.018, z)) }
    im.name = 'bulb'
    g.add(im)
    return g
  } },
  quilt: { name: 'Hanging quilt', on: 'wall', build(M) { // squares cut from corner to corner, on a wooden rod
    const g = kit(M, (K) => { K.add(cyl(0.011, 0.011, 1.32, 12), 'wood', '#a9845e', { p: [0, 0.45, 0.022], r: [0, 0, Math.PI / 2] }); for (const s of [-1, 1]) { K.add(new THREE.SphereGeometry(0.018, 14, 10), 'wood', '#a9845e', { p: [s * 0.66, 0.45, 0.022] }); K.add(box(0.014, 0.05, 0.02, { r: 0.002 }), 'brass', '#96764a', { p: [s * 0.5, 0.455, 0.01] }) } })
    const C = ['#e98f78', '#f2c566', '#7ea7c6', '#8fb488', '#f6e7c8', '#c9798a'], m = print(M, 1.2, 0.9, canvasTex(960, 720, (q, w, h) => {
      const s = 120, r = rng(6), tri = (x, y, a, c) => { q.save(); q.translate(x + s / 2, y + s / 2); q.rotate(a * Math.PI / 2); q.fillStyle = c; q.beginPath(); q.moveTo(-s / 2 - 1, -s / 2 - 1); q.lineTo(s / 2 + 1, -s / 2 - 1); q.lineTo(-s / 2 - 1, s / 2 + 1); q.fill(); q.restore() }
      for (let j = 0; j < 6; j++) for (let i = 0; i < 8; i++) { const k = ((i >> 1) + (j >> 1) * 2) % 4, a = [0, 1, 3, 2][(i & 1) + (j & 1) * 2]; tri(i * s, j * s, a, '#f8edd6'); tri(i * s, j * s, a + 2, [C[0], C[2], C[1], C[3]][k])
        q.strokeStyle = 'rgba(255,250,235,.75)'; q.lineWidth = 2; q.setLineDash([9, 7]); q.strokeRect(i * s + 9, j * s + 9, s - 18, s - 18)
        const f = q.createLinearGradient(i * s, 0, i * s + s, 0); f.addColorStop(0, 'rgba(120,80,70,.16)'); f.addColorStop(0.12, 'rgba(120,80,70,0)'); f.addColorStop(0.88, 'rgba(120,80,70,0)'); f.addColorStop(1, 'rgba(120,80,70,.12)'); q.fillStyle = f; q.fillRect(i * s, j * s, s, s) }
      q.setLineDash([]); q.lineWidth = 26; q.strokeStyle = '#c9798a'; q.strokeRect(13, 13, w - 26, h - 26)
    }), 0.026)
    const p = m.geometry.attributes.position; if (p.count > 60) { for (let i = 0; i < p.count; i++) { const d = 0.45 - p.getY(i); p.setZ(i, p.getZ(i) + Math.sin(p.getX(i) * 13) * 0.012 * Math.min(1, d * 1.6)) } m.geometry.computeVertexNormals() }
    g.add(m); return g
  } },
  'frame-landscape': { name: 'Framed print', on: 'wall', build(M) {
    const G = new THREE.Group(), g = kit(M, (K) => { frame(K, 0.34, 0.25, OAKD); K.add(box(0.34, 0.25, 0.004, { r: 0 }), 'paper', '#d9cfba', { p: [0, 0, 0.004] }) })
    g.add(print(M, 0.25, 0.165, canvasTex(500, 330, (q, w, h) => {
      const s = q.createLinearGradient(0, 0, 0, h); s.addColorStop(0, '#8cc4dc'); s.addColorStop(0.55, '#ffe0ae'); q.fillStyle = s; q.fillRect(0, 0, w, h)
      for (let k = 0; k < 6; k++) {
        q.fillStyle = `rgba(${[150, 122, 128, 104, 84, 62][k]},${[178, 164, 176, 156, 132, 104][k]},${[190, 168, 128, 98, 82, 70][k]},.9)`
        q.beginPath()
        q.moveTo(0, h)
        for (let x = 0; x <= w; x += 3) q.lineTo(x, h * (0.4 + k * 0.1) + fbm(x * 0.006 * (1 + k * 0.35), k * 4 + 2, 0, 5) * h * 0.24)
        q.lineTo(w, h)
        q.fill()
      }
      for (let i = 0; i < 2600; i++) { q.fillStyle = `rgba(${Math.random() > 0.5 ? '255,245,220' : '30,24,18'},.045)`; q.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 14, 1.5) }
    })))
    g.scale.setScalar(1.5); G.add(g); return G
  } },
  'frame-portrait': { name: 'Pressed flower', on: 'wall', build(M) {
    const G = new THREE.Group(), g = kit(M, (K) => { frame(K, 0.15, 0.2, '#2f2823', 0.012, 0.016); K.add(box(0.15, 0.2, 0.004, { r: 0 }), 'paper', '#ddd3bf', { p: [0, 0, 0.004] }); const r = rng(14)
      K.add(tube([[0.004, -0.075, 0.009], [-0.004, -0.02, 0.009], [0.006, 0.03, 0.009]], 0.001, { seg: 14, rs: 5 }), 'leaf', '#5f6b45')
      for (let i = 0; i < 6; i++) K.add(leaf(0.036, 0.013, { droop: 0, cup: 0.05, nu: 3, nv: 6 }), 'leaf', '#6d7850', { p: [-0.001, -0.055 + i * 0.013, 0.0085], r: [Math.PI / 2, 0, 0], s: 1 })
      for (let i = 0; i < 11; i++) K.at({ p: [0.006, 0.036, 0.0095], r: [0, 0, (i / 11) * 6.283] }, () => K.add(xf(leaf(r(0.026, 0.032), 0.0105, { droop: 0, cup: 0.06, nu: 3, nv: 6 }), { r: [-Math.PI / 2, 0, 0] }), 'leaf', new THREE.Color('#7f6a86').lerp(new THREE.Color('#a98f9c'), r()))) 
      K.add(new THREE.SphereGeometry(0.0055, 12, 8), 'soil', '#8a6a2a', { p: [0.006, 0.036, 0.0095], s: [1, 1, 0.4] }) })
    g.scale.setScalar(1.4); G.add(g); return G
  } },
  'poster-moon': { name: 'Moon chart', on: 'wall', build(M) {
    const g = print(M, 0.3, 0.42, canvasTex(480, 672, (q, w, h) => {
      q.fillStyle = '#232936'; q.fillRect(0, 0, w, h); q.fillStyle = q.strokeStyle = '#d6c8a6'; q.font = `500 30px ${SERIF}`; q.fillText('Phases of the moon', 40, 66)
      q.lineWidth = 1.5; q.strokeRect(20, 20, w - 40, h - 40)
      for (let i = 0; i < 20; i++) {
        const x = 84 + (i % 4) * 104, y = 158 + Math.floor(i / 4) * 104, R = 32, ph = i / 20
        q.save()
        q.beginPath()
        q.arc(x, y, R, 0, 7)
        q.globalAlpha = 0.16
        q.fill()
        q.globalAlpha = 1
        q.clip()
        q.beginPath()
        const k = Math.cos(ph * 6.283)
        const lit = ph < 0.5 ? 1 : -1
        q.arc(x, y, R, -Math.PI / 2, Math.PI / 2, lit < 0)
        q.ellipse(x, y, Math.abs(k) * R, R, 0, Math.PI / 2, -Math.PI / 2, (k > 0) === (lit > 0))
        q.fill()
        for (let c = 0; c < 9; c++) { q.globalAlpha = 0.14; q.fillStyle = '#232936'; q.beginPath(); q.arc(x - 22 + ((c * 17) % 44), y - 22 + ((c * 29) % 44), 3 + (c % 4) * 2, 0, 7); q.fill() }
        q.restore()
      }
    }), 0.003)
    const G = new THREE.Group(); G.add(g); return G
  } },
  polaroids: { name: 'Photo string', on: 'wall', build(M) {
    const g = new THREE.Group(), y = (x) => -0.05 * (1 - (x / 0.36) ** 2)
    const sky = [['#9aa7ad', '#5f7060'], ['#c9a78a', '#5b4a4a'], ['#7f8aa0', '#3a3f4c'], ['#b9b08e', '#6a7a58']]
    g.add(kit(M, (K) => {
      K.add(tube(Array.from({ length: 13 }, (_, i) => { const x = -0.36 + i * 0.06; return [x, y(x), 0.008] }), 0.0011, { seg: 50, rs: 5 }), 'linen', '#7d6f5c');
      [-0.24, -0.08, 0.09, 0.25].forEach((x) => K.add(box(0.007, 0.028, 0.011, { r: 0.001 }), 'wood', '#c79a6a', { p: [x, y(x) - 0.004, 0.012] }))
    }))
    ;[-0.24, -0.08, 0.09, 0.25].forEach((x, i) => {
      const p = print(M, 0.085, 0.102, canvasTex(170, 204, (q, w, h) => {
        q.fillStyle = '#e3dccd'
        q.fillRect(0, 0, w, h)
        const s = q.createLinearGradient(0, 12, 0, 156)
        s.addColorStop(0, sky[i][0])
        s.addColorStop(1, '#d8c4a2')
        q.fillStyle = s
        q.fillRect(12, 12, 146, 144)
        q.fillStyle = sky[i][1]
        q.beginPath()
        q.moveTo(12, 156)
        for (let k = 0; k <= 146; k += 3) q.lineTo(12 + k, 108 + fbm(k * 0.03, i * 9, 0, 4) * 60)
        q.lineTo(158, 156)
        q.fill()
      }), 0.01)
      p.position.set(x, y(x) - 0.058, 0.01)
      p.rotation.z = [0.05, -0.03, 0.04, -0.06][i]
      g.add(p)
    })
    return g
  } },
  pennants: { name: 'Bunting', on: 'wall', build(M) {
    return kit(M, (K) => {
      const y = (x) => -0.09 * (1 - (x / 0.6) ** 2)
      K.add(tube(Array.from({ length: 13 }, (_, i) => { const x = -0.6 + i * 0.1; return [x, y(x), 0.01] }), 0.0018, { seg: 60, rs: 5 }), 'linen', '#c9bda6');
      ['#91594d', '#75846f', '#c9bda6', '#5a5661', '#b98336', '#75846f', '#91594d', '#c9bda6'].forEach((c, i) => {
        const x = -0.525 + i * 0.15
        K.add(sheet(12, 12, (u, v) => V((u - 0.5) * 0.12 * (1 - v), -v * 0.14, Math.sin(u * 6 + i) * 0.006 * (1 - v) + v * 0.008), { lu: 0.12, lv: 0.14 }), 'linen', c, { p: [x, y(x), 0.01], r: [0, 0, (x / 0.6) * 0.28] })
      })
    })
  } },
  monstera: { name: 'Monstera', on: 'floor', build(M) {
    return kit(M, (K) => {
      K.add(lathe([[0, 0.006], [0.1, 0.006], [0.105, 0], [0.15, 0.2], [0.158, 0.24], [0.148, 0.24], [0.14, 0.21], [0, 0.21]], { seg: 48, wobble: 0.012 }), 'ceramic', '#a39a86')
      K.add(new THREE.CircleGeometry(0.143, 32), 'soil', '#33261d', { p: [0, 0.213, 0], r: [-Math.PI / 2, 0, 0] })
      const r = rng(3)
      for (let i = 0; i < 11; i++) {
        const a = i * 2.4 + r(0.4), H = r(0.32, 0.78), out = r(0.12, 0.34) * (1.15 - H * 0.5), L = r(0.2, 0.31)
        const tip = [Math.cos(a) * out, 0.21 + H, Math.sin(a) * out]
        K.add(tube([[Math.cos(a) * 0.025, 0.2, Math.sin(a) * 0.025], [Math.cos(a) * out * 0.35, 0.21 + H * 0.6, Math.sin(a) * out * 0.35], tip], 0.0052, { seg: 18, rs: 7, taper: (t) => 1.2 - t * 0.6 }), 'leaf', '#5f7046')
        // split leaf: lobes fanned along a midrib
        const c = new THREE.Color('#39543a').lerp(new THREE.Color('#5d7a48'), r())
        K.at({ p: tip, r: [r(0.25, 0.75), -a + Math.PI / 2, r(-0.25, 0.25)] }, () => {
          const n = 7
          for (const s of [-1, 1]) for (let k = 0; k < n; k++) {
            const t = k / (n - 1), z = -0.06 * L + t * 0.86 * L, len = L * (0.5 + Math.sin(Math.PI * (t * 0.85 + 0.12)) * 0.32) * (1 - t * 0.35), ang = (1.75 - t * 1.35) * s
            K.add(xf(leaf(len, L * 0.24, { droop: 0.42, cup: 0.12, prof: (q) => Math.min(1, 0.62 + q * 0.6) * Math.pow(Math.max(0, 1 - Math.pow(q, 7)), 0.6), nu: 4, nv: 8 }), { r: [0.05, ang, 0], p: [0, 0, z] }), 'leaf', c)
          }
          K.add(tube([[0, 0.003, -0.05 * L], [0, 0.008, 0.45 * L], [0, -0.03 * L, 0.98 * L]], 0.0021, { seg: 10, rs: 5 }), 'leaf', '#8a9a62')
        })
      }
    })
  } },
  'small-plant': { name: 'Small plant', on: 'stand', build: (M) => kit(M, (K) => {
    plantPot(K, [0, 0, 0], 0.046, 0.078, '#a8674a')
    trailing(K, [0, 0.075, 0], 31, 7, 0.13)
    trailing(K, [0, 0.075, 0], 8, 4, 0.05)
  }) },
  'candle-trio': { name: 'Candles', on: 'stand', build(M) {
    const g = new THREE.Group(), set = [[-0.06, 0.13, 0.024], [0.012, 0.085, 0.029], [0.075, 0.055, 0.026]]
    g.add(kit(M, (K) => {
      K.add(lathe([[0, 0.003], [0.108, 0.003], [0.118, 0.009], [0.12, 0.008], [0.11, 0], [0, 0]].reverse(), { seg: 48 }), 'brass', '#8f7448', { s: [1, 1, 0.55] })
      set.forEach(([x, h, r]) => {
        K.add(lathe([[0, 0], [r, 0], [r * 0.98, h * 0.9], [r * 0.9, h], [r * 0.55, h * 0.965], [0, h * 0.955]], { seg: 32, wobble: 0.03 }), 'wax', '#e6d8bb', { p: [x, 0.004, 0] })
        K.add(cyl(0.0009, 0.0009, 0.012, 5), 'soil', '#17120f', { p: [x, h + 0.004, 0] })
      })
    }))
    set.forEach(([x, h], i) => { const f = flame(0.042, i * 3 + 1); f.position.set(x, h + 0.003, 0); g.add(f); const w = waxStick(set[i][2], h * 0.98); w.position.set(x, 0.004, 0); g.add(w) })
    return g
  } },
  stationery: { name: 'Letter and pen', on: 'stand', build: (M) => kit(M, (K) => {
    K.add(box(0.13, 0.0012, 0.09, { r: 0 }), 'paper', '#ddd0b6', { p: [0, 0.001, 0], r: [0, 0.2, 0] })
    K.add(box(0.125, 0.0012, 0.17, { r: 0 }), 'paper', '#e9e0cd', { p: [0.03, 0.0025, 0.01], r: [0, -0.15, 0] })
    K.at({ p: [0.04, 0.008, 0.02], r: [0, 0.6, Math.PI / 2] }, () => {
      K.add(cyl(0.0048, 0.004, 0.12, 16), 'enamel', '#2c2622')
      K.add(cyl(0.005, 0.005, 0.004, 16), 'brass', '#96764a', { p: [0, 0.01, 0] })
    })
  }) },
}
/** Your own photos: printed on paper, framed in oak, or left as a cut-out. */
export function photo(M, tex, w, h, style) {
  const m = new THREE.MeshStandardMaterial({ map: tex, roughness: style === 'none' ? 0.8 : 0.42, transparent: style === 'none', alphaTest: style === 'none' ? 0.03 : 0, side: THREE.DoubleSide })
  const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m)
  p.position.z = 0.009
  p.receiveShadow = true
  const g = new THREE.Group()
  if (style !== 'none') g.add(kit(M, (K) => {
    if (style === 'wood') { frame(K, w, h, OAKD, 0.016, 0.018); K.add(box(w, h, 0.004, { r: 0 }), 'paper', '#d9cfba', { p: [0, 0, 0.004] }) }
    else { const b = w * 0.06; K.add(box(w + b * 2, h + b * 4.4, 0.0016, { r: 0 }), 'paper', '#e3dccd', { p: [0, -b * 1.2, 0.006] }) }
  }))
  g.add(p)
  return g
}


/* ------------------------------------------------------------------ old games */
export function handheld(M, screen) {
  const g = new THREE.Group(), w = 0.088, h = 0.146, t = 0.029, f = t / 2, D = '#232326'
  g.add(kit(M, (K) => {
    K.add(box(w, h, t, { r: 0.007, seg: 4 }), 'enamel', '#b9b3a4')
    K.add(box(0.074, 0.062, 0.002, { r: 0.004 }), 'enamel', '#4a4d58', { p: [0, 0.034, f] })
    // direction pad, two buttons, two small ones, and the slots the sound comes out of
    for (const r of [0, Math.PI / 2]) K.add(box(0.022, 0.0074, 0.006, { r: 0.0015 }), 'enamel', D, { p: [-0.024, -0.026, f + 0.0015], r: [0, 0, r] })
    for (const s of [-1, 1]) {
      K.add(cyl(0.0056, 0.006, 0.005, 24), 'enamel', '#7a3b46', { p: [0.024 + s * 0.0076, -0.026 + s * 0.004, f + 0.0015], r: [Math.PI / 2, 0, 0] })
      K.add(box(0.011, 0.0034, 0.003, { r: 0.0014 }), 'enamel', '#77746c', { p: [s * 0.009, -0.054, f + 0.0008], r: [0, 0, 0.4] })
    }
    for (let i = 0; i < 5; i++) K.add(box(0.016, 0.0017, 0.001, { r: 0 }), 'enamel', '#6d6a61', { p: [0.026, -0.053 - i * 0.0038, f + 0.0002], r: [0, 0, 0.5] })
  }))
  const s = new THREE.Mesh(new THREE.PlaneGeometry(0.052, 0.0468), new THREE.MeshBasicMaterial({ map: screen, toneMapped: false })); s.position.set(0, 0.034, f + 0.0013); g.add(s)
  return g
}
