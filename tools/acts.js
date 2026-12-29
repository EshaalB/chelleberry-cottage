// Development only. Uses every thing in a room from several sides, at several frame rates, and breaks in on it, then looks at what is left behind.
//   (await import('/tools/acts.js')).acts('kitchen')      it changes the house: save a backup first
import { point, toLocal, ROOMS } from '../src/three/plan'
const { port1, port2 } = new MessageChannel(), next = () => new Promise((r) => { port1.onmessage = r; port2.postMessage(0) })
const EYE = 1.52, RATES = [30, 60, 120, 20]
/** The ways of breaking in, one after another as it goes round the room. */
const BREAKS = { nothing: () => {}, walk: (k) => { k.down('w'); return () => k.up('w') }, again: (k) => { for (let i = 0; i < 6; i++) k.press('e') }, menu: (k) => { k.press('Escape'); return () => k.press('Escape') }, above: (k) => { k.press('h'); return () => k.leave() }, stall: (k) => k.stall(), blur: () => { dispatchEvent(new Event('blur')) }, drop: (k) => k.press('q') }

export async function acts(room, { secs = 25, only, from = 0 } = {}) {
  const w = window.world, H = w.hands, wrong = new Set(), hear = (e) => wrong.add(`${now}: ${String(e.message ?? e.reason?.stack ?? e.reason).slice(0, 200)}`), was = console.error; let now = '', rate = 60
  addEventListener('error', hear); addEventListener('unhandledrejection', hear); console.error = (...a) => { hear({ message: a.map((x) => x?.message ?? x).join(' ') }); was(...a) }
  /** Every arm and leg, every step: is it as long as it should be, and did a joint jump? Seen from the camera, since you may be turned or moved on purpose. */
  const limbs = { stretch: [1, 1], jump: 0, jumps: [], frames: 0 }, last = new Map(), P3 = w.cam.position.constructor
  const joints = (hz) => {
    const b = w.body; if (!b?.g?.parent || !b.g.visible) return last.clear(); limbs.frames++; const inv = w.cam.matrixWorldInverse
    // where a joint is in the resting body, sent through the two bones that meet there: [bone before, bone after, x, y, z]. If they disagree, the skin is torn
    const at = (i, left, [x, y, z]) => new P3(left ? -x : x, y, z).applyMatrix4(b.fig.bones[i + (left ? 9 : 0)].matrixWorld), ELBOW = [-0.313, 0.349, 0.013], KNEE = [-0.158, -0.369, 0.032], SHOULDER = [-0.168, 0.525, 0.015], HIP = [-0.11, 0.0486, 0.012]
    for (const i of [0, 1]) for (const [n, on, up, low, J0, A0, long] of [['arm' + i, b.arms[i].visible, 4, 5, ELBOW, SHOULDER, 0.291], ['leg' + i, b.legs[i].foot.visible, 8, 9, KNEE, HIP, 0.425]]) {
      if (!on) { last.delete(n); continue } const J = at(up, i, J0), A = at(up, i, A0), la = A.distanceTo(J) / long, lb = 1, tear = J.distanceTo(at(low, i, J0)); if (tear > (limbs.tear ?? 0)) { limbs.tear = +tear.toFixed(3); limbs.torn = `${now} ${n}` }
      if (![A, J].every((p) => p.toArray().every(Number.isFinite))) { wrong.add(`${now}: ${n} is nowhere`); continue }
      for (const v of [la, lb]) { if (v < limbs.stretch[0]) { limbs.stretch[0] = +v.toFixed(3); limbs.shortest = `${now} ${n}` } if (v > limbs.stretch[1]) { limbs.stretch[1] = +v.toFixed(3); limbs.longest = `${now} ${n}` } }
      const s = (n[0] === 'a' ? new P3().copy(J).applyMatrix4(inv) : new P3().copy(J).sub(w.cam.position)), was = last.get(n); last.set(n, s); if (was && hz >= 60) { const d = was.distanceTo(s); if (d > limbs.jump) { limbs.jump = +d.toFixed(3); limbs.at = `${now} ${n}` } if (d > 0.12) limbs.jumps.push(`${now} ${n} ${d.toFixed(2)}`) }
    }
  }
  // the page's own loop goes on in between: a step of its own is not a jump, so what was measured before it doesn't count
  let mine = false; w.step = function (dt) { if (!mine) last.clear(); return Object.getPrototypeOf(w).step.call(w, dt) }
  const t0 = performance.now(), run = async (t, hz = rate) => { for (let i = 0, n = Math.ceil(t * hz); i < n; i++) { w.blind = true; w.wake(); mine = true; w.step(1 / hz); mine = false; joints(hz); if (i % 3 === 0) await next() } w.blind = false }
  const say = (type, k) => dispatchEvent(new KeyboardEvent(type, { key: k, code: k.length === 1 ? `Key${k.toUpperCase()}` : k, bubbles: true, cancelable: true }))
  const k = { down: (c) => say('keydown', c), up: (c) => say('keyup', c), press: (c) => { say('keydown', c); say('keyup', c) }, stall: () => { last.clear(); for (let i = 0; i < 4; i++) w.step(0.1) }, leave: () => document.querySelector('.doll-top .primary')?.click() }
  const still = () => !H.busy && !w.blend?.dip && !w.path && !w.busyDoor && !w.bin?.busy && ![...w.tweens].some((t) => t.key && !['ink', 'tv-fade', 'doll-back'].includes(t.key))
  /** Back on your feet with nothing in your hands. Answers what would not let go. */
  const clear = async () => {
    for (let i = 0; i < 6; i++) { if (w.doll.on) k.leave(); else if (document.querySelector('.closeup, .sheet, .gset, [role=dialog]') || w.seat || w.shot) k.press('Escape'); else break; await run(1.2, 30) }
    for (let i = 0; i < 12 && !still(); i++) await run(1, 30)
    if (!still()) { const t = [...w.tweens].map((q) => q.key).join(); wrong.add(`${now}: never finished (${[H.busy && 'hands', w.path && 'walking', w.busyDoor && 'door', w.bin?.busy && 'bin', t].filter(Boolean).join(', ')})`) }
    if (H.held) { H.back0?.() ?? H.back?.(); await run(1.6, 30); if (H.held) { H.drop(); await run(1.5, 30) } }
  }
  const whole = () => {
    for (const [n, v] of Object.entries({ x: w.me.x, z: w.me.z, yaw: w.me.yaw, up: w.up, eye: w.cam.position.y })) if (!Number.isFinite(v)) wrong.add(`${now}: ${n} is ${v}`)
    if (!w.seat && !w.house.free(w.me.x, w.me.z)) { const n = w.house.near(w.me.x, w.me.z); if (!n) wrong.add(`${now}: left inside something`) }
    const at = new Map(); for (const it of H.items.values()) { if (!it.g.position.toArray().every(Number.isFinite)) wrong.add(`${now}: ${it.id} is nowhere`); if (at.has(it.g)) wrong.add(`${now}: ${it.id} is there twice`); at.set(it.g, 1); if (it.room && !it.gone && !it.g.parent && !it.away) wrong.add(`${now}: ${it.id} is in ${it.room} but not to be seen`) }
  }
  const look = (p, c) => { Object.assign(w.me, { x: p[0], z: p[1], yaw: Math.atan2(c.x - p[0], c.z - p[1]), pitch: Math.atan2(c.y - EYE, Math.hypot(c.x - p[0], c.z - p[1])) }); w.place = room; w.lastMove = 0 }
  const points = (b) => [0.5, 0.2, 0.8].flatMap((u) => [0.5, 0.2, 0.8].flatMap((v) => [0.5, 0.15, 0.85].map((q) => point(room, [b[0][0] + (b[1][0] - b[0][0]) * u, b[0][1] + (b[1][1] - b[0][1]) * v, b[0][2] + (b[1][2] - b[0][2]) * q]))))
  /** Where it really is: the curtains hang beside the window, not in it. */
  const shaped = (t) => { const r = w.shape(t)?.filter(Boolean); if (t.id !== "curtains" || !r?.length) return t; const b = t.box; return { ...t, box: [[b[0][0] - 0.45, 1.2, 0.05], [b[0][0] - 0.1, 1.9, 0.12]] } }
  /** Tries to get the dot on it from one spot. */
  const aim = async (t, p) => { if (!t.box) return null; for (const [i, c] of points(t.box).entries()) { look(p, c); w.step(1 / 60); w.lookT = 0; w.step(1 / 60); if (w.prompt === t.id) return c; if (i % 6 === 5) await next() } return null }
  /** Everywhere round it you could stand and reach it from: sixteen directions, the nearest free place in each. */
  const round = (t) => { const b = t.box, c = point(room, [(b[0][0] + b[1][0]) / 2, 0, (b[0][2] + b[1][2]) / 2]), out = []; for (let i = 0; i < 16; i++) for (let r = 0.45; r < 1.5; r += 0.12) { const x = c.x + Math.cos(i * 0.3927) * r, z = c.z + Math.sin(i * 0.3927) * r; if (w.house.room(x, z) === room && w.house.free(x, z)) { out.push([x, z]); break } } return out }
  const res = { sides: {}, unreached: [], blocked: [], did: 0 }; look([0, 0].map((_, i) => { const v = point(room, [(ROOMS[room].size[0] + ROOMS[room].size[2]) / 2, 0, (ROOMS[room].size[1] + ROOMS[room].size[3]) / 2]); return i ? v.z : v.x }), { x: 0, y: 1, z: 0 }); await run(0.5)
  const ids = w.here().filter((t) => t.box && !t.now && (!only || only.includes(t.id))).map((t) => t.id); let n = from
  for (; n < ids.length; n++) {
    if (performance.now() - t0 > secs * 1000) { res.next = n; break }
    now = 'before'; await clear(); const t = w.here().find((q) => q.id === ids[n]); if (!t) continue; now = t.id
    const s = t.stand && point(room, [t.stand[0], 0, t.stand[1]]); if (s && !w.house.free(s.x, s.z)) { const c = w.house.near(s.x, s.z), q = c && w.house.at(...c); if (!q || Math.hypot(q[0] - s.x, q[1] - s.z) > 0.35) res.blocked.push(t.id) }
    const spots = round(t), from1 = s && w.house.free(s.x, s.z) ? [[s.x, s.z], ...spots] : spots; let ok = 0, best = null
    for (const p of from1) { const c = await aim(shaped(t), p); if (c) { ok++; best ??= [p, c] } } res.sides[t.id] = `${ok}/${from1.length}`; if (!best) { res.unreached.push(t.id); continue }
    const kinds = Object.keys(BREAKS), how = [kinds[n % kinds.length], kinds[(n * 3 + 1) % kinds.length]]
    for (const [i, b] of how.entries()) {
      last.clear(); now = `${t.id}, ${b} at ${RATES[(n + i) % 4]}`; rate = RATES[(n + i) % 4]; look(...best); w.step(1 / 60); w.lookT = 0; w.step(1 / 60); await new Promise((r) => setTimeout(r, 40)); if (w.prompt !== t.id) continue
      const things = H.items.size; k.press('e'); await run(0.12 + ((n * 7) % 5) * 0.09); const undo = BREAKS[b](k); await run(0.5); undo?.(); await run(1.2); res.did++; await clear(); whole(); if (H.items.size < things - 1) wrong.add(`${now}: ${things - H.items.size} things went missing`)
    }
  }
  now = 'the end'; await clear(); whole(); removeEventListener('error', hear); removeEventListener('unhandledrejection', hear); console.error = was; delete w.step
  limbs.jumps = [...new Set(limbs.jumps.map((q) => q.replace(/ [\d.]+$/, '')))].slice(0, 30)
  return { room, ...res, limbs, of: ids.length, wrong: [...wrong], took: Math.round((performance.now() - t0) / 1000), at: toLocal(room, w.me.x, w.me.z).map((v) => +v.toFixed(2)) }
}

