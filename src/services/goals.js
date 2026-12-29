// Things to aim for. Three ready-made ones are dealt out each morning and tick themselves when you do them; the rest are your own words, once or again and again.
// Each is worth some coins, for the furniture shop. There are no streaks and no deadlines: whatever you don't get to is simply gone tomorrow, and costs nothing.
import { secureGet, savePersonal } from './storage'
import { purse } from './purse'

const WARM = ['tea', 'matcha', 'cocoa', 'milk']
export const CROPS = ['tomatoes', 'lettuce', 'carrots', 'apples', 'mangoes', 'strawberries', 'peppers', 'marigolds']
/** on: the event that counts. n: how many times. of: every one of these once. ok: only when this is true of it. */
export const READY = [
  { id: 'drink', text: 'Make something warm to drink', on: 'made', ok: (k) => WARM.includes(k), where: 'kitchen', at: 'cook' },
  { id: 'plant', text: 'Plant a seed in the garden', on: 'plant', where: 'garden' },
  { id: 'dip', text: 'Get into the pond', on: 'pond', where: 'garden', at: 'pond' },
  { id: 'fire', text: 'Light the fire and sit by it', on: 'fireside', where: 'living', at: 'fire' },
  { id: 'three', text: 'Pick three things from the garden', on: 'pick', n: 3, where: 'garden' },
  { id: 'water', text: 'Water all three beds', on: 'water', of: [0, 1, 2], where: 'garden' },
  { id: 'bath', text: 'Run a bath and get in', on: 'bath', where: 'bath', at: 'tub' },
  { id: 'watch', text: 'Watch the television from bed', on: 'watch', ok: (k) => k === 'bed', where: 'living', at: 'tv' },
  { id: 'page', text: 'Write a page in a diary', on: 'page', where: 'living', at: 'desk' },
  { id: 'worry', text: 'Burn a worry', on: 'burn', where: 'living', at: 'bowl' },
  { id: 'window', text: 'Write on the window', on: 'window', where: 'living', at: 'window' },
  { id: 'breathe', text: 'Take ten slow breaths on the mat outside', on: 'breath', n: 10, where: 'garden', at: 'mat' },
  { id: 'sleep', text: 'Sleep until the evening', on: 'slept', ok: (k) => k === 'evening', where: 'living', at: 'bed' },
  { id: 'swing', text: 'Swing on the porch for a while', on: 'swung', where: 'garden', at: 'swing' },
  { id: 'bounce', text: 'Jump on the bed until it throws you', on: 'bounce', where: 'living', at: 'bed' },
  { id: 'rest', text: 'Lie down and close your eyes', on: 'rest', where: 'living', at: 'bed' },
  { id: 'teeth', text: 'Brush your teeth', on: 'brush', where: 'bath', at: 'brush' },
  { id: 'dishes', text: 'Do the washing up', on: 'washed', n: 3, where: 'kitchen', at: 'kitchen-tap' },
  { id: 'glass', text: 'Drink a glass of water', on: 'drank', where: 'kitchen', at: 'dispenser' },
  { id: 'tidy', text: 'Sweep a floor with the broom', on: 'sweep', where: 'kitchen', at: 'cleaning' },
  { id: 'grow', text: 'Grow something from seed and pick it', on: 'harvest', long: true, where: 'garden' },
  { id: 'eatown', text: 'Eat something straight from the garden', on: 'eat', ok: (k) => k === 'garden', long: true, where: 'garden' },
  { id: 'views', text: 'See every view on the television', on: 'view', of: ['sea', 'forest', 'snow', 'lights', 'city', 'falls', 'clouds', 'dunes', 'kelp', 'orbit', 'train'], long: true, where: 'living', at: 'tv' },
  { id: 'cook', text: 'Make everything the kitchen can make', on: 'made', of: ['tea', 'matcha', 'lemon', 'cocoa', 'salad', 'yogurt', 'soup', 'ramen'], long: true, where: 'kitchen', at: 'cook' },
  { id: 'hob', text: 'Cook something on the hob and plate it up', on: 'cooked', where: 'kitchen', at: 'hob-0' },
  { id: 'clean', text: 'Clean five things in the house', on: 'clean', n: 5, where: 'kitchen', at: 'cleaning' },
  { id: 'laundry', text: 'Do the laundry and hang it out', on: 'hung', where: 'garden', at: 'washer-door' },
  { id: 'knit', text: 'Knit something and cast it off', on: 'knitted', long: true, where: 'living', at: 'knit' },
  { id: 'orchard', text: 'Pick one of everything that grows', on: 'pick', of: CROPS, long: true, where: 'garden' },
  { id: 'pets', text: 'Stroke the kitten, the rabbit and the puppy', on: 'stroked', of: ['kitten', 'rabbit', 'puppy'], where: 'living' },
  { id: 'cuddle', text: 'Pick up a pet and stroke it', on: 'cuddled', where: 'living' },
  { id: 'ribbon', text: 'Play with a pet and the ribbon', on: 'played', where: 'living' },
  { id: 'skip', text: 'Skip the rope twenty times', on: 'skipped', ok: (k) => k >= 20, where: 'garden', at: 'skip' },
  { id: 'cairn', text: 'Balance ten stones in Cairn', on: 'stones', ok: (k) => k >= 10, long: true, where: 'living', at: 'handheld' },
]
const BY = Object.fromEntries(READY.map((g) => [g.id, g]))
// The first three are a gentle first few minutes, all indoors: something warm, a pet, the fire.
const FIRST = ['drink', 'cuddle', 'fire'], START = { active: FIRST, daily: FIRST, day: '', got: {}, done: {}, own: [], show: true }
export const REPEATS = [['once', 'Once'], ['day', 'Every day'], ['weekdays', 'Monday to Friday'], ['week', 'Every week']]
export const today = (d = new Date()) => d.toLocaleDateString('en-CA')
/** The Monday of a week, as a date: two days are in the same week if this is the same. */
const week = (d) => { const q = new Date(d); q.setDate(q.getDate() - ((q.getDay() + 6) % 7)); return today(q) }
/** What a ready-made goal is worth: more if there is more to do. */
export const worth = (g) => (g.long ? 60 : (g.of?.length ?? g.n ?? 1) >= 3 ? 30 : 20)
/** What the game would give for a goal in your own words: things that take effort more than things that take a minute, and a weekly one more than a daily one. */
export function guess(text, repeat = 'once') {
  const t = text.toLowerCase(), k = /exercise|workout|gym|\brun\b|study|revise|homework|assignment|project|clean|laundry|cook|write|practi[cs]e|learn|deep/.test(t) ? 25 : /water|vitamin|stretch|bed|teeth|text|call|reply|tidy|breath|medicine/.test(t) ? 10 : 15
  return repeat === 'week' ? k * 2 : k
}
export const points = (o) => o.pts ?? guess(o.text, o.repeat)
/** Is it ticked, as of now? One that comes round again is unticked when its day or its week is over. */
export const ticked = (o, now = new Date()) => (!o.done ? 0 : !o.repeat || o.repeat === 'once' ? o.done : o.repeat === 'week' ? (week(o.done) === week(now) ? o.done : 0) : today(new Date(o.done)) === today(now) ? o.done : 0)
const due = (o, now = new Date()) => o.repeat !== 'weekdays' || (now.getDay() > 0 && now.getDay() < 6)
/** Three for a day, the same three all day long: one to make or do in the kitchen, one out of doors, one anywhere else. Never one you had yesterday. */
export function deal(day, not = []) {
  let h = 2166136261; for (const c of day) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0
  const roll = () => ((h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0) / 4294967296), free = READY.filter((g) => !g.long && !not.includes(g.id)), out = []
  for (const is of [(g) => g.where === 'kitchen', (g) => g.where === 'garden', (g) => g.where !== 'kitchen' && g.where !== 'garden']) { const l = free.filter(is); if (l.length) out.push(l[Math.floor(roll() * l.length)].id) }
  return out
}

