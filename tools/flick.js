// Where the picture crawls. mm: how far the eye moves each time; at 0.05 nothing should change at all, so whatever does is two surfaces fighting for one place: the eye moves two millimetres at a time, and every dot that flips back and forth is counted. [average flip, share of dots that flip hard, in percent, where the hardest are]
export const PLACES = { grass: ['garden', [1.5, 1.6, 8], [1.5, 0.4, 1]], house: ['garden', [2, 1.6, 12], [2, 2, 0]], woods: ['garden', [2, 1.6, 2], [2, 2.5, 14]], living: ['living', [1.2, 1.6, 4.6], [5, 1, 1]], floor: ['living', [1, 1.6, 1], [5, 0, 5]], kitchen: ['kitchen', [2.6, 1.6, 3.8], [2.4, 1, 0]], hall: ['hall', [1, 1.6, 4.6], [1, 1, 0]], bath: ['bath', [2, 1.6, 2.6], [1.5, 1, 0]], window: ['living', [3.75, 1.6, 2.4], [3.75, 1.5, 0]] }
export async function flick(names = Object.keys(PLACES), show = false, mm = 2) {
  const w = window.world, { point } = await import('/src/three/plan.js'), { SHOTS } = await import('/src/three/layout.js'), out = {}, W = 640, H = 440, c = document.createElement('canvas'); w.hooks.save = null
  c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }), grain = w.opt.grain; w.opt.grain = 0; w.setOptions?.(); document.getElementById('flicks')?.remove()
  const board = document.createElement('div'); board.id = 'flicks'; board.style.cssText = 'position:fixed;inset:0;z-index:9999;display:grid;grid-template-columns:repeat(3,1fr);background:#000'
  for (const n of names) {
    const [room, eye, look] = PLACES[n] ?? n, e = point(room, eye), l = point(room, look), fr = []; Object.assign(w.me, { x: e.x, z: e.z, yaw: Math.atan2(l.x - e.x, l.z - e.z) }); w.place = room
    for (let i = 0; i < 8; i++) {
      SHOTS.zz = { room, eye: [eye[0] + (i * mm) / 1000, eye[1], eye[2]], look: [look[0] + (i * mm) / 1000, look[1], look[2]], fov: 60 }; w.shot = 'zz'; for (let k = 0; k < (i ? 1 : 8); k++) { w.blend = null; w.step(i ? 1e-4 : 1 / 30) } w.draw()
      const s = w.canvas; x.drawImage(s, (s.width - W) / 2, (s.height - H) / 2, W, H, 0, 0, W, H); const im = x.getImageData(0, 0, W, H), d = im.data, g = new Float32Array(W * H); for (let k = 0; k < g.length; k++) g[k] = d[k * 4] * 0.3 + d[k * 4 + 1] * 0.59 + d[k * 4 + 2] * 0.11; fr.push(g)
    }
    w.shot = null; let sum = 0, hot = 0; const im = x.createImageData(W, H)
    for (let k = 0; k < W * H; k++) { let f = 0; for (let i = 2; i < fr.length; i++) f = Math.max(f, Math.abs(fr[i][k] - 2 * fr[i - 1][k] + fr[i - 2][k])); sum += f; if (f > 40) hot++; im.data.set([Math.min(255, f * 4), fr[0][k] * 0.4, fr[0][k] * 0.4, 255], k * 4) }
    out[n] = [+(sum / (W * H)).toFixed(2), +((100 * hot) / (W * H)).toFixed(2)]
    if (hot) { let mx = 0, my = 0; for (let k = 0; k < W * H; k++) if (im.data[k * 4] === 255 && (im.data[k * 4 + 1] < 255)) { mx += k % W; my += Math.floor(k / W) } const h = im.data.filter((v, q) => q % 4 === 0 && v === 255).length || 1; out[n].push([Math.round(mx / h), Math.round(my / h)]) }
    if (show) { x.putImageData(im, 0, 0); const i = new Image(); i.src = c.toDataURL('image/jpeg'); i.style.width = '100%'; board.append(i) }
    await new Promise((r) => setTimeout(r, 0))
  }
  w.opt.grain = grain; w.setOptions?.(); if (show) document.body.append(board); return out
}
