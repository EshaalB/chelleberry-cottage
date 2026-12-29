// Moves every piece of the house's own furniture in turn to another free place, turned, checks that everything known about it went along, and puts it back.
// Saving is off. In the browser: await (await import('/tools/sets.js')).sets()
export async function sets(only) {
  const w = window.world, { SETS } = await import('/src/three/sets.js'), out = []; w.hooks.save = null; const stood = w.hooks.stood; w.hooks.stood = null
  try {
    for (const k of Object.keys(SETS)) {
      if (only && !only.includes(k)) continue
      const p = w.sets.piece('set-' + k), S = SETS[k], first = w.sets.first(k), [x0, z0, x1, z1] = (await import('/src/three/plan.js')).ROOMS[p.room].size; let to = null, tries = 0
      const stay = w.sets.bad(p, p.room, p.at); search: for (const r of [1, 2, 3, 0]) for (let x = x0 + 0.3; x < x1; x += 0.4) for (let z = z0 + 0.3; z < z1; z += 0.4) { if (Math.hypot(x - p.at.x, z - p.at.z) < 0.7 || tries++ > 260) continue; const q = { x: Math.round(x * 10) / 10, z: Math.round(z * 10) / 10, k: r }; if (!w.sets.bad(p, p.room, q)) { to = q; break search } }
      const row = { k, meshes: p.g.children.length, stay }; out.push(row); if (!to) { row.moved = 'no free place'; continue }
      const list = w.sets.riders(p), from = p.at; row.riders = list.length; w.sets.shift(p, to, list); w.sets.settle(p, from, list); await new Promise((r) => setTimeout(r, 20)); w.step(1 / 30)
      row.moved = [to.x, to.z, to.k].join(); const now = w.sets.piece('set-' + k), t = S.things?.map((id) => w.here?.(now.room)?.find?.((q) => q.id === id)?.id)
      row.things = t?.filter(Boolean).length + '/' + (S.things?.length ?? 0); const l2 = w.sets.riders(now), mid = w.sets.piece('set-' + k).at; row.kept = l2.length; w.sets.shift(now, first, l2); w.sets.settle(now, mid, l2); await new Promise((r) => setTimeout(r, 20))
    }
  } finally { w.hooks.stood = stood } return out
}
