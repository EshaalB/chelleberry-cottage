import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
registerHooks({ resolve(s, c, next) { try { return next(s, c) } catch (e) { if (s[0] === '.') return next(s + '.js', c); throw e } } }) // the game leaves the ending off, as its bundler allows
const store = new Map(); globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) }; globalThis.setInterval = () => 0
const { goals, deal, ticked, points, guess, READY, today } = await import('../src/services/goals.js'), { purse } = await import('../src/services/purse.js')
const days = Array.from({ length: 60 }, (_, i) => today(new Date(2027, 0, 1 + i))); let was = [], seen = new Set()
for (const d of days) { const l = deal(d, was); assert.equal(l.length, 3); assert.equal(new Set(l).size, 3); assert.deepEqual(l, deal(d, was)); assert(!l.some((x) => was.includes(x))); l.forEach((x) => seen.add(x)); was = l }
assert(seen.size > 18, `only ${seen.size} different goals in two months`)
await goals.load(null); assert.deepEqual(goals.s.active, ['drink', 'cuddle', 'fire']); assert.equal(goals.s.day, today())
goals.choose('grow'); const n0 = purse.get().n; goals.did('made', 'tea'); assert(goals.s.done.drink); assert(purse.get().n >= n0 + 20)
goals.fresh('2030-01-02'); assert(goals.s.active.includes('grow'), 'what you chose stays'); assert(!goals.s.active.includes('drink') || goals.s.daily.includes('drink')); assert.equal(goals.s.daily.length, 3); assert(!goals.s.done.drink)
const id = goals.s.daily[0]; goals.swap(id); assert(!goals.s.daily.includes(id)); assert.equal(new Set(goals.s.active).size, goals.s.active.length)
goals.write({ text: 'Drink water', repeat: 'day', pts: 40 }); const o = goals.s.own[0], a = purse.get().n; goals.tick(o.id); assert.equal(purse.get().n, a + 40); goals.tick(o.id); assert.equal(purse.get().n, a)
goals.write({ ...o, pts: null }); assert.equal(points(goals.s.own[0]), guess('Drink water', 'day'))
const at = new Date(2027, 0, 4, 22).getTime(); assert(ticked({ done: at, repeat: 'day' }, new Date(2027, 0, 4, 23))); assert(!ticked({ done: at, repeat: 'day' }, new Date(2027, 0, 5, 1)))
assert(ticked({ done: at, repeat: 'week' }, new Date(2027, 0, 10, 23))); assert(!ticked({ done: at, repeat: 'week' }, new Date(2027, 0, 11, 1))); assert(ticked({ done: at, repeat: 'once' }, new Date(2028, 0, 1)))
assert(READY.every((g) => g.where)); console.log('Goals passed')
