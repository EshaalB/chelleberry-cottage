// How entering feels: await (await import('/tools/entry.js')).entry() right after the page has loaded (add ?cold for a first visit).
// It presses Start as soon as it can, then writes down every slow frame until the whole house is there.
export async function entry(secs = 25) {
  const zz = (ms) => new Promise((r) => setTimeout(r, ms)), f = [], end = performance.now() + secs * 1000
  while (!window.world && performance.now() < end) await zz(30)
  world.hooks.save = null; const at = performance.now(); document.querySelector('.home-row button')?.click()
  for (let l = performance.now(); performance.now() < end && !(world.whole && performance.now() > (f.whole ??= performance.now()) + 5000);) { await new Promise((r) => requestAnimationFrame(r)); const n = performance.now(); f.push([Math.round(n - l), Math.round(n)]); l = n }
  world.hooks.save = null
  return { entered: Math.round(at), whole: Math.round(f.whole ?? 0), frames: f.length, slow: [...f].sort((a, b) => b[0] - a[0]).slice(0, 12).map(String), rooms: performance.getEntriesByType('mark').filter((m) => /^room/.test(m.name)).map((m) => `${m.name.slice(5)} ${Math.round(m.startTime)}`) }
}
