// Development only. What you see of yourself, side by side: (await import('/tools/self.js')).self([[name, async (w) => { set it up }, yaw, pitch], …], { cols, sec }).
// yaw and pitch are left alone if they are not given. Everything is seen from your own eyes, as in the game.
const { port1, port2 } = new MessageChannel(), next = () => new Promise((r) => { port1.onmessage = r; port2.postMessage(0) }) // a hidden page gets one timer a second, but every message
export async function self(list, { cols = 3, ratio = 0.6, sec = 1.5 } = {}) {
  const w = window.world; document.getElementById('shots')?.remove(); const c = document.createElement('canvas'), W = innerWidth, cw = (W / cols) | 0, ch = (cw * ratio) | 0, k = 1.5, x = c.getContext('2d'); c.id = 'shots'; c.onclick = () => c.remove(); c.width = W * k; c.height = ch * Math.ceil(list.length / cols) * k; c.style.cssText = `position:fixed;left:0;top:0;width:${W}px;z-index:9999`; w.paused = true
  const step = async (s) => { for (let i = 0; i < s * 30; i++) { w.step(1 / 30); if (i % 10 === 9) await next() } }
  for (const [i, [name, pre, yaw, pitch, s = sec]] of list.entries()) {
    await pre?.(w, step); if (yaw !== undefined && yaw !== null) w.me.yaw = yaw; if (pitch !== undefined && pitch !== null) w.me.pitch = pitch; await step(s); w.draw()
    const v = w.canvas, sw = Math.min(v.width, v.height / ratio), sh = sw * ratio, X = (i % cols) * cw * k, Y = Math.floor(i / cols) * ch * k; x.drawImage(v, (v.width - sw) / 2, (v.height - sh) / 2, sw, sh, X, Y, (cw - 2) * k, (ch - 2) * k); x.fillStyle = '#fff'; x.font = '20px sans-serif'; x.fillText(name, X + 10, Y + 26)
  }
  w.paused = false; document.body.append(c)
}
/** Puts you somewhere in a room, looking that way. */
export const at = (room, x, z, lx, lz) => async (w) => { const { point } = await import('/src/three/plan.js'); if (w.seat) { w.stand(); for (let i = 0; i < 90; i++) w.step(1 / 30) } const p = point(room, [x, 0, z]), l = point(room, [lx, 0, lz]); Object.assign(w.me, { x: p.x, z: p.z, yaw: Math.atan2(l.x - p.x, l.z - p.z), pitch: 0 }); w.place = room }
/** The same, a part of the picture enlarged: [[name, set it up, pitch, [across 0…1, down 0…1, how many times]], …]. */
export async function closer(list, { cols = 2 } = {}) {
  const w = window.world, cw = (1500 / cols) | 0, ch = (cw * 0.6) | 0, c = document.createElement('canvas'), x = c.getContext('2d'); document.getElementById('shots')?.remove(); c.id = 'shots'; c.width = 1500; c.height = ch * Math.ceil(list.length / cols); c.style.cssText = 'position:fixed;left:0;top:0;width:100vw;z-index:9999'; w.paused = true
  const step = async (s) => { for (let i = 0; i < s * 30; i++) { w.step(1 / 30); if (i % 10 === 9) await next() } }
  for (const [i, [name, pre, pitch, [cx, cy, k]]] of list.entries()) {
    await pre?.(w, step); if (pitch != null) w.me.pitch = pitch; await step(1); const W = w.canvas.width, H = w.canvas.height, sw = W / k, sh = sw * 0.6
    w.cam.setViewOffset(W, H, cx * W - sw / 2, cy * H - sh / 2, sw, (sw * H) / W); w.draw(); w.draw(); x.drawImage(w.canvas, 0, 0, W, W * 0.6, (i % cols) * cw, ((i / cols) | 0) * ch, cw - 2, ch - 2); x.fillStyle = '#fff'; x.font = '18px sans-serif'; x.fillText(name, (i % cols) * cw + 6, ((i / cols) | 0) * ch + 18); w.cam.clearViewOffset(); w.cam.updateProjectionMatrix()
  }
  w.paused = false; document.body.append(c)
}
/** What happens too quickly for the others: each picture is taken the moment its step is over. [[name, async (step) => {…}], …] */
export async function reel(list, cols = 2) {
  const w = window.world, cw = (1500 / cols) | 0, ch = (cw * 0.6) | 0, c = document.createElement('canvas'), x = c.getContext('2d'); document.getElementById('shots')?.remove(); c.id = 'shots'; c.width = 1500; c.height = ch * Math.ceil(list.length / cols); c.style.cssText = 'position:fixed;left:0;top:0;width:100vw;z-index:9999'; w.paused = true
  const step = async (s) => { for (let i = 0; i < s * 30; i++) { w.step(1 / 30); if (i % 5 === 4) await next() } }
  for (const [i, [name, pre]] of list.entries()) {
    await pre(step); w.draw(); const W = w.canvas.width, H = w.canvas.height, sh = Math.min(H, W * 0.6), sw = sh / 0.6
    x.drawImage(w.canvas, (W - sw) / 2, (H - sh) / 2, sw, sh, (i % cols) * cw, ((i / cols) | 0) * ch, cw - 2, ch - 2); x.fillStyle = '#fff'; x.font = '18px sans-serif'; x.fillText(name, (i % cols) * cw + 6, ((i / cols) | 0) * ch + 18)
  }
  w.paused = false; document.body.append(c)
}
