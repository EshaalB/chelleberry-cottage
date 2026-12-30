import { createContext, useContext, useEffect, useId, useRef, useState } from 'react'
import { ChevronRight, RotateCcw, Search, X } from 'lucide-react'
import { useApp } from '../app/AppProvider'
import { useWorld } from '../app/WorldProvider'
import { useAudio } from '../hooks/useAudio'
import { useOptions } from '../hooks/useOptions'
import { useGoals } from '../hooks/useGoals'
import { audio } from '../services/audio'
import { exportEverything, readBackupFile, restoreBackup, BackupError } from '../services/backup'
import { storageEstimate } from '../services/db'
import { goals } from '../services/goals'
import { ACTIONS, keys, KNITS, LOOKS, options, pads, PRESETS, TONES } from '../services/options'
import { settings } from '../services/storage'
import { CURRENCIES, currency } from '../services/purse'
import { MODES, Pad, Touch } from './Pad'
import { controller } from '../services/controller'
import { OldPin } from './OldPin'

/* what is being looked for. Lines that don't fit leave the page, and the cards that held only those go with them */
const Find = createContext(''), ALSO = [[/frame|quality|slow|sharp|detail/i, 'fps lag performance speed smooth resolution'], [/bright/i, 'dark light gamma'], [/colours|style|grain/i, 'filter theme look'], [/field of view/i, 'fov zoom wide'], [/bob|reduce motion/i, 'sick dizzy shake sway comfort accessibility'], [/sensitivity|invert|mouse/i, 'camera look turn'], [/hints|dot|goals|menu button/i, 'hud crosshair interface labels'], [/volume|sound|rain|wind|birds|crickets/i, 'audio loud quiet mute noise'], [/time|weather/i, 'day night sunset snow sky clock'], [/full screen/i, 'fullscreen window'], [/pet|rabbit|more than one/i, 'cat kitten dog puppy animal'], [/skin|hair|hands|you are/i, 'body character avatar gender'], [/shadow|glow|edges|grass|corner/i, 'graphics antialiasing bloom']]
const fits = (q, text) => !q || q.toLowerCase().trim().split(/\s+/).every((w) => (text + ' ' + ALSO.filter(([r]) => r.test(text)).map(([, a]) => a).join(' ')).toLowerCase().includes(w))
/* things of a kind, together. also: other words for what is in it */
export const Card = ({ title, also = '', children }) => { const q = useContext(Find), hit = q && fits(q, `${title} ${also}`)
  return <section className={`card ${q && !hit ? 'is-sift' : ''}`}><h3>{title}</h3><Find.Provider value={hit ? '' : q}>{children}</Find.Provider></section> }
export const Line = ({ name, note, onClick }) => (fits(useContext(Find), `${name} ${note ?? ''}`) ? <button type="button" className="opt is-line" onClick={onClick}><span>{name}{note && <small>{note}</small>}</span><ChevronRight size={20} strokeWidth={2} aria-hidden="true" /></button> : null)
/* one line of a settings page: its name on the left, what it is set to on the right */
const Row = ({ label, note, children, off, see }) => (fits(useContext(Find), `${label} ${note ?? ''}`) ? <div data-see={see} className={`opt ${off ? 'is-off' : ''}`}><span>{label}{note && <small>{note}</small>}</span>{children}</div> : null)
export const Switch = ({ label, note, value, onChange, off, see }) => <Row label={label} note={note} off={off} see={see}><button type="button" className="switch" role="switch" aria-checked={Boolean(value)} aria-label={label} disabled={off} onClick={() => {
  audio.play('tick')
  onChange(!value)
}}><b aria-hidden="true">{value ? 'On' : 'Off'}</b><i /></button></Row>
/* one of a few: buttons side by side while they are few and short, a dropdown when they are not */
export const Pick = ({ label, note, value, list, onChange }) => {
  const id = useId(), set = (v) => { audio.play('tick'); onChange(v) }, few = list.length < 4 && list.reduce((n, [, t]) => n + t.length, 0) < 27, on = list.some(([v]) => v === value)
  return <Row label={label} note={note}>{few ? <div className="seg" role="radiogroup" aria-label={label}>{list.map(([v, n], i) => <label key={v}><input type="radio" name={id} checked={v === value} tabIndex={v === value || (!on && !i) ? 0 : -1} onChange={() => set(v)} /><span>{n}</span></label>)}</div>
    : <select className="drop" aria-label={label} value={list.findIndex(([v]) => v === value)} onChange={(e) => set(list[e.target.value][0])}>{list.map(([v, n], i) => <option key={v} value={i}>{n}</option>)}</select>}</Row>
}
/* a slider, and a box beside it to type the number in. k: what one is written as */
export const Slide = ({ label, note, value, min = 0, max = 1, step = 0.01, see, k = 100, dp = 0, unit = '%', onChange, off }) => {
  const [text, setText] = useState(null), ok = (t) => { const v = parseFloat(t); setText(null); if (Number.isFinite(v)) onChange(Math.min(max, Math.max(min, v / k))) }
  return <Row see={see} label={label} note={note} off={off}><div className="slide"><input type="range" aria-label={label} min={min} max={max} step={step} value={value} disabled={off} onChange={(e) => onChange(Number(e.target.value))} />
    <label className="num"><input type="text" inputMode="decimal" size={4} aria-label={`${label}, as a number`} disabled={off} value={text ?? (value * k).toFixed(dp)} onFocus={(e) => e.target.select()} onChange={(e) => setText(e.target.value)} onBlur={() => text !== null && ok(text)} onKeyDown={(e) => { if (e.key === 'Enter') ok(e.target.value); if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); setText(null); e.target.closest('.slide').querySelector('input').focus() } }} />{unit}</label></div></Row>
}

