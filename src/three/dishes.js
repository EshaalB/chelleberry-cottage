// Plates, bowls, mugs and glasses you can use, dirty, wash and put to dry; the rack and the water dispenser; fruit.
import * as THREE from 'three'
import { V, rng, box, cyl, lathe, tube, noise } from './geo'
import { bowlGeo, mug } from './set'
import { kit, part } from './fittings'
import { jet, water } from './water'
import { KITCHEN_TABLE } from './plan'
import { bay, BAYS } from './kitchen'

const PI = Math.PI, HALF = PI / 2
export const plate = (r) => lathe([[0, 0.004], [r * 0.6, 0.004], [r * 0.64, 0], [r * 0.7, 0.006], [r, 0.017], [r * 0.99, 0.02], [r * 0.68, 0.0105], [0, 0.009]], { seg: 44 })
/** kind → where dirt sits [radius, height], how high water can stand [bottom, brim, radius low, radius high]. */
const KIND = { plate: { dirt: [0.62, 0.0112] }, bowl: { dirt: [0.4, 0.0135] }, mug: { dirt: [0.029, 0.0095], hold: [0.01, 0.078, 0.031, 0.0365] }, glass: { dirt: null, hold: [0.011, 0.094, 0.0262, 0.0292] } }

// what is left on a plate: sauce, crumbs, a ring. One picture for all of them.
let left = null
const smears = () => (left ??= (() => { const c = document.createElement('canvas'), q = c.getContext('2d'), r = rng(31); c.width = c.height = 256; q.fillStyle = '#000'; q.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 26; i++) {
    const a = r(6.28), d = r(20, 92), s = r(5, 30)
    q.fillStyle = `rgba(255,255,255,${r(0.15, 0.6)})`
    q.beginPath()
    q.ellipse(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, s, s * r(0.3, 0.8), r(3), 0, 7)
    q.fill()
  }
  for (let i = 0; i < 90; i++) {
    const a = r(6.28), d = r(0, 118)
    q.fillStyle = `rgba(255,255,255,${r(0.6, 1)})`
    q.beginPath()
    q.arc(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, r(0.8, 3), 0, 7)
    q.fill()
  }
  q.strokeStyle = 'rgba(255,255,255,.35)'; q.lineWidth = 6; q.beginPath(); q.arc(120, 132, 84, 0.4, 4.4); q.stroke()
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t })())
/** Gives a dish something to be washed off. set(k): 1 dirty, 0 clean. */
export function soil(g, r, y) {
  const m = new THREE.Mesh(new THREE.CircleGeometry(r, 40).rotateX(-HALF), new THREE.MeshStandardMaterial({ color: '#7a4a22', roughness: 0.55, transparent: true, opacity: 0, alphaMap: smears(), depthWrite: false }))
  m.position.y = y
  m.visible = false
  g.add(m)
  g.userData.soil = (k) => { m.material.opacity = k * 0.95; m.visible = k > 0.02 }
}
/** A dish of one kind; r and h size plates and bowls. */
export function dish(M, kind, col, r = 0.105, h = 0.05) {
  const K0 = KIND[kind], g = kit(M, (K) => {
    if (kind === 'plate') K.add(plate(r), 'ceramic', col); else if (kind === 'bowl') K.add(bowlGeo(r, h), 'ceramic', col); else if (kind === 'mug') mug(K, [0, 0, 0], col); else K.add(lathe([[0, 0], [0.026, 0], [0.028, 0.003], [0.031, 0.1], [0.0298, 0.1], [0.026, 0.008], [0, 0.008]], { seg: 28 }), 'glass', col ?? '#fff')
  })
  const out = new THREE.Group(); out.add(g)
  if (K0.dirt) soil(out, kind === 'mug' ? K0.dirt[0] : r * K0.dirt[0], K0.dirt[1])
  if (K0.hold) holds(out, K0.hold, kind === 'glass'); else if (kind === 'bowl') holds(out, [0.014, h * 0.86, r * 0.5, r * 0.9])
  return out
}
/** Lets water stand in it. set by userData.level(0…1). at: [bottom, brim, radius at the bottom, at the brim]. */
export function holds(out, [y0, y1, a, b], clear) {
  const top = new THREE.Mesh(new THREE.CircleGeometry(1, 32).rotateX(-HALF), water('#cfe3e4', 0.42, 9)), side = clear && new THREE.Mesh(new THREE.CylinderGeometry(1, 0.9, 1, 28, 1, true).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: '#d3e6e8', roughness: 0.03, transparent: true, opacity: 0.22, envMapIntensity: 1.8, depthWrite: false }))
    const milk = new THREE.Mesh(top.geometry, new THREE.MeshStandardMaterial({ color: '#f3eee2', roughness: 0.3 })); milk.visible = false; milk.receiveShadow = true
    out.add(top, milk); if (side) { side.position.y = y0; out.add(side) }
    out.userData.level = (k, white) => {
      const y = y0 + (y1 - y0) * k, q = a + (b - a) * k
      top.visible = k > 0.01 && !white; milk.visible = k > 0.01 && Boolean(white); milk.position.y = y; milk.scale.setScalar(q - 0.0006); if (white) milk.material.color.set(white === true ? '#f3eee2' : white); if (side) { side.material.color.set(white ? milk.material.color : '#d3e6e8'); side.material.opacity = white ? 0.96 : 0.22 }
      top.position.y = y
      top.scale.setScalar(q - 0.0006)
      if (side) { side.visible = k > 0.01; side.scale.set(q - 0.0008, y - y0, q - 0.0008) }
    }
    out.userData.water = top.material; out.userData.level(0)
}
/** What each drink or meal is served in, as a dish: its kind, where dirt sits, how water stands in it. */
export const SERVED = Object.fromEntries([['mug', ['tea', 'cocoa', 'milk', 'matcha'], KIND.mug.dirt, KIND.mug.hold], ['bowl', ['ramen', 'soup', 'yogurt', 'salad'], [0.03, 0.0135]], ['plate', ['toast'], [0.062, 0.0112]], ['glass', ['lemon'], null, [0.012, 0.118, 0.0315, 0.0352]]].flatMap(([d, ks, dirt, hold]) => ks.map((k) => [k, { dish: d, dirt, hold }])))

