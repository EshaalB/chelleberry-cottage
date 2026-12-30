import assert from 'node:assert/strict'
import { createServer } from 'vite'
// the room code pulls in pictures and models, so Vite loads it
const vite = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error' })
const { upgradeDecor, onOldBed, resettle, movedIn, open: openFloor, DECOR_VERSION, DECOR_DEFAULT, TOPS, onBreast } = await vite.ssrLoadModule('/src/three/layout.js')
const { LOFT, ROOMS, START } = await vite.ssrLoadModule('/src/three/plan.js')
await vite.close()

assert(onOldBed('living', [0.9, 0.6, 0.7]), 'on the old mattress')
assert(onOldBed('living', [0.02, 0.21, 1.68]), 'on the bedside shelf')
assert(!onOldBed('living', [0.9, 0.02, 0.7]), 'on the floor stays')
assert(!onOldBed('living', [5, 0.6, 0.7]), 'across the room stays')
assert(!onOldBed('kitchen', [0.9, 0.6, 0.7]), 'another room stays')

const near = (got, want, what) => { assert(got, what + ': lost'); want.forEach((v, i) => assert(Math.abs(got[i] - v) < 0.02, `${what}: ${got.slice(0, 3).map((n) => n.toFixed(2))} not ${want}`)) }
const [X0, Z0, L, D] = ROOMS.living.size, inside = (p) => p[0] >= X0 && p[0] <= L && p[2] >= Z0 && p[2] <= D
// what stood on each old piece is on it where it stands now
near(resettle('living', [0.73, 0.62, 0.71]), [6.07, 0.62 + LOFT.top, 4.69], 'on the bed')
near(resettle('living', [4.93, 0.45, 3.5]), [START.sofa.x, 0.45, START.sofa.z], 'on the sofa')
near(resettle('living', [6.13, 0.4, 3.5]), [START.low.x, 0.4, START.low.z], 'on the low table')
near(resettle('living', [7.28, 0.77, 4.86]), [START.study.x, 0.77, START.study.z], 'on the desk')
near(resettle('living', [8.83, 1.2, 1.75]), [5.35, 1.2, 5.23], 'in the bookcase')
near(resettle('living', [8.8, 1.23, 3.55]), [1.7, 1.23, 0.2], 'on the mantel')
near(resettle('living', [3.75, 0.51, 0.3]), [6.9, 0.51, 2.1], 'on the window seat')
near(resettle('living', [1.32, 0.65, 5.2]), [1.32, 0.65, 5.2], 'on the sideboard')
near(resettle('living', [1, 0.6 + LOFT.top, 0.7], 15), [5.8, 0.6 + LOFT.top, 4.7], 'on the bed, from the first loft try')
near(resettle('living', [0.56, 0.77, 0.58], 15), [START.study.x, 0.77, START.study.z], 'on the desk, from the first loft try')
assert.equal(resettle('living', [6, 1.4, 2]), null, 'what stood on nothing goes home')
assert.equal(resettle('living', [2, 0.45, 2]), null, 'a moved table leaves nothing in mid air')
near(resettle('kitchen', [3, 0.9, 1]), [3, 0.9, 1], 'other rooms stay')
for (let x = -0.3; x < 9; x += 0.29) for (let z = 0.1; z < 5.3; z += 0.29) for (const y of [0.02, 0.45, 0.8, 1.3]) {
  const p = resettle('living', [x, y, z]); if (p) assert(inside(p), `outside the room from ${[x, y, z].map((n) => n.toFixed(2))}: ${p}`)
}
assert(openFloor(1.7, 0.2)[1] > 0.5, 'not inside the hearth')

const q = [0, 0, 0, 1]
const moved = movedIn({ loose: { mug: ['living', 4.93, 0.45, 3.5, ...q], cup: ['kitchen', 3, 0.9, 1, ...q], gone: ['living', 6, 1.4, 2, ...q], 'made-toast-0': ['living', 6, 1.4, 2, ...q] }, clothes: { at: [], loose: [[[1], 'living', [0.73, 0.62, 0.71], q]] }, grub: { day: 1, spills: [{ id: 'spill-0', room: 'living', p: [5, 0.004, 2] }] } }, 14)
assert(!moved.loose.gone && moved.loose['made-toast-0'], 'food is never lost')
assert.deepEqual(moved.loose.cup, ['kitchen', 3, 0.9, 1, ...q])
assert.equal(moved.loose.mug.length, 8); assert(Math.abs(Math.hypot(...moved.loose.mug.slice(4)) - 1) < 1e-9)
assert.equal(moved.clothes.loose[0][2][1], 0.62 + LOFT.top); assert.equal(moved.grub.spills.length, 1)
movedIn({}, 14)

// a home as the live game saves it (version 14), with things the player moved or added
const d = (id, x, y, z, face, more = {}) => ({ id, room: 'living', kind: 'preset', preset: 'frame-portrait', x, y, z, face, rot: 0, scale: 1, v: 14, ...more })
const old = [d('d-lights', 0.8, 1.98, 0, 'n'), d('d-frame1', 2.9, 1.5, 5.4, 's'), d('mine-e', 9, 1.5, 2, 'e'), d('mine-tv', 1.7, 1.5, 0, 'n'), d('bed-thing', 0.9, 0.6, 0.7), d('sofa-thing', 4.93, 0.45, 3.5), d('rug-thing', 6, 0, 2), { id: 'set-sofa', kind: 'set', preset: 'sofa', room: 'living', x: 5, z: 3, rot: 0, v: 14 }, { id: 'set-board', kind: 'set', preset: 'board', room: 'living', x: 1.32, z: 5.18, rot: 0, v: 14 }]
const up = upgradeDecor(old), at = (id) => up.find((q) => q.id === id)
assert.equal(at('d-lights').x, DECOR_DEFAULT.find((q) => q.id === 'd-lights').x, 'an untouched default moves to its new place')
assert(!at('set-sofa') && at('set-board'))
assert.equal(at('bed-thing').y, 0.6 + LOFT.top)
for (const q of up) assert(q.kind === 'set' || q.room !== 'living' || (q.x >= X0 && q.x <= L && q.z >= 0 && q.z <= D), 'outside: ' + q.id)
assert(!onBreast('living', at('mine-tv').x, at('mine-tv').y) || at('mine-tv').face !== 'n', 'nothing on the television')
assert.notEqual(at('mine-e').face, 'e', 'off the windows')
for (const q of up) assert(!(q.face === 'n' && q.room === 'living' && q.id === 'mine-e' && q.x > 2.5 && q.x < 4.95), 'not over the window')
const walls = up.filter((q) => q.face && q.room === 'living')
for (const a of walls) for (const b of walls) if (a !== b && a.face === b.face) assert(Math.hypot((a.face === 'w' ? a.z - b.z : a.x - b.x)) > 0.3, `${a.id} over ${b.id}`)
assert(up.every((q) => q.v >= DECOR_VERSION), 'all marked new')
assert.deepEqual(upgradeDecor(up), up, 'upgrading twice changes nothing')
assert.deepEqual(upgradeDecor(DECOR_DEFAULT), DECOR_DEFAULT)
assert.equal(new Set(DECOR_DEFAULT.map((q) => q.id)).size, DECOR_DEFAULT.length, 'no doubled defaults')
console.log('qa-loft ok')
