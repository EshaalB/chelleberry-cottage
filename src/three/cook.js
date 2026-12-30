// Cooking on the hob, and the cutlery you eat with. What is in a pan is a list of [what, how done]: 0 raw, 1 ready, 2 burnt.
import * as THREE from 'three'
import { rng, box, cyl, lathe, tube, leaf, merge, xf, V, clamp, ease } from './geo'
import { kit } from './fittings'
import { tasty } from './materials'
import { desi } from './desi'

const PI = Math.PI, UP = V(0, 1, 0)
const c = (h) => new THREE.Color(h)
/** What the hob will take. n pieces of it, sec to be ready in a hot pan, and its colours raw, ready and burnt. */
export const COOK = {
  egg: { n: 1, sec: 11, name: 'egg', col: ['#ffffff', '#ffffff', '#8a5a30'] },
  onion: { n: 10, sec: 15, name: 'onion', col: ['#f2ead6', '#d59a45', '#4a2a14'], piece: (r) => new THREE.TorusGeometry(r(0.009, 0.016), 0.0016, 5, 16).rotateX(PI / 2) },
  potato: { n: 11, sec: 22, name: 'potato', col: ['#f0dc9c', '#dda948', '#4a2410'], piece: (r) => box(r(0.011, 0.015), 0.01, r(0.011, 0.015), { r: 0.002, seg: 1 }) },
  tomatoes: { n: 7, sec: 10, name: 'tomato', col: ['#d2351f', '#a8331a', '#421a10'], piece: () => new THREE.SphereGeometry(0.014, 12, 6, 0, PI * 2, 0, PI / 2).scale(1, 0.6, 0.62) },
  peppers: { n: 9, sec: 13, name: 'pepper', col: ['#d8482a', '#b04a22', '#45200f'], piece: () => tube([[-0.017, 0, 0], [0, 0.003, 0.005], [0.017, 0, 0]], 0.0032, { seg: 8, rs: 6 }) },
  carrots: { n: 12, sec: 18, name: 'carrot', col: ['#ee8230', '#cf6a1e', '#4f2610'], piece: (r) => cyl(r(0.007, 0.01), r(0.007, 0.01), 0.004, 14) },
  chickpeas: { n: 16, sec: 9, name: 'chickpeas', col: ['#e6cf96', '#c99a4c', '#54361a'], piece: () => new THREE.SphereGeometry(0.0068, 10, 7) }, beans: { n: 12, sec: 9, name: 'beans', col: ['#e9e0c4', '#cbb283', '#523c20'], piece: () => new THREE.SphereGeometry(0.0078, 10, 7).scale(1.45, 0.7, 0.9) }, corn: { n: 24, sec: 8, name: 'sweetcorn', col: ['#efc23c', '#d99a26', '#5a3a14'], piece: () => new THREE.SphereGeometry(0.0046, 7, 5).scale(1.2, 0.8, 1) }, peas: { n: 22, sec: 8, name: 'peas', col: ['#a9cf6a', '#6f9f34', '#3a4418'], piece: () => new THREE.SphereGeometry(0.0052, 10, 7) },
  // these go into a bowl as they are
  cornflakes: { n: 34, sec: 5, cold: true, name: 'cornflakes', col: ['#e3a63e', '#dc9a32', '#5a3514'], piece: (r) => new THREE.SphereGeometry(r(0.006, 0.0085), 8, 3, 0, PI * 2, 0, 0.9).scale(1.1, 1, 0.8) }, berries: { n: 11, sec: 8, cold: true, name: 'berries', col: ['#7a2a4c', '#6a2446', '#2c1420'], piece: () => new THREE.SphereGeometry(0.0078, 14, 10) }, walnuts: { n: 7, sec: 12, cold: true, name: 'walnuts', col: ['#b58a58', '#a0713c', '#3e2612'], piece: () => new THREE.IcosahedronGeometry(0.0095, 1).scale(1.2, 0.7, 0.9) }, dates: { n: 4, sec: 12, cold: true, name: 'dates', col: ['#5a2d16', '#4a2410', '#25120a'], piece: () => new THREE.SphereGeometry(0.0095, 14, 9).scale(1.6, 0.8, 0.9) }, olives: { n: 8, sec: 12, cold: true, name: 'olives', col: ['#6a7430', '#5a6428', '#2a2a14'], piece: () => new THREE.SphereGeometry(0.0078, 12, 8).scale(1.2, 1, 1) },
  // whole dishes: they wait in the fridge, or you cook them. One piece each, modelled in desi.js
  qeema: { n: 1, sec: 40, dish: true, name: 'qeema aloo', col: ['#7d4526', '#7d4526', '#2e1a10'] }, karahi: { n: 1, sec: 40, dish: true, name: 'boneless chicken karahi', col: ['#b23c16', '#b23c16', '#3a160a'] }, daal: { n: 1, sec: 40, dish: true, name: 'daal', col: ['#efae1c', '#efae1c', '#4a3010'] }, biryani: { n: 1, sec: 40, dish: true, name: 'chicken biryani', col: ['#e9b650', '#e9b650', '#4a3416'] },
  mince: { n: 80, sec: 20, name: 'minced beef', col: ['#c0574a', '#7d4526', '#2e1a10'], piece: (r) => new THREE.IcosahedronGeometry(r(0.0032, 0.0056), 1) }, chicken: { n: 9, sec: 22, name: 'chicken', col: ['#eab9a4', '#cf8a4c', '#4a2a14'], piece: (r) => new THREE.IcosahedronGeometry(1, 3).scale(r(0.0095, 0.0125), 0.0075, r(0.0075, 0.01)) },
  spice: { n: 46, sec: 7, name: 'spices', col: ['#b8481c', '#9a3c16', '#3a1a0c'], piece: (r) => new THREE.SphereGeometry(r(0.0012, 0.0022), 5, 4) }, cardamom: { n: 5, sec: 8, name: 'cardamom', col: ['#9db06a', '#8a9a56', '#4a4a26'], piece: () => new THREE.SphereGeometry(0.0036, 10, 7).scale(1.9, 0.9, 0.9) },
  // for the teapan: these need water under them
  tea: { n: 46, sec: 12, brew: true, name: 'tea leaves', col: ['#2e1a10', '#4a2410', '#1c100a'], piece: (r) => new THREE.SphereGeometry(r(0.0014, 0.0024), 5, 4).scale(1.6, 0.6, 1) }, sugar: { n: 0, sec: 4, brew: true, name: 'sugar', col: ['#ffffff', '#ffffff', '#6a3a1a'] }, milk: { n: 0, sec: 9, brew: true, name: 'milk', col: ['#f3eee2', '#f3eee2', '#8a6a4a'] },
  ice: { n: 4, cold: true, name: 'ice', col: ['#e4f0f4', '#e4f0f4', '#e4f0f4'], piece: () => box(0.02, 0.018, 0.02, { r: 0.004, seg: 2 }) },
  crushed: { n: 30, cold: true, name: 'crushed ice', col: ['#e4f0f4', '#e4f0f4', '#e4f0f4'], piece: (r) => new THREE.IcosahedronGeometry(r(0.004, 0.0065), 0) }, crisps: { n: 16, cold: true, sec: 5, name: 'crisps', col: ['#f2c552', '#e0a838', '#5a3514'], piece: (r) => new THREE.SphereGeometry(r(0.012, 0.016), 10, 4, 0, PI * 2, 0, 0.8).scale(1.2, 0.8, 0.9) }, biscuits: { n: 4, cold: true, sec: 9, name: 'biscuits', col: ['#d19a55', '#b97a36', '#3e2612'], piece: () => cyl(0.018, 0.018, 0.005, 22) },
  noodles: { n: 46, sec: 9, name: 'noodles', col: ['#f0d58c', '#f3dc9c', '#5a3c1c'], piece: (r) => tube([0, 1, 2, 3, 4].map((i) => [(i - 2) * 0.011, 0.003 * Math.sin(i * 2.6 + r(3)), 0.006 * Math.cos(i * 2.4 + r(3))]), 0.0015, { seg: 14, rs: 5 }) },
  rice: { n: 60, sec: 20, name: 'rice', col: ['#e4dcc6', '#f6f1e4', '#5a4022'], piece: () => new THREE.SphereGeometry(0.0034, 6, 4).scale(2, 0.8, 0.8) }, lentils: { n: 44, sec: 18, name: 'lentils', col: ['#c4622a', '#d08a3e', '#4a2812'], piece: () => new THREE.SphereGeometry(0.0042, 7, 4).scale(1, 0.45, 1) }, pasta: { n: 16, sec: 20, name: 'pasta', col: ['#e6c47a', '#f0dcaa', '#5a3c1c'], piece: () => tube([[-0.011, 0, 0], [-0.004, 0.003, 0], [0.004, -0.003, 0], [0.011, 0, 0]], 0.0038, { seg: 10, rs: 7 }) }, oats: { n: 40, sec: 14, name: 'oats', col: ['#e0cfa6', '#d8c090', '#54381c'], piece: () => new THREE.SphereGeometry(0.005, 7, 4).scale(1.2, 0.3, 1) },
  lettuce: { n: 8, sec: 6, name: 'lettuce', col: ['#8fb95c', '#587a34', '#2f3414'], piece: (r) => leaf(r(0.026, 0.036), 0.02, { nu: 4, nv: 5, droop: 0.5, cup: 0.6 }) },
}
export const MOST = 5
const dry = new Set(['rice', 'pasta', 'noodles', 'oats', 'egg', 'mince', 'biryani', 'qeema', 'karahi'])
/** What these have turned into, now that they are all cooked: a dish of its own, or nothing. */
export function becomes(list, wet) {
  const has = (...ks) => ks.every((k) => list.some(([q]) => q === k))
  return has('mince', 'potato') ? 'qeema' : has('chicken', 'rice') && wet ? 'biryani' : has('chicken', 'tomatoes') && !wet ? 'karahi' : has('lentils') && wet && (has('spice') || has('tomatoes')) && !has('carrots') ? 'daal' : null
}
/** What the water in the pot is by now: { name, col, tea }, or null for plain water. */
export function broth(list, wet) {
  if (!wet || !list?.length) return null; const has = (k) => list.some(([q]) => q === k), done = clamp(Math.max(...list.map(([, d]) => d))), clear = c('#dfe8e4'), to = (h) => `#${clear.lerp(c(h), 0.12 + 0.88 * done).getHexString()}`
  if (has('tea')) return { tea: true, name: has('milk') ? 'chai' : 'black tea', col: to(has('milk') ? '#b8957c' : '#7a3512') }
  if (has('milk')) return { tea: true, name: 'warm milk', col: '#f3eee2' }
  const veg = list.filter(([k]) => !dry.has(k) && !COOK[k].dish && k !== 'sugar'); if (!veg.length) return null
  const mix = c('#c9782e'); veg.forEach(([k]) => mix.lerp(c(COOK[k].col[1]), 0.3)); return { name: 'soup', col: to(`#${mix.getHexString()}`) }
}
/** What the oven will take: how long it needs once it is hot in there, and what it is called afterwards if that is something else. */
const BAKE = { potato: [30, 'baked potato'], carrots: [22, 'roast carrot'], tomatoes: [16, 'roast tomato'], peppers: [18, 'roast pepper'], pizza: [16], roti: [8], burger: [16], samosa: [13], tender: [13], strip: [13], drumstick: [16], bun: [9], croissant: [9], loaf: [14], slice: [9] }
export const bakes = (it) => (it.gone || it.keep || it.open ? null : it.dish ? (['plate', 'bowl'].includes(it.dish) && it.in?.length && it.in.every(([k]) => !COOK[k].cold) ? [16] : null) : BAKE[(it.crop ?? it.id).replace(/^burger-.*|-\d+$/, (m) => (m[0] === 'b' ? 'burger' : ''))] ?? null)
/** What a loose thing would be in a pan, or nothing. */
export const cooks = (it) => { const k = it.cook ?? it.crop ?? it.id.replace(/-\d+$/, ''); return !it.gone && !it.baked && COOK[k] && (it.keep ? (it.done ?? 0) < it.keep : !it.done) ? k : null }
export const ready = (list) => Boolean(list?.length) && list.every(([, d]) => d >= 0.75)
/** "Fried egg, onion and pepper" */
export const named = (list, wet) => { const cold = list.every(([k]) => COOK[k].cold); const n = [...new Set(list.filter(([k]) => !COOK[k].brew || list.length === 1).map(([k]) => COOK[k].name))], s = n.length > 1 ? `${n.slice(0, -1).join(', ')} and ${n.at(-1)}` : n[0]; if (list.some(([k]) => COOK[k].dish)) return s[0].toUpperCase() + s.slice(1); if (wet === 'soup') { const t = s.replace(/,? ?(and )?spices/, ''); return `${t[0].toUpperCase()}${t.slice(1)} soup` } return cold ? s[0].toUpperCase() + s.slice(1) : `${wet ? 'Boiled' : 'Fried'} ${s}` }

