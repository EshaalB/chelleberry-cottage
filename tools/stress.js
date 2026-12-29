// Uses everything in a room, twice in a row and too fast, and looks for what broke. With the dev server running, in the browser's console:
//   (await import('/tools/stress.js')).stress('kitchen')       it changes the house, so save a backup first
const { port1, port2 } = new MessageChannel(), next = () => new Promise((r) => { port1.onmessage = r; port2.postMessage(0) })
export async function stress(room, { secs = 20 } = {}) {
  const w = await (await import('./sheet.js')).ready(), { THINGS } = await import('/src/three/things.js'), { point, ROOMS } = await import('/src/three/plan.js')
  const wrong = new Set(), missed = [], used = [], hear = (e) => wrong.add(String(e.message ?? e.reason?.message ?? e.reason).slice(0, 160)), was = console.error
  addEventListener('error', hear); addEventListener('unhandledrejection', hear); console.error = (...a) => { wrong.add(a.map((x) => x?.message ?? x).join(' ').slice(0, 160)); was(...a) }
  const run = async (t) => { for (let i = 0; i < t * 20; i++) { w.blind = i % 5 > 0; w.wake(); w.step(1 / 20); if (i % 2) await next() } w.blind = false }
  const key = (k, up) => window.dispatchEvent(new KeyboardEvent(up ? 'keyup' : 'keydown', { key: k, code: k.length === 1 ? `Key${k.toUpperCase()}` : k, bubbles: true, cancelable: true })), press = (k) => { key(k); key(k, true) }
  const sound = (what) => {
    for (const [n, v] of Object.entries({ x: w.me.x, z: w.me.z, yaw: w.me.yaw, up: w.up, eye: w.cam.position.y, turn: w.cam.quaternion.w })) if (!Number.isFinite(v)) wrong.add(`${what}: ${n} is ${v}`)
    const at = new Map(); for (const it of w.hands.items.values()) { if (!it.g.position.toArray().every(Number.isFinite)) wrong.add(`${what}: ${it.id} is nowhere`); if (at.has(it.g)) wrong.add(`${what}: ${it.id} is there twice`); at.set(it.g, it.id) }
    if (w.hands.held && w.hands.held.it.gone) wrong.add(`${what}: holding something that is gone`)
  }
  const clear = async () => { for (let i = 0; i < 5; i++) { if (!document.querySelector('[role=dialog], .closeup, .sheet') && !w.seat && !w.shot && !w.doll.on) break; press('Escape'); await run(0.6) } if (w.hands.held) { w.hands.back0?.(); await run(0.6) } if (w.climb) await run(3) }
  const from = performance.now(), list = THINGS.filter((t) => t.room === room && !t.level && !/climb/.test(t.id) && (!t.when || t.when(w)))
  for (const t of list) {
    if (performance.now() - from > secs * 1000) { missed.push(`stopped before ${t.id}`); break }
    await clear(); const p = point(room, [t.stand[0], 0, t.stand[1]]); if (!w.house.free(p.x, p.z)) wrong.add(`${t.id}: its place to stand is blocked`)
    const b = t.box, c = b ? point(room, [(b[0][0] + b[1][0]) / 2, (b[0][1] + b[1][1]) / 2, (b[0][2] + b[1][2]) / 2]) : null
    Object.assign(w.me, { x: p.x, z: p.z }); if (c) { w.me.yaw = Math.atan2(c.x - p.x, c.z - p.z); w.me.pitch = Math.atan2(c.y - 1.52, Math.hypot(c.x - p.x, c.z - p.z)) }
    await run(0.6); for (let i = 0; i < 3 && c && w.prompt !== t.id; i++) { await new Promise((r) => setTimeout(r, 70)); w.lookT = 0; w.step(1 / 60) } if (c && w.prompt !== t.id) { missed.push(`${t.id} (${w.prompt ?? 'nothing'})`); continue }
    if (!c) continue
    press('e'); press('e'); await run(0.3); press('e'); await run(1.5); sound(t.id); used.push(t.id)
  }
  await clear(); sound('the end'); removeEventListener('error', hear); removeEventListener('unhandledrejection', hear); console.error = was
  return { room, used: used.length, missed, wrong: [...wrong], took: Math.round((performance.now() - from) / 1000), size: ROOMS[room].size }
}
