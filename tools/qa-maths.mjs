// Run with node tools/qa-maths.mjs. Checks the sums the house walks, jumps, plans and lights itself by, against known answers.
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import vm from 'node:vm'
import * as THREE from 'three'
const src = (f) => readFile(new URL(`../src/three/${f}.js`, import.meta.url), 'utf8'), bare = (s) => s.replace(/^import .*$/gm, '').replace(/^export /gm, '')
const world = await src('world')
const hoseOf = vm.runInNewContext(bare(await src('hose')) + '\n;() => hose({})', { THREE, V: (x, y, z) => new THREE.Vector3(x, y, z), kit: () => new THREE.Group(), GARDEN: { beds: [] }, POND: [0, 0, 0, 0], footing: () => 0 })
const plan = await import('../src/three/plan.js'), nav = await src('nav')
const House = vm.runInNewContext(bare(nav) + '\nHouse', { ...plan })
let seed = 7; const r = (a, b) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * (seed / 2147483647) }, bad = []
const check = (name, f) => { try { const note = f(); console.log('ok  ', name, note ?? '') } catch (e) { bad.push(name); console.log('FAIL', name, '-', e.message.split('\n')[0]) } }
const house = new House(() => 1), B = house.b, spot = () => { for (;;) { const p = [r(B[0], B[2]), r(B[1], B[3])]; if (house.free(...p, true)) return p } }

check('walking never ends inside something, at 10 to 240 frames a second', () => {
  for (let i = 0; i < 400; i++) { const [x, z] = spot(), p = { x, z }; if (!house.free(x, z)) continue; const a = r(0, 6.283), d = 3.2 / [10, 30, 60, 240][i % 4]; for (let n = 0; n < 60; n++) { house.move(p, Math.cos(a) * d, Math.sin(a) * d); assert(house.free(p.x, p.z), `stuck at ${p.x.toFixed(2)}, ${p.z.toFixed(2)}`) } }
})
check('every path found can be walked', () => {
  let none = 0, worst = 0; for (let i = 0; i < 250; i++) { const a = spot(), b = spot(), t = performance.now(), l = house.path(a, b); worst = Math.max(worst, performance.now() - t); if (!l.length) { none++; continue } for (let k = 1; k < l.length; k++) assert(house.clear(l[k - 1], l[k]), `leg ${k} goes through something`) }
  assert(none < 25, `${none} of 250 had no way`); return `slowest ${worst.toFixed(1)} ms, no way for ${none}`
})
check('the guess of the way left is never more than the way itself', () => { const m = /p && q \? ([\w.]+) : 1/.exec(nav)[1]; assert(vm.runInNewContext(m, { Math }) >= Math.SQRT2 - 1e-12, `a slanted step costs ${m}`) })
check('room to world and back is the same place', () => { for (const id of Object.keys(plan.ROOMS)) for (let i = 0; i < 50; i++) { const p = [r(-9, 9), r(-9, 9)], q = plan.toLocal(id, ...plan.toWorld(id, ...p)); assert(Math.hypot(p[0] - q[0], p[1] - q[1]) < 1e-9, id) } })
check('a jump is as high at 20 frames a second as at 165', () => {
  const line = world.match(/this\.vy -= G9 \* dt; this\.up \+= ([^;]+);/) ?? world.match(/this\.up \+= ([^;]+); this\.vy -= G9 \* dt;/), first = /this\.vy -= G9 \* dt; this\.up/.test(world), G9 = 9.8
  const top = (fps) => { const s = { vy: 4.6, up: 0 }, dt = 1 / fps, f = vm.runInNewContext(`(function (dt, G9) { return ${line[1]} })`); let m = 0; for (let i = 0; i < fps; i++) { if (first) s.vy -= G9 * dt; s.up += f.call(s, dt, G9); if (!first) s.vy -= G9 * dt; m = Math.max(m, s.up) } return m }
  const true_ = 4.6 ** 2 / 19.6, a = top(20), b = top(165); assert(Math.abs(a - true_) < 0.015 && Math.abs(b - true_) < 0.015, `${a.toFixed(3)} m and ${b.toFixed(3)} m, should be ${true_.toFixed(3)}`)
})
check('the hose falls the same at 30, 60 and 165 frames a second', () => {
  const shape = (fps) => { const h = hoseOf(), l = [], end = new THREE.Vector3(-6.85, 1.3, 5.15) /* 6 m out from the reel */; for (let i = 1; i <= Math.round(fps * 0.3); i++) { end.x = -6.85 - i / fps; h.rope(1 / fps, end, end.clone().setZ(5.05)) }; h.root.traverse((m) => { const p = m.geometry?.attributes.position; if (p?.count === 166 * 7) for (let i = 0; i < p.count; i += 7) l.push(p.getY(i)) }); return l }
  const [a, b, c] = [30, 60, 165].map(shape), gap = (p, q) => Math.max(...p.map((v, i) => Math.abs(v - q[i]))), d = Math.max(gap(a, b), gap(b, c)); assert(a.length === 166, 'no hose'); assert(d < 0.08, `up to ${(d * 100).toFixed(0)} cm apart after 0.3 s`); return `within ${(d * 100).toFixed(1)} cm`
})
if (bad.length) { console.error(`${bad.length} wrong`); process.exitCode = 1 } else console.log('Sums passed')
