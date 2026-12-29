// Where the made things stand: everything from the model library, room by room, in each room's own metres.
import * as THREE from 'three'
import { alarm, clock, hhmm } from '../services/clock'
import { box, rng } from './geo'
import { kit } from './fittings'
import { TABLE as ST } from './living'
import { prop, many } from './library'
import { ROOMS, inCold } from './plan'
import { SHELF } from './set'
import { bunch, shells } from './eat'
import { egg, eggBox, eggAt } from './cook'
import { stores, carrotCake, chocolateCake, croissant } from './stores'
import { GARDEN, ground } from './garden'
import { pot, DINE } from './kitchen'
import { sundries } from './cosy'
import { umbrella } from './hall'
import { tasty } from './materials'
import { dishes, fruits, soil, holds } from './dishes'
import { stems } from './hall'

const PI = Math.PI

/** Gives a clock's hands the real time. They were modelled at ten to something, so first find where each one points. */
export function hands(g, [px, py]) {
  const v = new THREE.Vector3(), H = {}
  for (const id of ['hour', 'minute', 'second']) {
    const h = g.getObjectByName(id), q = new THREE.Group()
    let far = 0, a0 = 0
    h.traverse((m) => {
      if (!m.isMesh) return
      const p = m.geometry.attributes.position
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m.matrix); const x = v.x - px, y = v.y - py, d = x * x + y * y; if (d > far) { far = d; a0 = Math.atan2(x, y) } }
    })
    q.position.set(px, py, 0); h.position.set(-px, -py, 0); g.add(q); q.add(h); H[id] = (a) => { q.rotation.z = a0 - a }
  }
  g.userData.tell = (d = clock.now()) => {
    const s = d.getSeconds(), m = d.getMinutes() + s / 60, h = (d.getHours() % 12) + m / 60
    H.hour((h * PI) / 6)
    H.minute((m * PI) / 30)
    H.second((s * PI) / 30)
  }
  g.userData.tell()
  return g
}

/** The digital clock by the bed: the time, and a small bell when the alarm is set. */
export function digital(M) {
  const g = kit(M, (K) => { K.add(box(0.17, 0.076, 0.062, { r: 0.016, seg: 4 }), 'enamel', '#f1e9da', { p: [0, 0.042, 0] }).add(box(0.05, 0.007, 0.018, { r: 0.003 }), 'enamel', '#e58f6b', { p: [0, 0.082, 0] }); for (const s of [-1, 1]) K.add(box(0.03, 0.008, 0.05, { r: 0.003 }), 'enamel', '#8f9a88', { p: [s * 0.055, 0.004, 0] }) })
  const c = Object.assign(document.createElement('canvas'), { width: 256, height: 104 }), q = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.146, 0.0594), new THREE.MeshBasicMaterial({ map: t, toneMapped: false })); face.position.set(0, 0.043, 0.0315); face.userData.whole = true; g.add(face)
  // seven strokes to a digit: top, top right, bottom right, bottom, bottom left, top left, middle
  const ON = ['1111110', '0110000', '1101101', '1111001', '0110011', '1011011', '1011111', '1110000', '1111111', '1111011'], bar = (x, y, w, h) => { q.beginPath(); q.roundRect(x, y, w, h, 3); q.fill() }
  const digit = (n, x) => [[x + 5, 20, 26, 7], [x + 29, 24, 7, 27], [x + 29, 54, 7, 27], [x + 5, 78, 26, 7], [x, 54, 7, 27], [x, 24, 7, 27], [x + 5, 49, 26, 7]].forEach((s, i) => { q.fillStyle = ON[n][i] === '1' ? '#ffb56b' : '#33272a'; bar(...s) })
  g.userData.tell = () => {
    const a = alarm.get(), now = hhmm(), key = now + a.on + (g.userData.rings ? Math.floor(performance.now() / 500) % 2 : ''); if (key === g.userData.key) return; g.userData.key = key
    q.fillStyle = '#2a2023'; q.fillRect(0, 0, 256, 104); if (!g.userData.rings || key.endsWith('1')) { ;[...now.replace(':', '')].forEach((n, i) => digit(+n, 22 + i * 47 + (i > 1 ? 20 : 0))); q.fillStyle = '#ffb56b'; bar(121, 36, 8, 8); bar(121, 62, 8, 8) }
    if (a.on) { q.fillStyle = '#ffb56b'; q.beginPath(); q.arc(238, 16, 6, Math.PI, 0); q.lineTo(247, 24); q.lineTo(229, 24); q.fill(); q.beginPath(); q.arc(238, 27, 2.5, 0, 7); q.fill() }
    t.needsUpdate = true
  }
  g.userData.tell(); return g
}