class Goals {
  constructor() { this.s = START; this.key = null; this.listeners = new Set(); this.news = null }
  /** What has been written is as private as a diary, so it is kept the same way: encrypted, in this browser. */
  async load(key) {
    this.key = key; this.s = START
    if (key) try { this.s = { ...START, ...(await secureGet(key, 'goals', {})) } } catch (e) { console.error(e) }
    this.fresh(); this.#tell(); clearInterval(this.clock); this.clock = setInterval(() => this.fresh(), 30000) // midnight may come while you play
  }
  /** A new day: new ones are dealt out. The ones you chose yourself stay until you have done them. */
  fresh(now = today()) {
    const s = this.s; if (s.day === now) return
    if (!s.day && s.daily.every((id) => s.active.includes(id)) && !Object.keys(s.done).length) return this.#set({ day: now })
    const mine = s.active.filter((id) => !s.daily.includes(id) && !s.done[id]), daily = deal(now, [...mine, ...s.daily]), keep = (o) => Object.fromEntries(Object.entries(o).filter(([id]) => mine.includes(id)))
    this.#set({ day: now, daily, active: [...daily, ...mine], got: keep(s.got), done: keep(s.done) })
  }
  /** Not that one: another in its place. */
  swap(id) {
    const { daily, active } = this.s, rest = READY.filter((g) => !g.long && !active.includes(g.id)), kin = rest.filter((g) => g.where === BY[id].where), l = kin.length ? kin : rest, to = l[Math.floor(Math.random() * l.length)]?.id; if (!to || this.s.done[id]) return
    const put = (a) => a.map((q) => (q === id ? to : q)); this.#set({ daily: put(daily), active: put(active) })
  }
  subscribe(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn) }
  #tell() { this.listeners.forEach((fn) => fn(this.s)) }
  #set(p) {
    this.s = { ...this.s, ...p }; this.#tell()
    if (this.key) savePersonal(this.key, 'goals', this.s).catch(console.error)
  }
  /** Something happened in the house. Goals count from the day they are chosen, not before. */
  did(on, what) {
    purse.earn(on); this.seen?.(on); this.fresh()
    for (const id of this.s.active) {
      const g = BY[id]; if (!g || g.on !== on || this.s.done[id] || (g.ok && !g.ok(what)) || (g.of && !g.of.includes(what))) continue
      const got = [...new Set([...(this.s.got[id] ?? []), g.of ? what : (this.s.got[id]?.length ?? 0)])], full = got.length >= (g.of?.length ?? g.n ?? 1)
      this.#set({ got: { ...this.s.got, [id]: got }, ...(full ? { done: { ...this.s.done, [id]: Date.now() } } : {}) })
      if (full) { purse.add(worth(g)); this.listeners.forEach((fn) => fn(this.s, g.text, worth(g))) }
    }
  }
  far(id) { const g = BY[id], of = g?.of?.length ?? g?.n; return of > 1 ? [Math.min(of, this.s.got[id]?.length ?? 0), of] : null }
  choose(id) { const { [id]: _d, ...done } = this.s.done, { [id]: _g, ...got } = this.s.got; this.#set({ active: [...this.s.active.filter((x) => x !== id), id], done, got }) }
  drop(id) { this.#set({ active: this.s.active.filter((x) => x !== id) }) }
  /** One of your own, new or changed. pts: how many coins, or null for what the game thinks fair. */
  write({ id, text, repeat = 'once', pts = null }) {
    const q = { text: text.trim().slice(0, 90), repeat, pts: pts === null ? null : Math.min(100, Math.max(1, Math.round(pts))) }; if (!q.text) return
    this.#set({ own: id ? this.s.own.map((o) => (o.id === id ? { ...o, ...q } : o)) : [...this.s.own, { id: `own-${Date.now().toString(36)}`, done: 0, ...q }] })
  }
  /** Ticked by you, and paid. Unticked again, the coins go back. */
  tick(id) {
    const o = this.s.own.find((x) => x.id === id); if (!o) return
    const on = !ticked(o), n = on ? points(o) : o.paid ?? 0; this.#set({ own: this.s.own.map((x) => (x.id === id ? { ...x, done: on ? Date.now() : 0, paid: on ? n : 0 } : x)) }); purse.add(on ? n : -n)
    if (on) this.listeners.forEach((fn) => fn(this.s, o.text, n))
  }
  remove(id) { this.#set({ own: this.s.own.filter((x) => x.id !== id) }) }
  show(on) { this.#set({ show: on }) }
  /** What to put on screen: what you are in the middle of, then what you have just finished. */
  list() {
    const old = (o) => (!o.repeat || o.repeat === 'once') && o.done && today(new Date(o.done)) !== today()
    const all = [...this.s.own.filter((o) => due(o) && !old(o)).map((o) => ({ ...o, own: true, done: ticked(o), pts: points(o) })), ...this.s.active.filter((id) => BY[id]).map((id) => ({ id, text: BY[id].text, daily: this.s.daily.includes(id), pts: worth(BY[id]), done: this.s.done[id] ?? 0, far: this.far(id), where: BY[id].where, at: BY[id].at }))]
    return all.sort((a, b) => Boolean(a.done) - Boolean(b.done))
  }
}
export const goals = new Goals()
if (import.meta.env?.DEV && typeof window !== 'undefined') window.goals = goals