/* ------------------------------------------------------------ where they dry */
export const RACK = { x: 2.1, y: 0.9, z: 0.3, w: 0.5, cup: 0.225 }
/** Coated wire, dull enough not to glare under the window, on a wooden tray that catches the drips: plates on edge on the left with a pot for cutlery in front, bowls low on the right and cups over them. */
export function rack(K) {
  const S = '#c3c7c8', wire = (pts, r = 0.0026) => K.add(tube(pts, r, { seg: 14, rs: 6 }), 'iron', S), { cup } = RACK, B = 0.17
  K.at({ p: [RACK.x, RACK.y, RACK.z] }, () => {
    K.add(box(0.49, 0.006, 0.42, { r: 0.003 }), 'wood', '@wood*1.1', { p: [0, 0.004, 0.02] }); for (const s of [-1, 1]) K.add(box(0.49, 0.014, 0.01, { r: 0.004 }), 'wood', '@wood*1.1', { p: [0, 0.007, 0.02 + s * 0.205] }).add(box(0.01, 0.014, 0.42, { r: 0.004 }), 'wood', '@wood*1.1', { p: [s * 0.24, 0.007, 0.02] })
    // plates stand between hoops
    for (let i = 0; i < 6; i++) { const x = -0.235 + i * 0.04; wire([[x, 0.014, -0.13], [x, 0.085, -0.1], [x, 0.016, -0.05], [x, 0.016, 0.05], [x, 0.085, 0.1], [x, 0.014, 0.13]]) }
    for (const z of [-0.13, 0.13]) wire([[-0.235, 0.014, z], [-0.1, 0.014, z], [0.235, 0.014, z]], 0.004)
    // two shelves on the right
    for (const x of [-0.005, 0.235]) for (const z of [-B, B]) K.add(cyl(0.004, 0.004, cup + 0.03, 10), 'iron', S, { p: [x, (cup + 0.03) / 2 + 0.008, z] })
    for (const y of [0.017, cup]) { for (const z of [-B, B]) wire([[-0.005, y, z], [0.115, y, z], [0.235, y, z]], 0.0034); for (let i = 0; i < 7; i++) wire([[0.005 + i * 0.0367, y, -B], [0.005 + i * 0.0367, y, 0], [0.005 + i * 0.0367, y, B]], 0.002) }
    for (const z of [-B, B]) wire([[-0.005, cup + 0.03, z], [0.115, cup + 0.03, z], [0.235, cup + 0.03, z]], 0.003)
    // forks and spoons stand in here
    K.at({ p: [-0.13, 0.01, 0.175] }, () => { K.add(box(0.16, 0.004, 0.056, { r: 0.001 }), 'ceramic', '#d9d3c4', { p: [0, 0.002, 0] }); for (const s of [-1, 1]) K.add(box(0.16, 0.1, 0.005, { r: 0.002 }), 'ceramic', '#d9d3c4', { p: [0, 0.05, s * 0.028] }).add(box(0.005, 0.1, 0.056, { r: 0.002 }), 'ceramic', '#d9d3c4', { p: [s * 0.0775, 0.05, 0] }) })
  })
}
/** Slots in it: plates stand on edge, cutlery stands in its pot, everything else is upside down. How many it holds: 5 plates, 6 pieces of cutlery, 2 bowls, 4 cups. */
const EDGE = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, -HALF + 0.05)), OVER = new THREE.Quaternion().setFromEuler(new THREE.Euler(PI, 0, 0)), UPRIGHT = new THREE.Quaternion()
export function slot(it, i) {
  if (it.stove) return null
  const { x, y, z, cup } = RACK
  if (it.dish === 'plate') return i < 5 && it.r < 0.13 ? { p: V(x - 0.215 + i * 0.04, y + 0.016 + it.r / 0.92, z), q: EDGE.clone() } : null
  if (it.eats) return i < 6 ? { p: V(x - 0.19 + i * 0.024, y + 0.018, z + 0.175 + (i % 2 ? 0.008 : -0.008)), q: UPRIGHT.clone() } : null
  if (it.dish === 'bowl') return i < 2 ? { p: V(x + (i ? 0.13 : 0.06), y + 0.024 + it.tall, z + (i ? 0.09 : -0.062)), q: OVER.clone() } : null
  const s = [[0.06, -0.1], [0.17, -0.1], [0.06, 0.06], [0.17, 0.06]][i]; return s ? { p: V(x + s[0], y + cup + 0.004 + it.tall, z + s[1]), q: OVER.clone() } : null
}

