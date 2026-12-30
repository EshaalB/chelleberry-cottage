import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Check, Menu } from 'lucide-react'
import { Icon } from './Icon'
import { useWorld, Spot } from '../app/WorldProvider'
import { useApp } from '../app/AppProvider'
import { THINGS } from '../three/world'
import { ROOMS } from '../three/plan'
import { settings } from '../services/storage'
import { audio } from '../services/audio'
import { useLocalState } from '../hooks/usePersistentState'
import { useGoals } from '../hooks/useGoals'
import { goals } from '../services/goals'
import { isPage } from './Menu'
import { useOptions } from '../hooks/useOptions'
import { keys, pads } from '../services/options'
import { listen } from './listen'

const WALK = { forward: [1, 0, 0], ArrowUp: [1, 0, 0], back: [-1, 0, 0], ArrowDown: [-1, 0, 0], left: [0, -1, 0], right: [0, 1, 0], ArrowLeft: [0, 0, -1], ArrowRight: [0, 0, 1] }

/** Take the mouse for looking. The plain, unaccelerated kind where the browser has it, so the same push always turns you as far. */
export const grab = async (el) => {
  if (!el?.requestPointerLock) return false
  try { await el.requestPointerLock({ unadjustedMovement: true }) } catch (e) { if (e?.name === 'NotSupportedError') try { await el.requestPointerLock() } catch { /* not now */ } }
  if (document.pointerLockElement !== el) await new Promise((r) => setTimeout(r, 120)) // some browsers answer before it has happened
  return document.pointerLockElement === el
}
/** Looking by dragging. A finger turns your head the way it goes; the mouse takes hold of the picture and pulls it. */
export const drag = (world, e, x, y) => (e.pointerType === 'mouse' ? world.look(x, y) : world.look(-x, world.invert ? y : -y))
export const steers = () => !matchMedia('(pointer: coarse)').matches && settings.get('mouse-look', true)

