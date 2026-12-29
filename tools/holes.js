// Looks for places where nothing is drawn: each view is drawn twice, over two different empty colours, and any dot that changes has nothing in it.
// await (await import('/tools/holes.js')).holes('living', step1) after play() and start1(). high: also from the top of a jump and from a crouch.
import { ROOMS, point } from '/src/three/plan.js'
export async function holes(room, { step = 0.9, yaws = 6, pitches = [-1.35, -0.3, 0.5, 1.35], doors = false, secs = 25 } = {}) {
  const w = window.world, c = Object.assign(document.createElement('canvas'), { width: 80, height: 56 }), g = c.getContext('2d', { willReadFrequently: true }), [x0, z0, x1, z1] = ROOMS[room].size, out = [], end = performance.now() + secs * 1000
  const set = w.r.setClearColor.bind(w.r)
  for (const d of Object.values(w.doors)) { d.open = doors; d.pose(doors ? 1 : 0) }
  const shot = (col) => { w.r.setClearColor = (c, a) => set(c === 0 ? 0 : col, a); w.dirty.add(room); w.draw(); g.drawImage(w.canvas, 0, 0, 80, 56); return g.getImageData(0, 0, 80, 56).data }
  let n = 0
  all: for (let x = x0 + 0.35; x < x1; x += step) for (let z = z0 + 0.35; z < z1; z += step) {
    const p = point(room, [x, 0, z]); if (!w.house.free(p.x, p.z)) continue
    for (let k = 0; k < yaws; k++) for (const pitch of pitches) {
      if (performance.now() > end) { out.push('time ran out'); break all }
      const yaw = (k / yaws) * Math.PI * 2; Object.assign(w.me, { x: p.x, z: p.z, yaw, pitch }); w.place = room; w.step(1 / 60); w.step(1 / 60); n++
      const a = shot(0xff00ff).slice(), b = shot(0x00ff00); let bad = 0
      for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) > 60) bad++
      if (bad > 2) out.push([bad, +x.toFixed(2), +z.toFixed(2), +yaw.toFixed(2), pitch])
    }
  }
  w.r.setClearColor = set
  return { room, views: n, holes: out.length, worst: out.sort((a, b) => b[0] - a[0]).slice(0, 8).map(String) }
}