/* ------------------------------------------------------------ the dispenser */
export const DISP = { x: 0, z: 3.5, tap: [0.262, 0.83], cup: [0.262, 0.6345, 3.455] }
export function dispenser(M) {
  const g = new THREE.Group(); g.position.set(0.17, 0, DISP.z); g.rotation.y = HALF // faces into the room
  g.add(kit(M, (K) => {
    const c = '#bfc3c6', d = '#2a2e31'
    K.add(box(0.3, 0.6, 0.31, { r: 0.018, seg: 4 }), 'steel', c, { p: [0, 0.315, 0] }); K.add(box(0.27, 0.02, 0.28, { r: 0.004 }), 'iron', d, { p: [0, 0.01, 0] })
    K.add(box(0.25, 0.23, 0.004, { r: 0.002 }), 'enamel', '#3a3f43', { p: [0, 0.755, -0.023] }); K.add(box(0.3, 0.3, 0.13, { r: 0.012, seg: 3 }), 'steel', c, { p: [0, 0.76, -0.09] })
    for (const s of [-1, 1]) K.add(box(0.026, 0.3, 0.2, { r: 0.008, seg: 3 }), 'steel', c, { p: [s * 0.137, 0.76, 0.055] })
    K.add(box(0.3, 0.09, 0.31, { r: 0.018, seg: 4 }), 'steel', c, { p: [0, 0.93, 0] }); K.add(box(0.2, 0.04, 0.003, { r: 0.001 }), 'enamel', '#14181b', { p: [0, 0.93, 0.1552] })
    K.add(lathe([[0.1, 0], [0.105, 0.012], [0.075, 0.02], [0.05, 0.014]], { seg: 36 }), 'enamel', '#3a3f43', { p: [0, 0.974, 0] })
    // the tray that catches drips, and its slotted lid
    K.add(box(0.22, 0.014, 0.14, { r: 0.004 }), 'iron', d, { p: [0, 0.622, 0.075] })
    for (let i = 0; i < 9; i++) K.add(box(0.2, 0.003, 0.005, { r: 0 }), 'chrome', '#c4c9ca', { p: [0, 0.631, 0.02 + i * 0.0138] })
    for (const [x, q] of [[-0.045, '#a4442f'], [0.045, '#3f6f96']]) {
      K.add(cyl(0.013, 0.013, 0.05, 18), 'chrome', '#d5dad9', { p: [x, 0.868, 0.092] })
      K.add(cyl(0.0075, 0.0095, 0.022, 16), 'chrome', '#d5dad9', { p: [x, 0.842, 0.092] })
      K.add(cyl(0.007, 0.007, 0.002, 16), 'enamel', q, { p: [x, 0.93, 0.1572], r: [HALF, 0, 0] })
    }
    // a cupboard front below, only drawn on
    K.add(box(0.24, 0.5, 0.004, { r: 0.002 }), 'steel', '#b3b7ba', { p: [0, 0.32, 0.156] }); K.add(box(0.12, 0.012, 0.014, { r: 0.005, seg: 3 }), 'chrome', '#d5dad9', { p: [0, 0.53, 0.163] })
  }))
  const bottle = new THREE.Mesh(lathe([[0.03, 0], [0.032, 0.03], [0.09, 0.07], [0.125, 0.1], [0.128, 0.16], [0.122, 0.17], [0.128, 0.18], [0.128, 0.25], [0.122, 0.26], [0.128, 0.27], [0.128, 0.345], [0.11, 0.375], [0, 0.382]], { seg: 48 }), new THREE.MeshStandardMaterial({ color: '#9cc3d6', roughness: 0.05, transparent: true, opacity: 0.3, envMapIntensity: 1.8, depthWrite: false, side: THREE.DoubleSide }))
  bottle.position.y = 0.965; bottle.renderOrder = 3; g.add(bottle)
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.121, 0.121, 1, 40).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ color: '#7fb0c4', roughness: 0.04, transparent: true, opacity: 0.34, envMapIntensity: 1.2, depthWrite: false }))
  body.position.y = 1.06
  g.add(body)
  const face = new THREE.Mesh(new THREE.CircleGeometry(0.121, 40).rotateX(-HALF), water('#a9cdd8', 0.5, 6)); g.add(face)
  // air going up as water comes out
  const air = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), new THREE.MeshStandardMaterial({ color: '#f2fafc', roughness: 0.02, transparent: true, opacity: 0.5, envMapIntensity: 2 }), 9), m = new THREE.Matrix4()
  air.frustumCulled = false
  air.visible = false
  g.add(air)
  const j = jet([0.045, 0.832, 0.092], 0.2, 0.0045), tabs = [-1, 1].map((s) => {
    const t = kit(M, (K) => K.add(box(0.026, 0.008, 0.03, { r: 0.003 }), 'enamel', s < 0 ? '#a4442f' : '#3f6f96', { p: [0, 0, 0.012] }))
    t.position.set(s * 0.045, 0.884, 0.102)
    g.add(t)
    return t
  })
  g.add(j)
  const P = part(g, (k) => { tabs[1].rotation.x = 0.5 * k; j.userData.run(k) }, { sec: 0.2, on: 'tap', off: 'tap', loop: 'dispense', limit: 12, live: false })
  P.jet = j; P.full = 0.86
  P.level = () => { const top = 1.06 + 0.26 * P.full; body.scale.y = top - 1.06; face.position.y = top }; P.level()
  P.glug = (t) => {
    air.visible = t >= 0
    if (t < 0) return
    const top = 0.26 * P.full
    for (let i = 0; i < 9; i++) {
      const f = (t * (0.7 + (i % 3) * 0.12) + i * 0.29) % 1, s = (0.006 + (i % 4) * 0.004) * Math.min(1, f * 6) * (f > 0.97 ? 0 : 1)
      air.setMatrixAt(i, m.makeScale(s * 1.15, s * 0.85, s * 1.15).setPosition(Math.sin(i * 2.1 + f * 5) * 0.03, 1.0 + f * (top + 0.06), Math.cos(i * 1.7 + f * 4) * 0.03))
    }
    air.instanceMatrix.needsUpdate = true
  }
  return P
}
/** A bottle to fill and take along: a wide neck, a strap to carry it by, and it stands under the tap. */
function waterBottle(M) {
  const g = kit(M, (K) => { K.add(lathe([[0, 0], [0.03, 0], [0.034, 0.005], [0.034, 0.125], [0.024, 0.15], [0.022, 0.172], [0.0205, 0.172], [0.0225, 0.149], [0.0322, 0.124], [0.0322, 0.008], [0, 0.007]], { seg: 36 }), 'glass', '#a9d8e6').add(lathe([[0.0235, 0.15], [0.0255, 0.152], [0.0255, 0.158], [0.0235, 0.16]], { seg: 30 }), 'enamel', '#5f7a5c').add(tube([[0.025, 0.155, 0], [0.043, 0.152, 0], [0.047, 0.12, 0], [0.036, 0.1, 0]], 0.0028, { seg: 18, rs: 8 }), 'enamel', '#5f7a5c') }), o = new THREE.Group()
  o.add(g); holds(o, [0.009, 0.122, 0.0315, 0.0315], true); return o
}
/** Clear plastic: softer than glass, with its colour all through it. */
const plastic = (g, c) => { const m = new THREE.MeshStandardMaterial({ color: c, roughness: 0.32, transparent: true, opacity: 0.62, side: THREE.DoubleSide, depthWrite: false }); g.traverse((q) => { if (q.isMesh && q.name === 'glass') { q.material = m; q.name = 'plastic'; q.castShadow = true } }); return g }
export function glassShelf(K) { // on the wall beside it
  K.add(box(0.15, 0.022, 0.36, { r: 0.004 }), 'wood', '@wood*0.74', { p: [0.078, 1.15, 3.95] })
  for (const z of [3.82, 4.08]) K.add(tube([[0.004, 1.04, z], [0.03, 1.06, z], [0.1, 1.12, z], [0.13, 1.138, z]], 0.005, { seg: 16, rs: 6 }), 'iron', '#4a4540')
}

