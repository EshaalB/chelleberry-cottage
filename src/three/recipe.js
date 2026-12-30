// A recipe you are following: what is done, what comes next and where that is. Worked out from the pans and the food as they stand, so doing things in another order is fine.
import * as THREE from 'three'
import { HOB } from './plan'
import { cooks } from './cook'
import { point } from './plan'
import { THINGS } from './things'
import { BLENDS, blendKey } from './blender'

/** need: [what, how many, the words for it, where it is kept]. */
export const RECIPES = {
  chai: { name: 'Chai', into: 'pot', wet: true, on: 'mug', serve: 'Pour it into a clean mug', need: [['tea', 1, 'Shake in some tea leaves', 'In the tin in the spice cabinet'], ['cardamom', 1, 'Add cardamom', 'In the spice cabinet by the hob'], ['sugar', 1, 'Add sugar', 'In the spice cabinet by the hob'], ['milk', 1, 'Pour in milk', 'In the door of the fridge']] },
  qeema: { name: 'Qeema aloo', into: 'pan', on: 'bowl', gives: 'qeema', need: [['mince', 1, 'Empty in the minced beef', 'In the fridge, over the vegetables'], ['onion', 1, 'Slice in an onion', 'At the bottom of the fruit stand'], ['potato', 1, 'Slice in a potato', 'At the bottom of the fruit stand'], ['tomatoes', 1, 'Slice in a tomato', 'In the vegetable drawer of the fridge'], ['spice', 1, 'Shake in garam masala', 'In the spice cabinet by the hob']] },
  karahi: { name: 'Chicken karahi', into: 'pan', on: 'bowl', gives: 'karahi', need: [['chicken', 1, 'Empty in the chicken', 'In the fridge, over the vegetables'], ['tomatoes', 2, 'Slice in two tomatoes', 'In the vegetable drawer of the fridge'], ['spice', 1, 'Shake in garam masala', 'In the spice cabinet by the hob']] },
  daal: { name: 'Daal', into: 'pot', wet: true, on: 'bowl', gives: 'daal', need: [['lentils', 1, 'Shake in some lentils', 'In the spice cabinet by the hob'], ['onion', 1, 'Slice in an onion', 'At the bottom of the fruit stand'], ['tomatoes', 1, 'Slice in a tomato', 'In the vegetable drawer of the fridge'], ['spice', 1, 'Shake in garam masala', 'In the spice cabinet by the hob']] },
  biryani: { name: 'Chicken biryani', into: 'pot', wet: true, on: 'bowl', gives: 'biryani', need: [['chicken', 1, 'Empty in the chicken', 'In the fridge, over the vegetables'], ['rice', 1, 'Shake in some rice', 'In the spice cabinet by the hob'], ['onion', 1, 'Slice in an onion', 'At the bottom of the fruit stand'], ['spice', 1, 'Shake in garam masala', 'In the spice cabinet by the hob']] },
  tomato: { name: 'Tomato soup', into: 'pot', wet: true, on: 'bowl', need: [['tomatoes', 2, 'Slice in two tomatoes', 'In the vegetable drawer of the fridge'], ['onion', 1, 'Slice in an onion', 'At the bottom of the fruit stand']] },
  corn: { name: 'Chicken corn soup', into: 'pot', wet: true, on: 'bowl', need: [['chicken', 1, 'Empty in the chicken', 'In the fridge, over the vegetables'], ['corn', 1, 'Shake in some sweetcorn', 'In the freezer'], ['carrots', 1, 'Slice in a carrot', 'In the vegetable drawer of the fridge']] },
  eggs: { name: 'Fried eggs', into: 'pan', on: 'plate', need: [['egg', 2, 'Crack in two eggs', 'In the box in the fridge']] },
  fry: { name: 'Fried vegetables', into: 'pan', on: 'plate', need: [['onion', 1, 'Slice in an onion', 'At the bottom of the fruit stand'], ['tomatoes', 1, 'Slice in a tomato', 'In the vegetable drawer of the fridge'], ['peppers', 1, 'Slice in a pepper', 'In the vegetable drawer of the fridge']] },
  soup: { name: 'Carrot and lentil soup', into: 'pot', wet: true, on: 'bowl', need: [['lentils', 1, 'Shake in some lentils', 'In a jar in the spice cabinet'], ['carrots', 1, 'Slice in a carrot', 'In the vegetable drawer of the fridge'], ['onion', 1, 'Slice in an onion', 'At the bottom of the fruit stand']] },
  rice: { name: 'Rice and chickpeas', into: 'pot', wet: true, on: 'bowl', need: [['rice', 1, 'Shake in some rice', 'In a jar in the spice cabinet'], ['chickpeas', 1, 'Empty in a tin of chickpeas', 'In the food cupboard, next to the pans']] },
}
const box = (id) => { const t = THINGS.find((q) => q.room === 'kitchen' && q.id === id); return t?.box ? point('kitchen', t.box[0].map((v, i) => (v + t.box[1][i]) / 2)) : null }
const canvas = (n) => { const c = Object.assign(document.createElement('canvas'), { width: n, height: n }), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthTest: false, depthWrite: false })); s.userData.air = s.userData.moves = true; s.raycast = () => {}; s.renderOrder = 20; s.visible = false; s.q = c.getContext('2d'); return s }
const NONE = 'None left. There’ll be more tomorrow'

