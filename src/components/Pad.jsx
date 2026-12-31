import { useEffect, useState } from 'react'
import { useApp } from '../app/AppProvider'
import { ACTIONS, keys, pads } from '../services/options'

/* What every key does, drawn on the keyboard it is on. A name that can be moved to another key is a button. */
const ROWS = [
  [['Escape', 'Esc', 1.5], ...'1234567890'.split('').map((k) => [k, k]), ['-', '-'], ['=', '='], ['Backspace', '', 1.5]],
  [['Tab', 'Tab', 1.5], ...'qwertyuiop[]'.split('').map((k) => [k, k.toUpperCase()]), ['\\', '', 1.5]],
  [['CapsLock', '', 1.75], ...'asdfghjkl;\''.split('').map((k) => [k, k.toUpperCase()]), ['Enter', '', 2.25]],
  [['Shift', 'Shift', 2.25], ...'zxcvbnm,./'.split('').map((k) => [k, k.toUpperCase()]), ['ShiftRight', '', 2.75]],
  [['Control', '', 1.75], ['Meta', '', 1.25], ['Alt', '', 1.25], [' ', 'Space', 6.5], ['AltGr', '', 1.25], ['Menu', '', 1.25], ['ControlRight', '', 1.75]],
]
// [an action you can move, or null, what it says, the fixed key or part of the mouse]
export const MODES = {
  walk: ['Walking', ['forward', 'left', 'back', 'right', 'run', 'jump', 'crouch'], [['mouse', 'Look'], 'use', 'way', 'goals', 'photo', ['Escape', 'Menu']]],
  hold: ['Holding', ['throw', 'turn', 'tip', 'alt'], [['mouse', 'Aim'], 'use', ['left', 'Use, put down'], 'jump']],
  sit: ['Sitting', [['t', 'Television'], ['r', 'Next channel'], ['q', 'Last channel'], ['k', 'Knit'], ['b', 'Blanket']], [['mouse', 'Look'], ['f', 'Eat or drink'], ['c', 'Close your eyes'], ['e', 'Get up']]],
}
const SAY = { throw: 'Throw at the dot, hold for harder', use: 'Use, pick up, put down', way: 'Follow the wind' }

