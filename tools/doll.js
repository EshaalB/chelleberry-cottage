// Opens the arrange view for looking at, with saving off: await (await import('/tools/doll.js')).doll('living')
export async function doll(room, { yaw = 0, pitch, far, time = 'day', sky = 'clear' } = {}) {
  const w = window.world; w.hooks.save = null; w.hooks.stood = null; w.hooks.moved = null; w.setMode(time, sky); w.blind = true; for (let i = 0; i < 200; i++) w.step(1 / 20); w.blind = false
  if (!w.doll.on) { window.dispatchEvent(new KeyboardEvent('keydown', { key: 'h', bubbles: true })); await new Promise((r) => setTimeout(r, 500)); for (let i = 0; i < 110; i++) w.step(1 / 30); await new Promise((r) => setTimeout(r, 200)) }
  w.doll.yaw = yaw; if (pitch) w.doll.pitch = pitch; if (room) w.doll.frame(room); for (let i = 0; i < 45; i++) w.step(1 / 30); if (far) w.doll.far = far; for (let i = 0; i < 5; i++) { w.wake(); w.step(1 / 30) } return [w.doll.mid, w.doll.far]
}
