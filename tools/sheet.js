// A page of pictures from round the house, for looking a change over. In the browser's console, with the dev server running:
//   (await import('/tools/sheet.js')).sheet([['living', 2.2, 4.4, 0.6, 0.6, -0.1]])   room, where you stand (x, z), what you look at (x, z), pitch
const zz = (ms) => new Promise((r) => setTimeout(r, ms))
export async function ready() {
  for (let i = 0; i < 400 && !window.world?.whole; i++) await zz(60)
  const b = [...document.querySelectorAll('button')].find((q) => /^Start/.test(q.textContent.trim())); if (b) { b.click(); await zz(3500) }
  return window.world
}
export async function sheet(list, { time = 'day', sky = 'clear', cols = 3, ratio = 0.95, wait = 700 } = {}) {
  document.getElementById('sheet')?.remove()
  const w = await ready(), { point } = await import('/src/three/plan.js'); w.setMode(time, sky); await zz(1300); for (let i = 0; i < 160 && w.todo.size; i++) { w.wake(); await zz(60) }
  const c = document.createElement('canvas'), W = innerWidth, cw = Math.floor(W / cols), ch = Math.floor(cw * ratio), k = 1.25, x = c.getContext('2d')
  c.id = 'sheet'; c.width = W * k; c.height = ch * Math.ceil(list.length / cols) * k; c.style.cssText = `position:fixed;left:0;top:0;width:${W}px;z-index:9999;background:#222`; c.onclick = () => c.remove()
  let i = 0
  for (const [room, lx, lz, tx, tz, pitch = -0.1] of list) {
    const a = point(room, [lx, 0, lz]), b = point(room, [tx, 0, tz])
    Object.assign(w.me, { x: a.x, z: a.z, yaw: Math.atan2(b.x - a.x, b.z - a.z), pitch }); w.wake(); await zz(wait); for (let n = 0; n < 6; n++) w.step(1 / 30); w.draw()
    const s = w.canvas, h = Math.min(s.height, s.width * ratio), sw = h / ratio
    x.drawImage(s, (s.width - sw) / 2, (s.height - h) / 2, sw, h, (i % cols) * cw * k, Math.floor(i / cols) * ch * k, (cw - 2) * k, (ch - 2) * k); i++
  }
  document.body.append(c); return i
}
export const TOUR = [['living', 3.2, 4.4, 0.6, 0.6, -0.15], ['living', 4, 1.2, 9, 3], ['living', 6, 1.2, 1, 3.5], ['hall', 1.2, 5, 1, 0], ['hall', 0.6, 0.6, 1.6, 5], ['kitchen', 1, 2, 4, 3.5], ['kitchen', 3.5, 4.7, 1.4, 0], ['bath', 3, 2.6, 1, 0.4], ['bath', 0.6, 2.4, 3.6, 0.5], ['garden', 0, 3, -2, 15, 0.05], ['garden', 3.4, 13.5, -1, 0, 0.05], ['garden', -1, 6, 5, 9], ['porch', 1, -0.7, 1.2, -8, 0], ['porch', -0.5, -3, 3.4, -0.2, 0.05]]
/** The same five pictures every time, to judge a change by: the cottage outside, the living room, the kitchen, the garden, a rainy evening. */
export const MARKS = [['garden', -2.2, 10.5, 1.4, -1, 0.1], ['living', 5.9, 4.6, 1.2, 0.4, -0.13], ['kitchen', 4.1, 4.3, 1, 0.6, -0.16], ['garden', 0.4, 1.6, -1.6, 15, 0.03]]
const WET = [['living', 3.1, 1.7, 9, 3, -0.1], ['living', 7.2, 1.7, 3, 0.7, -0.08]]
export async function marks() {
  await sheet([...MARKS, ...MARKS.slice(0, 2)], { cols: 3, ratio: 0.74, wait: 900 }); const a = document.getElementById('sheet'); a.id = 'day'
  await sheet(WET, { time: 'sunset', sky: 'rain', cols: 3, ratio: 0.74, wait: 3000 }); const b = document.getElementById('sheet'), x = a.getContext('2d'), cw = a.width / 3
  x.drawImage(b, 0, 0, cw * 2, b.height, cw, a.height / 2, cw * 2, b.height); b.remove()
}