export function Pad({ mode }) {
  const { toast } = useApp(), [wait, setWait] = useState(null), [at, setAt] = useState(null)
  useEffect(() => {
    if (!wait) return
    const k = (e) => { e.preventDefault(); e.stopPropagation(); if (e.key !== 'Escape' && !keys.bind(wait, e.key)) return toast('That key already has a job'); setWait(null) }
    window.addEventListener('keydown', k, true); return () => window.removeEventListener('keydown', k, true)
  }, [wait, toast])
  const [title, left, right] = MODES[mode], map = keys.map, key = (a) => (Array.isArray(a) ? a[0] : map[a]), lit = new Set([...left, ...right].map(key))
  const cap = (k) => ({ mouse: 'Mouse', left: 'Click', Escape: 'Esc', ' ': 'Space' })[k] ?? (k.length === 1 ? k.toUpperCase() : k)
  const line = (a) => {
    const own = !Array.isArray(a), k = key(a), n = own ? SAY[a] ?? ACTIONS.find(([id]) => id === a)[1] : a[1], on = { onPointerEnter: () => setAt(k), onPointerLeave: () => setAt(null), onFocus: () => setAt(k), onBlur: () => setAt(null) }
    const body = <><span>{wait === a ? 'Press a key' : n}</span><kbd>{cap(k)}</kbd></>
    return <li key={own ? a : k + n}>{own ? <button type="button" className={wait === a ? 'is-waiting' : ''} aria-label={`${n}: ${cap(k)}. Change it`} {...on} onClick={(e) => { e.currentTarget.blur(); setWait(a) }}>{body}</button> : <div {...on}>{body}</div>}</li>
  }
  const cls = (k) => `cap ${lit.has(k) ? 'is-lit' : ''} ${at === k ? 'is-at' : ''}`
  return (
    <section className="keymap" aria-label={`Keys: ${title}`}>
      <ul className="keymap-l">{left.map(line)}</ul>
      <svg viewBox="0 0 468 300" aria-hidden="true">
        <path d="M234 0V22" className="lead" />
        <rect x="2" y="24" width="464" height="164" rx="12" className="case" />
        {ROWS.map((r, j) => { let x = 9; return r.map(([k, n, w = 1]) => { const X = x; x += w * 30; return <g key={k} className={cls(k)}><rect x={X + 1.5} y={31.5 + j * 30} width={w * 30 - 3} height="27" rx="5" />{n && <text x={X + w * 15} y={49.5 + j * 30}>{n}</text>}</g> }) })}
        <path d="M234 188V206" className="lead" />
        <g className={cls('mouse')}><rect x="203" y="206" width="62" height="90" rx="30" /></g>
        <g className={cls('left')}><path d="M232 208h-1a26 26 0 0 0-26 28v8h27z" /></g>
        <path d="M234 206v38M205 245h58" className="lead" /><rect x="230" y="218" width="8" height="16" rx="4" className="wheel" />
      </svg>
      <ul className="keymap-r">{right.map(line)}</ul>
      <p>Choose a name to give it another key. The arrow keys always walk and turn.</p>
    </section>
  )
}
/** The same for a phone or a tablet. */
export function Touch() {
  return (
    <section className="keymap is-touch" aria-label="Touch controls">
      <svg viewBox="0 0 468 240" role="img" aria-label="Stick at the bottom left, menu at the top right, the button that uses things at the bottom right, with crouch and jump above it">
        <rect x="10" y="10" width="448" height="220" rx="26" className="case" /><rect x="22" y="22" width="424" height="196" rx="14" className="glass" />
        <circle cx="82" cy="164" r="36" className="stroke" /><circle cx="92" cy="154" r="15" className="full" /><text x="82" y="116">Walk</text>
        <path d="M190 104c26-24 60-24 86 0m0 0-3-15m3 15-15-1" className="stroke" /><text x="234" y="134">Drag to look</text>
        <circle cx="406" cy="182" r="20" className="full" /><text x="348" y="187">Tap to use</text><circle cx="372" cy="134" r="11" className="stroke" /><circle cx="412" cy="134" r="11" className="stroke" /><text x="350" y="112">Crouch</text><text x="414" y="112">Jump</text>
        <circle cx="414" cy="52" r="15" className="full" /><text x="374" y="57">Menu</text>
      </svg>
      <p>Drag left to look left. Tap the floor to walk there. Tap a thing to use it. Push the stick right to its edge to run.</p>
    </section>
  )
}
/** And for a controller: where each thing is, by the names the buttons have now. */
const PLACE = [['jump', 'Jump'], ['use', 'Use'], ['alt', 'Other'], ['crouch', 'Crouch'], ['turn', 'Turn'], ['tip', 'Tip'], ['throw', 'Throw'], ['goals', 'Goals'], ['menu', 'Menu']]
export function Gamepad() {
  return (
    <section className="keymap is-touch is-pad" aria-label="Controller">
      <svg viewBox="100 20 360 200" aria-hidden="true">
        <path d="M190 46h180c34 0 50 22 60 62 10 42 12 82-12 88-22 6-34-20-54-42-6-6-12-8-20-8H216c-8 0-14 2-20 8-20 22-32 48-54 42-24-6-22-46-12-88 10-40 26-62 60-62z" className="stroke" />
        <circle cx="188" cy="84" r="20" className="stroke" /><text x="188" y="89">Walk</text><circle cx="326" cy="128" r="20" className="stroke" /><text x="326" y="133">Look</text>
        <path d="M228 108h13v14h14v13h-14v14h-13v-14h-14v-13h14z" className="stroke" />
        {[[372, 62], [350, 85], [394, 85], [372, 108]].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="11" className="stroke" />)}
      </svg>
      <ul className="pad-list">{PLACE.map(([id, n]) => <li key={id}><kbd>{pads.name(id)}</kbd><span>{n}</span></li>)}</ul>
    </section>
  )
}