/** Look by dragging, tap a thing to use it, tap the floor to walk there. */
function useTaps(world, layer, latest, still, free, setWalked) {
  useEffect(() => {
    if (!world || still) return
    const el = layer.current
    let d = null, eat = false
    const down = (e) => { if (e.button === 0 && !d) d = { id: e.pointerId, x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, far: false } }
    const move = (e) => {
      if (!d || d.id !== e.pointerId) return
      if (!d.far && Math.hypot(e.clientX - d.x, e.clientY - d.y) > 6) { d.far = true; d.lx = e.clientX; d.ly = e.clientY; el.setPointerCapture(e.pointerId); el.classList.add('is-dragging') }
      if (d.far) { drag(world, e, e.clientX - d.lx, e.clientY - d.ly); d.lx = e.clientX; d.ly = e.clientY }
    }
    const up = (e) => {
      if (!d || d.id !== e.pointerId) return
      const g = d; d = null; el.classList.remove('is-dragging')
      // a button clicked with the mouse must not catch the space bar afterwards
      if (e.pointerType === 'mouse') setTimeout(() => el.contains(document.activeElement) && document.activeElement.blur())
      if (g.far) { eat = true; setTimeout(() => (eat = false)); return }
      if (e.type === 'pointerup' && e.target === el) {
        const t = !free && world.pickAt(e.clientX, e.clientY)
        if (t && (t.act || !world.hands.full || t.door)) return void latest.current(t)
        if (world.hands.full && !free && world.hands.tap(world.ray(e.clientX, e.clientY).ray.direction)) return
        if (t) return void latest.current(t)
        const p = world.ground(e.clientX, e.clientY)
        if (p) { world.path?.off?.(); world.walkTo(p.x, p.z); setWalked(true) }
      }
    }
    const point = (e) => { world.pointer = e.pointerType === 'mouse' && document.pointerLockElement !== el && el.contains(e.target) ? [e.clientX, e.clientY] : null; world.lookT = 0; world.wake() }
    const click = (e) => { if (eat) { e.stopPropagation(); e.preventDefault() } }
    const off = listen([window, { pointermove: point }], [el, { pointerdown: down, pointermove: move, pointerup: up, pointercancel: up }], [el, { click }, true])
    return () => { world.pointer = null; off() }
  }, [world, still, free, setWalked])
}
// The mouse belongs to the camera for as long as you are walking about, so there is never a cursor in the way.
// A close-up or a menu gives it back, and it is taken again the moment that shuts. Esc is the browser's own way out, and stops the game.
function useMouse(world, layer, act, release, { still, free, panel, onPanel }) {
  const freed = useRef(-9e9), [held, setHeld] = useState(false) // the mouse is steering
  const [ask, setAsk] = useState(false) // it could be, but needs a click first
  const esc = useRef(false)
  useEffect(() => { const k = (e) => { if (e.key === 'Escape') esc.current = e.type === 'keydown' }; return listen([window, { keydown: k, keyup: k, blur: () => { esc.current = false } }, true]) }, [])
  useEffect(() => {
    if (!world || still || free || panel || !steers()) return
    const el = layer.current
    let asking = false, able = true, gone = false, was = false, t = 0, since = 0
    const take = async (sure) => {
      if (esc.current) return void setTimeout(() => take(sure), 60) // the Esc that shut the menu is still down: taking the mouse now would only lose it again, and open the menu a second time
      if (asking || !able || gone || document.pointerLockElement === el) return
      asking = true; const ok = await grab(el); asking = false
      if (gone) { if (ok) document.exitPointerLock(); return }
      if (!ok && sure && performance.now() - freed.current > 2000) able = false // this browser or frame doesn't allow it: dragging looks around instead
      if (!ok && able) t = setTimeout(() => !gone && !document.pointerLockElement && setAsk(true), 500)
      if (!able) setAsk(false)
    }
    const on = () => {
      const h = document.pointerLockElement === el
      setHeld(h)
      if (h) { was = true; since = performance.now(); setAsk(false); clearTimeout(t) } else { release.current?.(); if (was) { freed.current = performance.now(); if (freed.current - since > 400) { audio.play('ui-open'); onPanel('menu') } else setAsk(true) } }
    }
    take()
    const move = (e) => {
      if (document.pointerLockElement === el && Math.hypot(e.movementX, e.movementY) < 400) world.look(-e.movementX, world.invert ? e.movementY : -e.movementY)
    } // some browsers send one wild jump now and then
    const press = (e) => {
      if (document.pointerLockElement === el) { if (e.button === 0) { e.stopPropagation(); world.using = true; act.current() } return }
      if (e.pointerType === 'mouse' && e.button === 0 && able && el.contains(e.target)) { e.stopPropagation(); take(true) }
    }
    const key = (e) => { if (e.isTrusted && e.key !== 'Escape' && !e.repeat) take() }
    const off = listen([document, { pointerlockchange: on, mousemove: move }], [window, { pointerdown: press, pointerup: () => { world.using = false } }, true], [window, { keydown: key }])
    return () => {
      gone = true; off(); clearTimeout(t); setAsk(false); setHeld(false)
      if (document.pointerLockElement === el) document.exitPointerLock()
    }
  }, [world, still, free, panel, onPanel])
  return { held, ask }
}
const SIPS = { turn: 1, tip: 2 } // with empty hands, these two keys are the second and third thing you can do
/** Everything the keys do. release: lets go of them all. */
function useKeys(world, { act, sip, lead, latest, release }, { still, free, onPanel, setWalked, toast }) {
  useEffect(() => {
    if (!world || still) return
    const once = { tip: () => world.hands.flip(), call: () => world.pets.callAll(), way: () => lead.current(), doll: () => latest.current({ id: 'doll', now: true }), photo: () => latest.current({ id: 'photo', now: true }) }
    const held = new Set(); let run = false, wind = 0 // when you began to draw your arm back
    const sum = () => {
      const v = [0, 0, 0]
      held.forEach((k) => WALK[k].forEach((n, i) => (v[i] += n)))
      Object.assign(world.input, { f: Math.sign(v[0]), s: Math.sign(v[1]), t: Math.sign(v[2]), run })
      world.wake()
    }
    const down = (e) => {
      if (e.target.closest?.('input:not([type=range]):not([type=checkbox]), textarea, select') || e.ctrlKey || e.metaKey || e.altKey) return
      const k = keys.of(e) ?? (e.key.length === 1 ? e.key.toLowerCase() : e.key)
      if (k === 'run') { run = true; return sum() }
      if (k === 'use') { if (!e.repeat) { world.using = true; act.current() } return }
      if (k === 'alt' && !e.repeat) return void sip.current(0)
      if (!world.hands.held && !e.repeat && SIPS[k]) return void sip.current(SIPS[k])
      if (k === 'more' && !e.repeat) return void sip.current(3)
      if (k === 'throw' && !free) { if (!e.repeat && world.hands.held) { wind = performance.now(); world.winding = true; world.wake() } return }
      if (k === 'turn' && !free) { if (!e.repeat) world.turning = world.hands.held ? 1 : 0; return }
      if (once[k] && !e.repeat && !free) return void once[k]()
      if (!free && !e.repeat && !e.defaultPrevented && !e.target.closest?.('.sheet') && (k === 'Escape' || k === 'Tab' || k === 'm' || k === 'goals')) {
        e.preventDefault()
        audio.ensure(); audio.play(k === 'goals' ? 'ui-goals' : 'ui-open'); onPanel(k === 'goals' ? 'goals' : 'menu')
        return
      }
      if (k === 'crouch' && !e.repeat) { world.crouch(); return }
      if (k === 'jump') { if (e.target.closest?.('button, input, summary, a')) return; e.preventDefault(); if (!e.repeat || world.onBed) world.jump(); return }
      if (k === '[' || k === ']') {
        const v = Math.min(3, Math.max(0.2, Math.round((world.sensitivity + (k === ']' ? 0.1 : -0.1)) * 20) / 20))
        world.sensitivity = v
        settings.set('look-speed', v)
        toast(`Mouse sensitivity ${v.toFixed(2)}`)
        return
      }
      if (!WALK[k] || e.defaultPrevented) return
      if (e.target.closest?.('input, .sheet') && k.startsWith('Arrow')) return
      e.preventDefault(); if (document.activeElement?.closest?.('.room')) document.activeElement.blur()
      held.add(k); sum(); setWalked(true)
    }
    const up = (e) => { const k = keys.of(e) ?? e.key; if (k === 'use') world.using = false; if (k === 'run') { run = false; return sum() } if (k === 'throw' && wind) { world.winding = false; world.hands.throw(Math.min(1, (performance.now() - wind) / 900)); wind = 0; return } if (k === 'turn') { if (world.turning === 1) world.hands.nudge(); world.turning = 0; return } if (held.delete(k)) sum() }
    const clear = () => { held.clear(); run = world.using = world.winding = false; wind = 0; world.turning = 0; sum() }; release.current = clear
    const off = listen([window, { keydown: down, keyup: up, blur: clear }])
    return () => { clear(); off() }
  }, [world, still, free, onPanel, setWalked, toast]) // nothing here may change while you walk: it would let go of the keys you hold
}