export class Recipe {
  constructor(w) { this.w = w; this.id = null; this.end = null }
  start(id) { this.id = id; this.end = this.over = null; this.n = -1; this.w.emit() }
  stop() { this.id = this.end = null; if (this.dot) this.dot.visible = false; this.w.emit() }
  get now() { return RECIPES[this.id] ?? BLENDS[this.id] ?? null }
  #vessel() {
    const H = this.w.hands, R = this.now, all = [...H.items.values()].filter((i) => i.stove && i.id.startsWith(R.into) && !i.gone && (i.room === 'kitchen' || H.held?.it === i))
    return all.sort((a, b) => (b.in?.length ? 4 : 0) + (H.ringOf(b) >= 0 ? 2 : 0) + (H.held?.it === b ? 1 : 0) - ((a.in?.length ? 4 : 0) + (H.ringOf(a) >= 0 ? 2 : 0) + (H.held?.it === a ? 1 : 0)))[0]
  }
  /** What is still to do: [{ text, note, ok, k, at }]. k: how far along, 0 to 1. at: a place in the world. */
  steps() {
    const R = this.now, w = this.w, H = w.hands; if (!R) return []
    if (BLENDS[this.id]) return this.#blending()
    const v = this.#vessel(), held = H.held?.it, ring = v ? H.ringOf(v) : -1, lit = ring >= 0 && w.on_[`hob-${ring}`], list = v?.in ?? [], low = list.length ? Math.min(...list.map((q) => q[1])) : 0, over = (it) => this.#over(it)
    const near = (f) => this.#near(f), free = HOB.findIndex((_, i) => !H.onRing(i)), hob = point('kitchen', [HOB[Math.max(0, free)][2], 0.95, -HOB[Math.max(0, free)][1]])
    const burning = HOB.findIndex((_, i) => w.on_[`hob-${i}`]); if (this.end) return [...R.need.map(([, , text]) => ({ text, ok: true })), { text: `Cook it and serve it`, ok: true }, { text: 'Turn the ring off', ok: burning < 0, at: burning < 0 ? null : H.onRing(burning) ? over(H.onRing(burning)) : point('kitchen', [HOB[burning][2], 0.95, -HOB[burning][1]]) }]
    const out = []
    if (R.wet) out.push({ text: `Fill the ${R.into} at the tap`, note: held === v ? 'Point at the sink' : `Pick the ${R.into} up first`, ok: v?.full > 0.02 || list.some((q) => q[0] === R.gives), at: held === v ? box('kitchen-tap') : over(v) })
    out.push({ text: `Stand the ${R.into} on the hob`, ok: ring >= 0, at: held === v ? hob : over(v) })
    for (const [k, n, text, note] of R.need) { const got = R.gives && list.some((q) => q[0] === R.gives) ? n : Math.min(n, list.filter((q) => q[0] === k).length), mine = held && cooks(held) === k, spot = near((i) => i !== held && cooks(i) === k); out.push({ text, note: mine ? `Point at the ${R.into}` : held && got < n ? `Put the ${held.name} down first` : spot ? note : NONE, ok: got >= n, far: n > 1 ? `${got} of ${n}` : null, at: mine ? over(v) : spot }) }
    out.push({ text: 'Light the ring under it', note: `Point at the ${R.into} and press ${held ? 'E' : 'F'}`, ok: Boolean(lit) || low >= 0.75, at: over(v) })
    out.push({ text: 'Let it cook', note: low > 1.3 ? 'It’s catching. Serve it now' : 'You’ll hear it', ok: low >= 1, k: Math.min(1, low), at: over(v) })
    const ready = held && (R.on === 'mug' ? ['mug', 'glass', 'cup'] : [R.on, 'plate', 'bowl']).includes(held.dish) && !(held.dirt > 0.02)
    out.push({ text: R.serve ?? (R.on === 'bowl' ? 'Serve it into a clean bowl' : `Serve it onto a clean ${R.on}`), note: ready ? `Point at the ${R.into}` : held ? `Put the ${held.name} down first` : `Pick up a ${R.on}`, ok: false, at: ready ? over(v) : near((i) => i.dish === R.on && !(i.dirt > 0.02) && !i.in?.length) })
    return out
  }
  /** Where a thing is, or the door it is behind. */
  #over(it) { return (it?.shut && !(this.w.parts[it.shut]?.k > 0.6) ? box(it.shut) : it?.mid) ?? null }
  /** The nearest thing of a kind, those in plain sight first. */
  #near(f) { const m = this.w.me, l = [...this.w.hands.items.values()].filter((i) => i.room === 'kitchen' && !i.gone && f(i)); return this.#over(l.sort((a, b) => Boolean(a.shut) - Boolean(b.shut) || Math.hypot(a.mid.x - m.x, a.mid.z - m.z) - Math.hypot(b.mid.x - m.x, b.mid.z - m.z))[0]) }
  /** The same list for a drink from the blender. */
  #blending() {
    const { need } = this.now, B = this.w.jug, held = this.w.hands.held?.it, at = B.T?.target.getCenter(new THREE.Vector3()), all = Boolean(this.end) // it has been poured
    const out = need.map(([k, n, text, note]) => { const mine = held && blendKey(held) === k, spot = k === 'ice' ? box('freezer') : this.#near((i) => i !== held && blendKey(i) === k); return { text, note: mine ? 'Point at the blender' : held ? `Put the ${held.name} down first` : spot || k === 'mango' ? note : NONE, ok: all || B.in.includes(k), at: mine ? at : spot } })
    return [...out, { text: 'Switch the blender on', note: held ? `Put the ${held.name} down first` : 'Point at the blender', ok: all || Boolean(B.done), at }, { text: 'Pour it into a clean glass', note: 'Point at the blender', ok: all, at }]
  }
  /** A drink has come out of the blender. */
  poured(it) { const R = BLENDS[this.id]; this.cheer(it.mid); if (R) { this.end = 'good'; this.w.hooks.did?.('blended', this.id); this.w.hooks.say?.(`${R.name}, cold and ready`, 'good') } this.w.emit() }
  next() { return this.steps().find((s) => !s.ok) }
  /** It is on the plate. How did it come out? */
  served(list, it) {
    const w = this.w, bad = list.some(([, d]) => d > 1.55), raw = list.some(([, d]) => d < 0.75), R = this.now, mine = R && (R.gives && list.some((q) => q[0] === R.gives) || R.need.every(([k, n]) => list.filter((q) => q[0] === k).length >= n))
    const success = !bad && !raw
    const message = bad ? 'Burnt at the edges. A lower ring or a shorter wait next time'
      : raw ? 'Still undercooked. Give it more time on the hob next time'
        : mine ? `${R.name}, cooked just right` : 'Cooked just right'
    w.hooks.say?.(message, success ? 'good' : 'bad')
    w.hooks.sound?.(success ? 'done' : 'knock')
    if (success) {
      w.hooks.did?.('cooked', mine ? this.id : undefined)
      this.cheer(it.mid)
    }
    if (mine) this.end = success ? 'good' : 'bad'
    w.emit()
  }
  /** Something came out well: a soft ring of light opens where it is. */
  cheer(p) {
    const w = this.w, G = (this.ring ??= canvas(128)), sc = w.rooms[w.eyeRoom]?.scene; if (!sc) return; if (!G.k) { G.k = 1; const q = G.q, g = q.createRadialGradient(64, 64, 20, 64, 64, 62); g.addColorStop(0, 'rgba(255,214,140,0)'); g.addColorStop(0.7, 'rgba(255,214,140,.9)'); g.addColorStop(1, 'rgba(255,214,140,0)'); q.fillStyle = g; q.fillRect(0, 0, 128, 128); for (let i = 0; i < 10; i++) { const a = i * 0.628; q.fillStyle = '#fff1cf'; q.beginPath(); q.arc(64 + Math.cos(a) * 52, 64 + Math.sin(a) * 52, i % 2 ? 2.4 : 3.8, 0, 7); q.fill() } G.material.map.needsUpdate = true }
    sc.add(G); G.position.copy(p); G.position.y += 0.06; G.visible = true; w.animate(w.calm ? 0.4 : 1.1, (k) => { G.scale.setScalar(w.calm ? 0.3 : 0.1 + 0.42 * (1 - (1 - k) ** 3)); G.material.opacity = 1 - k * k; G.material.rotation = k * 0.5; if (k >= 1) G.visible = false; w.wake() }, 'cheer')
  }
  /** A small clock over what is cooking: it fills to green, and then goes amber and red. text: a word in the middle instead of a tick. */
  dial(it, low, high, text) {
    const D = (it.dial ??= canvas(96)), k = Math.round((high > 1 ? 1 + Math.min(1, high - 1) : low) * 50) / 50, sc = this.w.rooms.kitchen.scene; if (D.parent !== sc) sc.add(D)
    D.visible = this.w.place === 'kitchen' && !this.w.shot && it.room === 'kitchen'; D.position.set(it.mid.x, it.box.max.y + 0.13, it.mid.z); D.scale.setScalar(text ? 0.13 : 0.075); if (D.k === (text ?? k)) return
    D.k = text ?? k; const q = D.q; q.clearRect(0, 0, 96, 96); q.lineWidth = 13; q.lineCap = 'round'; q.beginPath(); q.arc(48, 48, 44, 0, 7); q.fillStyle = 'rgba(38,28,24,.82)'; q.fill(); q.strokeStyle = 'rgba(255,244,226,.2)'; q.beginPath(); q.arc(48, 48, 29, 0, 7); q.stroke()
    q.strokeStyle = k > 1.5 ? '#d8472f' : k > 1.2 ? '#e79a35' : k >= 0.98 ? '#8fbf6a' : '#f2cf8d'; q.beginPath(); q.arc(48, 48, 29, -Math.PI / 2, -Math.PI / 2 + Math.max(0.02, Math.min(1, k)) * Math.PI * 1.999); q.stroke()
    if (text) { q.fillStyle = '#fff4e2'; q.font = '700 21px sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(text, 50, 50) } else if (k >= 0.98) { q.lineWidth = 8; q.strokeStyle = '#fff4e2'; q.beginPath(); if (k > 1.3) { q.moveTo(48, 36); q.lineTo(48, 51); q.moveTo(48, 61); q.lineTo(48, 61.5) } else { q.moveTo(38, 49); q.lineTo(45, 56); q.lineTo(58, 41) } q.stroke() }
    D.material.map.needsUpdate = true
  }
  /** The next thing has a small arrow over it. A step done makes a small sound. */
  step(dt) {
    const w = this.w; for (const it of w.hands.items.values()) if (it.dial?.visible && !(it.in?.length && it.hot > 0.05)) it.dial.visible = false
    if (!this.id) { if (w.on_['at:book'] || !w.rooms.kitchen?.ready) { if (this.dot) this.dot.visible = false; return } this.at = w.place === 'kitchen' && !w.hands.held ? point('kitchen', [3.5, 1.0, 0.18]) : null } // not opened yet: point it out
    else if ((this.t = (this.t ?? 0) - dt) < 0) {
      this.t = 0.2; const s = this.steps(), done = s.filter((q) => q.ok).length; this.at = w.place === 'kitchen' ? s.find((q) => !q.ok)?.at : null
      if (this.n >= 0 && done > this.n && !this.end) w.hooks.sound?.('tick-off'); if (done !== this.n) { this.n = done; w.emit() }
      const c = s.find((q) => !q.ok && q.k !== undefined)?.k, p = c === undefined ? -1 : Math.floor(c * 25); if (p !== this.p) { this.p = p; w.emit() }
      if (this.end && s.every((q) => q.ok)) { this.over = (this.over ?? 8) - 0.2; if (this.over < 0) { this.over = null; return this.stop() } }
    }
    const D = (this.dot ??= canvas(64)); if (!D.k) { D.k = 1; const q = D.q; q.beginPath(); q.moveTo(8, 14); q.lineTo(56, 14); q.lineTo(32, 52); q.closePath(); q.lineJoin = 'round'; q.lineWidth = 9; q.strokeStyle = '#2b201b'; q.stroke(); q.fillStyle = '#ffd98f'; q.fill(); D.material.map.needsUpdate = true; D.scale.setScalar(0.06) }
    const sc = w.rooms.kitchen?.scene; D.visible = Boolean(this.at && sc && !w.shot && !w.seat); if (!D.visible) return; if (D.parent !== sc) sc.add(D)
    D.position.copy(this.at); D.position.y += 0.19 + (w.calm ? 0 : Math.sin(performance.now() / 260) * 0.014); w.wake()
  }
}