/** The kettle's lid is one of the shells it is made of. It swings up on the far side, clear of the handle. lid(0…1). */
export async function kettle() {
  const g = await prop('kettle'), m = g.children.find((q) => q.isMesh && !q.material.transparent), geo = m.geometry, b = new THREE.Box3(), v = new THREE.Vector3(), hinge = new THREE.Group()
  const list = shells(geo), i = list.findIndex((s) => { b.makeEmpty(); for (const q of s) b.expandByPoint(v.fromBufferAttribute(geo.attributes.position, q).applyMatrix4(m.matrix)); return b.min.y > 0.15 && b.max.x - b.min.x > 0.07 && b.max.z - b.min.z > 0.07 })
  const lid = m.clone(); lid.geometry = geo.clone().setIndex(list[i]); m.geometry = geo.clone().setIndex(list.filter((_, q) => q !== i).flat()); m.userData.whole = lid.userData.whole = true
  hinge.position.set(0, 0.158, -0.042); g.add(hinge); lid.position.sub(hinge.position); hinge.add(lid)
  g.userData.lid = (k) => { hinge.rotation.x = -1.3 * k }
  return g
}

/** The microwave comes as one lump. Its door is every triangle on the front left of the controls. */
export async function microwave() {
  const g = await prop('microwave'), door = new THREE.Group(), v = new THREE.Vector3()
  for (const m of [...g.children]) {
    const p = m.geometry.attributes.position, ix = m.geometry.index.array, a = [], b = []
    for (let i = 0; i < ix.length; i += 3) {
      let x = 0, z = 9, zz = 0
      for (let j = 0; j < 3; j++) { v.fromBufferAttribute(p, ix[i + j]).applyMatrix4(m.matrix); x += v.x / 3; z = Math.min(z, v.z); zz = Math.max(zz, v.z) }
      if (!m.material.transparent && z > 0.1572 && zz < 0.1588 && x < 0.1) continue // the blind panel behind the glass
      ;(z > 0.15 && x < 0.144 ? b : a).push(ix[i], ix[i + 1], ix[i + 2])
    }
    const part = (list, to) => {
      if (!list.length) return
      const q = m.geometry.clone()
      q.setIndex(list)
      const n = new THREE.Mesh(q, m.material)
      n.matrix.copy(m.matrix)
      n.matrix.decompose(n.position, n.quaternion, n.scale)
      n.castShadow = m.castShadow
      n.receiveShadow = true
      to.add(n)
    }
    g.remove(m); part(a, g); part(b, door)
  }
  return { shell: g, door }
}

/** A row of the encyclopedia, spines out. */
const volumes = async (x, y, z, n) => {
  const g = new THREE.Group(), b = new THREE.Box3()
  for (let i = 1; i <= n; i++) {
    const q = await prop('encyclopedia', { piece: `v${i}` }); b.setFromObject(q)
    x += (b.max.x - b.min.x) / 2; q.position.set(x, y, z - (i % 3) * 0.004); x += (b.max.x - b.min.x) / 2 + 0.001; g.add(q)
  }
  return g
}

