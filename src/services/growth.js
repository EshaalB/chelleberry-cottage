// What is planted where, and how far along it is. Everything grows by the clock, so it goes on while the page is shut,
// and faster for being watered or rained on. One entry for each plant; each fruit is picked, and comes back, by itself.
export const HOURS = { marigolds: 1, lettuce: 2, strawberries: 3, carrots: 4, tomatoes: 5, peppers: 6 }
/** How long a picked one takes to come back. Lettuces and carrots come up whole, and leave the soil free. */
const AGAIN = { marigolds: 1, strawberries: 1.5, tomatoes: 2, peppers: 3, apples: 6, mangoes: 8 }
export const COUNT = { tomatoes: 5, strawberries: 5, peppers: 3, marigolds: 3, lettuce: 1, carrots: 1 }
export const ONE = { tomatoes: 'tomato', lettuce: 'lettuce', carrots: 'carrot', apples: 'apple', strawberries: 'strawberry', peppers: 'pepper', marigolds: 'marigold', mangoes: 'mango' }
export const APPLES = 12, MANGOES = 9, PLOTS = 8, BEDS = 3
const WET = 20 * 6e4, H = 36e5
const old = (c) => ({ c, at: 0, extra: 0, picked: {} })
export const START = { v: 3, wet: {}, rained: null, tree: {}, plots: Object.fromEntries([
  [], // yours to fill
  ['tomatoes', 'tomatoes', 'tomatoes', 'marigolds', 'strawberries', 'strawberries', 'strawberries', 'marigolds'],
  ['carrots', 'carrots', 'peppers', 'peppers', 'lettuce', 'lettuce', 'lettuce', 'carrots'],
].flatMap((b, i) => b.map((c, n) => [`${i}-${n}`, c]).filter(([, c]) => c).map(([id, c]) => [id, old(c)]))) }
const kept = (g) => Object.fromEntries(Object.entries(g.plots).filter(([, p]) => p.at > 0))
/** The first version was three whole beds, and starts again. The second had something growing in the first bed: that is cleared for you, but whatever you sowed yourself stays where it is. */
export const settled = (g) => (!g?.plots || !g.wet ? START : g.v === 3 ? g : g.v === 2 ? { ...g, v: 3, plots: { ...START.plots, ...kept(g) } } : START)
/** The next free place, your own bed first. */
export const free = (g) => Array.from({ length: BEDS * PLOTS }, (_, i) => `${Math.floor(i / PLOTS)}-${i % PLOTS}`).find((id) => !g.plots[id])

const clamp = (v) => Math.min(1, Math.max(0, v)), whole = (c) => COUNT[c] === 1
/** How far everything is, 0 to 1: { plots: { '0-3': { c, k, fruit: [] } }, tree: [] } */
export function growth(g, now = Date.now()) {
  const plots = {}
  for (const [id, p] of Object.entries(g.plots)) {
    const k = clamp(((now - p.at) / H + p.extra) / HOURS[p.c])
    plots[id] = { c: p.c, k, fruit: Array.from({ length: COUNT[p.c] }, (_, i) => (whole(p.c) ? k : p.picked[i] ? clamp((now - p.picked[i]) / H / AGAIN[p.c]) : clamp((k - 0.55 - i * 0.03) / 0.33))) }
  }
  const hang = (n, was, again) => Array.from({ length: n }, (_, i) => (was?.[i] ? clamp((now - was[i]) / H / again) : 1))
  return { plots, tree: hang(APPLES, g.tree, AGAIN.apples), mango: hang(MANGOES, g.mango, AGAIN.mangoes) }
}
/** Hours until something here can be picked. */
export function wait(g, id, now = Date.now()) {
  const p = g.plots[id]; if (!p) return 0
  const k = growth(g, now).plots[id]
  return k.k < 1 ? (1 - k.k) * HOURS[p.c] : Math.min(...k.fruit.map((f) => (1 - f) * (AGAIN[p.c] ?? 0)))
}
export const sow = (g, id, c, now = Date.now()) => ({ ...g, plots: { ...g.plots, [id]: { c, at: now, extra: 0, picked: {} } } })
export const clear = (g, id) => { const { [id]: _, ...plots } = g.plots; return { ...g, plots } }
export function pick(g, id, i, now = Date.now()) {
  if (id === 'tree' || id === 'mango') return { ...g, [id]: { ...g[id], [i]: now } }
  const p = g.plots[id]; if (!p) return g
  return whole(p.c) ? clear(g, id) : { ...g, plots: { ...g.plots, [id]: { ...p, picked: { ...p.picked, [i]: now } } } }
}
const push = (g, share, hit) => Object.fromEntries(Object.entries(g.plots).map(([id, p]) => [id, hit(id) ? { ...p, extra: p.extra + HOURS[p.c] * share, picked: Object.fromEntries(Object.entries(p.picked).map(([i, t]) => [i, t - AGAIN[p.c] * share * H])) } : p]))
export const damp = (g, bed, now = Date.now()) => now - (g.wet[bed] ?? 0) < WET
/** Water counts once the soil has dried again, about twenty minutes; rain once a day, for everything. */
export const water = (g, bed, now = Date.now()) => (damp(g, bed, now) ? g : { ...g, wet: { ...g.wet, [bed]: now }, plots: push(g, 0.25, (id) => id[0] === String(bed)) })
export const rain = (g, day) => (g.rained === day ? g : { ...g, rained: day, plots: push(g, 0.25, () => true) })
