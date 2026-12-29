// Drags a piece of furniture about in the arrange view with a pretend mouse, leaving it held if `drop` is false. Points are in the room's metres.
export async function drag(id, to, drop = true) {
  const w = window.world, L = document.querySelector('.doll-layer'), ev = (t, [x, y]) => L.dispatchEvent(new PointerEvent(t, { clientX: x, clientY: y, pointerId: 1, pointerType: 'mouse', bubbles: true })), nap = (n) => new Promise((r) => setTimeout(r, n)); L.setPointerCapture = () => {}
  const p = w.sets.piece(id), a = w.doll.where(p.room, [p.at.x, 0.01, p.at.z]), b = w.doll.where(p.room, [to[0], 0.01, to[1]]); if (!w.doll.piece) ev('pointerdown', a)
  for (let i = 1; i <= 8; i++) { ev('pointermove', [a[0] + ((b[0] - a[0]) * i) / 8, a[1] + ((b[1] - a[1]) * i) / 8]); await nap(16) }
  const why = w.doll.piece?.why; if (drop) ev('pointerup', b); await nap(150); w.wake(); w.step(1 / 30); return { held: w.doll.piece?.p.id, why, at: w.sets.piece(id).at }
}