/**
 * Being in the place. Look with the mouse or by dragging, walk with the keys or by clicking the
 * floor, click a thing to walk up and use it. `busy` means a close-up is open; `free` means walk and look, but leave
 * the things alone (decorating).
 */
export default function Room({ onOpen, busy, free, onPanel, panel }) {
  const { world, failed, place, prompt } = useWorld()
  const { toast } = useApp(), opt = useOptions()
  const [walked, setWalked] = useLocalState('walked', false)
  const layer = useRef(null)
  const paused = isPage(panel), still = busy || paused // the game has stopped for a menu or a close-up
  useEffect(() => { if (world) { world.free = free; world.wake() } }, [world, free])
  useEffect(() => { if (paused) world?.halt() }, [world, paused]) // or arriving would shut the menu
  const coarse = matchMedia('(pointer: coarse)').matches, sheet = panel === 'style' || panel === 'wardrobe' // a card at the side, with the room beside it

  const list = world ? world.here() : []
  const name = (t) => (world ? world.label(t) : t.label)
  const use = async (t) => {
    audio.ensure(); world.press(); audio.play(t.extra ? 'ui-use2' : 'ui-use')
    if (!world.calm) for (const el of main.current?.querySelectorAll('.dot, .act.is-main, .tap-with.is-main .tap') ?? []) el.animate([{ scale: 1 }, { scale: 0.84, offset: 0.3, easing: 'cubic-bezier(.3, 1.6, .5, 1)' }, { scale: 1 }], 240)
    if (await world.approach(t)) { onOpen(t); setWalked(true) }
  }

  const latest = useRef(null); latest.current = use
  const release = useRef(null)
  const act = useRef(null), sip = useRef(null), wish = useRef(-9e9)
  sip.current = (n) => { const t = list.filter((q) => q.extra)[n]; if (t && !free) use(t) }
  const lead = useRef(null)
  lead.current = () => {
    const s = world.recipe.now && world.recipe.next(); if (s?.at) { world.guide('kitchen', null, [s.at.x, s.at.z]); return toast(s.note ? `${s.text}. ${s.note}` : s.text) }
    const g = goals.list().find((q) => !q.done && q.where)
    if (!g) return toast('Choose a goal first, and the wind will show you the way')
    if (world.guide(g.where, g.at)) toast(g.text)
  }
  act.current = () => { const t = list.find((q) => q.id === prompt); if (t && !free) { wish.current = 0; use(t) } else if (!free && world?.hands.busy) wish.current = performance.now() }
  useEffect(() => { if (prompt && performance.now() - wish.current < 500) act.current() }, [prompt]) // pressed a moment too soon, while your hands were still at it: it counts
  useTaps(world, layer, latest, still, free, setWalked)
  const { held, ask } = useMouse(world, layer, act, release, { still, free, panel, onPanel })
  useKeys(world, { act, sip, lead, latest, release }, { still, free, onPanel, setWalked, toast })

  // the menu button and your goals step back while you walk
  const main = useRef(null)
  useEffect(() => {
    if (!world || still || opt.hud !== 'fade') return
    let on = 0; const t = setInterval(() => { on = world.vel > 0.3 ? on + 1 : 0; main.current?.classList.toggle('is-walking', on > 5) }, 250)
    return () => clearInterval(t)
  }, [world, still, opt.hud])
  const [fps, setFps] = useState(null)
  useEffect(() => { if (!world || !opt.fps) return setFps(null); world.hooks.fps = setFps; return () => { world.hooks.fps = null } }, [world, opt.fps])

  if (failed) return (
    <main className="start"><div className="side">
      <h1>The house can’t be drawn here</h1>
      <p>This browser can’t draw in 3D at all. It’s often a setting: look for “Use graphics acceleration when available” in the browser’s system settings, turn it on and open Chelleberry Cottage again. Your diaries and the quieter things work without it.</p>
      <ul className="list">{THINGS.filter((t) => ['window', 'desk', 'books', 'bowl'].includes(t.id)).map((t) => <li key={t.id}><button type="button" onClick={() => onOpen(t)}>{name(t)}</button></li>)}</ul>
      <div className="row"><button type="button" className="btn" onClick={() => onPanel('settings')}>Settings</button><button type="button" className="btn" onClick={() => onPanel('goals')}>Goals</button></div>
    </div></main>
  )
  const near = !free && list.find((t) => t.id === prompt), more = free ? [] : list.filter((t) => t.extra).slice(0, 4)
  return (
    <main ref={main} className={`room ${held ? 'is-held' : ''}`} inert={still ? '' : undefined}>
      <div className="room-layer" ref={layer} role="group" aria-label={ROOMS[place].name}>
        {world && !still && !free && list.filter((t) => !t.extra).map((t) => {
          const g = world.target(t)
          return g && <Spot key={`${place}-${t.id}`} id={`${place}-${t.id}`} target={g} label={name(t)} onClick={() => use(t)} data-object={t.id} className={t.id === prompt ? `is-near ${world.framed ? 'is-framed' : ''}` : ''} />
        })}
      </div>
      {opt.dot && !free && (held || coarse || pads.on) && !still && <i className={`dot ${near ? 'is-on' : ''}`} aria-hidden="true" />}
      {coarse && world && !still && <Stick world={world} onUse={() => setWalked(true)} />}
      {fps !== null && <output className="fps" aria-hidden="true">{fps}</output>}
      {coarse && !still && !free && world && !sheet && <Thumb world={world} near={near} more={more} name={name} use={use} />}
      {!coarse && opt.hints && !sheet && !free && !still && world && <Actions coarse={coarse} world={world} near={near} more={more} name={name} use={use} />}
      {opt.hints && !sheet && !free && !still && world && !near && !more.length && !world.hands.held && (ask && !pads.on ? <p className="prompt is-hint">Click to look around</p> : !walked && <p className="prompt is-hint">{coarse ? 'Move with the left stick. Drag the scene to look. Tap an object or its action to use it.' : pads.on ? `Left stick to walk, right stick to look, ${keys.name('use')} to use or pick up.` : `${['forward', 'left', 'back', 'right'].map((k) => keys.name(k)).join(' ')} to walk, the mouse to look, ${keys.name('use')} to use or pick up.`}</p>)}
      {!free && !still && !sheet && opt.hud !== 'off' && <p key={place} className="place" aria-hidden="true">{ROOMS[place].name}</p>}
      {!free && !still && !sheet && (coarse || opt.hud !== 'off') && <Hud onPanel={onPanel} coarse={coarse} />}
      {world?.yard?.skipping() && <SkipTimer yard={world.yard} coarse={coarse} />}
    </main>
  )
}
/** While you skip: the seconds, the jumps, your best, and how many trips you have left. On a phone the whole screen is the jump button. */
function SkipTimer({ yard, coarse }) {
  const [, again] = useState(0), R = yard.skipping()
  useEffect(() => { const t = setInterval(() => again((n) => n + 1), 100); return () => clearInterval(t) }, [])
  if (!R) return null
  return (
    <>
      {coarse && !R.auto && <button type="button" className="skip-tap" aria-label="Jump" onPointerDown={() => yard.hop()} />}
      <div className="skip-timer" role="status" aria-live="off">
        <span><b>{R.time.toFixed(1)}</b>seconds</span><span className="is-n"><b key={R.n}>{R.n}</b>{R.n === 1 ? 'jump' : 'jumps'}</span>
        {!R.auto && <span><b>{Math.max(yard.best, R.n)}</b>best</span>}
        <small>{R.auto ? 'Walk away to stop' : R.n || R.slips ? `${3 - R.slips} ${R.slips === 2 ? 'try' : 'tries'} left` : coarse ? 'Tap as the rope comes down' : `${keys.name('jump')} as the rope comes down`}</small>
      </div>
    </>
  )
}

