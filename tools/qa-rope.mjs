import assert from 'node:assert/strict'
import { Rope, coins, AIR } from '../src/services/rope.js'
// jumping just before it comes counts, one each time; doing nothing ends it at the third trip
for (const hz of [20, 60, 165]) {
  const R = new Rope(false); let n = 0
  while (R.time < 30 && !R.over) { const left = (Math.PI * 2 - (R.turn % (Math.PI * 2))) / (Math.PI * 2) * R.lap; if (R.wait <= 0 && left < 0.24) R.hop(); if (R.step(1 / hz) === 'jump') n++ }
  assert.equal(R.slips, 0, `${hz} a second`); assert.equal(R.n, n); assert(n > 25)
  const S = new Rope(false); for (let i = 0; i < hz * 20 && !S.over; i++) S.step(1 / hz); assert(S.over); assert.equal(S.n, 0)
  const M = new Rope(false); for (let i = 0; i < hz * 30 && !M.over; i++) { M.hop(); M.step(1 / hz) } assert(M.slips > 0 || M.n > 0) // holding the key down is allowed, not perfect
}
const A = new Rope(true); for (let i = 0; i < 600; i++) A.step(1 / 60); assert(A.n > 10); assert(!A.hop())
assert.equal(coins(0, 0), 0); assert.equal(coins(10, 20), 5); assert.equal(coins(21, 20), 20); assert(AIR < 0.68)
console.log('Rope passed')