const [, , HW] = ROOMS.hall.size, [, , KW, KD] = ROOMS.kitchen.size, LD = ROOMS.living.size[3]
const cupful = (g) => { holds(g, [0.014, 0.058, 0.03, 0.046]); return g }
export const PLACE = {
  hall: async (o) => Promise.all([umbrella(o.M),
    prop('wellies', { piece: 'left', p: [0.17, 0, 0.27], r: [0, PI / 2 + 0.06, 0], loose: { id: 'boot-l', name: 'left boot' } }), prop('wellies', { piece: 'right', p: [0.165, 0, 0.39], r: [0, PI / 2 - 0.12, 0], loose: { id: 'boot-r', name: 'right boot' } }),
    prop('vase', { p: [HW - 0.14, 0.833, 1.435], s: 0.62, r: [0, 0.7, 0], loose: { id: 'vase', name: 'vase' } }).then((g) => { const s = stems(o.M); s.scale.setScalar(1 / 0.62); g.add(s); return g }),
  ]),
  living: async (o, w) => {
    const [x, y, z] = [ST.x - 0.18, ST.y, ST.z + 0.14]
    return Promise.all([...sundries(o.M),
      ((g) => { g.position.set(x + 0.35, y, z + 0.155); g.rotation.y = 0.4; g.userData.loose = { id: 'berry-cake', name: 'chocolate cake' }; return g })(chocolateCake(o.M)),
      // fruit, piled the way fruit settles
      prop('wooden-bowl', { p: [x, y, z], s: 2.05, loose: { id: 'bowl', name: 'fruit bowl' } }),
      prop('apple', { p: [x - 0.055, y + 0.035, z + 0.03], r: [0.25, 0.4, 0.2], loose: { id: 'apple-1', name: 'apple', on: ['bowl'] } }), prop('apple', { p: [x + 0.03, y + 0.035, z + 0.055], r: [-0.2, 2, -0.15], loose: { id: 'apple-2', name: 'apple', on: ['bowl'] } }),
      prop('pomegranate', { p: [x + 0.045, y + 0.038, z - 0.04], r: [0.1, 1, -0.3], loose: { id: 'pomegranate', name: 'pomegranate', on: ['bowl'] } }), prop('lime', { p: [x - 0.035, y + 0.095, z - 0.005], r: [1.3, 0.5, 0.3], loose: { id: 'lime', name: 'lime', on: ['bowl','apple-1','apple-2'] } }),
      prop('bananas', { piece: 'bunch', p: [x - 0.012, y + 0.142, z - 0.035], r: [0, 1.9, 0], s: 0.95, loose: { id: 'bananas', name: 'bananas', on: ['bowl','lime','pomegranate'] } }).then((g) => (w.bananas = bunch(g))),
      volumes(SHELF.x0 + 0.045, SHELF.ys[1], SHELF.z - 0.03, 10).then((g) => ((g.userData.zone = 'books'), g)),
    ])
  },
  kitchen: async (o, w) => {
    const c = hands(tasty(await prop('wall-clock', { split: true, s: 0.92 }), false, '0.'), [0, 0]); c.position.set(KW - 0.004, 1.86, 1.2); c.rotation.y = -PI / 2; w.clocks.push(c)
    // the fridge's own frame: x across, z out from the wall
    const F = inCold('fridge'), T = [DINE.x, DINE.y + 0.0008, DINE.z], on = (x, y, z) => [0.7 - x, y, KD - z] // T: the table. on: the dresser
    const set = (g, p, ry, loose) => { g.position.set(...p); g.rotation.y = ry; g.userData.loose = loose; return g }, cake = set(carrotCake(o.M), [T[0] + 0.27, T[1], T[2] + 0.02], 0.8, { id: 'cake', name: 'carrot cake' })
    const box = eggBox(o.M), E = [2.02, 0.9, 0.165]; box.position.set(...E)
    const eggs = [0, 1, 2, 3, 4, 5].map((i) => { const g = egg(o.M); eggAt(i).forEach((v, k) => g.position.setComponent(k, E[k] + v)); g.userData.loose = { id: `egg-${i + 1}`, name: 'egg' }; return g })
    return [c, cake, set(croissant(o.M), [0.33, 0.936, 0.77], 0.5, { id: 'croissant-1', name: 'croissant', on: ['board'] }), set(croissant(o.M), [0.32, 0.936, 0.9], -0.35, { id: 'croissant-2', name: 'croissant', on: ['board'] }), box, ...eggs, pot(o.M), ...dishes(o.M), ...(await stores(o.M)), ...fruits(o.M), ...(await Promise.all([
      prop('cutting-board', { p: [0.33, 0.9, 0.84], r: [0, PI / 2 + 0.08, 0], s: 0.88, loose: { id: 'board', name: 'chopping board', wash: true } }),
      
      prop('brass-pan', { p: [0.42, 0.937, 1.21], r: [0, -1.9, 0], s: 0.95, loose: { id: 'pan', name: 'pan', dish: 'pan', level: true, stove: true, wash: true, hold: 0.5 } }).then((g) => (soil(g, 0.062, 0.0095), g)),
      ...[[1.53, 0.4], [1.63, 2.6]].map(([x, a], i) => prop('pear', { p: [x, 1.137, 0.012], r: [0, a, 0], loose: { id: `pear-${i + 1}`, name: 'pear' } })),
      ...[[1.835, 0.02, 0.3], [1.885, -0.002, 2.1], [1.88, 0.055, 4]].map(([x, z, a], i) => prop('lychee', { p: [x, 1.137, z], r: [0, a, 0], loose: { id: `lychee-${i + 1}`, name: 'lychee' } })),
      ...[1, 2].map((i) => prop('bun', { piece: 'ab'[i - 1], p: on(-0.142 - i * 0.12, 1.262, 0.17), r: [0, i, 0], s: 0.8, loose: { id: `bun-${i}`, name: 'bread bun' } })),
      prop('wooden-spoon', { p: [0.46, 0.914, 0.62], r: [0, 0.25, 0], s: 0.9, loose: { id: 'spoon', name: 'wooden spoon', wash: true } }),
      prop('tea-set', { piece: ['pot', 'pot-lid'], p: [T[0] - 0.29, T[1], T[2] - 0.01], r: [0, 0.6, 0], s: 0.9, loose: { id: 'teapot', name: 'teapot', wash: true } }),
      prop('tea-set', { piece: 'saucer', p: on(-0.13, 1.262, 0.155), loose: { id: 'saucer-1', name: 'saucer', wash: true } }), prop('tea-set', { piece: 'cup', p: on(-0.13, 1.268, 0.155), r: [0, 0.6, 0], loose: { id: 'teacup-1', name: 'teacup', dish: 'cup', level: true, on: ['saucer-1'] } }).then(cupful),
      prop('tea-set', { piece: 'saucer', p: on(0.06, 1.262, 0.155), loose: { id: 'saucer-2', name: 'saucer', wash: true } }), prop('tea-set', { piece: 'cup', p: on(0.06, 1.268, 0.155), r: [0, 0.9, 0], loose: { id: 'teacup-2', name: 'teacup', dish: 'cup', level: true, on: ['saucer-2'] } }).then(cupful),
      prop('tea-set', { piece: ['sugar', 'sugar-lid'], p: on(0.26, 1.262, 0.15), r: [0, 2.4, 0], loose: { id: 'sugar', name: 'sugar pot' } }),
      prop('wicker-tray', { p: on(0.21, 0.91, 0.21), r: [0, 0.08, 0], s: 0.82, loose: { id: 'wicker-tray', name: 'wicker tray' } }),
      ...[[on(0.1, 0.924, 0.17), [0.4, 0, 0.3]], [on(0.14, 0.924, 0.26), [-0.2, 1, 0.5]], [on(0.19, 0.929, 0.15), [0.9, 2, 0]], [on(0.15, 0.974, 0.21), [1.2, 0.6, 0.2]]].map(([p, r], i) => prop('onion', { p, r, loose: { id: `onion-${i + 1}`, name: 'onion', on: i === 3 ? ['wicker-tray', 'onion-1', 'onion-2', 'onion-3'] : ['wicker-tray'] } })),
      ...[[on(0.27, 0.954, 0.17), [0, 0.3, PI / 2]], [on(0.28, 0.954, 0.25), [0, -0.2, PI / 2 + 0.1]], [on(0.27, 1.001, 0.21), [0, 0.7, PI / 2]]].map(([p, r], i) => prop('sweet-potato', { p, r, loose: { id: `potato-${i + 1}`, name: 'potato', on: i === 2 ? ['wicker-tray', 'potato-1', 'potato-2'] : ['wicker-tray'] } })),
      // in the fridge
      ...[[[-0.17, 0.137, 0.38], 0.4], [[-0.17, 0.137, 0.455], 1.5], [[-0.1, 0.137, 0.455], 2.6]].map(([p, a], i) => prop('lemon', { p: F(...p), r: [PI / 2, 0, a], loose: { id: `lemon-${i + 1}`, name: 'lemon' } })),
      prop('lime', { p: F(-0.105, 0.133, 0.38), r: [PI / 2, 0.4, 0.3], s: 0.9, loose: { id: 'lime-2', name: 'lime' } }), prop('avocado', { p: F(0.19, 0.14, 0.42), r: [PI / 2, 0, 0.5], s: 0.72, loose: { id: 'avocado-1', name: 'avocado' } }),
      ...[[0.19, 0.29, 0.5], [0.19, 0.35, 1.4]].map(([x, z, a], i) => prop('kiwi', { p: F(x, 0.14, z), r: [PI / 2, 0, a], loose: { id: `kiwi-${i + 1}`, name: 'kiwi' } })),
      prop('jug', { p: F(0.09, 5, 0.24), r: [0, 0.35, 0], s: 0.78, loose: { id: 'jug', name: 'jug' } }),
    ]))]
  },
  garden: async () => {
    const [bx, bz] = GARDEN.beds[0], r = rng(12), some = (l, tilt = 0.12) => l.map(([x, z, s]) => [[x, ground(x, z) - 0.02, z], [r(-tilt, tilt), r(6.28), r(-tilt, tilt)], s * r(0.85, 1.15)])
    return Promise.all([
      // ferns where it is damp and shaded, a low shrub or two against the fence, flowers round the feet of the trees, clover by the path
      many('fern', 'a', some([[-5.45, 7.5, 0.85], [-5.4, 12.6, 1], [5.35, 13.7, 0.95], [1.55, 14.95, 0.8], [-5.35, 3.4, 0.8]]), { out: true }), many('fern', 'b', some([[-5.5, 10.9, 0.9], [5.45, 9.9, 0.9], [0.4, 15.05, 0.85], [-4.6, 15.1, 1]]), { out: true }), many('fern', 'c', some([[-4.75, 6.3, 0.9], [4.6, 15, 1], [-5.3, 9.6, 1], [1.45, 8.95, 0.7]]), { out: true }),
      many('shrub', 'a', some([[-5.5, 5.1, 1.7], [5.5, 12.3, 1.6], [2.6, 15.1, 1.7], [-2.2, 15.15, 1.6]], 0.06), { out: true }), many('shrub', 'b', some([[-5.55, 14.1, 1.7], [5.5, 8.6, 1.5], [3.6, 15.1, 1.6], [-0.9, 15.15, 1.5]], 0.06), { out: true }),
      many('daisybush', 'a', some([[0.72, 8.35, 0.8], [1.5, 8.25, 0.7], [3.9, 11.5, 0.9], [-1.2, 6.9, 0.8], [2.3, 12.2, 0.8]]), { out: true }), many('daisybush', 'b', some([[0.85, 9, 0.9], [4.65, 12.2, 1], [-1.45, 7.05, 0.9], [2.55, 12.35, 0.9], [-0.6, 12.5, 0.9]]), { out: true }),
      many('sorrel', 'body', some([[0.95, 4.2, 1.1], [-0.35, 5.3, 1], [-0.5, 7.2, 1.2], [1.1, 10.6, 1.1], [0.95, 12.1, 1], [-0.75, 9.6, 1.1], [1.55, 6.6, 1]], 0.04), { out: true }),
      many('clay-pot', 'body', [[-1.35, 0.4, 1.5], [-1.85, 0.5, 1.1], [1.9, 0.45, 1.3], [-3.35, 0.42, 1.2]].map(([x, z, s], i) => [[x, 0.012, z], [0, i * 1.7, 0], s * 0.92]), { out: true }),
      // small pots nested and waiting, tools left on the edge of the first bed
      many('clay-pot', 'body', [[[2.34, 0.013, 0.34], [0, 1, 0], 0.62], [[2.34, 0.05, 0.342], [0, 2.4, 0], 0.62], [[2.34, 0.087, 0.34], [0, 4, 0.02], 0.62], [[2.56, 0.075, 0.4], [PI / 2, 0, 0.7], 0.55]], { out: true }),
      prop('trowel', { p: [bx - 0.42, 0.33, bz - 0.44], r: [0, PI / 2 + 0.12, 0], out: true, loose: { id: 'trowel', name: 'trowel' } }), prop('garden-gloves', { p: [bx - 0.02, 0.281, bz - 0.44], r: [0, 1.75, 0], out: true, s: 0.92, loose: { id: 'gloves', name: 'gardening gloves' } }),
      prop('broom', { p: [-1.62, 0.128, 0.24], r: [-0.13, 0.12, 0], out: true }),
    ])
  },
}