/* the settings themselves: one page, in sections that open */
const OWN = [
  { id: 'play', name: 'Gameplay', hint: 'View, motion and what is shown while you play' },
  { id: 'controls', name: 'Controls', hint: 'Keys, mouse and touch' },
  { id: 'sound', name: 'Sound', hint: 'Volume, footsteps, rain and birds' },
  { id: 'graphics', name: 'Graphics', hint: 'Colours, quality and speed' },
  { id: 'data', name: 'Backup and privacy', hint: 'Save, restore or delete what you made' },
]
/** One short list; choosing a line opens its page beside it, or a list of its own (kids).
 *  more: the pause menu's own lines, put in front. { id, name, hint, node | kids, rows }; walk: what comes first under Gameplay; leave: the last line. */
export default function Settings({ onClose, title = 'Settings', more = [], first = null, walk = null, leave = null }) {
  const mine = (id) => OWN.some((t) => t.id === id), top = (id) => (mine(id) ? 'settings' : id), ALL = { id: 'settings', name: 'Settings', hint: 'Picture, sound, controls and your data', rows: true }, ROOT = [...more, ALL], home = more.find((t) => t.kids?.some((k) => k.id === first)), known = home || mine(first) || ROOT.some((t) => t.id === first)
  const [q, setQ] = useState(''), [tab, setTab] = useState(known ? first : null), [sub, setSub] = useState(home?.id ?? null), [tip, setTip] = useState(null), [mode, setMode] = useState('walk'), [sure, setSure] = useState(false), [n, setN] = useState(0), ref = useRef(null), page = useRef(null), nav = useRef(null), from = useRef(null)
  const group = ROOT.find((t) => t.id === sub), LIST = group ? group.kids : ROOT, PAGED = LIST.filter((t) => !t.kids).flatMap((t) => (t === ALL ? OWN : [t]))
  const { world } = useWorld(), i = PAGED.findIndex((t) => t.id === tab), here = LIST.find((t) => t.id === top(tab)), extra = here?.node && here, rows = () => { if (!page.current) return [...nav.current.querySelectorAll('button')]; const l = [...page.current.querySelectorAll('.opt, summary')].filter((r) => r.offsetParent); return extra && !extra.rows && !q ? [...(page.current?.querySelectorAll('button:not(:disabled), input:not(:disabled)') ?? [])] : l }
  const go = (id) => { audio.play('soft'); setTip(null); setTab(id); setSure(false); setQ('') }, turn = (d) => go(PAGED[(Math.max(i, d > 0 ? -1 : 0) + d + PAGED.length) % PAGED.length].id)
  const land = (id) => requestAnimationFrame(() => (document.getElementById(`tab-${top(id)}`) ?? nav.current?.querySelector('button'))?.focus({ preventScroll: true }))
  const pick = (t) => { if (!t.kids) return go(t.id); go(null); setSub(t.id); land() }
  // one step back: out of the page, out of the list, out of the menu. Opened straight at a page, it closes from there
  const back = () => { if (q) return setQ(''); if (tab && top(tab) !== top(first)) { const t = tab; go(null); return land(t) } if (sub && !tab) { const t = sub; setSub(null); audio.play('soft'); return land(t) } onClose() }
  // the house shows what the line you are on changes; lines that change everything leave you where you were
  const see = (e) => { const r = e.target.closest?.('.opt'); if (r) world?.preview(r.dataset.see ?? null, -1) }
  useEffect(() => () => world?.preview(null), [world, tab])
  useEffect(() => { const p = page.current; if (!p) return; const d = p.querySelector('.sect[open]'); p.scrollTop = d ? d.offsetTop - p.offsetTop - 8 : 0 }, [tab])
  useEffect(() => { from.current = document.activeElement; ref.current?.focus({ preventScroll: true }); return () => { const f = from.current; requestAnimationFrame(() => { if (document.activeElement === document.body && f?.isConnected) f.focus({ preventScroll: true }) }) } }, []) // back to the button that opened it
  // this page as it came, or all of them
  const restore = (all) => {
    audio.play('tick'); const t = all ? null : tab
    if (!t || t === 'graphics') { options.preset('auto'); options.restore(['adapt', 'cap', 'look', 'bright', 'grain']) }
    if (!t || t === 'play') { options.restore(['fps', 'fov', 'bob', 'hud', 'hints', 'dot']); setCalm(false); goals.show(true) }
    if (!t) { options.restore(['wind', 'body', 'skin', 'knit']); setWhen('now'); setSky('clear') }
    if (!t || t === 'controls') { keys.reset(); options.restore(['pad', 'padlook', 'rumble']); for (const k of ['mouse-look', 'look-speed', 'look-invert']) settings.remove(k); if (world) { world.sensitivity = 1; world.invert = false } }
    if (!t || t === 'sound') audio.reset()
    setSure(false); setN((v) => v + 1)
  }
  const { calm, setCalm, setWhen, setSky } = useApp()
  const act = useRef(null); act.current = (e) => {
    if (e.defaultPrevented || page.current?.closest('.gset').querySelector('.is-waiting') || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input:not([type=range]):not([type=checkbox]), textarea') && !e.target.closest('.seg')) return
    const k = e.key.toLowerCase(), l = rows(), stop = () => { e.preventDefault(); e.stopPropagation() }
    if (k === 'escape') { stop(); return q || !e.isTrusted ? back() : onClose() } // one press and you are back in the game; Back goes a step at a time, as B on a controller does
    if (k === 'q' || k === 'e') { stop(); return e.repeat ? null : turn(k === 'q' ? -1 : 1) }
    if (k === 'r' && !e.repeat && tab && !extra && !q && tab !== 'data') { stop(); return restore() }
    const at = document.activeElement, list = at?.matches?.('select'); if (list && CSS.supports('selector(:open)') && at.matches(':open')) return // it is open: the arrows are its own
    if (k !== 'arrowdown' && k !== 'arrowup') {
      const d = { arrowleft: -1, arrowright: 1 }[k], few = d && at?.closest?.('.seg'); if (!d || !(list || few)) return
      stop(); if (few) { const l = [...few.querySelectorAll('input')], to = l[(l.findIndex((r) => r.checked) + d + l.length) % l.length]; to.click(); to.focus() } else { at.selectedIndex = Math.min(at.options.length - 1, Math.max(0, at.selectedIndex + d)); at.dispatchEvent(new Event('change', { bubbles: true })) }
      return
    }
    stop(); const was = Math.max(l.indexOf(document.activeElement), l.indexOf(document.activeElement?.closest('.opt'))), to = l[was < 0 ? 0 : (was + (k === 'arrowdown' ? 1 : l.length - 1)) % l.length]
    const c = to?.matches('button, input, summary') ? to : to?.querySelector('button:not(:disabled), input:checked, select, input:not(:disabled)'); if (c) c.focus(); else to?.scrollIntoView({ block: 'nearest' })
  }
  useEffect(() => { const k = (e) => act.current(e); window.addEventListener('keydown', k, true); return () => window.removeEventListener('keydown', k, true) }, [])
  const PAGES = { play: Play, controls: Controls, sound: Sound, graphics: Graphics, data: Data }, Page = PAGES[tab], touch = world?.coarse, open = Boolean(tab || q), said = LIST.find((t) => t.id === tip) ?? here
  return (
    <aside ref={ref} className={`gset ${open ? 'is-open' : ''} ${tab === 'controls' && !q ? 'is-solid' : ''} ${tab === 'graphics' && !q ? 'is-clear' : ''} ${calm ? 'is-calm' : ''}`} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1}>
      <h2><span>{group ? group.name : title}</span>{here && <em>{here.name}</em>}</h2>
      <label className="gset-find"><Search size={18} strokeWidth={2} aria-hidden="true" /><input type="text" value={q} placeholder="Find a setting" aria-label="Find a setting" autoComplete="off" spellCheck="false" onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key !== 'Escape') return; e.preventDefault(); e.nativeEvent.stopImmediatePropagation(); q ? setQ('') : onClose() }} />{q && <button type="button" aria-label="Clear" onClick={() => setQ('')}><X size={18} strokeWidth={2} /></button>}</label>
      <nav className="gset-tabs" ref={nav} aria-label={group?.name ?? title} onPointerLeave={() => setTip(null)}>
        {LIST.map((t) => <button key={t.id} type="button" id={`tab-${t.id}`} aria-current={!q && top(tab) === t.id ? 'page' : undefined} onPointerEnter={() => setTip(t.id)} onFocus={() => setTip(t.id)} onClick={() => pick(t)}><span>{t.name}</span></button>)}
        {leave && !group && <button type="button" onClick={leave}><span>Exit to start screen</span></button>}
      </nav>
      {open && <div className="gset-body">
        <div className="gset-list">
          <div className="opts" key={`${top(tab)}-${n}`} ref={page} onPointerDownCapture={see} onFocusCapture={see} role="region" aria-label={q ? 'Found' : here?.name}>{q ? <Find.Provider value={q}><div className="cards">{more.flatMap((t) => t.kids ?? [t]).map((t) => <div key={t.id} className="found">{t.id === 'goals' ? <Line name={t.name} note={t.hint} onClick={() => go(t.id)} /> : t.node}</div>)}{walk}{Object.entries(PAGES).map(([id, P]) => <P key={id} mode={mode} setMode={setMode} />)}</div><p className="nothing">Nothing by that name. Try another word, like “volume” or “mouse”.</p></Find.Provider> : <div className="cards">{extra ? extra.node : here === ALL && OWN.map((t) => { const P = PAGES[t.id], on = t.id === tab; return <details key={t.id} className="sect" open={on}><summary onClick={(e) => { e.preventDefault(); go(on ? 'settings' : t.id) }}><span>{t.name}<small>{t.hint}</small></span></summary>{on && <div>{t.id === 'play' && walk}<P mode={mode} setMode={setMode} /></div>}</details> })}</div>}</div>
        </div>
        {tab === 'controls' && !q && (touch ? <Touch /> : <Pad mode={mode} />)}
      </div>}
      <footer>
        <p className="gset-tip">{!sure && !q && said?.hint}</p>
        {!Page || q ? null : sure ? <><span>Put every setting back?</span><button type="button" onClick={() => restore(true)}>Yes, all of it</button><button type="button" onClick={() => setSure(false)}>No</button></> : <button type="button" onClick={() => setSure(true)}>Reset everything</button>}
        {Page && tab !== 'data' && !q && <button type="button" onClick={() => restore()}>Reset {OWN.find((t) => t.id === tab)?.name.toLowerCase()}{!touch && <kbd>R</kbd>}</button>}
        {(open || group) && leave && <button type="button" onClick={onClose}>Continue{!touch && <kbd>Esc</kbd>}</button>}
        <button type="button" onClick={back}>{open || group || !leave ? 'Back' : 'Continue'}{!touch && !((open || group) && leave) && <kbd>Esc</kbd>}</button>
      </footer>
    </aside>
  )
}

