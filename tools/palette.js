// What colours a room really shows, as shares of the picture: (await import('/tools/palette.js')).palette('day'), after play() and start1().
// Twelve looks from two places in every room, sorted into families. "quiet" is anything with hardly any colour in it.
import { point } from '/src/three/plan.js'
const SPOTS = { hall: [[1, 3], [1, 1.2]], living: [[3, 2.4], [1.5, 3]], kitchen: [[2.2, 2.4], [1.2, 1.6]], bath: [[2, 2.2], [1.4, 1.2]], garden: [[0, 5], [-3, 7]] }
export async function palette(mode = 'day', step1) {
  const w = window.world, c = Object.assign(document.createElement('canvas'), { width: 96, height: 64 }), g = c.getContext('2d', { willReadFrequently: true }), out = {}
  w.setMode(mode, 'clear'); await step1(1)
  for (const r in SPOTS) {
    const n = {}, light = [], chroma = []; let all = 0
    for (const [x, z] of SPOTS[r]) for (let k = 0; k < 6; k++) {
      const p = point(r, [x, 0, z]); Object.assign(w.me, { x: p.x, z: p.z, yaw: k * 1.047, pitch: -0.12 }); w.place = r; w.step(1 / 30); w.step(1 / 30); w.draw(); g.drawImage(w.canvas, 0, 0, 96, 64)
      const D = g.getImageData(0, 0, 96, 64).data
      for (let i = 0; i < D.length; i += 4) {
        const [R, G, B] = [D[i] / 255, D[i + 1] / 255, D[i + 2] / 255], M = Math.max(R, G, B), m = Math.min(R, G, B), d = M - m, l = (M + m) / 2; let h = 0
        if (d) h = (M === R ? ((G - B) / d + 6) % 6 : M === G ? (B - R) / d + 2 : (R - G) / d + 4) * 60
        const f = l < 0.17 ? 'dark' : l > 0.72 && d < 0.22 ? 'cream' : d < 0.07 ? 'quiet' : h < 14 || h > 330 ? 'red' : h < 46 ? (d < 0.17 ? 'stone and plaster' : 'wood') : h < 170 ? 'green' : 'blue'
        n[f] = (n[f] ?? 0) + 1; all++; light.push(l); chroma.push(d)
      }
    }
    light.sort((a, b) => a - b); chroma.sort((a, b) => a - b); const q = (a, t) => +a[Math.floor(a.length * t)].toFixed(2)
    out[r] = { share: Object.entries(n).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${Math.round((100 * v) / all)}`).join(', '), light: [0.05, 0.5, 0.95].map((t) => q(light, t)), colour: [q(chroma, 0.5), q(chroma, 0.95)] }
  }
  return out
}