/** The food itself, lying in something of radius R. set(list, left): left is how much has not been eaten. */
export function pieces(R) {
  const g = new THREE.Group(), rows = [], col = new THREE.Color(); g.userData.air = true
  const build = (k, row, many) => {
    const { n, piece } = COOK[k], r = rng(row * 13 + 5), o = new THREE.Group(), mat = new THREE.MeshStandardMaterial({ roughness: 0.42, side: k === 'lettuce' ? THREE.DoubleSide : THREE.FrontSide })
    if (k === 'egg') {
      const a = row * 2.3 + 0.6, q = many ? R * 0.48 : 0, e = lathe([[0, 0.0045], [0.014, 0.0045], [0.026, 0.003], [0.033, 0.0012], [0.034, 0], [0, 0]], { seg: 40, wobble: 0.16 })
      const yolk = new THREE.Mesh(new THREE.SphereGeometry(0.0115, 24, 12, 0, PI * 2, 0, PI / 2).scale(1, 0.62, 1), new THREE.MeshStandardMaterial({ color: '#e59a1c', roughness: 0.18 }))
      const lace = new THREE.Mesh(lathe([[0.0275, 0.0032], [0.0335, 0.0016], [0.0345, 0.0002]], { seg: 40, wobble: 0.16 }), new THREE.MeshStandardMaterial({ color: '#a8672a', roughness: 0.5, transparent: true, opacity: 0 }))
      yolk.position.y = 0.0035; mat.transparent = true; o.add(new THREE.Mesh(e, mat), yolk, lace); o.userData.lace = lace; o.position.set(Math.cos(a) * q, row * 0.0015, Math.sin(a) * q); o.userData.yolk = yolk
    } else if (COOK[k].dish) { o.add(tasty(desi(k, R))); o.userData.left = o.children[0].userData.left; o.traverse((m) => { if (m.isMesh) { m.userData.whole = true } }); g.add(o); return { k, o, mat, n, many } } else if (n) {
      const list = Array.from({ length: n }, (_, i) => { const a = i * 2.4 + row * 1.3, q = Math.sqrt((i + 0.5) / n) * R * 0.88; return xf(piece(r), { p: [Math.cos(a) * q, 0.004 + row * 0.004 + r(0.004), Math.sin(a) * q], r: [r(-0.35, 0.35), r(6.28), r(-0.35, 0.35)] }) })
      o.add(new THREE.Mesh(merge(list), mat))
    }
    o.traverse((m) => { if (m.isMesh) { m.receiveShadow = true; m.userData.whole = true } }); tasty(o); g.add(o)
    return { k, o, mat, n, many }
  }
  g.userData.set = (list, left = 1) => {
    const many = list.filter(([k]) => k === 'egg').length > 1
    rows.forEach((q, i) => { if (q && (q.k !== list[i]?.[0] || (q.k === 'egg' && q.many !== many))) { q.o.removeFromParent(); q.o.traverse((m) => { m.geometry?.dispose(); m.material?.dispose() }); rows[i] = null } })
    const even = list.every(([k]) => COOK[k].cold) || list.some(([k]) => COOK[k].dish); let show = list.reduce((s, [k]) => s + COOK[k].n, 0) * left
    list.forEach(([k, d], i) => {
      if (even) show = COOK[k].n * left // a dish made of layers goes down evenly, some of each
      const q = (rows[i] ??= build(k, i, many)), [a, b, e] = COOK[k].col
      q.mat.color.copy(d < 1 ? col.set(a).lerp(c(b), d) : col.set(b).lerp(c(e), clamp(d - 1)))
      if (COOK[k].dish) { q.o.userData.left(clamp(left)); q.o.traverse((m) => { if (m.isMesh) m.material.color.set('#fff').lerp(c(e), clamp(d - 1.1)) }) } else if (!q.n) { /* it went into the water */ } else if (k === 'egg') { q.mat.opacity = 0.42 + 0.58 * clamp(d * 1.5); q.o.userData.yolk.material.color.set('#ee9a14').lerp(c('#d9a24a'), clamp(d - 0.8)); eaten(q.o, left, d) } else {
        const geo = q.o.children[0].geometry, all = geo.index?.count ?? geo.attributes.position.count; geo.setDrawRange(0, Math.ceil(clamp(show / q.n) * q.n) * (all / q.n))
      }
      q.o.visible = show > 0.01; show -= q.n
    })
    rows.length = list.length
  }
  return g
}

