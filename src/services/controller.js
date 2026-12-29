// A game controller. Every button presses the key you gave that action, so whatever the keyboard can do, it can do too, menus included.
// Nothing runs until one is plugged in, and it lets go of everything when it is pulled out or the window loses you.
import { keys, options, pads } from './options'

const DEAD = 0.16, NAV = 'button:not(:disabled), input:not(:disabled):not([hidden]), summary, select, textarea, a[href]', ARROW = { 12: 'ArrowUp', 13: 'ArrowDown', 14: 'ArrowLeft', 15: 'ArrowRight' }
/** A round dead zone, then gentle at first and quick at the edge. The way you push never bends. */
export const stick = (x, y, curve = 1) => { const l = Math.hypot(x, y); if (!(l > DEAD)) return [0, 0]; const k = Math.min(1, (l - DEAD) / (0.95 - DEAD)) ** curve / l; return [x * k, y * k] }

class Controller {
  constructor() { this.was = []; this.world = null; this.raf = 0; this.wait = null; this.next = {}; this.picked = false; this.moving = false }
  start(world) {
    this.world = world
    const come = () => { if (!this.raf) { this.t = performance.now(); this.raf = requestAnimationFrame(this.poll) } }, go = () => { if (!this.pad()) this.stop() }
    const other = (e) => { if (e.isTrusted && pads.on && !(e.type === 'pointermove' && Math.hypot(e.movementX, e.movementY) < 3)) this.lead(false) }, KINDS = ['pointermove', 'pointerdown', 'keydown'], blur = () => this.letGo()
    addEventListener('gamepadconnected', come); addEventListener('gamepaddisconnected', go); addEventListener('blur', blur); for (const k of KINDS) addEventListener(k, other, true)
    if (this.pad()) come()
    return () => { this.stop(); removeEventListener('gamepadconnected', come); removeEventListener('gamepaddisconnected', go); removeEventListener('blur', blur); for (const k of KINDS) removeEventListener(k, other, true) }
  }
  pad() { return [...(navigator.getGamepads?.() ?? [])].find((p) => p?.connected && p.mapping === 'standard') ?? null }
  stop() { cancelAnimationFrame(this.raf); this.raf = 0; this.letGo(); this.lead(false) }
  letGo() { this.was.forEach((on, i) => on && this.#up(i)); this.was = []; this.run = false; if (this.moving && this.world) Object.assign(this.world.input, { f: 0, s: 0 }); this.moving = false }
  /** Whose names the prompts show: the controller's, or the keyboard's. */
  lead(on) { if (pads.on === on) return; pads.on = on; this.world?.emit() }
  #key(type, key) { const e = new KeyboardEvent(type, { key, bubbles: true, cancelable: true }); document.body.dispatchEvent(e); return e.defaultPrevented }
  // walking about, sitting somewhere, or in a menu
  get where() { return document.querySelector('.room:not([inert])') && !document.querySelector('.sheet') ? 'walk' : document.querySelector('.seated') && !document.querySelector('.gset, .sheet') ? 'seat' : 'menu' }
  poll = (now) => {
    this.raf = requestAnimationFrame(this.poll); const dt = Math.min(0.05, (now - this.t) / 1000), p = this.pad(); this.t = now
    if (!p || !document.hasFocus()) return
    const on = p.buttons.map((b) => b.pressed || b.value > 0.5), w = this.world, [lx, ly] = stick(p.axes[0], p.axes[1]), [rx, ry] = stick(p.axes[2], p.axes[3], 1.8), at = this.where
    if (lx || ly || rx || ry || on.some(Boolean)) this.lead(true)
    if (this.wait) { const i = on.findIndex((b, j) => b && !this.was[j]); this.was = on; if (i >= 0) { const f = this.wait; this.wait = null; f(i) } return }
    on.forEach((b, i) => { if (b !== Boolean(this.was[i])) b ? this.#down(i, at) : this.#up(i) })
    this.was = on
    if (at !== 'menu' && w && (rx || ry)) { const k = w.h * 2.1 * dt * options.s.padlook; w.look(-rx * k, w.invert ? ry * k : -ry * k); w.onTouch() }
    const walk = at === 'walk' && w && Boolean(lx || ly)
    if (walk || this.moving) { Object.assign(w.input, walk ? { f: -ly, s: lx } : { f: 0, s: 0 }); this.moving = walk; w.onTouch(); w.wake() }
    if (this.run && !walk) { this.run = false; this.#key('keyup', keys.map.run) }
    if (at !== 'walk') { // the left stick and the cross go through a menu, one step at a time, and on while you hold
      const d = on[12] || ly < -0.6 ? 12 : on[13] || ly > 0.6 ? 13 : on[14] || lx < -0.6 ? 14 : on[15] || lx > 0.6 ? 15 : 0
      if (d !== this.next.d) this.next = { d, t: now + 380 }; else if (d && now > this.next.t) this.next.t = now + 110; else return
      if (d) this.#go(ARROW[d])
    } else this.next = {}
  }
  #go(key) {
    const el = document.activeElement, side = key === 'ArrowLeft' || key === 'ArrowRight', back = key === 'ArrowUp' || key === 'ArrowLeft'
    this.picked = true
    if (side && el?.type === 'range') { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(el, Number(el.value) + (back ? -1 : 1) * (Number(el.step) || 1)); return el.dispatchEvent(new Event('input', { bubbles: true })) }
    if (this.#key('keydown', key)) return
    const box = [...document.querySelectorAll('[role=dialog]')].at(-1) ?? document.querySelector('main'), l = [...(box?.querySelectorAll(NAV) ?? [])].filter((n) => n.getClientRects().length), i = l.indexOf(el)
    l[i < 0 ? 0 : (i + (back ? l.length - 1 : 1)) % l.length]?.focus()
  }
  #down(i, at) {
    const a = pads.of(i)
    if (at === 'walk') { this.picked = false; if (a === 'run') { this.run = true } if (a) this.#key('keydown', a === 'menu' ? 'Escape' : keys.map[a]); return }
    if (i > 11 && i < 16) return
    if (i === 0 && (at === 'menu' || this.picked)) { const el = document.activeElement; return void (el?.matches?.(NAV) ? el.click() : this.#go('ArrowDown')) }
    this.#key('keydown', at === 'seat' ? { 0: 'e', 1: 'Escape', 2: 'f', 3: 'c', 4: 'q', 5: 'r', 8: 't', 9: 'Escape' }[i] ?? 'Unidentified' : { 1: 'Escape', 9: 'Escape', 4: 'q', 5: 'e' }[i] ?? 'Unidentified')
  }
  #up(i) { const a = pads.of(i); if (a && a !== 'run' && a !== 'menu') this.#key('keyup', keys.map[a]) }
  /** A light touch in the hand when something is set down or knocked on. */
  feel(name) {
    const k = { 'set-down': 0.3, clink: 0.25, knock: 0.45, thud: 0.5, bite: 0.15, drawer: 0.25 }[name]
    if (k && pads.on && options.s.rumble && !this.world?.calm) this.pad()?.vibrationActuator?.playEffect?.('dual-rumble', { duration: 55, weakMagnitude: k, strongMagnitude: k * 0.4 })?.catch?.(() => {})
  }
}
export const controller = new Controller()
