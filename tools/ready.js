// Development only. Starts the house on the test page with saving off and leaves the small helpers the other tools use on window.
export async function go() {
  const W = window; W.errs = []; addEventListener('error', (e) => W.errs.push(String(e.message).slice(0, 300))); addEventListener('unhandledrejection', (e) => W.errs.push(String(e.reason?.stack ?? e.reason).slice(0, 300)))
  const c = console.error; console.error = (...a) => { W.errs.push(a.map((x) => x?.message ?? String(x)).join(' ').slice(0, 500)); c(...a) }
  W.zz = (n) => new Promise((r) => setTimeout(r, n)); W.boot = 1; (await import('/tools/play.js')).play(); W.S = await import('/tools/sheet.js?a=1'); await W.S.ready(); for (let i = 0; i < 60 && !W.world.whole; i++) await W.zz(400)
  const w = W.world; w.hooks.save = null; w.hooks.stood = null; W.T = await import('/tools/shot.js')
  W.setT = (t, s = 'clear') => { w.setMode(t, s); w.blind = true; for (let i = 0; i < 200; i++) w.step(1 / 20); w.blind = false }
  W.st = async (s, hz = 30) => { for (let i = 0; i < s * hz; i++) { w.wake(); w.step(1 / hz); if (i % 6 === 0) await W.zz(0) } }
  W.fillTub = (k = 0.9) => { w.bathful = k; w.on_['bath-plug'] = true; w.tub.fill(k) }
  return [w.whole, W.errs]
}
