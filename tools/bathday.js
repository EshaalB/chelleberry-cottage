// Development only. The helpers the bathroom checks share: (await import('/tools/bathday.js')).go() after ready.js.
export async function go() {
  const W = window, w = W.world; W.X = await import('/tools/self.js?4'); W.setT('day'); if (!w.on_['bath-light']) w.toggle('bath-light', true); W.said = []; const say = w.hooks.say; w.hooks.say = (t) => { W.said.push(t); say?.(t) }
  W.wear = (i) => { const L = w.laundry, o = L.worn; if (o !== null) L.at[o] = o === 6 ? 'hook' : 'rail'; if (i !== null) L.at[i] = 'worn'; L.bare = i === 6 }
  W.to = async (s, x, z, lx, lz, h) => { await W.X.at('bath', x, z, lx, lz)(w); await s(0.3); w.me.pitch = Math.atan2(h - w.cam.position.y, Math.hypot(lx - x, lz - z)); await s(0.3); await W.zz(220); await s(0.1); await W.zz(220); await s(0.1); return w.prompt }
  W.until = async (s, f, max = 12) => { for (let i = 0; i < max * 30 && !f(); i++) { await s(0.034); if (i % 5 === 4) await W.zz(2) } return f() }
  return [w.whole, W.errs]
}