/** A fried egg, some of it gone: a quarter at a time, and the yolk runs once you have been into it. */
function eaten(o, left, d) {
  const [w, y, l] = o.children, run = left < 0.99 && d < 1.7
  for (const m of [w, l]) { const n = m.geometry.index?.count ?? m.geometry.attributes.position.count; m.geometry.setDrawRange(0, Math.floor(n * left / 6) * 6) }
  y.visible = left > 0.3; y.scale.set(run ? 1.75 : 1, run ? 0.3 : 1, run ? 1.55 : 1); l.material.opacity = clamp((d - 0.65) * 2.2) * 0.75
}
/** The two halves of a shell. open(k): together, then apart. */
export function shell(M) {
  const g = new THREE.Group(), half = [-1, 1].map((s) => { const o = new THREE.Group(), n = 26, r = rng(s + 4), jag = Array.from({ length: n + 1 }, (_, i) => (i % n ? r(-0.0028, 0.0028) : 0)), prof = s < 0 ? [[0, -0.026], [0.012, -0.0235], [0.0195, -0.013], [0.021, 0]] : [[0, 0.029], [0.0105, 0.025], [0.018, 0.014], [0.021, 0]]
    for (const [k, col] of [[1, '#dcb793'], [0.965, '#f6efe2']]) { const q = new THREE.LatheGeometry(prof.map(([a, b]) => new THREE.Vector2(a * k, b * k)), n), p = q.attributes.position; for (let i = 0; i < p.count; i++) if (Math.abs(p.getY(i)) < 1e-5) p.setY(i, jag[Math.floor(i / prof.length)]); q.computeVertexNormals(); const m = new THREE.Mesh(q, new THREE.MeshStandardMaterial({ color: col, roughness: 0.6, side: THREE.DoubleSide })); m.castShadow = k === 1; m.receiveShadow = true; o.add(m) }
    g.add(o); return o })
  g.userData.open = (k) => half.forEach((o, i) => { const s = i ? 1 : -1; o.position.set(0.004 * k, s * 0.011 * k, 0); o.rotation.z = s * -0.85 * k }); g.userData.open(1); return g
}

