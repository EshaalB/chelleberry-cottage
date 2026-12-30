// The blender beside the fridge: fruit, milk, yogurt or ice in, a cold drink out, poured into whichever clean glass you bring.
import * as THREE from 'three'
import { rng, box, cyl, lathe, tube, clamp, ease } from './geo'
import { kit } from './fittings'
import { point, worldBox } from './plan'

const AT = [0.235, 0.9, 1.87], MOST = 5, FOOT = 0.118, HIGH = 0.19 // where it stands, things at a time, where the jug sits, how deep it is
/** What goes in: [the word for it in a name, its colour]. No word: it changes the drink but does not name it. */
const MIX = { mangoes: ['mango', '#f0a637'], banana: ['banana', '#eedba6'], strawberries: ['strawberry', '#d9606a'], berries: ['berry', '#94385c'], peach: ['peach', '#f0b070'], orange: ['orange', '#f0a040'], apples: ['apple', '#e3d79a'], apple: ['apple', '#e3d79a'], kiwi: ['kiwi', '#a5ba5e'], pomegranate: ['pomegranate', '#a82a42'], pear: ['pear', '#e6dfa8'], lemon: ['lemon', '#efe29a'], dates: ['date', '#a1724c'], avocado: ['avocado', '#bccb80'], carrots: ['carrot', '#e88f45'], almonds: ['almond', '#dcc5a2'],
  milk: [null, '#f5efe3'], yogurt: [null, '#f7f2e8'], icecream: [null, '#fbedd0'], honey: [null, '#e9c27a'], sugar: [null, '#fbf8f0'], ice: [null, '#e6f0f2'], water: [null, '#dfe9ea'] }
/** What the recipe book offers to blend. */
export const BLENDS = {
  lassi: { name: 'Mango lassi', need: [['mangoes', 1, 'Drop in a mango', 'On the mango tree in the garden'], ['yogurt', 1, 'Spoon in yogurt', 'In the fridge'], ['ice', 1, 'Tip in some ice', 'Fill a glass with ice at the freezer door, or take the tray inside']] },
  dateshake: { name: 'Date shake', need: [['dates', 1, 'Shake in some dates', 'In the dresser'], ['milk', 1, 'Pour in milk', 'In the door of the fridge']] },
  berryshake: { name: 'Berry smoothie', need: [['berries', 1, 'Tip in some berries', 'In the fridge'], ['yogurt', 1, 'Spoon in yogurt', 'In the fridge']] },
}
/** What a loose thing would be in the blender, or null. */
export function blendKey(it) {
  if (!it || it.gone || it.stove || it.riders || it.baked || it.tool) return null
  if (it.in?.length) return ['ice', 'crushed'].includes(it.in[0][0]) ? 'ice' : null
  if (it.full > 0.02) return it.pail || it.brew || typeof it.white === 'string' ? null : it.white ? 'milk' : 'water'
  if (it.keep && (it.done ?? 0) >= it.keep) return null
  const k = (it.crop ?? it.id).replace(/-.*$/, ''); return MIX[k] ? k : null
}
const word = (l) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} and ${l.at(-1)}` : l[0])
/** Its name and colour, or null while there is nothing in it to make a drink of. */
export function blended(list) {
  const has = (k) => list.includes(k), fruit = [...new Set(list.map((k) => MIX[k][0]).filter(Boolean))], base = has('yogurt') ? 'lassi' : has('icecream') ? 'milkshake' : has('milk') ? 'shake' : null
  if (!fruit.length && !base) return null
  const c = new THREE.Color(0, 0, 0), t = new THREE.Color(); let n = 0; for (const k of list) { const w = MIX[k][0] ? 1 : ['ice', 'water', 'sugar'].includes(k) ? 0.12 : 0.55; c.add(t.set(MIX[k][1]).multiplyScalar(w)); n += w }
  return { name: fruit.length ? `${word(fruit)} ${base === 'lassi' && !has('mangoes') ? 'smoothie' : base ?? (has('water') ? 'juice' : 'smoothie')}` : { lassi: has('sugar') || has('honey') ? 'sweet lassi' : 'plain lassi', milkshake: 'vanilla milkshake', shake: 'cold milk' }[base], col: `#${c.multiplyScalar(1 / n).getHexString()}` }
}

