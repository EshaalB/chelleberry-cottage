// Development only. Cooks a recipe from start to finish with the actions a player has, and reports what would not go: needs ready.js and kitchenday.js first.
import { RECIPES } from '../src/three/recipe'
import { cooks } from '../src/three/cook'
export async function cook(id) {
  const w = window.world, H = w.hands, R = RECIPES[id], bad = [], W = window
  const zip = async (sec, f = () => false) => { for (let t = 0; t < sec && !f(); t += 1) { w.blind = true; for (let i = 0; i < 30; i++) { w.wake(); w.step(1 / 30) } w.blind = false; await new Promise((r) => setTimeout(r)) } return Boolean(f()) }
  const stand = (x, z, lx, lz, h) => W.ko(async () => { w.step(1 / 30) }, x, z, lx, lz, h), hob = () => stand(1.15, 2.63, 0.3, 2.63, 0.95), left = () => w.recipe.steps().filter((s) => !s.ok).map((s) => s.text)
  const free = async () => { if (H.held) { H.drop(H.held.it.id, true); await zip(2) } }
  const act = async (re) => { const t = W.all().find((q) => re.test(`${q.id} ${q.label}`)); if (!t) { bad.push(`no ${re} (${H.held?.it.id}): ${W.list().slice(0, 6).join('; ')}`); return false } t.do ? t.do() : H.do(t.act); await zip(0.3); await zip(14, () => !H.busy); return true }
  const take = async (it) => { await free(); if (!it) return bad.push('nothing to take'); H.take(it.id); await zip(4, () => H.held?.it === it && !H.busy); if (H.held?.it !== it) bad.push(`would not come: ${it.id}`) }
  for (let i = 0; i < 4; i++) if (w.on_[`hob-${i}`]) w.toggle(`hob-${i}`, false)
  w.recipe.start(id); const v = [...H.items.values()].filter((i) => i.stove && i.id.startsWith(R.into) && !i.gone).sort((a, b) => H.ringOf(b) - H.ringOf(a))[0]; v.in = []; v.brew = null; v.full = 0; v.dirt = 0
  if (R.wet) { await take(v); await stand(2.69, 1.05, 2.69, 0.3, 0.95); await act(/^wet/); await hob(); await act(/^on-/) } else if (H.ringOf(v) < 0) { await take(v); await hob(); await act(/^on-/) }
  const ring = H.ringOf(v); if (ring < 0) bad.push('not on a ring')
  for (const [k, n] of R.need) for (let i = 0; i < n; i++) { const it = [...H.items.values()].find((q) => cooks(q) === k && !q.gone); if (!it) { bad.push(`no ${k} in the house`); continue } await take(it); await hob(); await act(new RegExp(`into the ${v.name}`)); await free() }
  const missing = left(); w.toggle(`hob-${ring}`, true); await zip(75, () => v.in?.length && Math.min(...v.in.map((q) => q[1])) >= 1.02); const done = (v.in ?? []).map((q) => q[0] + ' ' + q[1].toFixed(2)).join(', ')
  const dish = [...H.items.values()].find((i) => (R.on === 'mug' ? ['mug'] : [R.on]).includes(i.dish) && !i.stove && !i.in?.length && !(i.full > 0.02) && !(i.dirt > 0.02) && !i.kind && !i.gone); await take(dish); await hob(); await act(R.on === 'mug' ? /^chai|Pour .* into the/ : /Serve it/)
  await zip(3); const got = H.held?.it, steps = left(); w.toggle(`hob-${ring}`, false); await zip(1); const end = left()
  const eat = W.list().filter((l) => /^sip|Eat|Drink/.test(l)).slice(0, 2), r = { id, bad, missing, done, got: got && `${got.id} ${got.in?.map((q) => q[0]) ?? ''} ${got.brew?.name ?? ''} ${(got.full ?? 0).toFixed(2)}`, steps, end, eat }
  await free(); for (const i of [v, got]) if (i) { i.in = []; H.fill_?.(i) } w.recipe.stop(); return r
}