/** What you can do, written on the thing itself, each with its own key; and in the corner, what you can do with what you hold. */
const KEYS = ['alt', 'turn', 'tip', 'more']
export function Actions({ coarse, world, near, more, name, use }) {
  const ref = useRef(null), low = useRef(null), held = world.hands.held?.it, target = near && world.target(near)
  useLayoutEffect(() => { world.acts = target ? { el: ref.current, target, get low() { return low.current } } : null; world.wake(); return () => { world.acts = null } }, [world, target])
  const row = (k, text, fn, main) => <button key={k + text} type="button" className={main ? 'act is-main' : 'act'} onClick={fn}>{!coarse && <kbd>{keys.name(k)}</kbd>}<span>{text}</span></button>
  const extra = more.map((t, i) => row(KEYS[i], t.label, () => use(t)))
  const grips = world.hands.movable && !coarse ? [['throw', 'Throw', () => world.hands.throw(0.4)], ['turn', 'Turn', () => world.hands.nudge()], ['tip', 'Tip over', () => world.hands.flip()]].map(([k, t, fn]) => row(k, t, fn)) : []
  const corner = held || !near ? [...extra, ...grips] : []
  return <>
    {near && <div ref={ref} className="acts">{row('use', name(near), () => use(near), true)}{!held && extra}</div>}
    {corner.length > 0 && <div ref={low} className="acts is-corner">{held && <p>{held.name.charAt(0).toUpperCase() + held.name.slice(1)}</p>}{corner}</div>}
  </>
}