const DETAIL = [[0, 'Low'], [1, 'Medium'], [2, 'High']]
function Graphics() {
  const { world } = useWorld(), q = useContext(Find), s = useOptions(), o = options.all(world?.auto), plain = o.simple
  const set = (v) => options.set(v), levels = [['auto', 'Automatic'], ...Object.entries(PRESETS).map(([id, p]) => [id, p.name])]
  return (
    <>
      <Card title="Picture">
        <Pick label="Colours" value={s.look} list={Object.entries(LOOKS).map(([id, [n]]) => [id, n])} onChange={(look) => set({ look })} />
        <Slide label="Brightness" min={0.6} max={1.6} value={s.bright} onChange={(bright) => set({ bright })} />
        <Slide label="Film grain" max={3} step={0.1} value={s.grain} onChange={(grain) => set({ grain })} />
      </Card>
      <Card title="Quality and speed">
        <Pick label="Graphics quality" note={PRESETS[s.preset]?.note ?? `Finds what runs smoothly here${world ? `. Now ${DETAIL[world.tier][1].toLowerCase()}` : ''}`} value={s.preset} list={levels} onChange={(id) => options.preset(id)} />
        {world && (Boolean(o.simple) !== world.simple || (o.detail !== world.tier && s.preset !== 'auto')) && <p className="again">Models, light and textures change the next time the house is built.<button type="button" className="btn primary" onClick={() => window.location.reload()}><RotateCcw size={16} strokeWidth={2} />Rebuild now</button></p>}
        <Pick label="Frame rate limit" note="Lower keeps the device cooler" value={s.cap || 60} list={[[30, '30'], [60, '60'], [999, 'No limit']]} onChange={(cap) => set({ cap })} />
        <Switch label="Lower quality when it’s slow" note="By itself, until it runs smoothly" value={s.adapt} onChange={(adapt) => set({ adapt })} />
        <details className="fold" open={q ? true : undefined}><summary>Advanced graphics</summary>
          <Pick label="Detail" note="Models, textures and lamps" value={o.detail} list={DETAIL} onChange={(detail) => set({ detail })} />
          <Slide label="Sharpness" note="The biggest difference to speed" min={0.5} max={1.5} step={0.05} value={o.sharp} onChange={(sharp) => set({ sharp })} />
          <Slide label="Grass" see="see-garden" max={1.5} step={0.1} value={o.grass} onChange={(grass) => set({ grass })} />
          <Switch label="Shadows" see="see-walls" note={plain ? 'Not without a graphics card' : null} off={plain} value={o.shadows && !plain} onChange={(shadows) => set({ shadows })} />
          <Switch label="Corner shadows" see="see-wood" note={o.detail < 2 ? 'Needs high detail' : null} off={o.detail < 2} value={o.ao && o.detail > 1} onChange={(ao) => set({ ao })} />
          <Switch label="Glow round lights" see="see-fire" note={plain ? 'Not without a graphics card' : null} off={plain} value={o.glow && !plain} onChange={(glow) => set({ glow })} />
          <Switch label="Smooth edges" value={o.edges} onChange={(edges) => set({ edges })} />
          <Switch label="Garden through the windows" see="see-window" note="Off: plain sky until you go out" value={o.outside} onChange={(outside) => set({ outside })} />
        </details>
      </Card>
    </>
  )
}
/** What you see and how it moves. */
function Play() {
  const { world } = useWorld(), { calm, setCalm } = useApp(), s = useOptions(), g = useGoals(), set = (v) => options.set(v), [full, setFull] = useState(Boolean(document.fullscreenElement)), [shown, setShown] = useState(() => settings.get('currency', 'auto'))
  useEffect(() => { const f = () => setFull(Boolean(document.fullscreenElement)); document.addEventListener('fullscreenchange', f); return () => document.removeEventListener('fullscreenchange', f) }, [])
  return (
    <>
      <Card title="View and motion">
        {document.fullscreenEnabled && <Switch label="Full screen" value={full} onChange={() => (full ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {})} />}
        <Slide label="Field of view" note="How much you see at once" min={50} max={90} step={1} k={1} unit="°" value={s.fov} onChange={(fov) => set({ fov })} />
        <Slide label="Head bob" note="The sway as you walk" max={1.5} step={0.1} value={calm ? 0 : s.bob} off={calm} onChange={(bob) => set({ bob })} />
        <Switch label="Reduce motion" note="No sway, short fades" value={calm} onChange={setCalm} />
      </Card>
      <Card title="Shown while you play">
        <Switch label="Goals list" value={g.show} onChange={(v) => goals.show(v)} />
        <Pick label="Money shown as" note={`Play money for the furniture shop. Now ${CURRENCIES.find(([id]) => id === currency())[1]}`} value={shown} list={CURRENCIES} onChange={(v) => { settings.set('currency', v); setShown(v) }} />
        <Pick label="Menu button and goals" note="While you walk" value={s.hud} list={[['fade', 'Fade away'], ['stay', 'Stay'], ['off', 'Hidden']]} onChange={(hud) => set({ hud })} />
        <Switch label="Button hints" note="Names of things, and which key uses them" value={s.hints} onChange={(hints) => set({ hints })} />
        <Switch label="Centre dot" value={s.dot} onChange={(dot) => set({ dot })} />
        <Switch label="Frame rate counter" value={s.fps} onChange={(fps) => set({ fps })} />
        {!world?.coarse && <p className="note">Lost? Press {keys.name('way')} and the wind carries leaves towards your first goal.</p>}
      </Card>
    </>
  )
}
/** Every action and its button. Choose one, then press the button you want on the controller. */
function Buttons() {
  const s = useOptions(), [wait, setWait] = useState(null)
  useEffect(() => { if (!wait) return; controller.wait = (i) => { pads.bind(wait, i); setWait(null) }; return () => { controller.wait = null } }, [wait])
  return (
    <Card title="Controller" also="gamepad xbox playstation buttons vibration rumble stick remap">
      <Slide label="Stick sensitivity" min={0.3} max={2.5} step={0.05} k={1} dp={2} unit="" value={s.padlook} onChange={(padlook) => options.set({ padlook })} />
      <Switch label="Vibration" note="A light touch when you set things down" value={s.rumble} onChange={(rumble) => options.set({ rumble })} />
      {!controller.pad() ? <p className="note">Connect a controller and press any button on it. Its buttons can be changed here.</p> : <details className="fold"><summary>Change buttons</summary>
        {Object.keys(pads.map).map((a) => <button key={a} type="button" className="opt is-line" onClick={() => setWait(a)}><span>{a === 'menu' ? 'Menu' : ACTIONS.find(([id]) => id === a)[1]}</span><kbd>{wait === a ? 'Press a button' : pads.name(a)}</kbd></button>)}
        <p className="note">The left stick walks and the right one looks. In menus they move the choice, with A to choose and B to go back.</p>
      </details>}
    </Card>
  )
}
function Controls({ mode, setMode }) {
  const { world } = useWorld(), q = useContext(Find); useOptions()
  const [mouse, setMouse] = useState(() => settings.get('mouse-look', true)), [speed, setSpeed] = useState(() => settings.get('look-speed', 1)), [flip, setFlip] = useState(() => settings.get('look-invert', false))
  return (
    <>
      <Card title="Looking around" also="controls keys keyboard remap buttons">
      <Slide label={world?.coarse ? 'Look sensitivity' : 'Mouse sensitivity'} min={0.2} max={3} step={0.05} k={1} dp={2} unit="" value={speed} onChange={(v) => {
        setSpeed(v)
        settings.set('look-speed', v)
        if (world) world.sensitivity = v
      }} />
      {!world?.coarse && <>
        <Switch label="Look with the mouse" note="Off: hold the button and drag" value={mouse} onChange={(v) => { settings.set('mouse-look', v); setMouse(v) }} />
        <Switch label="Invert up and down" value={flip} onChange={(v) => { settings.set('look-invert', v); setFlip(v); if (world) world.invert = v }} />
      </>}
      </Card>
      <Buttons />
      {!world?.coarse && !q && <Card title="Show the keys for">
        <div role="radiogroup" aria-label="Show the keys for">{Object.entries(MODES).map(([id, [n]]) => <button key={id} type="button" className="opt" role="radio" aria-checked={mode === id} onClick={() => { audio.play('tick'); setMode(id) }}><span>{n}</span><i /></button>)}</div>
        <p className="note">Square brackets make the mouse slower and faster while you play.</p>
      </Card>}
    </>
  )
}
function Sound() {
  const s = useAudio()
  return (
    <>
      <Card title="Volume">
      <Switch label="All sound" value={!s.muted} onChange={() => audio.toggleMute()} />
      {[['master', 'Main volume'], ['sfx', 'Objects'], ['pets', 'Pets'], ['steps', 'Footsteps'], ['rain', 'Rain'], ['wind', 'Wind'], ['fire', 'Fire'], ['clock', 'Clock']].map(([id, n]) => <Slide key={id} label={n} value={s[id]} off={s.muted} onChange={(v) => audio.setLevel(id, v)} />)}
      </Card>
      <Card title="Background sounds, in every room">
      {[['rain', 'Rain'], ['birds', 'Birds'], ['crickets', 'Crickets'], ['brown', 'Soft noise']].map(([id, n]) => <div key={id}><Switch label={n} value={s.playing[id]} onChange={(on) => audio.toggleAmbient(id, on)} />{id !== 'rain' && s.playing[id] && <Slide label={`${n} volume`} value={s[id]} onChange={(v) => audio.setLevel(id, v)} />}</div>)}
      </Card>
    </>
  )
}
/** The body you see when you look down. */
export function You() {
  const s = useOptions()
  return (
    <Card title="You">
      <Switch label="Your hands and legs" value={s.body} onChange={(body) => options.set({ body })} />
      {s.body && <Pick label="You are" value={s.build} list={[['woman', 'A woman'], ['man', 'A man']]} onChange={(build) => options.set({ build })} />}
      {s.body && <Pick label="Skin" value={s.skin} list={TONES.map((n, i) => [i, n])} onChange={(skin) => options.set({ skin })} />}
      {s.body && <>
        <Pick label="Cardigan" note="What you wear at home, over a shirt" value={s.knit} list={Object.entries(KNITS).map(([id, [n]]) => [id, n])} onChange={(knit) => options.set({ knit })} />
      </>}
    </Card>
  )
}
const size = (b) => (b > 1e9 ? `${(b / 1e9).toFixed(1)} GB` : b > 1e6 ? `${(b / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1e3))} KB`)
const many = (n, a, b) => `${n} ${n === 1 ? a : b}`
function Data() {
  const { key, toast, reportError, eraseEverything, vault } = useApp()
  const [est, setEst] = useState(null), [busy, setBusy] = useState(false), file = useRef(null)
  useEffect(() => { storageEstimate().then(setEst) }, [])
  const save = async () => {
    setBusy(true)
    try {
      const r = await exportEverything(key)
      toast(`Backup saved with ${many(r.entries, 'page', 'pages')} and ${many(r.images, 'photo', 'photos')}`)
    } catch (e) { reportError(e, 'The backup couldn’t be made') } finally { setBusy(false) }
  }
  const restore = async (f) => {
    if (!f) return
    setBusy(true)
    try {
      const data = await readBackupFile(f), r = await restoreBackup(key, data)
      toast(`Restored ${many(r.entries, 'page', 'pages')} in ${many(data.diaries.length, 'diary', 'diaries')}`)
      if (data.kind === 'full') window.location.reload()
    } catch (e) { e instanceof BackupError ? toast(e.message, 'error') : reportError(e, 'That backup couldn’t be restored') } finally { setBusy(false); if (file.current) file.current.value = '' }
  }
  return (
    <>
      <Card title="Backup" also="save restore export import file diary photos storage space">
      <p>The file includes diaries, photos, goals, tasks, the house, garden and preferences. Keep it private because anyone can read it. Restoring merges diaries and replaces included progress and settings.</p>
      {vault === 'old' && <OldPin />}
      <div className="row">
        <button type="button" className="btn" disabled={busy || vault !== 'open'} onClick={save}>Save a backup</button>
        <button type="button" className="btn" disabled={busy || vault !== 'open'} onClick={() => file.current?.click()}>Restore</button>
        <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => restore(e.target.files?.[0])} />
      </div>
      {est && <p className="note">Using {size(est.usage)} of the {size(est.quota)} this browser allows.{!est.persisted && ' The browser may clear it if the device runs out of space.'}</p>}
      </Card>
      <Card title="Privacy" also="private delete erase reset everything pin password data">
      <p>Everything stays in this browser, on this device, and nothing is sent anywhere. There’s no PIN, so anyone who opens Chelleberry Cottage in this browser can read your diaries. If you share the device, use your own login or browser profile.</p>
      <p>Diaries, photos, goals and task notes are encrypted where they’re stored. Worries you put in the bowl are never saved.</p>
      <details><summary>Delete everything</summary><p>Removes every diary, photo and setting from this browser. There’s no undo.</p><Erase onErase={eraseEverything} /></details>
      </Card>
    </>
  )
}
function Erase({ onErase }) {
  const [armed, arm] = useState(false)
  if (!armed) return <button type="button" className="btn" onClick={() => arm(true)}>Empty the house</button>
  return <button type="button" className="btn danger" onClick={async () => { await onErase(); window.location.reload() }}>Delete everything</button>
}
