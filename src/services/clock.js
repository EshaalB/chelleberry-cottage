// The clock of the house. It is this device's clock, plus however long you have slept in here. Opening the game again sets it right.
import { settings } from './storage'

const listeners = new Set(), pad = (n) => String(n).padStart(2, '0')
let shift = 0
export const clock = {
  now: () => new Date(Date.now() + shift),
  /** Wind it on to this moment. */
  to(at) { shift = at - Date.now(); clock.tell() },
  reset() { shift = 0; clock.tell() },
  get slept() { return shift !== 0 },
  tell: () => listeners.forEach((fn) => fn()),
  subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn) },
}
export const hhmm = (d = clock.now()) => `${pad(d.getHours())}:${pad(d.getMinutes())}`
/** The next time it is this o'clock, as a Date. "07:00" said at 8 in the evening is tomorrow. */
export function nextAt(t, from = clock.now()) {
  const [h, m] = t.split(':').map(Number), d = new Date(from); d.setHours(h, m, 0, 0)
  if (d <= from) d.setDate(d.getDate() + 1)
  return d
}
/** How long you can sleep: [id, words, until when], soonest first. */
export function naps(alarm, from = clock.now()) {
  const l = [['hour', 'An hour', new Date(+from + 36e5)], ['morning', 'Until morning', nextAt('07:00', from)], ['noon', 'Until noon', nextAt('12:00', from)], ['evening', 'Until evening', nextAt('17:30', from)], ['night', 'Until night', nextAt('20:30', from)]]
  if (alarm?.on) l.push(['alarm', 'Until the alarm', nextAt(alarm.at, from)])
  return l.sort((a, b) => a[2] - b[2])
}
const sound = (a) => (a && /^([01]\d|2[0-3]):[0-5]\d$/.test(a.at) ? { on: Boolean(a.on), at: a.at } : { on: false, at: '07:00' })
export const alarm = {
  get: () => sound(settings.get('alarm', null)),
  set(a) { settings.set('alarm', sound(a)); clock.tell() },
}
