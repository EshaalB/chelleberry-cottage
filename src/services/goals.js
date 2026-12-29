// Things to aim for. Some are ready-made and tick themselves when you do them; the rest are your own words.
// There are no points, no streaks and no deadlines: a goal waits as long as it likes, and can be put away undone.
import { secureGet, savePersonal } from './storage'
import { purse, GOAL } from './purse'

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
  { id: 'lookout', text: 'Climb to the lookout', on: 'lookout', where: 'porch', at: 'climb-up' },
  { id: 'clearing', text: 'Climb down to the clearing', on: 'clearing', where: 'porch', at: 'climb-down' },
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
  { id: 'cairn', text: 'Balance ten stones in Cairn', on: 'stones', ok: (k) => k >= 10, long: true, where: 'living', at: 'handheld' },
]
const BY = Object.fromEntries(READY.map((g) => [g.id, g]))
// The first three are a gentle first few minutes, all indoors: something warm, a pet, the fire.
const START = { active: ['drink', 'cuddle', 'fire'], got: {}, done: {}, own: [], show: true }

class Goals {
  constructor() { this.s = START; this.key = null; this.listeners = new Set(); this.news = null }
  /** What has been written is as private as a diary, so it is kept the same way: encrypted, in this browser. */
  async load(key) {
    this.key = key; this.s = START
    if (key) try { this.s = { ...START, ...(await secureGet(key, 'goals', {})) } } catch (e) { console.error(e) }
    this.#tell()
  }
  subscribe(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn) }
  #tell() { this.listeners.forEach((fn) => fn(this.s)) }
  #set(p) {
    this.s = { ...this.s, ...p }; this.#tell()
    if (this.key) savePersonal(this.key, 'goals', this.s).catch(console.error)
  }
  /** Something happened in the house. Goals count from the day they are chosen, not before. */
  did(on, what) {
    purse.earn(on)
    for (const id of this.s.active) {
      const g = BY[id]; if (!g || g.on !== on || this.s.done[id] || (g.ok && !g.ok(what)) || (g.of && !g.of.includes(what))) continue
      const got = [...new Set([...(this.s.got[id] ?? []), g.of ? what : (this.s.got[id]?.length ?? 0)])], full = got.length >= (g.of?.length ?? g.n ?? 1)
      this.#set({ got: { ...this.s.got, [id]: got }, ...(full ? { done: { ...this.s.done, [id]: Date.now() } } : {}) })
      if (full) purse.add(GOAL)
      if (full) this.listeners.forEach((fn) => fn(this.s, g.text))
    }
  }
  far(id) { const g = BY[id], of = g?.of?.length ?? g?.n; return of > 1 ? [Math.min(of, this.s.got[id]?.length ?? 0), of] : null }
  choose(id) { const { [id]: _d, ...done } = this.s.done, { [id]: _g, ...got } = this.s.got; this.#set({ active: [...this.s.active.filter((x) => x !== id), id], done, got }) }
  drop(id) { this.#set({ active: this.s.active.filter((x) => x !== id) }) }
  add(text) { this.#set({ own: [...this.s.own, { id: `own-${Date.now().toString(36)}`, text: text.trim().slice(0, 90), done: 0 }] }) }
  tick(id) {
    const o = this.s.own.find((x) => x.id === id)
    this.#set({ own: this.s.own.map((x) => (x.id === id ? { ...x, done: x.done ? 0 : Date.now() } : x)) })
    if (o && !o.done) this.listeners.forEach((fn) => fn(this.s, o.text))
  }
  remove(id) { this.#set({ own: this.s.own.filter((x) => x.id !== id) }) }
  show(on) { this.#set({ show: on }) }
  /** What to put on screen: what you are in the middle of, then what you have just finished. */
  list() {
    const all = [...this.s.own.map((o) => ({ ...o, own: true })), ...this.s.active.filter((id) => BY[id]).map((id) => ({ id, text: BY[id].text, done: this.s.done[id] ?? 0, far: this.far(id), where: BY[id].where, at: BY[id].at }))]
    return all.sort((a, b) => Boolean(a.done) - Boolean(b.done))
  }
}
export const goals = new Goals()
if (import.meta.env?.DEV && typeof window !== 'undefined') window.goals = goals