/* ------------------------------------------------------------ the loose things themselves */
/** Everything you can wash up or drink from, each a thing of its own. */
export function dishes(M) {
  const out = [], put = (id, name, kind, p, col, { r, h, ry = 0, q, ...rest } = {}) => {
    const g = dish(M, kind, col, r, h); if (rest.plastic) plastic(g, col)
    g.position.set(...p)
    if (q) g.quaternion.copy(q); else g.rotation.y = ry
    g.userData.loose = { id, name, dish: kind, level: true, ...rest }
    out.push(g)
  }
  const { x, y, z } = RACK
  for (let i = 0; i < 2; i++) put(`plate-${i + 1}`, 'plate', 'plate', [x - 0.135 + i * 0.04, y + 0.121, z], ['#c8bca6', '#8f9a88'][i], { q: EDGE, rack: i })
  put('bowl-1', 'bowl', 'bowl', [x + 0.06, y + 0.074, z - 0.062], '#a9786a', { r: 0.065, h: 0.05, q: OVER, rack: 0 })
  // breakfast, not washed up yet
  put('plate-3', 'plate', 'plate', [KITCHEN_TABLE.x, KITCHEN_TABLE.y + 0.0008, KITCHEN_TABLE.z - 0.24], '#d8ccb6', { mess: 1 }); put('plate-4', 'plate', 'plate', [2.64, 0.7125, 0.33], '#c8bca6', { mess: 1, r: 0.1 }); put('bowl-2', 'bowl', 'bowl', [2.84, 0.7095, 0.3], '#8f9a88', { r: 0.068, h: 0.05, mess: 1 })
  // in the cupboard
  ;[['#8f9a88', 0, 0], ['#b99c8c', 1, 0], ['#4c5158', 0, 1], ['#d3c8b2', 1, 1]].forEach(([c, a, b], i) => put(`mug-${i + 1}`, 'mug', 'mug', [3.43 + a * 0.125, 1.539, 0.09 + b * 0.12], c, { ry: 0.6 }))
  put('bowl-3', 'bowl', 'bowl', [3.84, 1.59, 0.15], '#b08e7e', { r: 0.068, h: 0.045 }); put('plate-5', 'plate', 'plate', [3.84, 1.804, 0.16], '#d8ccb6', { r: 0.09 })
  // by the water
  ;['#d99a80', '#a3bda0', '#e6cf96'].forEach((c, i) => put(`glass-${i + 1}`, 'plastic glass', 'glass', [0.078, 1.1615, 3.82 + i * 0.085], c, { plastic: true }))
  { const g = plastic(waterBottle(M), '#9dbcae'); g.position.set(0.078, 1.1615, 4.08); g.userData.loose = { id: 'waterbottle', name: 'water bottle', dish: 'glass', level: true, plastic: true, hold: 0.5 }; out.push(g) }
  return out
}