/** What you're up to, where you can always see it, and the way into the menu. */
/** The recipe you are following. It ticks itself off as you go, in whatever order you do it. */
function Cooking({ recipe, coarse }) {
  const steps = recipe.steps(), next = steps.find((s) => !s.ok), list = coarse ? [next ?? steps.at(-1)] : steps
  return (
    <section className={`aims ${recipe.end === 'good' ? 'is-good' : ''}`} aria-label={recipe.now.name}>
      <span className="aims-head">{recipe.now.name}{coarse ? <small>{steps.filter((s) => s.ok).length} of {steps.length}</small> : next && <small><kbd>{keys.name('way')}</kbd>the way</small>}</span>
      {list.map((s) => <span key={s.text} className={`aim ${s.ok ? 'is-done' : s === next ? 'is-next' : ''}`}><i aria-hidden="true">{s.ok ? <Check size={14} strokeWidth={4} /> : null}</i><span>{s.text}{s === next && s.note && <small>{s.note}</small>}{s === next && s.k !== undefined && <progress max="1" value={s.k} />}</span>{s.far && !s.ok ? <em>{s.far}</em> : null}</span>)}
    </section>
  )
}
function Hud({ onPanel, coarse }) {
  const s = useGoals(), list = goals.list().slice(0, 3), { world } = useWorld(), recipe = world?.recipe.now && world.recipe
  return (
    <>
      <button type="button" className="round pausebtn" aria-label="Menu" title="Menu" onClick={() => { audio.ensure(); audio.play('ui-open'); onPanel('menu') }}><Menu size={22} strokeWidth={2} /></button>
      {recipe && world?.opt.hud !== 'off' ? <Cooking recipe={recipe} coarse={coarse} /> : s.show && world?.opt.hud !== 'off' && <button type="button" className="aims" onClick={() => onPanel('goals')} aria-label="Goals">
        {list.length ? <><span className="aims-head">Goals{coarse && <small>{list.filter((g) => g.done).length} of {list.length}</small>}{!coarse && <><kbd>{keys.name('goals')}</kbd><small><kbd>{keys.name('way')}</kbd>the way</small></>}</span>{(coarse ? list.filter((g) => !g.done).slice(0, 1) : list).map((g) => <span key={g.id} className={`aim ${g.done ? 'is-done' : ''}`}><i aria-hidden="true">{g.done ? <Check size={12} strokeWidth={4} /> : null}</i><span>{g.text}</span>{g.far && !g.done && <em>{g.far[0]} of {g.far[1]}</em>}</span>)}</> : <span className="aims-head">Set a goal{!coarse && <kbd>{keys.name('goals')}</kbd>}</span>}
      </button>}
    </>
  )
}

