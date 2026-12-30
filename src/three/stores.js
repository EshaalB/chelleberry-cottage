// What is in the kitchen cupboards, the fridge and the dresser: every tin, jar, plate and packet is a thing you can take out.
import * as THREE from 'three'
import { V, rng, box, cyl, lathe, tube, sheet, upright, pillow, noise, fbm, baked } from './geo'
import { kit, bottle } from './fittings'
import { bowlGeo } from './set'
import { cutlery } from './cook'
import { dish, holds, soil } from './dishes'
import { canvasTex } from './fx'
import { meals } from './meals'
import { COLD, inCold } from './plan'
import { single } from './plants'
import { SINK, DINE, CRISP, RACKS, basil, posy } from './kitchen'
import { ROOMS, WINDOWS } from './plan'
import { solidBox } from './aim'

const PI = Math.PI, HALF = PI / 2, D = ROOMS.kitchen.size[3], E = (x, y, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, y, z))
const FONT = '"Klee One", "Zen Maru Gothic", sans-serif'
// two of everything share one picture
const LABEL = { tomatoes: ['Chopped tomatoes', '#a4392a', '#d2432c'], chickpeas: ['Chickpeas', '#c9a24a', '#e6cf96'], beans: ['Butter beans', '#5f7a52', '#e9e0c4'], corn: ['Sweetcorn', '#4c6470', '#efc23c'], rice: ['Rice', '#e8dfca', 0], lentils: ['Lentils', '#e8dfca', 0], pasta: ['Pasta', '#e8dfca', 0], dates: ['Dates', '#e8dfca', 0], walnuts: ['Walnuts', '#e8dfca', 0], olives: ['Olives', '#e8dfca', 0], oats: ['Oats', '#c9803a', '#ecd9ae'], cornflakes: ['Cornflakes', '#5f7f8a', '#e9b44a'], peas: ['Garden peas', '#7f9a5a', '#a9cf5a'], berries: ['Summer berries', '#8d5f7a', '#b8405a'], spice: ['Garam masala', '#e8dfca', 0], cardamom: ['Elaichi', '#e8dfca', 0], sugar: ['Sugar', '#e8dfca', 0], mince: ['Halal beef mince', '#f1ead8', 0], chicken: ['Halal chicken', '#f1ead8', 0], vanilla: ['Vanilla ice cream', '#f3dfae', '#fbf3da'], mango: ['Mango ice cream', '#f0a63a', '#ffd06a'], atta: ['Wholewheat flour', '#d9b98a', '#b98a4e'], besan: ['Gram flour', '#d8a83e', '#f0d079'], oil: ['Sunflower oil', '#f3d27a', '#e6a92c'], almonds: ['Almonds', '#e8dfca', 0], honey: ['Honey', '#f3dfae', 0], jam: ['Strawberry jam', '#f4e3dc', 0], peanut: ['Peanut butter', '#efe0c2', 0], noodlesA: ['Chicken noodles', '#d97f45', 'noodles'], noodlesB: ['Masala noodles', '#b9483a', 'noodles'], crispsA: ['Salted crisps', '#6f95a0', 'crisps'], crispsB: ['Chilli crisps', '#c25a44', 'crisps'], crispsC: ['Herb crisps', '#7f9f66', 'crisps'], biscuitsA: ['Butter biscuits', '#a8672c', 'biscuits'], biscuitsB: ['Cocoa biscuits', '#8a5a42', 'cocoa'], rusks: ['Cardamom rusks', '#a3b27c', 'rusks'] }
/** What is in there, drawn on the front, in a picture 100 across and 60 high. */
const ART = {
  noodles: (q) => { q.fillStyle = '#8f3a2c'; q.beginPath(); q.moveTo(8, 26); q.bezierCurveTo(12, 66, 88, 66, 92, 26); q.fill(); q.fillStyle = '#f0c766'; q.beginPath(); q.ellipse(50, 26, 42, 13, 0, 0, 7); q.fill(); q.strokeStyle = '#c98f32'; q.lineWidth = 1.6; for (let i = 0; i < 9; i++) { q.beginPath(); q.ellipse(22 + i * 7, 25 + (i % 3), 11, 5, 0.5 - (i % 2), 0, 5); q.stroke() } q.fillStyle = '#fffaf0'; q.beginPath(); q.ellipse(66, 22, 12, 7, 0, 0, 7); q.fill(); q.fillStyle = '#ef9f2f'; q.beginPath(); q.ellipse(66, 22, 6, 4, 0, 0, 7); q.fill(); q.fillStyle = '#6f9a4a'; for (const x of [28, 38, 48]) { q.beginPath(); q.arc(x, 21 + (x % 4), 2.6, 0, 7); q.fill() } q.strokeStyle = '#5a3a24'; q.lineWidth = 2.6; q.beginPath(); q.moveTo(40, 20); q.lineTo(86, 0); q.moveTo(46, 22); q.lineTo(92, 6); q.stroke() },
  crisps: (q) => { for (const [x, y, r, a] of [[24, 38, 19, -0.4], [76, 38, 19, 0.5], [50, 24, 21, 0.1], [50, 48, 18, -0.2]]) { q.save(); q.translate(x, y); q.rotate(a); q.fillStyle = '#b9771c'; q.beginPath(); q.ellipse(1, 2, r, r * 0.72, 0, 0, 7); q.fill(); q.fillStyle = '#f4c64e'; q.beginPath(); q.ellipse(0, 0, r, r * 0.7, 0, 0, 7); q.fill(); q.strokeStyle = '#d99a2c'; q.lineWidth = 1.8; for (const d of [-0.5, -0.15, 0.2, 0.52]) { q.beginPath(); q.moveTo(-r * 0.75, r * d * 0.8); q.quadraticCurveTo(0, r * d * 0.8 - 5, r * 0.75, r * d * 0.8); q.stroke() } q.restore() } },
  biscuits: (q, c = '#d9a050', e = '#a56a28') => { for (const x of [22, 78, 50]) { q.fillStyle = e; q.beginPath(); for (let i = 0; i <= 40; i++) { const a = i * 0.157, r = 22 + (i % 2) * 2.4; q.lineTo(x + Math.cos(a) * r, 31 + Math.sin(a) * r) } q.fill(); q.fillStyle = c; q.beginPath(); q.arc(x, 30, 20, 0, 7); q.fill(); q.fillStyle = e; for (let i = 0; i < 7; i++) { q.beginPath(); q.arc(x + Math.cos(i * 1.05) * (i ? 11 : 0), 30 + Math.sin(i * 1.05) * (i ? 11 : 0), 1.9, 0, 7); q.fill() } } },
  cocoa: (q) => ART.biscuits(q, '#6b3d24', '#3a1f12'),
  rusks: (q) => { for (const x of [4, 32, 60]) { q.fillStyle = '#a5682c'; q.beginPath(); q.roundRect(x, 6, 32, 50, 10); q.fill(); q.fillStyle = '#e2ae62'; q.beginPath(); q.roundRect(x + 3, 9, 26, 44, 8); q.fill(); q.fillStyle = '#b97c38'; for (let i = 0; i < 9; i++) { q.beginPath(); q.arc(x + 9 + (i % 3) * 7, 17 + Math.floor(i / 3) * 13, 1.7, 0, 7); q.fill() } } },
}
const pack = (q, w, h, name, bg, art) => {
  const [big, ...rest] = name.split(' ').reverse(), wide = w / h > 1.8, fit = (t, px, room) => { do q.font = `700 ${px}px ${FONT}`; while (q.measureText(t).width > room && px-- > 12) }; q.fillStyle = bg; q.fillRect(0, 0, w, h); q.textAlign = 'center'; q.textBaseline = 'middle'
  const [cx, cy, z] = wide ? [w * 0.75, h * 0.5, h / 72] : [w / 2, h * 0.68, Math.min(w / 122, h / 118)]; q.fillStyle = '#fbf2dc'; q.beginPath(); q.ellipse(cx, cy, 58 * z, wide ? h * 0.44 : 38 * z, 0, 0, 7); q.fill(); q.save(); q.translate(cx - 50 * z, cy - 30 * z); q.scale(z, z); ART[art](q); q.restore()
  const x = wide ? w * 0.26 : w / 2, word = big[0].toUpperCase() + big.slice(1); q.lineJoin = 'round'; q.strokeStyle = 'rgba(50,28,18,.55)'; q.fillStyle = '#fffaf0'; fit(word, h * (wide ? 0.34 : 0.21), w * (wide ? 0.44 : 0.9)); q.lineWidth = h * 0.028; q.strokeText(word, x, h * (wide ? 0.4 : 0.2)); q.fillText(word, x, h * (wide ? 0.4 : 0.2)); const small = rest.reverse().join(' '); fit(small, h * (wide ? 0.2 : 0.095), w * 0.5); q.fillText(small, x, h * (wide ? 0.72 : 0.355))
}
const labels = {}, label = (k, w = 256, h = 128) => (labels[k] ??= canvasTex(w, h, (q) => {
  if (ART[LABEL[k][2]]) return pack(q, w, h, ...LABEL[k])

  const [name, bg, dot] = LABEL[k], r = rng(name.length); q.fillStyle = bg; q.fillRect(0, 0, w, h); q.fillStyle = 'rgba(255,250,236,.92)'; if (dot) q.fillRect(0, h * 0.1, w, h * 0.42)
  q.fillStyle = '#33261b'; q.textAlign = 'center'; const words = name.split(' '); let s = 34; q.font = `600 ${s}px ${FONT}`; while (q.measureText(name).width > w * 0.86 && s > 18) q.font = `600 ${--s}px ${FONT}`; q.fillText(words.join(' '), w / 2, dot ? h * 0.38 : h * 0.6)
  if (dot) for (let i = 0; i < 26; i++) { const x = r(w), y = h * r(0.62, 0.95), a = r(5, 9); q.fillStyle = 'rgba(0,0,0,.22)'; q.beginPath(); q.arc(x + 1.5, y + 2, a, 0, 7); q.fill(); q.fillStyle = dot; q.beginPath(); q.arc(x, y, a, 0, 7); q.fill(); q.fillStyle = 'rgba(255,255,255,.45)'; q.beginPath(); q.arc(x - a * 0.3, y - a * 0.35, a * 0.25, 0, 7); q.fill() }
}))
const stick = (geo, k, w, h) => { const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: label(k, w, h), roughness: 0.75 })); m.castShadow = m.receiveShadow = true; return m }
/** Grains, nuts or fruit filling something round, heaped in layers. left(0…1) lowers them. */
function fill(M, g, { n, R, y0, h, geo, mat, cols, seed = 3 }) {
  const r = rng(seed), o = new THREE.InstancedMesh(geo, M[mat], n), t = new THREE.Object3D(), c = new THREE.Color(), ys = []
  geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count * 3).fill(1), 3))
  for (let i = 0; i < n; i++) { const a = r(6.283), q = R * Math.sqrt(r()), y = y0 + h * ((i + r()) / n); ys.push(y); t.position.set(Math.cos(a) * q, y, Math.sin(a) * q); t.rotation.set(r(6), r(6), r(6)); t.updateMatrix(); o.setMatrixAt(i, t.matrix); o.setColorAt(i, c.set(cols[i % cols.length]).multiplyScalar(r(0.8, 1.1))) }
  o.receiveShadow = true; g.add(o); g.userData.left = (k) => { o.count = Math.round(n * k); o.visible = k > 0.01 }; return o
}
const TIN = { r: 0.0375, h: 0.108 }
function tin(M, k) {
  const { r, h } = TIN, g = kit(M, (K) => { K.add(lathe([[0, 0.003], [r - 0.003, 0.003], [r, 0], [r + 0.001, 0.003], [r - 0.0012, 0.006], ...[0, 1, 2].flatMap((i) => [[r - 0.0012, 0.01 + i * 0.004], [r - 0.0024, 0.012 + i * 0.004]]), [r - 0.0012, h - 0.007], [r + 0.001, h - 0.003], [r, h], [r - 0.003, h - 0.001], [r - 0.004, h * 0.2]], { seg: 40 }), 'iron', '#c9c7c0') })
  const wrap = new THREE.CylinderGeometry(r - 0.0004, r - 0.0004, h * 0.72, 40, 1, true); wrap.translate(0, h * 0.53, 0); g.add(stick(wrap, k))
  const lid = kit(M, (K) => { K.add(cyl(r - 0.004, r - 0.004, 0.0016, 36), 'iron', '#d2d0c9'); K.add(new THREE.TorusGeometry(0.009, 0.0014, 8, 24).rotateX(HALF), 'iron', '#a8a59d', { p: [0.012, 0.002, 0], s: [1.25, 1, 1] }); K.add(cyl(0.003, 0.003, 0.002, 12), 'iron', '#a8a59d', { p: [0.001, 0.0015, 0] }) }); lid.position.y = h - 0.004; g.add(lid)
  g.userData.left = (n) => { lid.visible = n > 0 }; return g
}
const GRAIN = { honey: { solid: '#d98a1a' }, jam: { solid: '#8f1f28' }, peanut: { solid: '#b07a3a' }, almonds: { n: 44, geo: () => new THREE.SphereGeometry(0.0085, 12, 8).scale(1.5, 0.62, 0.95), mat: 'wax', cols: ['#a5683a', '#b8794a', '#925730'] }, rice: { n: 700, geo: () => new THREE.SphereGeometry(0.0032, 6, 4).scale(2.1, 0.8, 0.8), mat: 'wax', cols: ['#efe9da', '#e4dcc6'] }, lentils: { n: 560, geo: () => new THREE.SphereGeometry(0.0038, 7, 4).scale(1, 0.42, 1), mat: 'wax', cols: ['#c4622a', '#d47a3a', '#a94f22'] }, pasta: { n: 120, geo: () => tube([[-0.009, 0, 0], [-0.004, 0.003, 0], [0.004, -0.003, 0], [0.009, 0, 0]], 0.0034, { seg: 8, rs: 6 }), mat: 'wax', cols: ['#e6c47a', '#dcb565'] }, dates: { n: 34, geo: () => new THREE.SphereGeometry(0.0105, 14, 9).scale(1.65, 0.85, 0.9), mat: 'liquid', cols: ['#4f2712', '#6b3518', '#3e1d0e'] }, walnuts: { n: 40, geo: () => { const g = new THREE.IcosahedronGeometry(0.0115, 3), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)], k = 0.84 + 0.2 * Math.sin(x * 700 + Math.sin(z * 520) * 2) * Math.cos(y * 610 + z * 300); p.setXYZ(i, x * k * 1.15, y * k * (Math.abs(z) < 0.0014 ? 0.7 : 1), z * k) } g.computeVertexNormals(); return g }, mat: 'cork', cols: ['#b58a58', '#9c7040', '#c49a68'] }, olives: { n: 60, geo: () => new THREE.SphereGeometry(0.0088, 12, 8).scale(1.25, 1, 1), mat: 'liquid', cols: ['#5f6a2a', '#747d36', '#4c5522'] }, spice: { n: 620, geo: () => new THREE.SphereGeometry(0.0034, 6, 4), mat: 'soil', cols: ['#a8481c', '#b8581f', '#96401a'] }, cardamom: { n: 110, geo: () => new THREE.SphereGeometry(0.0038, 9, 6).scale(1.9, 0.9, 0.9), mat: 'wax', cols: ['#a9ba74', '#96a862', '#b6c486'] }, sugar: { n: 760, geo: () => box(0.0042, 0.0042, 0.0042, { r: 0, seg: 1 }), mat: 'wax', cols: ['#ffffff', '#f6f2ea'] } }
function jar(M, k, h = 0.16, R = 0.047) {
  const g = kit(M, (K) => { K.add(lathe([[0, 0], [R - 0.004, 0], [R, 0.005], [R, h * 0.76], [R * 0.8, h * 0.9], [R * 0.8, h]], { seg: 36 }), 'glass', '#fff'); K.add(cyl(R * 0.83, R * 0.78, 0.024, 28), 'cork', '#fff', { p: [0, h + 0.006, 0] }); K.add(new THREE.TorusGeometry(R * 0.81, 0.0014, 6, 30).rotateX(HALF), 'linen', '#8a7550', { p: [0, h * 0.93, 0] }) })
  const q = GRAIN[k]; if (q.solid) { const o = new THREE.Mesh(lathe([[0, 0], [R - 0.007, 0], [R - 0.004, 0.004], [R - 0.004, h * 0.68], [0, h * 0.7]], { seg: 32 }), new THREE.MeshStandardMaterial({ color: q.solid, roughness: k === 'peanut' ? 0.6 : 0.14, envMapIntensity: 1.4 })); o.position.y = 0.007; g.add(o); g.userData.left = (n) => { o.visible = n > 0.01; o.scale.y = Math.max(0.01, n) } } else fill(M, g, { ...q, geo: q.geo(), R: R - 0.011, y0: 0.01, h: h * 0.6, seed: k.length })
  const tag = new THREE.CylinderGeometry(R + 0.0006, R + 0.0006, h * 0.3, 20, 1, true, -0.62, 1.24); tag.translate(0, h * 0.44, 0); g.add(stick(tag, k)); return g
}
/** A bag of something light: air in it, a crimped seam at each end, the label over its belly. */
const bag = (M, k, w, h, d, mat = 'plastic') => { const g = kit(M, (K) => { K.add(pillow(w, h * 0.96, d, { seed: k.length + w * 50, wrinkle: 0.004, n: 24 }), mat, LABEL[k][1], { p: [0, h / 2, 0], r: [HALF, 0, 0] }); for (const s of [-1, 1]) K.add(box(w * 0.98, h * 0.07, 0.0022, { r: 0 }), mat, new THREE.Color(LABEL[k][1]).multiplyScalar(0.86), { p: [0, h * (s > 0 ? 0.965 : 0.035), 0] }) }), f = stick(upright(sheet(10, 8, (u, v) => { const x = (u - 0.5) * 0.84, y = (0.5 - v) * 0.7; return V(x * w, h * (0.51 + y), (d / 2) * Math.pow((1 - Math.pow(Math.abs(x * 2), 2.6)) * (1 - Math.pow(Math.abs(y * 2 + 0.08), 2.6)), 0.42) + 0.0045) })), k, 320, Math.round(320 * (h * 0.7) / (w * 0.84))); f.castShadow = false; g.add(f); return g }
const packet = (M, k, w, h, d) => { const g = kit(M, (K) => K.add(box(w, h, d, { r: Math.min(0.012, d * 0.3), seg: 3 }), 'paper', LABEL[k][1], { p: [0, h / 2, 0] })), f = stick(new THREE.PlaneGeometry(w * 0.9, w * 0.62), k, ART[LABEL[k][2]] ? 320 : 256, ART[LABEL[k][2]] ? 220 : 128); f.position.set(0, h * 0.6, d / 2 + 0.0006); f.castShadow = false; g.add(f); return g }
// a slice through a tin loaf, lying flat: straight sides, and the top that rose
const SHAPE = (k) => { const s = new THREE.Shape(), a = 0.043 * k, b = 0.045 * k; s.moveTo(-a, -b); s.lineTo(a, -b); s.bezierCurveTo(a * 1.02, -b * 0.3, a * 0.98, b * 0.2, a * 1.08, b * 0.42); s.bezierCurveTo(a * 1.22, b * 1.0, a * 0.5, b * 1.18, 0, b * 1.16); s.bezierCurveTo(-a * 0.5, b * 1.18, -a * 1.22, b * 1.0, -a * 1.08, b * 0.42); s.bezierCurveTo(-a * 0.98, b * 0.2, -a * 1.02, -b * 0.3, -a, -b); return s }
const breadGeo = (k, t, bevel = 0.0018, steps = 1) => new THREE.ExtrudeGeometry(SHAPE(k), { steps, depth: t - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 14 }).translate(0, 0, bevel).rotateX(-HALF)
/** A crust that rose unevenly and split along the top. Works on a loaf standing on its foot, its length along z. */
const crust = (g) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = Math.max(0, (y - 0.045) / 0.05); p.setXYZ(i, x * (1 + fbm(z * 22, y * 30, 2, 2) * 0.07), y + k * (fbm(x * 30, z * 24, 6, 3) * 0.012 - 0.009 * Math.exp(-(((x - fbm(z * 20, 1, 1, 2) * 0.012) / 0.0055) ** 2))), z) } return g }
const crumb = () => (labels.crumb ??= canvasTex(256, 256, (q) => { const r = rng(9); q.fillStyle = '#f3e4c2'; q.fillRect(0, 0, 256, 256); for (let i = 0; i < 90; i++) { const a = r(0.5, 3.6) * 1.6; q.fillStyle = r() < 0.6 ? `rgba(176,132,76,${r(0.08, 0.32)})` : `rgba(255,250,232,${r(0.2, 0.6)})`; q.beginPath(); q.ellipse(r(256), r(256), a, a * r(0.5, 1), r(3), 0, 7); q.fill() } }))
/** One slice. toast(k): 0 bread, 1 toast. */
export function slice() {
  const g = new THREE.Group(), cr = new THREE.MeshStandardMaterial({ color: '#bf8246', roughness: 0.85 }), t = crumb().clone(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(9, 9); t.needsUpdate = true
  const cm = new THREE.MeshStandardMaterial({ map: t, roughness: 0.95 }), a = new THREE.Mesh(breadGeo(1, 0.0125), cr), b = new THREE.Mesh(breadGeo(0.93, 0.0134, 0.0006).translate(0, -0.0004, 0), cm); a.castShadow = a.receiveShadow = b.receiveShadow = true; g.add(a, b)
  g.userData.toast = (k) => { cm.color.set('#ffffff').lerp(new THREE.Color('#c98a45'), k); cr.color.set('#bf8246').lerp(new THREE.Color('#8a5226'), k) }; return g
}
/** A carrot cake: two sponges, cream over all of it, and a small carrot on every slice. */
export function carrotCake(M) {
  return kit(M, (K) => {
    const R = 0.094, r = rng(5), cream = '#f8dfb6'
    K.add(lathe([[0, 0], [R - 0.004, 0], [R, 0.005], [R, 0.058], [R - 0.003, 0.066], [R - 0.011, 0.07], [0, 0.0695]], { seg: 60, smooth: 26 }), 'wax', cream)
    K.add(new THREE.TorusGeometry(R - 0.005, 0.0052, 10, 60).rotateX(HALF), 'wax', '#fffaf0', { p: [0, 0.0675, 0] })
    for (let i = 0; i < 34; i++) { const a = (i / 34) * PI * 2 + r(-0.06, 0.06); K.add(new THREE.SphereGeometry(r(0.0042, 0.0066), 10, 7), 'wax', ['#b9773f', '#a5642f', '#cf9258'][i % 3], { p: [Math.cos(a) * (R + 0.001), r(0.004, 0.013), Math.sin(a) * (R + 0.001)] }) } // chopped walnuts round the foot
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * PI * 2, x = Math.cos(a) * 0.071, z = Math.sin(a) * 0.071
      K.add(lathe([[0, 0], [0.0155, 0], [0.0165, 0.004], [0.0125, 0.0078], [0.0118, 0.0095], [0.0082, 0.0128], [0.0032, 0.0165], [0, 0.0172]], { seg: 20, smooth: 18 }), 'wax', '#fff8e8', { p: [x, 0.069, z] })
      K.add(lathe([[0, 0], [0.0025, 0.003], [0.0046, 0.013], [0.0036, 0.0165], [0, 0.0172]], { seg: 12, smooth: 14 }), 'wax', '#ef8a34', { p: [x + 0.004, 0.0885, z], r: [0, 0, 1.48] })
      for (const q of [-0.5, 0, 0.5]) K.add(new THREE.SphereGeometry(0.0021, 8, 6).scale(0.7, 2.6, 0.7), 'wax', '#7fae4d', { p: [x - 0.017, 0.0905, z + q * 0.006], r: [q, 0, 1.2] })
    }
  })
}
/** A chocolate cake: three dark sponges with cream between them, a glaze that has run down the sides, a swirl and a strawberry for every slice, and curls of chocolate in the middle. */
export function chocolateCake(M) {
  const g = kit(M, (K) => {
    const R = 0.092, r = rng(8), H = 0.07, run = (a) => 0.017 + 0.015 * Math.abs(fbm(Math.cos(a) * 2.6 + 3, Math.sin(a) * 2.6, 4, 2) * 2) + 0.011 * Math.max(0, Math.sin(a * 13 + Math.sin(a * 5) * 2)) ** 3
    // the sponge, open at the sides: a rough crumb, set back a little where the cream shows
    for (let i = 0; i < 3; i++) {
      const y = 0.003 + i * 0.0225, S = sheet(120, 10, (u, v) => { const a = u * PI * 2, b = 1 - Math.abs(v * 2 - 1) ** 6 * 0.018, q = R * b + fbm(u * 90, v * 7 + i * 9, 2, 3) * 0.0022; return V(Math.cos(a) * q, y + v * 0.0185, Math.sin(a) * q) }, { lu: 0.58, lv: 0.0185 })
      K.add(S, 'wax', ['#4a2a1a', '#53301e', '#4a2a1a'][i])
      if (i < 2) K.add(lathe([[R * 0.6, y + 0.0165], [R - 0.0012, y + 0.0165], [R + 0.0006, y + 0.0205], [R - 0.0012, y + 0.0245], [R * 0.6, y + 0.0245]], { seg: 90, smooth: 20 }), 'wax', '#f3dfc4')
    }
    // the glaze: flat on top, round over the edge, and hanging in drips of every length
    const T = sheet(220, 26, (u, v) => {
      const a = u * PI * 2, d = run(a), top = Math.min(1, v / 0.55), over = Math.max(0, (v - 0.55) / 0.45), c = Math.min(1, over / 0.3) * HALF, bead = over > 0.8 ? Math.sin((over - 0.8) / 0.2 * PI) * 0.0016 : 0
      const q = over ? R - 0.004 + Math.sin(c) * 0.0062 + bead - (over > 0.94 ? (over - 0.94) / 0.06 * 0.0032 : 0) : top * (R - 0.004), y = over ? H + 0.0015 - (1 - Math.cos(c)) * 0.005 - Math.max(0, (over - 0.3) / 0.7) * d : H + 0.0015 + fbm(Math.cos(a) * top * 3, Math.sin(a) * top * 3, 1, 2) * 0.0009
      return V(Math.cos(a) * q, y, -Math.sin(a) * q)
    }, { lu: 0.58, lv: 0.12 })
    K.add(T, 'liquid', '#3a1c10')
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * PI * 2, x = Math.cos(a) * 0.068, z = Math.sin(a) * 0.068
      // a rosette, piped round and round
      K.add(tube(Array.from({ length: 40 }, (_, k) => { const t = k / 39, b = t * PI * 5.2 + a, q = 0.0112 * (1 - t) ** 0.75; return V(x + Math.cos(b) * q, H + 0.0055 + t * 0.0125, z + Math.sin(b) * q) }), 0.0047, { seg: 110, rs: 9, taper: (t) => (t > 0.86 ? 1 - ((t - 0.86) / 0.14) * 0.85 : 0.94 + 0.06 * Math.sin(t * 160)) }), 'wax', '#6b412c')
      if (i % 2 === 0) { K.add(lathe([[0, 0], [0.0034, 0.001], [0.0078, 0.0085], [0.0088, 0.0135], [0.0072, 0.0178], [0.003, 0.0192], [0, 0.0188]].map(([p, q]) => [p, 0.0192 - q]).reverse(), { seg: 22, smooth: 30 }), 'liquid', '#c7302b', { p: [x, H + 0.0125, z], r: [0.22 * Math.sin(a), 0, -0.22 * Math.cos(a)] }) }
    }
    // curls shaved from a block
    for (let i = 0; i < 26; i++) { const a = r(6.283), q = 0.034 * Math.sqrt(r()), n = r(1.1, 2.1), w = r(0.004, 0.008), t = r(6.28), e = r(-0.5, 0.5); K.add(sheet(14, 2, (u, v) => { const b = u * n * PI, k = 0.0026 + u * 0.0016; return V((v - 0.5) * w, Math.sin(b) * k, Math.cos(b) * k) }), 'wax', ['#2c140b', '#4d2a18', '#7a4a2c'][i % 3], { p: [Math.cos(a) * q, H + 0.004 + r(0.006), Math.sin(a) * q], r: [e, t, r(-0.4, 0.4)] }) }
  })
  return g
}
/** A croissant: one curved horn, fat in the middle, wound in laps that step up toward it. Each lap is brown and shiny at its edge and pale where the layers show. */
export function croissant(M) {
  return kit(M, (K) => {
    const nu = 150, nv = 34, laps = 4.35, R = 0.062, cols = ['#fbe0a4', '#f0b258', '#d98a35', '#b9641f'].map((c) => new THREE.Color(c)), c = new THREE.Color()
    const at = (u, v) => {
      const t = u * 2 - 1, side = Math.sign(t) || 1, q = Math.abs(t), a = v * PI * 2, w = (1 - q) * laps + Math.sin(a + side * 0.6) * 0.07, f = w - Math.floor(w), fat = 0.0062 + 0.0225 * Math.pow(Math.cos(q * HALF), 0.72)
      const step = Math.min(1, f / 0.16), r = fat * (0.86 + 0.17 * step - 0.09 * f) * (1 + 0.012 * Math.sin(a * 9 + w * 5)) * (q > 0.985 ? Math.sqrt(Math.max(0, (1 - q) / 0.015)) : 1), b = t * 1.22
      return { p: [Math.sin(b) * (R + Math.cos(a) * r), Math.max(0.0006, fat * 0.8 + Math.sin(a) * r * 0.9), R - Math.cos(b) * (R + Math.cos(a) * r) - 0.018], f, step, top: Math.sin(a) }
    }
    const g = sheet(nu, nv, (u, v) => V(...at(u, v).p), { lu: 0.16, lv: 0.1 }), n = g.attributes.position.count, col = new Float32Array(n * 3), side = nu + 1
    for (let i = 0; i < n; i++) {
      const o = at((i % side) / nu, Math.floor(i / side) / nv), stripe = 0.5 + 0.5 * Math.sin(o.f * 25), k = Math.min(2.99, Math.max(0, (o.step < 1 ? 0.1 + o.step * 1.2 : 2.35 - o.f * 1.75) + o.top * 0.62 + stripe * 0.16)), j = Math.floor(k)
      c.copy(cols[j]).lerp(cols[j + 1], k - j).toArray(col, i * 3)
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.userData.shaded = true; K.add(g, 'wax', '#fff')
  })
}
function skillet(M, R, h, c) {
  const g = new THREE.Group(); g.add(kit(M, (K) => {
    K.add(lathe([[0, 0], [R * 0.86, 0], [R * 0.92, 0.004], [R, h - 0.002], [R + 0.003, h], [R * 0.975, h - 0.001], [R * 0.89, 0.0075], [0, 0.0065]], { seg: 48 }), 'enamel', c); K.add(lathe([[0, 0.0068], [R * 0.86, 0.0068], [R * 0.86, 0.007], [0, 0.007]], { seg: 40 }), 'iron', '#3a3835')
    K.add(tube([[0, h * 0.75, R], [0, h * 0.95, R + 0.05], [0, h + 0.006, R + 0.14]], 0.0085, { seg: 20, rs: 10, taper: (t) => 0.75 + t * 0.35 }), 'wood', '#4a3120', { s: [1.25, 1, 1] }); K.add(cyl(0.0024, 0.0024, 0.024, 10), 'iron', '#a8a49c', { p: [0, h * 0.8, R + 0.012], r: [0, 0, HALF] })
  })); soil(g, R * 0.8, 0.0082); return g
}

/** The tin bucket, for the garden. */
export const pail = (M) => { const g = kit(M, (K) => { K.add(lathe([[0, 0], [0.09, 0], [0.115, 0.2], [0.118, 0.205], [0.112, 0.2], [0.087, 0.006], [0, 0.006]], { seg: 40 }), 'enamel', '#7f9aa0'); K.add(tube([[-0.115, 0.2, 0], [0, 0.11, 0.12], [0.115, 0.2, 0]], 0.003, { seg: 22, rs: 6 }), 'iron', '#8d8a84') }); holds(g, [0.01, 0.175, 0.087, 0.108]); return g }
const breathe = () => new Promise((ok) => setTimeout(ok))
export async function stores(M) {
  const out = [], put = (id, name, p, g, { ry = 0, q, ...rest } = {}) => { g.position.set(...p); if (q) g.quaternion.copy(q); else g.rotation.y = ry; g.userData.loose = { id, name, level: true, ...rest }; out.push(g) }
  const west = ([x, y, z]) => [z, y, -x], F = inCold('fridge'), Z = inCold('freezer')
  /** In a rack on the fridge door: it goes round with the door. */
  const door = (i, z) => [0.531, RACKS[i] + 0.0045, z], swung = { drawer: 'fridge' }
  // the food cupboard, beside the sink: tins, two deep
  ;['tomatoes', 'chickpeas', 'beans', 'corn', 'tomatoes', 'chickpeas'].forEach((k, i) => put(`tin-${i + 1}`, `tin of ${k === 'corn' ? 'sweetcorn' : k}`, [1.62 + (i % 4) * 0.11, 0.4585, i > 3 ? 0.21 : 0.36], tin(M, k), { cook: k, keep: 1, was: 'empty tin', way: 'Empty', metal: true, ry: 0.2 - i * 0.05 }))
  // the spice cabinet by the hob: what goes in by the spoon at the height of your eyes, what goes in by the cup under it
  const jars = (y, list) => list.forEach(([k, x, h, R, o]) => put(k, `jar of ${k === 'spice' ? 'garam masala' : k}`, west([x, y, 0.13]), jar(M, k, h, R), { ry: HALF, was: 'empty jar', up: 'clink', way: 'Shake', ...o }))
  jars(1.5185, [['rice', -0.8, 0.15, 0.047, { cook: 'rice', keep: 6 }], ['lentils', -0.64, 0.15, 0.047, { cook: 'lentils', keep: 6 }], ['pasta', -0.48, 0.15, 0.047, { cook: 'pasta', keep: 6 }]])
  jars(1.7375, [['spice', -0.82, 0.11, 0.04, { cook: 'spice', keep: 12 }], ['cardamom', -0.68, 0.11, 0.04, { cook: 'cardamom', keep: 12 }], ['sugar', -0.54, 0.11, 0.04, { cook: 'sugar', keep: 12 }]])
  // on its top shelf, what goes on bread
  jars(1.9585, [['honey', -0.8, 0.105, 0.04, { keep: 10 }], ['jam', -0.66, 0.1, 0.04, { keep: 10 }], ['peanut', -0.52, 0.11, 0.042, { keep: 10 }]])
  // under the tins: flour, and oil
  put('atta', 'bag of wholewheat flour', [1.62, 0.1095, 0.3], packet(M, 'atta', 0.2, 0.29, 0.12), { up: 'paper', ry: 0.05 }); put('besan', 'bag of gram flour', [1.83, 0.1095, 0.32], packet(M, 'besan', 0.14, 0.2, 0.08), { up: 'paper', ry: -0.08 })
  put('oil', 'bottle of sunflower oil', [1.98, 0.1095, 0.3], (() => { const g = kit(M, (K) => { K.add(lathe([[0, 0], [0.04, 0], [0.044, 0.006], [0.044, 0.17], [0.018, 0.225], [0.017, 0.25]], { seg: 32 }), 'glass', '#fff').add(cyl(0.0195, 0.0195, 0.02, 24), 'enamel', '#c98a2a', { p: [0, 0.256, 0] }) }), o = new THREE.Mesh(lathe([[0, 0.003], [0.041, 0.003], [0.0415, 0.16], [0.016, 0.21], [0, 0.21]], { seg: 32 }), new THREE.MeshStandardMaterial({ color: '#e8b23a', roughness: 0.1, envMapIntensity: 1.4 })), t = new THREE.CylinderGeometry(0.0447, 0.0447, 0.07, 22, 1, true, -0.9, 1.8); t.translate(0, 0.095, 0); g.add(o, stick(t, 'oil')); return g })())
  await breathe()
  // the tray cupboard, past the cooker: a baking tray and two boards, on edge
  const LEAN = E(0, HALF, 0).multiply(E(0, 0, HALF - 0.05))
  put('tray', 'baking tray', west([-1.74, 0.27, 0.3]), kit(M, (K) => { K.add(box(0.3, 0.004, 0.4, { r: 0.002 }), 'iron', '#8d8a84', { p: [0, 0.002, 0] }); for (const s of [-1, 1]) { K.add(box(0.008, 0.016, 0.4, { r: 0.003 }), 'iron', '#9a978f', { p: [s * 0.147, 0.008, 0] }); K.add(box(0.3, 0.016, 0.008, { r: 0.003 }), 'iron', '#9a978f', { p: [0, 0.008, s * 0.197] }) } }), { q: LEAN, wash: true, metal: true })
  const board = (w, d, c) => kit(M, (K) => { K.add(box(w, 0.016, d, { r: 0.006, seg: 3, grain: 'z' }), 'wood', c, { p: [0, 0.008, 0] }); K.add(new THREE.TorusGeometry(0.011, 0.002, 6, 20).rotateX(HALF), 'iron', '#5b4a3a', { p: [0, 0.016, d / 2 - 0.026] }) })
  ;[[-1.83, 0.28, 0.38, '#a5774b'], [-1.92, 0.25, 0.36, '#977556']].forEach(([x, w, d, c], i) => put(`board-${i + 2}`, 'chopping board', west([x, 0.26 - i * 0.012, 0.3]), board(w, d, c), { q: LEAN, wash: true }))
  await breathe()
  // the pan cupboard; and under the cutlery, what goes on the table: big bowls and dinner plates
  put('pan-2', 'frying pan', [0.84, 0.1135, 0.24], skillet(M, 0.12, 0.042, '#2f3a35'), { dish: 'pan', stove: true, wash: true, metal: true, hold: 0.5, inner: 0.085, floor: 0.0082 }); put('pan-3', 'small pan', [1.2, 0.1135, 0.24], skillet(M, 0.088, 0.04, '#8d5f4e'), { dish: 'pan', stove: true, wash: true, metal: true, hold: 0.5, inner: 0.062, floor: 0.0082 })
  const china = (id, kind, p, col, o = {}) => put(id, kind, p, dish(M, kind, col, o.r, o.h), { dish: kind, ...o })
  china('bowl-4', 'bowl', [3.77, 0.106, 0.28], '#c8bca6', { r: 0.125, h: 0.08 }); china('bowl-5', 'bowl', [3.77, 0.124, 0.28], '#8f9a88', { r: 0.105, h: 0.07, on: ['bowl-4'] })
  for (let i = 0; i < 3; i++) china(`plate-${i + 6}`, 'plate', [3.4, 0.106 + i * 0.0125, 0.28], '#d8ccb6', { r: 0.12, on: i ? [`plate-${i + 5}`] : [] })
  // on the shelf over them: a glazed dish for the oven, and a colander
  put('ovendish', 'oven dish', [0.87, 0.4585, 0.27], kit(M, (K) => { K.add(box(0.3, 0.008, 0.2, { r: 0.004 }), 'ceramic', '#b5654a', { p: [0, 0.004, 0] }); for (const s of [-1, 1]) K.add(box(0.3, 0.06, 0.01, { r: 0.004 }), 'ceramic', '#b5654a', { p: [0, 0.032, s * 0.096] }).add(box(0.01, 0.06, 0.2, { r: 0.004 }), 'ceramic', '#b5654a', { p: [s * 0.146, 0.032, 0] }).add(box(0.03, 0.01, 0.09, { r: 0.004 }), 'ceramic', '#b5654a', { p: [s * 0.162, 0.056, 0] }) }), { wash: true, up: 'china', ry: HALF })
  put('colander', 'colander', [1.2, 0.4585, 0.27], kit(M, (K) => { K.add(lathe([[0, 0.012], [0.05, 0.012], [0.09, 0.04], [0.11, 0.09], [0.118, 0.092], [0.118, 0.089], [0.112, 0.086], [0.092, 0.036], [0.052, 0.008], [0, 0.008]].reverse(), { seg: 48 }), 'steel', '#c6cacb').add(lathe([[0.045, 0], [0.05, 0], [0.054, 0.013], [0.049, 0.013]], { seg: 32 }), 'steel', '#c6cacb'); for (let j = 0; j < 3; j++) for (let i = 0, n = 14 + j * 5; i < n; i++) { const a = (i / n) * PI * 2 + j * 0.1, r = [0.07, 0.092, 0.105][j], y = [0.026, 0.044, 0.068][j]; K.add(new THREE.SphereGeometry(0.0034, 7, 5), 'iron', '#3a3d3e', { p: [Math.cos(a) * r, y, Math.sin(a) * r] }) } for (const s of [-1, 1]) K.add(new THREE.TorusGeometry(0.026, 0.004, 8, 18, PI), 'steel', '#c6cacb', { p: [s * 0.114, 0.088, 0], r: [HALF, 0, -s * HALF] }) }), { wash: true, metal: true })
  // the dish cupboard on the wall: bowls and mugs, then glasses and small plates
  china('bowl-6', 'bowl', [3.84, 1.539, 0.15], '#c8bca6', { r: 0.068, h: 0.045 }); china('bowl-7', 'bowl', [3.84, 1.555, 0.15], '#8f9a88', { r: 0.068, h: 0.045, on: ['bowl-6'] })
  for (let i = 0; i < 4; i++) china(`glass-${i + 4}`, 'glass', [3.44 + (i % 2) * 0.09, 1.778, 0.1 + Math.floor(i / 2) * 0.09], '#fff')
  for (let i = 0; i < 2; i++) china(`plate-${i + 9}`, 'plate', [3.84, 1.779 + i * 0.0125, 0.16], '#d8ccb6', { r: 0.09, on: i ? ['plate-9'] : [] })
  china('bowl-10', 'bowl', [3.52, 2.0185, 0.16], '#c98a6a', { r: 0.1, h: 0.065 }); china('bowl-11', 'bowl', [3.52, 2.034, 0.16], '#e3cf9c', { r: 0.085, h: 0.058, on: ['bowl-10'] }); for (const [i, c] of ['#c9a06a', '#93a08a'].entries()) china(`mug-${i + 5}`, 'mug', [3.74 + i * 0.14, 2.0185, 0.15], c)
  // the dresser: nuts and dates on its shelf, breakfast behind the doors
  const on = (x, y, z) => [0.95 - x, y, D - z]
  put('walnuts', 'jar of walnuts', on(-0.24, 1.262, 0.14), jar(M, 'walnuts', 0.14), { cold: 'walnuts', keep: 6, was: 'empty jar', up: 'clink', ry: PI }); put('dates', 'jar of dates', on(-0.08, 1.262, 0.14), jar(M, 'dates', 0.14), { cold: 'dates', keep: 6, was: 'empty jar', up: 'clink', ry: PI })
  put('oats', 'packet of oats', on(0.12, 0.4685, 0.2), packet(M, 'oats', 0.14, 0.18, 0.065), { cook: 'oats', keep: 6, was: 'empty packet', way: 'Shake', up: 'paper', ry: PI })
  put('almonds', 'jar of almonds', on(0.08, 1.262, 0.14), jar(M, 'almonds', 0.14), { keep: 6, was: 'empty jar', up: 'clink', ry: PI })
  // and under it all, below the hot pot, what you go looking for between meals
  put('rusks', 'box of rusks', on(0.31, 0.4685, 0.2), packet(M, 'rusks', 0.15, 0.2, 0.07), { ry: PI, up: 'paper', keep: 6, was: 'empty box' })
  ;['A', 'A', 'B', 'B'].forEach((q, i) => put(`noodles-${i + 1}`, 'packet of noodles', on(0.08 + Math.floor(i / 2) * 0.12, 0.0795 + (i % 2) * 0.036, 0.23), (() => { const g = new THREE.Group(), b = bag(M, `noodles${q}`, 0.115, 0.14, 0.036); b.rotation.x = -HALF; b.position.set(0, 0.018, 0.07); g.add(b); return g })(), { ry: PI, up: 'paper', cook: 'noodles', keep: 1, was: 'empty packet', way: 'Empty', on: i % 2 ? [`noodles-${i}`] : [] }))
  ;['A', 'B', 'C'].forEach((q, i) => put(`crisps-${i + 1}`, 'bag of crisps', on(-0.34 + i * 0.13 + 0.02, 0.0795, i === 1 ? 0.14 : 0.25), bag(M, `crisps${q}`, 0.15, 0.21, 0.06), { ry: PI + 0.12 - i * 0.1, up: 'paper', cold: 'crisps', keep: 8, was: 'empty bag' }))
  ;['A', 'B', 'A'].forEach((q, i) => put(`biscuits-${i + 1}`, 'packet of biscuits', on(0.33, 0.0795 + i * 0.056, 0.22), (() => { const g = kit(M, (K) => K.add(box(0.15, 0.054, 0.062, { r: 0.012, seg: 3 }), 'plastic', LABEL[`biscuits${q}`][1], { p: [0, 0.027, 0] })), f = stick(new THREE.PlaneGeometry(0.134, 0.048), `biscuits${q}`, 420, 150); f.position.set(0, 0.028, 0.0316); f.castShadow = false; g.add(f); return g })(), { ry: PI, up: 'paper', cold: 'biscuits', keep: 6, was: 'empty packet', on: i ? [`biscuits-${i}`] : [] }))
  await breathe()
  // in the corner: mixing bowls. Then the bread, which keeps in the fridge
  china('bowl-8', 'bowl', west([-0.83, 0.111, 0.3]), '#d8ccb6', { r: 0.145, h: 0.1 }); china('bowl-9', 'bowl', west([-0.83, 0.13, 0.3]), '#8f9a88', { r: 0.12, h: 0.085, on: ['bowl-8'] })
  put('cornflakes', 'box of cornflakes', on(-0.2, 0.4685, 0.2), packet(M, 'cornflakes', 0.17, 0.25, 0.06), { ry: PI, up: 'paper', cold: 'cornflakes', keep: 5, was: 'empty box' })
  put('loaf', 'loaf of bread', F(-0.2, 6, 0.17), (() => { const g = new THREE.Group(), cr = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }), end = new THREE.MeshStandardMaterial({ map: crumb(), roughness: 0.95 }), a = new THREE.Mesh(baked(crust(breadGeo(1, 0.13, 0.006, 26).rotateX(HALF).translate(0, 0.045, -0.065)), ['#efcf98', '#c98544', '#7d4319'], { up: 0.8, size: 0.03, base: 0.12 }), cr), b = new THREE.Mesh(breadGeo(0.94, 0.002, 0.0004).rotateX(HALF).translate(0, 0.045, 0.0645), end); a.castShadow = a.receiveShadow = b.receiveShadow = true; g.add(a, b); return g })(), { ry: HALF, up: 'paper' })
  for (let i = 0; i < 4; i++) put(`slice-${i + 1}`, 'slice of bread', F(-0.2 + (i % 2) * 0.004, COLD.fridge.y[6] + 0.0005 + i * 0.0135, 0.36), slice(), { slice: true, inner: 0.03, floor: 0.0142, up: 'paper', on: i ? [`slice-${i}`] : [] })
  await breathe()
  put('olives', 'jar of olives', door(3, 2.27), jar(M, 'olives', 0.14, 0.044), { cold: 'olives', keep: 6, was: 'empty jar', up: 'clink', ry: -HALF, ...swung })
  put('tea-tin', 'tin of tea', west([-0.4, 1.7375, 0.13]), kit(M, (K) => { K.add(cyl(0.042, 0.042, 0.1, 36), 'enamel', '#444c55', { p: [0, 0.05, 0] }); K.add(cyl(0.0435, 0.0435, 0.022, 36), 'enamel', '#5a636d', { p: [0, 0.107, 0] }) }), { metal: true, cook: 'tea', way: 'Shake', keep: 12, was: 'empty tin' })
  put('basil', 'pot of basil', [WINDOWS.kitchen.x0 + 0.16, WINDOWS.kitchen.y0 + 0.001, 0], basil(M)); put('posy', 'vase of flowers', [DINE.x - 0.05, DINE.y + 0.001, DINE.z - 0.01], posy(M))
  put('dishsoap', 'washing-up liquid', [SINK.x + 0.4, 0.901, 0.09], kit(M, (K) => bottle(K, [0, 0, 0], 0.13, 0.034, '#e9c46a', '#f3ead8', { label: '#fbf6ea', square: true })))
  // under the sink, on the side the bin leaves free
  ;[[0.2, 0.34, 0.24, 0.035, '#d3c8b2', '#7c8a78', 'floor soap'], [0.32, 0.32, 0.21, 0.033, '#8fa6ad', '#e4dccb', 'glass cleaner'], [0.27, 0.18, 0.26, 0.03, '#b58a58', '#3b3430', 'wood oil']].forEach(([x, z, h, r, a, b, n], i) => put(`bottle-${i + 1}`, n, [SINK.x + x, 0.111, z], kit(M, (K) => bottle(K, [0, 0, 0], h, r, a, b, { square: !i }))))
  await breathe()
  // knives, forks and spoons, each kind in its own part of the drawer
  const FLAT = E(0, PI, 0).multiply(E(-HALF, 0, 0))
  ;[['fork', 3.32, 3], ['spoon', 3.5, 3], ['knife', 3.68, 2]].forEach(([k, x, n]) => { for (let i = 0; i < n; i++) put(`${k}-${i + 1}`, k, [x + (i - (n - 1) / 2) * 0.042, 0.7265, 0.3], cutlery(M, k), { q: FLAT, level: false, drawer: 'cutlery', eats: k, metal: true, wash: true }) })
  // the fridge
  const cold = out.length
  for (const [i, z] of [[1, 2.24], [2, 2.36]]) {
    const g = kit(M, (K) => { K.add(lathe([[0, 0], [0.036, 0], [0.039, 0.004], [0.039, 0.115], [0.02, 0.16], [0.0205, 0.196]], { seg: 32 }), 'glass', '#fff'); K.add(cyl(0.0225, 0.0225, 0.012, 24), 'enamel', '#7c8a78', { p: [0, 0.2, 0] }) }), body = new THREE.Mesh(lathe([[0, 0], [0.035, 0], [0.0372, 0.004], [0.0372, 0.112], [0.0185, 0.158], [0.0185, 0.17], [0, 0.17]], { seg: 32 }), new THREE.MeshStandardMaterial({ color: '#f3eee2', roughness: 0.35 })); body.position.y = 0.002; g.add(body)
    g.userData.left = (k) => { body.visible = k > 0.01; body.scale.y = Math.max(0.01, k) }; put(`milk-${i}`, 'bottle of milk', door(1, z), g, { keep: 6, was: 'empty bottle', milk: true, cook: 'milk', way: 'Pour', up: 'clink', ...swung })
  }
  { const g = kit(M, (K) => K.add(bowlGeo(0.075, 0.05), 'ceramic', '#8f9a88')); fill(M, g, { n: 46, R: 0.05, y0: 0.026, h: 0.026, geo: new THREE.SphereGeometry(0.0092, 14, 10), mat: 'wax', cols: ['#39406a', '#9c2338', '#2c3158', '#b02c44', '#39406a'] }); put('berries', 'bowl of berries', F(-0.16, 4, 0.27), g, { cold: 'berries', keep: 6, was: 'empty bowl', wash: true }) }
  for (const i of [1, 2]) { const g = kit(M, (K) => K.add(lathe([[0, 0], [0.034, 0], [0.038, 0.07], [0.0365, 0.07], [0.0325, 0.004], [0, 0.004]], { seg: 32 }), 'ceramic', '#d3c8b2')), y = new THREE.Mesh(new THREE.CircleGeometry(0.034, 28).rotateX(-HALF), new THREE.MeshStandardMaterial({ color: '#f4efe4', roughness: 0.4 })), lid = kit(M, (K) => K.add(cyl(0.039, 0.039, 0.0014, 32), 'paper', '#7c8a78', { p: [0, 0.071, 0] })); g.add(y, lid); g.userData.left = (k) => { lid.visible = k > 0.99; y.visible = k > 0.01; y.position.y = 0.01 + 0.048 * k; y.scale.setScalar(0.93 + 0.05 * k) }; g.userData.left(1); put(`yogurt-${i}`, 'pot of yogurt', door(4, 2.16 + i * 0.1), g, { keep: 3, was: 'empty pot', ...swung }) }
  // the vegetable drawers: tomatoes and a pepper in the upper one, lettuce and carrots in the lower
  const veg = (x) => COLD.fridge.z - CRISP + x
  put('lettuce-1', 'lettuce', F(veg(-0.12), 0, 0.2), single(M, 'lettuce'), { up: 'pluck', level: false, drawer: 'crisper-2' })
  for (let i = 0; i < 4; i++) put(`tomatoes-${i + 1}`, 'tomato', F(veg(-0.15 + (i % 2) * 0.09), 1, 0.17 + Math.floor(i / 2) * 0.1), single(M, 'tomatoes'), { level: false, ry: i * 2, drawer: 'crisper-1' })
  for (let i = 0; i < 3; i++) put(`carrots-${i + 1}`, 'carrot', F(veg(0.04 + i * 0.06), 0, 0.2), single(M, 'carrots', 0.9), { level: false, q: E(0, 0, HALF), drawer: 'crisper-2' }); put('peppers-1', 'pepper', F(veg(0.14), 1, 0.24), single(M, 'peppers'), { level: false, drawer: 'crisper-1' })
  // meat on its own shelf, over the vegetables and under everything that is eaten as it is
  const pack = (k, n, lump) => { const r = rng(n + 4), g = kit(M, (K) => { K.add(box(0.15, 0.022, 0.11, { r: 0.006, seg: 3 }), 'enamel', '#2f3331', { p: [0, 0.011, 0] }); lump(K, r); }); const f = stick(new THREE.PlaneGeometry(0.066, 0.033).rotateX(-HALF), k); f.position.set(0.034, 0.0505, 0.03); f.castShadow = false; const film = new THREE.Mesh(box(0.152, 0.029, 0.112, { r: 0.008, seg: 3 }), new THREE.MeshStandardMaterial({ color: '#fff', transparent: true, opacity: 0.16, roughness: 0.08, depthWrite: false })); film.position.y = 0.035; g.add(f, film); return g }
  for (const i of [0, 1]) put(`mince-${i + 1}`, 'pack of minced beef', F(-0.13, 2, 0.17 + i * 0.13), pack('mince', i, (K, r) => { for (let n = 0; n < 120; n++) K.add(tube([[0, 0, 0], [r(0.008, 0.016), r(-0.002, 0.003), r(-0.005, 0.005)]], 0.0028, { seg: 4, rs: 6 }), 'liquid', ['#b8433c', '#c65a4e', '#a93832', '#d98a7c'][n % 4], { p: [r(-0.06, 0.05), r(0.024, 0.044), r(-0.045, 0.042)], r: [0, r(6.3), 0] }) }), { cook: 'mince', way: 'Empty', keep: 1, was: 'empty tray', ry: HALF })
  for (const i of [0, 1]) put(`chicken-${i + 1}`, 'pack of boneless chicken', F(0.12, 2, 0.17 + i * 0.13), pack('chicken', i + 3, (K, r) => { for (let n = 0; n < 11; n++) { const g = new THREE.IcosahedronGeometry(1, 3), p = g.attributes.position; for (let q = 0; q < p.count; q++) { const k = 1 + noise(p.getX(q) * 1.6 + n, p.getY(q) * 1.6, p.getZ(q) * 1.6) * 0.3; p.setXYZ(q, p.getX(q) * k, p.getY(q) * k, p.getZ(q) * k) } g.computeVertexNormals(); K.add(g.scale(0.02, 0.011, 0.016), 'liquid', ['#f0bfae', '#eab09c', '#f4cbbb'][n % 3], { p: [-0.05 + (n % 4) * 0.033, 0.033, -0.032 + Math.floor(n / 4) * 0.032], r: [0, r(6.3), 0] }) } }), { cook: 'chicken', way: 'Empty', keep: 1, was: 'empty tray', ry: HALF })
  // each piece stands on the glass, whatever its shape
  for (const g of out.slice(cold)) { const low = solidBox(new THREE.Box3(), g).min.y, d = g.userData.loose.drawer; if (d === 'fridge') continue; const top = d ? COLD.fridge.y[d === 'crisper-1' ? 1 : 0] + 0.0065 : COLD.fridge.y.reduce((a, b) => (Math.abs(b - low) < Math.abs(a - low) ? b : a)); g.position.y += top - low }
  meals(M, put, china, F, Z); await breathe()
  // the freezer
  put('peas', 'bag of peas', Z(-0.094, 0, 0.3), packet(M, 'peas', 0.18, 0.2, 0.05), { ry: HALF, cook: 'peas', keep: 5, was: 'empty bag', way: 'Shake', up: 'paper' }); put('peas-2', 'bag of sweetcorn', Z(0.094, 0, 0.3), packet(M, 'corn', 0.18, 0.2, 0.05), { ry: HALF, cook: 'corn', keep: 5, was: 'empty bag', way: 'Shake', up: 'paper' })
  // two trays of ice, and a tub of it, loose
  const cube = (s = 1) => box(0.036 * s, 0.026 * s, 0.034 * s, { r: 0.006 * s, seg: 1 }), water = () => new THREE.MeshStandardMaterial({ color: '#e3f2f7', transparent: true, opacity: 0.72, roughness: 0.06, metalness: 0.05 })
  const ice = (g, list, geo) => { const o = new THREE.InstancedMesh(geo, water(), list.length), t = new THREE.Object3D(); list.forEach(([p, r], i) => { t.position.set(...p); t.rotation.set(...r); t.updateMatrix(); o.setMatrixAt(i, t.matrix) }); o.receiveShadow = true; g.add(o); g.userData.left = (k) => { o.count = Math.round(list.length * k); o.visible = o.count > 0 }; return g }
  for (const i of [0, 1]) put(`ice-${i + 1}`, 'tray of ice', Z(-0.09 + i * 0.18, 2, 0.28), ice(kit(M, (K) => { K.add(box(0.12, 0.006, 0.26, { r: 0.002 }), 'enamel', '#6f9bb0', { p: [0, 0.003, 0] }); for (const s of [-1, 0, 1]) K.add(box(0.004, 0.026, 0.26, { r: 0.001 }), 'enamel', '#6f9bb0', { p: [s * 0.058, 0.015, 0] }); for (let q = 0; q < 7; q++) K.add(box(0.12, 0.026, 0.004, { r: 0.001 }), 'enamel', '#6f9bb0', { p: [0, 0.015, (q - 3) * 0.0427] }) }), Array.from({ length: 12 }, (_, q) => [[(q % 2 - 0.5) * 0.058, 0.021, (Math.floor(q / 2) - 2.5) * 0.0427], [0, 0, 0]]), cube()), { cold: 'ice', keep: 6, was: 'empty ice tray', ry: HALF })
  // ice cream, for a hot day
  for (const [i, k] of ['vanilla', 'mango'].entries()) { const col = i ? '#f7b544' : '#fbf0d2', g = kit(M, (K) => K.add(lathe([[0, 0], [0.05, 0], [0.062, 0.1], [0.064, 0.103], [0.06, 0.1], [0.048, 0.004], [0, 0.004]], { seg: 36 }), 'paper', LABEL[k][1])), tag = new THREE.CylinderGeometry(0.0605, 0.0545, 0.056, 24, 1, true, -0.9, 1.8), top = new THREE.Mesh(new THREE.SphereGeometry(0.058, 30, 10, 0, 6.2832, 0, HALF).scale(1, 0.2, 1), new THREE.MeshStandardMaterial({ color: col, roughness: 0.6 })); tag.translate(0, 0.05, 0); g.add(stick(tag, k), top); g.userData.left = (q) => { top.visible = q > 0.01; top.position.y = 0.012 + 0.08 * q; top.scale.setScalar(0.86 + 0.14 * q) }; g.userData.left(1); put(`icecream-${i + 1}`, `${k} ice cream`, Z(-0.09 + i * 0.18, 5, 0.33), g, { keep: 6, was: 'empty tub', ry: HALF }) }
  await breathe()
  return out
}