export class Blender {
  constructor(w) { this.w = w; this.in = []; this.k = 0; this.done = null } // done: { name, col } once it has run. k: how full the jug is
  build(room, o) {
    if (room !== 'kitchen') return; const g = (this.g = new THREE.Group()), M = o.M; g.position.set(...AT); g.rotation.y = Math.PI / 2; o.root.add(g)
    g.add(kit(M, (K) => {
      K.add(lathe([[0, 0.004], [0.078, 0.004], [0.082, 0.012], [0.074, 0.075], [0.058, 0.108], [0.05, 0.112], [0, 0.112]], { seg: 40 }), 'enamel', '#e4dcc8'); K.add(cyl(0.08, 0.08, 0.008, 36), 'iron', '#2a2e31', { p: [0, 0.004, 0] })
      K.add(cyl(0.052, 0.052, 0.01, 36), 'steel', '#bfc3c6', { p: [0, 0.114, 0] }); K.add(new THREE.CylinderGeometry(0.019, 0.021, 0.014, 28).rotateX(Math.PI / 2 - 0.12), 'chrome', '#d5dad9', { p: [0, 0.046, 0.081] }); K.add(box(0.003, 0.014, 0.002, { r: 0 }), 'enamel', '#b5654a', { p: [0, 0.05, 0.0895] })
    }))
    const j = (this.jug = new THREE.Group()); j.position.y = FOOT; g.add(j)
    j.add(kit(M, (K) => {
      K.add(lathe([[0.042, 0], [0.046, 0.004], [0.064, 0.188], [0.067, 0.196], [0.0645, 0.197], [0.0615, 0.188], [0.0435, 0.008], [0, 0.007]], { seg: 40 }), 'glass', '#fff'); K.add(tube([[-0.06, 0.17, 0], [-0.1, 0.168, 0], [-0.104, 0.12, 0], [-0.092, 0.06, 0], [-0.05, 0.05, 0]], 0.0062, { seg: 24, rs: 10 }), 'glass', '#fff')
      K.add(cyl(0.047, 0.044, 0.014, 32), 'steel', '#bfc3c6', { p: [0, 0.002, 0] }); for (const a of [0, 1.57]) K.add(box(0.044, 0.0015, 0.009, { r: 0 }), 'chrome', '#d5dad9', { p: [0, 0.02, 0], r: [0.25, a, 0] })
    }))
    this.lid = kit(M, (K) => { K.add(cyl(0.066, 0.064, 0.014, 36), 'enamel', '#5f7a5c', { p: [0, 0.007, 0] }); K.add(cyl(0.022, 0.024, 0.018, 28), 'enamel', '#5f7a5c', { p: [0, 0.021, 0] }) }); this.lid.position.y = 0.195; j.add(this.lid)
    this.juice = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 36, 1).translate(0, 0.5, 0), new THREE.MeshStandardMaterial({ roughness: 0.3 })); j.add(this.juice)
    const r = rng(6); this.bits = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.0125, 1), new THREE.MeshStandardMaterial({ roughness: 0.55 }), MOST * 7); this.seat = [...Array(MOST * 7)].map((_, i) => [r(6.283), Math.sqrt(r()) * 0.034, 0.02 + Math.floor(i / 7) * 0.021 + r(0.014), r(0.8, 1.25)]); this.bits.frustumCulled = false; j.add(this.bits)
    g.traverse((m) => { m.userData.moves = true; if (m.isMesh) m.castShadow = m !== this.juice }); this.#show()
    this.T = { room: 'kitchen', stand: [1.1, AT[2]], target: worldBox('kitchen', [AT[0] - 0.09, 0.9, AT[2] - 0.1], [AT[0] + 0.09, 1.24, AT[2] + 0.1]), pet: g }
  }
  /** spin: how far the lumps have gone into the drink, 0 to 1. */
  #show(spin = this.done ? 1 : 0, turn = 0) {
    if (!this.g) return; const m = new THREE.Matrix4(), c = new THREE.Color(), wet = this.in.filter((k) => ['milk', 'yogurt', 'water', 'icecream'].includes(k)), mix = this.done ?? blended(this.in), y = this.done || spin ? this.k * spin + 0.12 * wet.length * (1 - spin) : 0.12 * wet.length, wide = (h) => 0.0425 + 0.0175 * h
    this.juice.visible = y > 0.01; if (y > 0.01) { this.juice.scale.set(wide(y * 0.7), Math.max(0.002, HIGH * 0.96 * y), wide(y * 0.7)); this.juice.position.y = 0.0085; this.juice.material.color.set(wet.length ? MIX[wet.at(-1)][1] : mix?.col ?? '#fff').lerp(c.set(mix?.col ?? '#fff'), spin) }
    const firm = this.done ? [] : this.in.filter((k) => !wet.includes(k)); this.bits.count = firm.length * 7; this.bits.visible = firm.length > 0 && spin < 0.98
    firm.forEach((k, i) => { for (let n = 0; n < 7; n++) { const [a, q, h, s] = this.seat[i * 7 + n], b = a + turn, z = s * (1 - spin); this.bits.setMatrixAt(i * 7 + n, m.makeScale(z, z * 0.8, z).setPosition(Math.cos(b) * q, h + wet.length * 0.012 + spin * 0.03 * Math.sin(b * 3), Math.sin(b) * q)); this.bits.setColorAt(i * 7 + n, c.set(MIX[k][1]).multiplyScalar(0.86 + 0.05 * (n % 4))) } })
    this.bits.instanceMatrix.needsUpdate = true; if (this.bits.instanceColor) this.bits.instanceColor.needsUpdate = true; this.w.dirty.add('kitchen'); this.w.wake()
  }
  things() {
    const w = this.w, H = w.hands, it = H.held?.it, T = this.T; if (!T || w.place !== 'kitchen' || H.busy || this.busy) return []
    const say = (label, go) => [Object.assign(T, { id: 'blender', bin: Boolean(it), label, do: go })], sip = (label, go) => (w.prompt === 'blender' ? [{ id: 'sip', now: true, extra: true, label, do: go }] : []), mix = blended(this.in)
    if (it) {
      if (this.done) return this.#takes(it) ? say(`Pour ${this.done.name} into the ${it.name}`, () => this.pour()) : []
      const k = blendKey(it); if (!k || this.in.length >= MOST) return []
      return say(it.keep || it.in?.length || it.full > 0.02 ? `Put some ${k === 'berries' ? 'berries' : k === 'icecream' ? 'ice cream' : k} in the blender` : `Put the ${it.name} in the blender`, () => this.put(it, k))
    }
    if (this.done) return [...say(`Pour a glass of ${this.done.name}`, () => this.pour()), ...sip('Rinse the blender out', () => this.empty())]
    if (mix) return [...say(`Blend a ${mix.name}`.replace(/ a (cold|[aeiou])/, (m, q) => (q === 'cold' ? ' some cold' : ` an ${q}`)), () => this.blend()), ...sip('Empty the blender', () => this.empty())]
    return [...say(this.in.length ? 'It needs fruit, milk or yogurt too' : 'Make a cold drink', () => w.hooks.say?.('Bring fruit, milk, yogurt or ice to the blender, then switch it on')), ...(this.in.length ? sip('Empty the blender', () => this.empty()) : [])]
  }
  #takes(it) { return ['glass', 'mug'].includes(it.dish) && it.g.userData.level && !(it.dirt > 0.02) && !(it.full > 0.02) && !it.in?.length }
  async #open(k) { const y = this.lid.position.y, to = k ? 0.3 : 0.195; await this.w.animate(0.28, (q) => { this.lid.position.set(-0.1 * (k ? ease(q) : 1 - ease(q)), y + (to - y) * ease(q), 0); this.w.wake() }, 'blend-lid') }
  /** Whole fruit drops in; what comes out of a jar, a bottle or a glass is tipped. */
  async put(it, k) {
    const w = this.w, H = w.hands; if (H.busy || this.busy) return; this.busy = true
    try {
      await this.#open(1); const over = [AT[0], AT[1] + 0.42, AT[2]], down = [AT[0], AT[1] + 0.2, AT[2]]
      if (it.keep || it.in?.length || it.full > 0.02) await H.tipInto(point('kitchen', over)); else { await H.over_(it, 'kitchen', [over, down]); it.crop || it.made ? H.lose(it) : H.shelve(it, 'eaten') }
      this.in.push(k); w.hooks.sound?.(k === 'ice' ? 'cubes' : 'soft'); this.#show(); await this.#open(0)
    } finally { this.busy = false; w.keep(); w.emit() }
  }
  async blend() {
    const w = this.w, mix = blended(this.in); if (!mix || this.busy) return; this.busy = true; w.emit(); w.hooks.sound?.('whirr'); this.k = clamp(0.34 + this.in.length * 0.13)
    try { await w.animate(3, (k) => { this.g.position.x = AT[0] + (w.calm ? 0 : Math.sin(k * 260) * 0.0007); this.#show(ease(Math.min(1, k * 1.25)), k * 46) }, 'blend') } finally { this.g.position.x = AT[0]; this.done = mix; this.busy = false; this.#show(); w.hooks.sound?.('done'); w.keep(); w.emit() }
  }
  /** With nothing in your hand it takes a clean glass from the shelf first, as the dispenser does. */
  async pour() {
    const w = this.w, H = w.hands; if (this.busy || H.busy) return; if (!H.held) { const c = H.clean(['glass', 'mug'], true); if (!c) return w.hooks.say?.('Every glass needs washing first'); this.busy = true; try { await H.take(c.id) } finally { this.busy = false } if (!H.held) return }
    const { it } = H.held, mix = this.done, root = w.rooms.kitchen.root, spot = [AT[0] + 0.2, AT[1], AT[2]], j = this.jug; this.busy = true
    const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.0055, 0.0042, 1, 12).translate(0, -0.5, 0), new THREE.MeshStandardMaterial({ color: mix.col, roughness: 0.3 })); stream.visible = false; root.add(stream)
    try {
      await H.under(it, [[spot[0] + 0.12, spot[1] + 0.08, spot[2]], spot], async (level) => {
        await this.#open(1); const move = (k) => { const q = ease(k); j.position.set(0, FOOT + q * 0.15, 0.055 * q); j.rotation.x = 1.02 * q; w.wake() }
        await w.animate(0.6, move, 'blend-tip'); this.g.updateWorldMatrix(true, true); const lip = root.worldToLocal(j.localToWorld(new THREE.Vector3(0, 0.196, 0.066))); stream.position.set(spot[0], lip.y, spot[2]); stream.visible = true; w.hooks.sound?.('pour', { dur: 1.5, gain: 0.5 }); const f = this.k
        await w.animate(1.6, (k) => { level(Math.max(0.011, 0.88 * k), mix); stream.scale.y = Math.max(0.01, lip.y - spot[1] - it.tall * (0.12 + 0.75 * k)); this.k = Math.max(0, f - 0.3 * k); this.#show() }, 'pour'); stream.visible = false
        await w.animate(0.5, (k) => move(1 - k), 'blend-tip'); await this.#open(0)
      })
      w.recipe.poured?.(it)
    } finally { j.position.set(0, FOOT, 0); j.rotation.x = 0; stream.removeFromParent(); stream.geometry.dispose(); stream.material.dispose(); this.busy = false; if (this.k < 0.08) { this.in = []; this.done = null; this.k = 0 } this.#show(); w.keep(); w.emit() }
  }
  empty() { this.in = []; this.done = null; this.k = 0; this.#show(); this.w.hooks.sound?.('pour', { dur: 0.8, gain: 0.35 }); this.w.keep(); this.w.emit() }
  save() { return { in: this.in, k: +this.k.toFixed(2), ran: Boolean(this.done) } }
  restore(s) { this.in = Array.isArray(s?.in) ? s.in.filter((k) => Object.hasOwn(MIX, k)).slice(0, MOST) : []; this.k = this.in.length ? clamp(Number(s?.k) || 0) : 0; this.done = s?.ran && this.k > 0 ? blended(this.in) : null; this.#show() }
}
