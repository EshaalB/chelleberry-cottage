// Development only. Small helpers for driving the game from the browser's console or a test: (await import('/tools/play.js')).play()
import { point } from '../src/three/plan'
export function play() {
  const zz = (ms) => new Promise((r) => setTimeout(r, ms)), errs = [], w = () => window.world
  addEventListener('error', (e) => errs.push(e.message)); addEventListener('unhandledrejection', (e) => errs.push(String(e.reason?.stack ?? e.reason).slice(0, 300)))
  const say = (type, k) => dispatchEvent(new KeyboardEvent(type, { key: k, code: k.length === 1 ? `Key${k.toUpperCase()}` : k, bubbles: true, cancelable: true })), K = (k) => say('keydown', k), up = (k) => say('keyup', k), press = (k) => { K(k); up(k) }
  const btn = (t, q = 'button') => [...document.querySelectorAll(q)].find((b) => b.innerText.trim().startsWith(t))
  /** Lets game time pass without waiting for it, or drawing it. */
  const step = async (s, dt = 1 / 30) => { const g = w(); for (let t = 0, i = 0; t < s; t += dt, i++) { g.blind = true; g.step(dt); if (i % 10 === 9) await zz(0) } g.blind = false }
  const start = async () => { while (!w()?.whole || !btn('Start')) await zz(300); btn('Start').click(); await zz(600); await step(6); await zz(200); await step(2) }
  /** Stands where you use something, looking at it. Answers what the dot is then on. */
  const face = async (t) => { const g = w(), room = t.room ?? g.place, p = point(room, [t.stand[0], 0, t.stand[1]]), b = t.box, c = point(room, [0, 1, 2].map((i) => (b[0][i] + b[1][i]) / 2)); g.halt(); Object.assign(g.me, { x: p.x, z: p.z, yaw: Math.atan2(c.x - p.x, c.z - p.z), pitch: Math.atan2(c.y - 1.52, Math.hypot(c.x - p.x, c.z - p.z)) }); g.place = room; await step(0.6); for (let i = 0; i < 4 && g.prompt !== t.id; i++) { await zz(80); g.lookT = 0; g.step(1 / 60) } await zz(120); return g.prompt }
  return Object.assign(window, { zz, errs, K, up, press, btn, step1: step, start1: start, face })
}
