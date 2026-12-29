// Development only. Moves and turns every piece of furniture, bought ones too, puts each back where it stood, and says what went wrong.
// In the page: (await import('/tools/arrange.js')).arrange()
import { SETS, cover } from '../src/three/sets'
import { ROOMS } from '../src/three/plan'
import { SEATS } from '../src/three/layout'
import { THINGS } from '../src/three/things'

export async function arrange(n = 40) {
  const w = window.world, S = w.sets, wrong = new Set(), tick = () => new Promise((ok) => setTimeout(ok, 5)), moved = {}, seat = (k) => [SEATS[k]?.eye, SEATS[k]?.look]
  const state = () => ({ things: THINGS.map((t) => [t.id, t.stand, t.box]), seats: ['sofa', 'table', 'table2'].map(seat), solids: w.house.rooms.map((r) => r.s.map((q) => [...q]).sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2] || a[3] - b[3])) })
  const tidy = (o) => JSON.stringify(o, (k, v) => (typeof v === 'number' ? Math.round(v * 1e3) / 1e3 + 0 : v)), cells = () => w.house.g.reduce((a, b) => a + b, 0), first = tidy(state()), g0 = cells(); let seed = 7
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, ids = (l) => l.map((i) => i.id).sort().join()
  for (const { id } of S.all()) {
    const p0 = S.piece(id), home = { ...p0.at }, list = S.riders(p0), where = () => tidy(list.map((i) => i.g.position.toArray())), spots = where(), k = p0.set ?? p0.name, [x0, z0, x1, z1] = ROOMS[p0.room].size; let done = 0
    for (let i = 0; i < n; i++) {
      const p = S.piece(id), from = p.at, to = { x: Math.round((x0 + rnd() * (x1 - x0)) * 10) / 10, z: Math.round((z0 + rnd() * (z1 - z0)) * 10) / 10, k: Math.floor(rnd() * 4) }; if (S.bad(p, p.room, to)) continue
      S.shift(p, to, list); S.settle(p, from, list); done++
      const q = S.piece(id), c = cover(q.size, to), v = w.rooms[q.room].root.localToWorld(w.cam.position.clone().set(to.x, 0, to.z)); if (!q.flat && ids(list.filter((i) => !S.riders(q).includes(i)))) wrong.add(`${k} left something behind`)
      for (const s of SETS[q.set]?.seats ?? []) { const e = SEATS[s].eye; if (!(e[0] > c[0] - 0.2 && e[0] < c[2] + 0.2 && e[2] > c[1] - 0.2 && e[2] < c[3] + 0.2)) wrong.add(`${k}: a seat stayed behind`) }
      if (!q.flat && w.house.free(v.x, v.z)) wrong.add(`${k} can be walked through`); if (i % 8 === 0) await tick()
    }
    const p = S.piece(id), from = p.at, why = S.bad(p, p.room, home); if (why && done) wrong.add(`${k} cannot go back: ${why}`)
    S.shift(p, home, list); S.settle(p, from, list); moved[k] = done; if (where() !== spots) wrong.add(`${k}: what stood on it came back somewhere else`)
  }
  if (tidy(state()) !== first) wrong.add('something about the house changed'); if (cells() !== g0) wrong.add(`where you can walk changed: ${g0}, ${cells()}`)
  return { moved, wrong: [...wrong] }
}
