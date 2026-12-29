// Development only. The middle of the screen, dot for dot, from the garden through the big window: shimmer(eye, look, mm) moves the eye mm at a time and answers how many dots flip, in percent.
// At 0.05 mm nothing should change: what does is two surfaces in one place. show = true puts the picture and the flips on the page.
export async function shimmer(eye, look, mm = 0.05, { room = 'garden', show = false, W = 300, H = 220 } = {}) {
  const w = window.world, urls = performance.getEntriesByType('resource').map((e) => e.name).filter((n) => /three\/layout\.js/.test(n)), { SHOTS } = await import(/* @vite-ignore */ urls.at(-1)), { point } = await import('/src/three/plan.js') // the copy of the layout the game itself uses
  const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }), e = point(room, eye), l = point(room, look), fr = [], out = []; c.width = W; c.height = H
  Object.assign(w.me, { x: e.x, z: e.z, yaw: Math.atan2(l.x - e.x, l.z - e.z) }); w.place = room
  for (let i = 0; i < 10; i++) {
    const d = (i * mm) / 1000; SHOTS.zz = { room, eye: [eye[0] + d, eye[1], eye[2]], look: [look[0] + d, look[1], look[2]], fov: 60 }; w.shot = 'zz'; for (let k = 0; k < (i ? 1 : 10); k++) { w.blend = null; w.step(i ? 1e-4 : 1 / 30) } w.draw()
    x.drawImage(w.canvas, (w.canvas.width - W) / 2, (w.canvas.height - H) / 2, W, H, 0, 0, W, H); if (!i) out.push(c.toDataURL()); const q = x.getImageData(0, 0, W, H).data; fr.push(Float32Array.from({ length: W * H }, (_, k) => q[k * 4] * 0.3 + q[k * 4 + 1] * 0.59 + q[k * 4 + 2] * 0.11))
  }
  w.shot = null; const im = x.createImageData(W, H); let hot = 0
  for (let k = 0; k < W * H; k++) { let f = 0; for (let i = 2; i < fr.length; i++) f = Math.max(f, Math.abs(fr[i][k] - 2 * fr[i - 1][k] + fr[i - 2][k])); if (f > 40) hot++; im.data.set([Math.min(255, f * 4), fr[0][k] * 0.4, fr[0][k] * 0.4, 255], k * 4) }
  if (show) { x.putImageData(im, 0, 0); out.push(c.toDataURL()); let b = document.getElementById('shots'); if (!b) { b = document.createElement('div'); b.id = 'shots'; b.style.cssText = 'position:fixed;inset:0;z-index:9999;display:grid;grid-template-columns:repeat(4,1fr);align-content:start;background:#000'; document.body.append(b) } for (const u of out) { const i = new Image(); i.src = u; i.style.width = '100%'; b.append(i) } }
  return +((100 * hot) / (W * H)).toFixed(2)
}