/* ------------------------------------------------------------ what you eat with */
export const TOOL = { ramen: 'chopsticks', soup: 'spoon', yogurt: 'spoon', salad: 'fork' }
/** The business end is at the origin, the handle goes up y, the hollow side faces z. */
export function cutlery(M, kind) {
  if (kind === 'chopsticks') {
    const g = new THREE.Group()
    for (const s of [-1, 1]) { const o = kit(M, (K) => { K.add(cyl(0.0032, 0.0018, 0.19, 10), 'wood', '#6b3b29', { p: [0, 0.095, 0] }); K.add(cyl(0.0034, 0.0032, 0.03, 10), 'brass', '#a98652', { p: [0, 0.172, 0] }) }); o.position.x = s * 0.0034; g.add(o) }
    g.userData.open = (k) => g.children.forEach((o, i) => { o.rotation.z = (i ? -1 : 1) * 0.045 * k * -1 })
    return g
  }
  return kit(M, (K) => {
    const st = '#c4c0b6'
    K.add(xf(tube([[0, 0.03, 0], [0, 0.07, 0.006], [0, 0.12, 0.007], [0, 0.17, 0.001]], 0.0036, { seg: 24, rs: 8, taper: (t) => 0.62 + 0.75 * t * t }), { s: [1.25, 1, 0.55] }), 'iron', st)
    if (kind === 'spoon') K.add(new THREE.SphereGeometry(0.015, 24, 12, 0, PI * 2, PI / 2, PI / 2).rotateX(PI / 2).scale(1, 1.42, 0.55), 'iron', st, { p: [0, 0.014, 0.003] })
    if (kind === 'spoon') K.add(new THREE.SphereGeometry(0.0146, 24, 12, 0, PI * 2, PI / 2, PI / 2).rotateX(PI / 2).scale(-1, 1.42, 0.52), 'iron', st, { p: [0, 0.014, 0.003] })
    if (kind === 'knife') K.add(box(0.017, 0.085, 0.0016, { r: 0.0007 }), 'iron', st, { p: [0.002, 0.04, 0] })
    if (kind === 'fork') { K.add(box(0.019, 0.013, 0.0022, { r: 0.0009 }), 'iron', st, { p: [0, 0.03, 0.001] }); for (let i = 0; i < 4; i++) K.add(tube([[(i - 1.5) * 0.0052, 0.028, 0.001], [(i - 1.5) * 0.0052, 0.012, -0.001], [(i - 1.5) * 0.005, 0, 0.003]], 0.0011, { seg: 8, rs: 6 }), 'iron', st) }
  })
}
/** What it brings up, hanging from the tip. */
function morsel(M, kind, food, col = '#c98a45') {
  const r = rng(3)
  return kit(M, (K) => {
    if (kind === 'ramen') for (let i = 0; i < 9; i++) { const x = r(-0.006, 0.006), z = r(-0.005, 0.005), l = r(0.05, 0.078); K.add(tube([[x * 0.4, 0.004, z * 0.4], [x * 1.3, -0.012, z * 1.3], [x + r(-0.003, 0.003), -l * 0.6, z], [x * 1.4, -l, z * 1.3]], 0.0015, { seg: 16, rs: 6 }), 'wax', '#dcb96c') }
    else if (kind === 'soup' || kind === 'yogurt') { K.add(new THREE.SphereGeometry(0.0125, 20, 8, 0, PI * 2, 0, PI / 2).scale(1, 0.3, 1.35), 'liquid', kind === 'soup' ? '#a3501c' : '#ece4d4', { p: [0, 0.001, 0] }); K.add(kind === 'soup' ? box(0.008, 0.006, 0.008, { r: 0.001 }) : new THREE.SphereGeometry(0.0055, 12, 8), 'wax', kind === 'soup' ? '#d2772c' : '#343a5e', { p: [0.002, 0.004, 0.002] }) }
    else if (kind === 'salad') { K.add(leaf(0.036, 0.026, { nu: 4, nv: 6, droop: 0.6, cup: 0.5 }), 'leaf', '#6f9a4a', { p: [0, 0, -0.012] }); K.add(new THREE.SphereGeometry(0.008, 14, 10), 'wax', '#b0301c', { p: [0.003, 0.006, 0] }) }
    else if (food === 'egg') { K.add(box(0.017, 0.0036, 0.015, { r: 0.0016 }), 'wax', '#f4efe2', { p: [0, 0.002, 0] }); K.add(new THREE.SphereGeometry(0.0062, 16, 8, 0, PI * 2, 0, PI / 2).scale(1, 0.55, 0.9), 'liquid', '#ee9a14', { p: [0.002, 0.0036, 0.001] }) }
    else if (food && COOK[food]?.piece) for (let i = 0; i < 3; i++) K.add(COOK[food].piece(r), 'wax', COOK[food].col[1], { p: [r(-0.006, 0.006), 0.004 + i * 0.002, r(-0.004, 0.004)], r: [r(-0.4, 0.4), r(6), 0], s: 0.8 })
    else K.add(box(0.014, 0.008, 0.012, { r: 0.003 }), 'wax', col, { p: [0, 0.003, 0] })
  })
}
const face = (y, m = new THREE.Matrix4()) => { const z = UP.clone().addScaledVector(y, -y.y); if (z.lengthSq() < 1e-4) z.set(0, 0, 1); z.normalize(); return new THREE.Quaternion().setFromRotationMatrix(m.makeBasis(V().crossVectors(y, z), y, z)) }
/** Cutlery that belongs to a bowl or a plate. rest: across the rim, or leaning in it. eat(k, mouth, level): once down, up to your mouth and back. */
export function eater(M, g, kind, { R, rim, tool: what = TOOL[kind], food, col }) {
  const tool = cutlery(M, what), load = morsel(M, kind, food, col), sticks = what === 'chopsticks'; tool.userData.air = load.userData.air = true
  tool.traverse((m) => { if (m.isMesh) m.userData.whole = true }); load.traverse((m) => { if (m.isMesh) m.userData.whole = true })
  const p0 = sticks ? V(-0.095, rim + 0.0035, R * 0.3) : V(-R * 0.35, Math.max(0.006, rim * 0.45), 0), d0 = sticks ? V(1, 0, 0) : V(R * 0.97 - p0.x, rim + 0.006 - p0.y, 0).normalize(), q0 = face(d0)
  g.add(tool, load); load.visible = false
  const lay = () => { tool.position.copy(p0); tool.quaternion.copy(q0); tool.userData.open?.(0); load.visible = false }; lay()
  return { tool, off() { tool.removeFromParent(); load.removeFromParent() }, eat(k, mouth, level) {
    if (k <= 0 || k >= 1) return lay()
    const d = V(mouth.x, 0, mouth.z).normalize(), right = V().crossVectors(UP, d), dip = V(0, level - (sticks ? 0.012 : 0.006), 0).addScaledVector(d, R * 0.12)
    const q1 = face(V().addScaledVector(d, 0.5).addScaledVector(right, 0.4).addScaledVector(UP, 0.72).normalize()), q2 = face(V().addScaledVector(d, -0.62).addScaledVector(right, 0.74).addScaledVector(UP, -0.12).normalize())
    const leg = (a, b) => ease(clamp((k - a) / (b - a)))
    if (k < 0.24) { const e = leg(0, 0.24); tool.position.lerpVectors(p0, dip, e); tool.position.y += Math.sin(e * PI) * 0.07; tool.quaternion.slerpQuaternions(q0, q1, e) }
    else if (k < 0.62) { const e = leg(0.34, 0.6); tool.position.lerpVectors(dip, mouth, e); if (k < 0.34) tool.position.addScaledVector(right, Math.sin((k - 0.24) * 95) * 0.007); tool.quaternion.slerpQuaternions(q1, q2, e) }
    else { const e = leg(0.72, 1); tool.position.lerpVectors(mouth, p0, e); tool.position.y += Math.sin(e * PI) * 0.03; tool.quaternion.slerpQuaternions(q2, q0, e) }
    tool.userData.open?.(k < 0.3 ? leg(0.1, 0.22) : 1 - leg(0.3, 0.36))
    load.visible = k > 0.32 && k < 0.69; load.position.copy(tool.position)
    if (!sticks) load.position.addScaledVector(V(0, 1, 0).applyQuaternion(tool.quaternion), 0.012)
    load.scale.set(1, sticks ? clamp((tool.position.y - level + 0.02) / 0.07) + 0.05 : 1, 1)
  } }
}

/** An egg in its shell. */
export const egg = (M) => kit(M, (K) => K.add(lathe([[0, -0.026], [0.012, -0.0235], [0.0195, -0.013], [0.021, 0], [0.018, 0.014], [0.0105, 0.025], [0, 0.029]], { seg: 26, smooth: 22 }), 'wax', '#dcb793'))
export const eggBox = (M) => kit(M, (K) => {
  const g = '#8f8a7d'
  K.add(box(0.158, 0.012, 0.108, { r: 0.005 }), 'paper', g, { p: [0, 0.006, 0] })
  for (let i = 0; i < 6; i++) K.add(lathe([[0.016, 0], [0.0235, 0.024], [0.0225, 0.024], [0.014, 0.002]], { seg: 20 }), 'paper', g, { p: [(i % 3 - 1) * 0.049, 0.008, i < 3 ? -0.025 : 0.025] })
})
export const eggAt = (i) => [(i % 3 - 1) * 0.049, 0.0365, i < 3 ? -0.025 : 0.025]
