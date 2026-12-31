// Only with ?tune in the address: a speed meter and temporary sliders, to choose numbers by eye and on a real phone.
import Stats from 'stats.js'
import { GUI } from 'three/addons/libs/lil-gui.module.min.js'
import { wx } from '../three/weather'

export function tune(world) {
  const stats = new Stats(); document.body.appendChild(stats.dom); stats.dom.style.cssText += ';top:auto;bottom:0;z-index:100' // clear of the Back button
  const tick = () => { stats.update(); requestAnimationFrame(tick) }; tick() // click the meter for milliseconds a frame
  const at = { grass: world.opt.grass, wind: world.sky.k ?? 1, triangles: '' }, gui = new GUI({ title: 'Tune' })
  gui.domElement.style.zIndex = 100
  gui.add(at, 'grass', 0, 1.5, 0.05).name('Grass amount').onFinishChange((v) => { world.opt.grass = v; for (const g of world.lawns ?? []) { g.much = v; g.plant(v) } world.wake() })
  gui.add(at, 'wind', 0, 2.5, 0.05).name('Wind').onChange((v) => { world.sky.k = v; world.wake() })
  for (const [u, name] of [['uWave', 'Grass waves'], ['uTall', 'Heaped clouds'], ['uMist', 'Valley mist']]) gui.add(wx[u], 'value', 0, 2, 0.05).name(name).onChange(() => world.wake())
  gui.add(at, 'triangles').name('Last frame').listen().disable()
  setInterval(() => { at.triangles = `${Math.round(world.r.info.render.triangles / 1000)}k triangles` }, 500)
}
