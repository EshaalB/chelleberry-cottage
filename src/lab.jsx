// Dev only: look at the house without the lock. Never part of a build.
import { World, DECOR_DEFAULT, DESK_DEFAULT } from './three/world'
import { STYLE_DEFAULT } from './content/style'
import { toWorld, ROOMS } from './three/plan'
const q = new URLSearchParams(location.search)
document.body.innerHTML = '<div id="s" style="position:fixed;inset:0"><canvas style="width:100%;height:100%;display:block"></canvas></div>'
const t0 = performance.now(), w = (window.w = new World(document.querySelector('canvas')))
await w.build()
window.buildMs = Math.round(performance.now() - t0)
w.setStyle(STYLE_DEFAULT); w.setDecor(DECOR_DEFAULT); w.setDesk(DESK_DEFAULT); w.setCare([]); w.setServed(null); w.setMode(...(q.get('mode') || 'day,clear').split(','))
w.setDiaries([{ id: 'a', title: 'Daily Thoughts', color: 'sage', icon: 'leaf' }])
window.addEventListener('resize', w.resize)
/** Stand somewhere in a room (its own coordinates) and look at a point in it. */
window.at = (room, x, z, lx, ly, lz) => {
  const [a, b] = toWorld(room, x, z), [c, d] = toWorld(room, lx, lz)
  w.seat = null
  w.shot = null
  w.blend = null
  w.place = room
  Object.assign(w.me, { x: a, z: b, yaw: Math.atan2(c - a, d - b), pitch: Math.atan2(ly - 1.52, Math.hypot(c - a, d - b)) })
  w.wake()
}
window.ROOMS = ROOMS
document.title = 'ready'
w.later.then(() => { window.allMs = Math.round(performance.now() - t0); document.title = 'all' })
