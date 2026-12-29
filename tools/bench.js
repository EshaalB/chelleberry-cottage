// Measures the house while the dev server runs. In the browser's console: (await import('/tools/bench.js')).bench()
// Takes about 40 seconds. work: script time for one picture. all: the same with the graphics chip finished, so all - work is roughly its share.
const zz = (ms) => new Promise((r) => setTimeout(r, ms)), at = (l, q) => +(l[Math.min(l.length - 1, Math.floor(l.length * q))] ?? 0).toFixed(1)
export const SPOTS = { porch: null, hall: null, living: [-4.36, 4.2, -Math.PI * 0.62], kitchen: [3.12, 1.2, 0.55], bath: null, garden: [1.5, 8, 0] }
const heap = () => Math.round((performance.memory?.usedJSHeapSize ?? 0) / 1e6)
export async function bench(w = window.world) {
  const { ROOMS, point } = await import('/src/three/plan.js'), gl = w.r.getContext(), px = new Uint8Array(4), info = w.r.info, out = {}
  w.setMode('day', 'clear'); w.opt.adapt = false; info.autoReset = false
  for (const [id, spot] of Object.entries(SPOTS)) {
    const s = ROOMS[id].spawn ?? ROOMS[id].start, [x0, z0, x1, z1] = ROOMS[id].size, p = spot ?? (() => { const v = point(id, id === 'porch' ? [1, 0, -1.2] : [(x0 + x1) / 2, 0, (z0 + z1) / 2]); return [v.x, v.z, s?.[2] ?? 0] })()
    Object.assign(w.me, { x: p[0], z: p[1], yaw: p[2], pitch: -0.1 }); w.wake(); await zz(1800)
    const work = [], all = []; let calls = 0, tris = 0
    for (let i = 0; i < 30; i++) {
      w.me.yaw += 0.01; w.wake(); info.reset(); const a = performance.now(); w.step(1 / 60); const b = performance.now()
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); work.push(b - a); all.push(performance.now() - a); calls = info.render.calls; tris = info.render.triangles
    }
    const gaps = []; let last = 0; await new Promise((ok) => { const t0 = performance.now(), f = (t) => { if (last) gaps.push(t - last); last = t; w.me.yaw += 0.01; w.wake(); performance.now() - t0 < 2500 ? requestAnimationFrame(f) : ok() }; requestAnimationFrame(f) })
    for (const l of [work, all, gaps]) l.sort((a, b) => a - b)
    out[id] = { place: w.place, work: at(work, 0.5), all: at(all, 0.5), all95: at(all, 0.95), gap50: at(gaps, 0.5), gap95: at(gaps, 0.95), gap99: at(gaps, 0.99), calls, tris }
  }
  info.autoReset = true
  return { tier: w.tier, simple: w.simple, size: [w.canvas.width, w.canvas.height], heap: heap(), geometries: info.memory.geometries, textures: info.memory.textures, programs: info.programs.length, rooms: out }
}
/** Walks through every room n times: what is left over afterwards is a leak. */
export async function leak(n = 4, w = window.world) {
  const say = () => [w.r.info.memory.geometries, w.r.info.memory.textures, heap()], l = [say()]
  for (let i = 0; i < n; i++) { for (const [x, z] of [[-4.36, 4.2], [3.12, 1.2], [1.5, 8]]) { w.me.x = x; w.me.z = z; w.wake(); await zz(700); await w.hands.take?.(x === 3.12 ? 'plate-3' : ''); await zz(400); w.hands.held && w.hands.back0(); await zz(400) } l.push(say()) }
  return l
}