/** Fruit made here, to go with the scanned ones. */
export const FRUIT = {
  orange: () => {
    const g = new THREE.SphereGeometry(0.036, 40, 28), p = g.attributes.position
    for (let i = 0; i < p.count; i++) { const k = 1 + noise(p.getX(i) * 520, p.getY(i) * 520, p.getZ(i) * 520) * 0.008; p.setXYZ(i, p.getX(i) * k, p.getY(i) * k * 0.95, p.getZ(i) * k) }
    g.computeVertexNormals()
    return [[g, '#f79433'], [new THREE.SphereGeometry(0.004, 10, 6).scale(1, 0.4, 1).translate(0, 0.034, 0), '#6d7a3a']]
  },
  pear: () => [[lathe([[0, -0.036], [0.018, -0.0345], [0.031, -0.02], [0.0335, -0.004], [0.027, 0.014], [0.0165, 0.032], [0.0125, 0.045], [0.006, 0.0515], [0, 0.051]], { smooth: 40, seg: 36, wobble: 0.03 }), '#d6d25e'], [tube([[0, 0.05, 0], [0.002, 0.06, 0.001], [0.006, 0.07, 0.002]], 0.0015, { seg: 8, rs: 6 }), '#5a3b22']],
  peach: () => {
    const g = new THREE.SphereGeometry(0.034, 44, 30), p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 - 0.1 * Math.exp(-((z / 0.006) ** 2)) * (x > 0 ? 1 : 0) - 0.14 * Math.exp(-(x * x + z * z) / 0.00006) * (y > 0 ? 1 : 0)
      p.setXYZ(i, x * k, y * k, z * k)
    }
    g.computeVertexNormals()
    return [[g, '#f6a77a']]
  },
}
export function fruits(M) {
  const lay = (id, k, p, r = [0, 0, 0]) => {
    const g = kit(M, (K) => { for (const [q, c] of FRUIT[k]()) K.add(q, k === 'peach' ? 'cork' : 'wax', c) })
    g.position.set(...p)
    g.rotation.set(...r)
    g.userData.loose = { id, name: k }
    return g
  }
  return [...[0, 1, 2].map((i) => [lay(`orange-${i + 1}`, 'orange', bay(2, 0, (i - 1) * 0.055, i % 2 ? 0.08 : 0), [0.3 * i, i, 0.2]), BAYS[2]]), ...[0, 1].map((i) => [lay(`peach-${i + 1}`, 'peach', bay(2, 1, (i - 0.5) * 0.075, i * 0.03), [0, 0.6 + i * 2, 0]), BAYS[2]])]
}