/** Every small thing in a room: into your hand and home again, with the button mashed and the frame rate changing */
export async function carry(room, { secs = 25, from = 0 } = {}) {
  const w = window.world, H = w.hands, wrong = new Set(), hear = (e) => wrong.add(`${now}: ${String(e.message ?? e.reason?.stack ?? e.reason).slice(0, 200)}`); let now = '', taken = 0, far = 0; const t0 = performance.now()
  addEventListener('error', hear); addEventListener('unhandledrejection', hear)
  const run = async (t, hz) => { for (let i = 0, n = Math.ceil(t * hz); i < n; i++) { w.blind = true; w.wake(); w.step(1 / hz); if (i % 4 === 0) await next() } w.blind = false }, idle = async (hz) => { for (let i = 0; i < 30 && H.busy; i++) await run(0.4, hz); if (H.busy) wrong.add(`${now}: your hands never came free`) }
  const list = [...H.items.values()].filter((i) => i.room === room && !i.away && !i.decor && i.g.visible).slice(from), left = []
  for (const [n, it] of list.entries()) {
    if (performance.now() - t0 > secs * 1000) { left.push(...list.slice(n).map((i) => i.id)); break }
    const hz = RATES[n % 4], home = it.home.p.clone(), was = it.g.position.clone(), at = point(room, was.toArray()), c = w.house.near(at.x, at.z), p = c && w.house.at(...c); now = `${it.id} at ${hz}`; if (!p || !it.room) continue
    w.halt(); Object.assign(w.me, { x: p[0], z: p[1] }); w.place = room; await run(0.1, hz)
    H.take(it.id); H.take(it.id); await run(0.15, hz); H.take(it.id); await run(0.8, hz); await idle(hz)
    if (H.held?.it !== it) { if (H.held) { wrong.add(`${now}: ${H.held.it.id} came to hand instead`); H.back0(); await run(1.5, hz) } else left.push(it.id); continue } taken++
    H.back0(); H.back0(); await run(0.2, hz); if (H.held) H.back0(); await run(1.8, hz); await idle(hz)
    if (H.held) { wrong.add(`${now}: it would not be put back`); H.drop(); await run(1.5, hz); continue }
    if (it.room !== room) wrong.add(`${now}: it is in ${it.room} now`); const d = it.g.position.distanceTo(home); far = Math.max(far, d); if (d > 0.25) wrong.add(`${now}: put back ${d.toFixed(2)} m from its place`)
  }
  const seen = new Set(); for (const it of H.items.values()) { if (seen.has(it.g)) wrong.add(`${it.id} is there twice`); seen.add(it.g) }
  removeEventListener('error', hear); removeEventListener('unhandledrejection', hear)
  return { room, of: list.length, taken, left, far: +far.toFixed(3), wrong: [...wrong], took: Math.round((performance.now() - t0) / 1000) }
}

