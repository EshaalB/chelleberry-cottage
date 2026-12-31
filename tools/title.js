// Development only. Takes the start screen's pictures again; do it whenever the outside of the house changes.
// Open /?shaders&quality=2 with a window of the shape's own proportions (win below), then: await (await import('/tools/ready.js')).go(); await (await import('/tools/title.js')).take('wide')
// and the same for 'mid' and 'tall'. They land in src/assets/title. take('wide', ['day'], true) only shows the picture, full size, and saves nothing.
export const VIEW = { // from where you would stand, at your own height. wide keeps the house to the right, clear of the menu. win: the window to take it in
  wide: { eye: [4.5, 2, 16], look: [-5, 2.9, 0], fov: 47, size: [2560, 1440], win: [1440, 810] },
  mid: { eye: [6.6, 1.8, 14], look: [0.9, 7.6, 0], fov: 60, size: [1650, 2200], win: [750, 1000] },
  tall: { eye: [5.4, 1.8, 14.6], look: [0.2, 6.3, 0], fov: 66, size: [1290, 2795], win: [420, 910] },
}
const LIT = { day: [], sunset: ['garden-light', 'kitchen-light'], night: ['garden-light', 'kitchen-light', 'lamp-light'] }
export async function take(form, only, look, name, shrink = 1) {
  const w = window.world, { SHOTS } = await import('/src/three/layout.js'), v = VIEW[form], [W, H] = v.size, out = [], took = []; w.hooks.save = null
  // drawn a quarter larger than it is kept, however small the window, and then made smaller: every edge comes out clean
  w.opt.body = false; w.opt.adapt = false; w.scale = 1; w.opt.sharp = 1; w.resize(); w.opt.sharp = Math.max(W / w.canvas.width, H / w.canvas.height) * 1.25; w.resize()
  SHOTS.title = { room: 'garden', eye: v.eye, look: v.look, fov: v.fov - (w.portrait ? 18 : 0) }; w.place = 'garden'; w.shot = 'title' // held upright, the game itself widens every view by 18
  for (const t of only ?? Object.keys(LIT)) {
    for (const id of [...LIT.night, 'string-light']) if (w.isOn(id) !== LIT[t].includes(id)) w.toggle(id)
    await window.setT(t, ['rain', 'snow'].includes(name) ? name : 'clear'); w.blend = null; await window.st(1.5, 15); w.draw()
    const c = document.createElement('canvas'), s = w.canvas, k = Math.min(s.width / W, s.height / H); c.width = W; c.height = H
    const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(s, (s.width - W * k) / 2, (s.height - H * k) / 2, W * k, H * k, 0, 0, W, H)
    let p = c; if (shrink !== 1) { p = document.createElement('canvas'); p.width = W * shrink; p.height = H * shrink; const q = p.getContext('2d'); q.imageSmoothingQuality = 'high'; q.drawImage(c, 0, 0, p.width, p.height) }
    const data = p.toDataURL('image/webp', 0.88).split(',')[1]; took.push({ name: `${name ?? t}-${form}`, data }); out.push([t, s.width, s.height, Math.round(data.length * 0.75 / 1024) + ' KB'])
    if (look) { document.getElementById('shots')?.remove(); c.id = 'shots'; c.style.cssText = 'position:fixed;inset:0;z-index:9999;width:100%;height:100%;object-fit:contain;background:#000'; document.body.append(c) }
  }
  if (!look) for (const t of took) import.meta.hot?.send('game:title', t) // all at the end: a saved picture makes the page start again
  w.shot = null; return out
}