/** Small people, so it is plain which button does what. */
const Body = ({ d, x, y }) => <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx={x} cy={y} r="2.1" fill="currentColor" stroke="none" /><path d={d} /></svg>
/** Everything the right thumb does, always in the same place and only as pictures. What they would do is written on the thing itself (Actions). */
function Thumb({ world, near, more, name, use }) {
  return (
    <div className="thumb" role="group" aria-label="Touch actions">
      {(near || more.length > 0) && <div className="thumb-context">
        {near && <button type="button" className="btn primary" onClick={() => use(near)}>{name(near)}</button>}
        {more.map(t => <button key={t.label} type="button" className="btn" onClick={() => use(t)}>{t.label}</button>)}
      </div>}
      {world.hands.movable && <div className="thumb-row">{[['Throw', 'paper-plane-tilt', () => world.hands.throw(0.4)], ['Turn', 'arrows-clockwise', () => world.hands.nudge()], ['Tip over', 'arrows-left-right', () => world.hands.flip()]].map(([t, icon, fn]) => <button key={t} type="button" className="tap" aria-label={t} onClick={fn}><Icon name={icon} /></button>)}</div>}
      <div className="thumb-row">
        <button type="button" className="tap" aria-label="Crouch" aria-pressed={world.low} onClick={() => world.crouch()}><Body x={8.6} y={8.2} d="M8.2 12.2c-2 1.6-2.4 3.6-1.4 5h4.6v4M6.8 17.2l-2 4M9 12.4l3.6 2.4M19 7v7m-2.6-2.4L19 14.2l2.6-2.6" /></button>
        <button type="button" className="tap" aria-label="Jump" onClick={() => world.jump()}><Body x={9} y={4.4} d="M9 8.2v5.4M9 8.8 4.6 6.6M9 8.8l4-2.6M9 13.6l-4 1.2.4 3.6M9 13.6l3 2.6-1.8 3M19.4 14V7m-2.6 2.6 2.6-2.6L22 9.6" /></button>
      </div>
    </div>
  )
}

function Stick({ world, onUse }) {
  const ref = useRef(null), knob = useRef(null), id = useRef(null)
  const set = (e) => {
    const b = ref.current.getBoundingClientRect(), r = b.width / 2
    let x = (e.clientX - b.left - r) / r, y = (e.clientY - b.top - r) / r
    const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l }
    knob.current.style.transform = `translate(${x * r * 0.6}px, ${y * r * 0.6}px)`
    Object.assign(world.input, { f: Math.abs(y) > 0.15 ? -y : 0, s: Math.abs(x) > 0.15 ? x : 0, run: l > 1.05 && y < -0.5 }); world.wake()
  }
  const end = () => { id.current = null; if (knob.current) knob.current.style.transform = ''; if (world) Object.assign(world.input, { f: 0, s: 0, run: false }) }
  useEffect(() => end, []) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div ref={ref} className="stick" aria-hidden="true" onPointerDown={(e) => {
      if (id.current !== null) return
      id.current = e.pointerId
      e.currentTarget.setPointerCapture(e.pointerId)
      set(e)
      onUse()
    }} onPointerMove={(e) => id.current === e.pointerId && set(e)} onPointerUp={e => id.current === e.pointerId && end()} onPointerCancel={e => id.current === e.pointerId && end()} onLostPointerCapture={e => id.current === e.pointerId && end()}>
      <i ref={knob} />
    </div>
  )
}
