// Development only. The kitchen's test helpers, on top of ready.js and bathday.js: stand somewhere and look, open things at once, and do what a player could do by name.
export async function go() {
  const W = window, w = W.world, H = w.hands; W.X || (await (await import('/tools/bathday.js')).go()); W.H = H
  W.ko = async (s, x, z, lx, lz, h) => { await W.X.at('kitchen', x, z, lx, lz)(w); await s(0.3); w.me.pitch = Math.atan2(h - w.cam.position.y, Math.hypot(lx - x, lz - z)); await s(0.4); await W.zz(220); await s(0.1); return w.prompt }
  W.op = (id, on) => { const p = w.parts[id]; p.k = on ? 1 : 0; p.set(p.k); w.on_[id] = on }
  W.run = async (sec, f = () => false) => { const end = performance.now() + sec * 1000; while (!f() && performance.now() < end) { for (let i = 0; i < 4; i++) { w.wake(); w.step(1 / 60) } await W.zz(16) } return Boolean(f()) }
  W.all = () => [...H.things(), ...w.pets.things(), ...w.jug.things()]
  W.list = () => W.all().map((t) => `${t.id}: ${t.label}`)
  W.act = async (re, sec = 8) => { const t = W.all().find((q) => re.test(`${q.id} ${q.label}`)); if (!t) return `no ${re}`; t.do ? t.do() : H.do(t.act); await W.run(0.2); await W.run(sec, () => !H.busy); return t.label }
  W.take = async (id) => { if (H.held) { H.drop?.(H.held.it.id) } await Promise.race([H.take(id), W.run(4)]); return H.held?.it.id }
  return true
}