/** One press, one effect; and the odd moments: a door turned round halfway, going outside with a foot on the ladder, half a second gone at once. */
export async function edges() {
  const w = window.world, H = w.hands, out = {}, wrong = [], hear = (e) => wrong.push(`${now}: ${String(e.message ?? e.reason?.stack ?? e.reason).slice(0, 200)}`), ok = (n, v, why = v) => { out[n] = v ? 'ok' : `NO ${JSON.stringify(why)}` }; let now = ''
  addEventListener('error', hear); addEventListener('unhandledrejection', hear)
  const run = async (t, hz = 60) => { for (let i = 0, n = Math.ceil(t * hz); i < n; i++) { w.blind = true; w.wake(); w.step(1 / hz); if (i % 4 === 0) await next() } w.blind = false }
  const at = (room, x, z) => { const p = point(room, [x, 0, z]), q = w.house.at(...w.house.near(p.x, p.z)); w.halt(); Object.assign(w.me, { x: q[0], z: q[1] }); w.place = room }
  for (const [i, id] of ['apple-1', 'orange-1', 'banana-1', 'croissant-1', 'pear-1'].entries()) {
    now = `eat ${id}`; const it = H.items.get(id); if (!it || it.gone) continue; at(it.room, it.g.position.x, it.g.position.z); H.take(id); await run(1, RATES[i % 4]); if (H.held?.it !== it) { out[now] = 'not to hand'; continue }
    const a = it.done ?? 0; for (let k = 0; k < 12; k++) { H.sip(); await run(0.03, RATES[i % 4]) } await run(2.2, RATES[i % 4]); const b = it.done ?? 0; ok(now, b - a <= 1 && !H.busy, { bites: b - a, busy: H.busy }); H.held && H.back0(); await run(2) }
  for (const id of Object.keys(w.doors)) { now = `door ${id}`; const d = w.doors[id], was = d.open; for (let k = 0; k < 7; k++) { w.setDoor(id, !d.open); await run(0.13, RATES[k % 4]) } const want = d.open; await run(4); ok(now, Math.abs(d.k - +want) < 0.01, { open: want, k: d.k }); w.setDoor(id, was); await run(4) }
  const P = w.pets, was = { ...P.out }
  for (const p of P.all) {
    const k = p.kind; now = k; if (w.level) w.level = 0; at('living', 3.75, 1.9); for (const q of P.all) P.out[q.kind] = q !== p; for (let i = 0; i < 60 && !p.m; i++) { await run(0.1); await new Promise((r) => setTimeout(r, 60)) } if (!p.m) { out[k] = 'not made'; continue }
    if (p.path) await run(6, 30); if (!p.h) { p.off = [p.x, p.z]; p.h = 0.4; p.state = 'loaf'; p.t = 25; p.path = null } P.call(p); await run(10, 30); const d = Math.hypot(p.x - w.me.x, p.z - w.me.z); ok(`${k} comes`, d > 0.35 && d < 0.8, d); P.stroke(p); P.stroke(p); await run(1.2); ok(`${k} stroked`, w.body.act?.kind === 'stroke'); await run(9, 30); ok(`${k} let go`, !w.body.act)
    P.up(p); P.up(p); await run(2); ok(`${k} up`, P.arms === p); P.down(); P.down(); await run(2.5); ok(`${k} down`, !P.arms && !w.body.act && Number.isFinite(p.x + p.z + p.h)) }
  Object.assign(P.out, was); now = 'long gaps'; for (const [room, x, z] of [['living', 3, 2], ['kitchen', 2, 3], ['garden', 0, 5]]) { at(room, x, z); w.input.f = 1; for (const dt of [0.5, 2, 0.001, 0, 10]) { w.blind = true; w.step(dt); await next() } w.input.f = 0; w.blind = false; const c = w.house.cell?.(w.me.x, w.me.z); ok(`gaps ${room}`, Number.isFinite(w.me.x) && w.house.free(w.me.x, w.me.z), { c, me: [w.me.x, w.me.z] }) }
  removeEventListener('error', hear); removeEventListener('unhandledrejection', hear)
  return { out, wrong: [...new Set(wrong)] }
}
