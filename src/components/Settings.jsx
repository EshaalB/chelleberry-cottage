import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react'
import { useApp } from '../app/AppProvider'
import { useWorld } from '../app/WorldProvider'
import { useAudio } from '../hooks/useAudio'
import { useOptions } from '../hooks/useOptions'
import { useGoals } from '../hooks/useGoals'
import { audio } from '../services/audio'
import { exportEverything, readBackupFile, restoreBackup, BackupError } from '../services/backup'
import { storageEstimate } from '../services/db'
import { goals } from '../services/goals'
import { keys, LOOKS, options, PRESETS, STYLES, TONES } from '../services/options'
import { settings } from '../services/storage'
import { HAIR } from '../three/head'
import { MODES, Pad, Touch } from './Pad'
import { OldPin } from './OldPin'

/* things of a kind, together */
export const Card = ({ title, children }) => <section className="card"><h3>{title}</h3>{children}</section>
/* one line of a settings page: its name on the left, what it is set to on the right */
const Row = ({ label, note, children, off, see }) => <div data-see={see} className={`opt ${off ? 'is-off' : ''}`}><span>{label}{note && <small>{note}</small>}</span>{children}</div>
export const Switch = ({ label, note, value, onChange, off, see }) => <Row label={label} note={note} off={off} see={see}><button type="button" className="switch" role="switch" aria-checked={Boolean(value)} aria-label={label} disabled={off} onClick={() => {
  audio.play('tick')
  onChange(!value)
}}><b aria-hidden="true">{value ? 'On' : 'Off'}</b><i /></button></Row>
export const Pick = ({ label, note, value, list, onChange }) => {
  const i = Math.max(0, list.findIndex(([v]) => v === value)), go = (d) => { audio.play('tick'); onChange(list[(i + d + list.length) % list.length][0]) }
  return <Row label={label} note={note}><div className="pick" role="group" aria-label={label}><button type="button" aria-label={`${label}: previous`} onClick={() => go(-1)}><ChevronLeft size={20} strokeWidth={2} /></button><output aria-live="polite">{list[i][1]}</output><button type="button" aria-label={`${label}: next`} onClick={() => go(1)}><ChevronRight size={20} strokeWidth={2} /></button></div></Row>
}
export const Slide = ({ label, note, value, min = 0, max = 1, step = 0.01, see, say = (v) => `${Math.round(v * 100)}%`, onChange, off }) => <Row see={see} label={label} note={note} off={off}><div className="slide"><input type="range" aria-label={label} min={min} max={max} step={step} value={value} disabled={off} onChange={(e) => onChange(Number(e.target.value))} /><output>{say(value)}</output></div></Row>

const OWN = [['picture', 'Picture'], ['controls', 'Controls'], ['sound', 'Sound'], ['data', 'Your things']]
/** more: pages that come before the settings, [id, name, what is on it]. The pause menu is this page with its own put in front. */
export default function Settings({ onClose, title = 'Settings', more = [], first = 'picture' }) {
  const TABS = [...more, ...OWN], [tab, setTab] = useState(first), [mode, setMode] = useState('walk'), [sure, setSure] = useState(false), [n, setN] = useState(0), ref = useRef(null), page = useRef(null), from = useRef(null)
  const { world } = useWorld(), i = Math.max(0, TABS.findIndex(([t]) => t === tab)), extra = more.find(([t]) => t === tab), rows = () => { const l = [...(page.current?.querySelectorAll('.opt, summary') ?? [])]; return extra && tab !== 'game' ? [...(page.current?.querySelectorAll('button:not(:disabled), input:not(:disabled)') ?? [])] : l }
  const go = (id) => { audio.play('soft'); setTab(id); setSure(false) }, turn = (d) => go(TABS[(i + d + TABS.length) % TABS.length][0])
  // the house shows what the line you are on changes; lines that change everything leave you where you were
  const see = (e) => { const r = e.target.closest?.('.opt'); if (r) world?.preview(r.dataset.see ?? null, -1) }
  useEffect(() => () => world?.preview(null), [world, tab])
  useEffect(() => { if (page.current) page.current.scrollTop = 0; document.getElementById(`tab-${tab}`)?.scrollIntoView({ block: 'nearest', inline: 'nearest' }) }, [tab])
  useEffect(() => { from.current = document.activeElement; ref.current?.focus({ preventScroll: true }); return () => { const f = from.current; requestAnimationFrame(() => { if (document.activeElement === document.body && f?.isConnected) f.focus({ preventScroll: true }) }) } }, []) // back to the button that opened it
  // this page as it came, or all of them
  const restore = (all) => {
    audio.play('tick'); const t = all ? null : tab
    if (!t || t === 'picture') { options.preset('auto'); options.restore(['adapt', 'cap', 'fps', 'style', 'look', 'bright', 'grain', 'fov', 'bob']); setCalm(false) }
    if (!t) { options.restore(['wind', 'body', 'skin', 'hair']); setWhen('now'); setSky('clear') }
    if (!t || t === 'controls') { keys.reset(); for (const k of ['mouse-look', 'look-speed', 'look-invert']) settings.remove(k); if (world) { world.sensitivity = 1; world.invert = false } options.restore(['hud', 'hints', 'dot']); goals.show(true) }
    if (!t || t === 'sound') audio.reset()
    setSure(false); setN((v) => v + 1)
  }
  const { calm, setCalm, setWhen, setSky } = useApp()
  const act = useRef(null); act.current = (e) => {
    if (e.defaultPrevented || page.current?.closest('.gset').querySelector('.is-waiting') || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input:not([type=range]):not([type=checkbox]), textarea')) return
    const k = e.key.toLowerCase(), l = rows(), stop = () => { e.preventDefault(); e.stopPropagation() }
    if (k === 'escape') { stop(); return onClose() }
    if (k === 'q' || k === 'e') { stop(); return e.repeat ? null : turn(k === 'q' ? -1 : 1) }
    if (k === 'r' && !e.repeat && !extra && tab !== 'data') { stop(); return restore() }
    if (k !== 'arrowdown' && k !== 'arrowup') { if ((k === 'arrowleft' || k === 'arrowright') && document.activeElement?.closest('.pick')) { stop(); document.activeElement.closest('.pick').querySelector(k === 'arrowleft' ? 'button' : 'button:last-child').click() } return }
    stop(); const was = Math.max(l.indexOf(document.activeElement), l.indexOf(document.activeElement?.closest('.opt'))), to = l[was < 0 ? 0 : (was + (k === 'arrowdown' ? 1 : l.length - 1)) % l.length]
    const c = to?.matches('button, input, summary') ? to : to?.querySelector('button:not(:disabled), input:not(:disabled)'); if (c) c.focus(); else to?.scrollIntoView({ block: 'nearest' })
  }
  useEffect(() => { const k = (e) => act.current(e); window.addEventListener('keydown', k, true); return () => window.removeEventListener('keydown', k, true) }, [])
  const Page = { picture: Picture, controls: Controls, sound: Sound, data: Data }[tab] ?? Picture, touch = world?.coarse
  return (
    <aside ref={ref} className={`gset ${tab === 'controls' ? 'is-solid' : ''} ${extra && tab !== 'game' ? 'is-wide' : ''} ${calm ? 'is-calm' : ''}`} role="dialog" aria-modal="true" aria-label={title} tabIndex={-1}>
      <h2>{title}</h2>
      <div className="gset-tabs">{!touch && <kbd aria-hidden="true">Q</kbd>}<div role="tablist" aria-label={title}>{TABS.map(([id, name]) => <button key={id} type="button" role="tab" id={`tab-${id}`} aria-selected={tab === id} aria-controls="settings-page" tabIndex={tab === id ? 0 : -1} onClick={() => go(id)}><span>{name}</span></button>)}</div>{!touch && <kbd aria-hidden="true">E</kbd>}</div>
      <div className="gset-body">
        <div className="gset-list">
          <div className="opts" key={`${tab}-${n}`} ref={page} onPointerDownCapture={see} onFocusCapture={see} role="tabpanel" id="settings-page" aria-labelledby={`tab-${tab}`}><div className="cards">{extra ? extra[2] : <Page mode={mode} setMode={setMode} />}</div></div>
        </div>
        {tab === 'controls' && (touch ? <Touch /> : <Pad mode={mode} />)}
      </div>
      <footer>
        {extra ? null : sure ? <><span>Put every setting back?</span><button type="button" onClick={() => restore(true)}>Yes, all of it</button><button type="button" onClick={() => setSure(false)}>No</button></> : <button type="button" onClick={() => setSure(true)}>Restore all</button>}
        {tab !== 'data' && !extra && <button type="button" onClick={() => restore()}>Restore this page{!touch && <kbd>R</kbd>}</button>}
        <button type="button" onClick={onClose}>{more.length ? 'Continue' : 'Back'}{!touch && <kbd>Esc</kbd>}</button>
      </footer>
    </aside>
  )
}

const DETAIL = [[0, 'Low'], [1, 'Medium'], [2, 'High']]
function Picture() {
  const { world } = useWorld(), { calm, setCalm } = useApp(), s = useOptions(), o = options.all(world?.auto), plain = o.detail === 0
  const set = (v) => options.set(v), levels = [['auto', 'Automatic'], ...Object.entries(PRESETS).map(([id, p]) => [id, p.name])]
  const [full, setFull] = useState(Boolean(document.fullscreenElement))
  useEffect(() => {
    const f = () => setFull(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', f)
    return () => document.removeEventListener('fullscreenchange', f)
  }, [])
  return (
    <>
      <Card title="Look">
        <Pick label="Art style" value={s.style} list={Object.entries(STYLES)} onChange={(style) => set({ style })} />
        <Pick label="Colours" value={s.look} list={Object.entries(LOOKS).map(([id, [n]]) => [id, n])} onChange={(look) => set({ look })} />
        <Slide label="Brightness" min={0.6} max={1.6} value={s.bright} onChange={(bright) => set({ bright })} />
        <Slide label="Film grain" max={3} step={0.1} value={s.grain} onChange={(grain) => set({ grain })} />
      </Card>
      <Card title="View and movement">
        <Slide label="Width of view" min={50} max={90} step={1} say={(v) => `${v}°`} value={s.fov} onChange={(fov) => set({ fov })} />
        <Slide label="Head movement" note="As you walk" max={1.5} step={0.1} value={calm ? 0 : s.bob} off={calm} onChange={(bob) => set({ bob })} />
        <Switch label="Keep movement to a minimum" note="No sway, short fades" value={calm} onChange={setCalm} />
        {document.fullscreenEnabled && <Switch label="Fill the screen" value={full} onChange={() => (full ? document.exitFullscreen() : document.documentElement.requestFullscreen()).catch(() => {})} />}
      </Card>
      <Card title="Quality and speed">
        <Pick label="Quality" note={PRESETS[s.preset]?.note ?? `Finds what runs smoothly here${world ? `. Now ${DETAIL[world.tier][1].toLowerCase()}` : ''}`} value={s.preset} list={levels} onChange={(id) => options.preset(id)} />
        {world && o.detail !== world.tier && s.preset !== 'auto' && <p className="again">Models, light and textures change the next time the house is built.<button type="button" className="btn primary" onClick={() => window.location.reload()}><RotateCcw size={16} strokeWidth={2} />Rebuild now</button></p>}
        <Pick label="Frames a second" value={s.cap || 60} list={[[60, 'Up to 60'], [30, '30, cooler'], [999, 'No limit, hot']]} onChange={(cap) => set({ cap })} />
        <Switch label="Turn things down when it’s slow" value={s.adapt} onChange={(adapt) => set({ adapt })} />
        <Switch label="Show frames a second" value={s.fps} onChange={(fps) => set({ fps })} />
        <details><summary>Choose each part yourself</summary>
          <Pick label="Detail" note="Models, textures and lamps" value={o.detail} list={DETAIL} onChange={(detail) => set({ detail })} />
          <Slide label="Sharpness" note="The biggest difference to speed" min={0.3} max={1.5} step={0.05} value={o.sharp} onChange={(sharp) => set({ sharp })} />
          <Slide label="Grass" see="see-garden" max={1.5} step={0.1} value={o.grass} onChange={(grass) => set({ grass })} />
          <Switch label="Shadows" see="see-walls" note={plain ? 'Needs medium detail' : null} off={plain} value={o.shadows && !plain} onChange={(shadows) => set({ shadows })} />
          <Switch label="Shading in corners" see="see-wood" note={o.detail < 2 ? 'Needs high detail' : null} off={o.detail < 2} value={o.ao && o.detail > 1} onChange={(ao) => set({ ao })} />
          <Switch label="Glow round lights" see="see-fire" note={plain ? 'Needs medium detail' : null} off={plain} value={o.glow && !plain} onChange={(glow) => set({ glow })} />
          <Switch label="Smooth edges" value={o.edges} onChange={(edges) => set({ edges })} />
          <Switch label="Garden through the windows" see="see-window" note="Off: plain sky until you go out" value={o.outside} onChange={(outside) => set({ outside })} />
        </details>
      </Card>
    </>
  )
}
function Controls({ mode, setMode }) {
  const { world } = useWorld(); useOptions()
  const [mouse, setMouse] = useState(() => settings.get('mouse-look', true)), [speed, setSpeed] = useState(() => settings.get('look-speed', 1)), [flip, setFlip] = useState(() => settings.get('look-invert', false))
  return (
    <>
      <Card title="Looking around">
      <Slide label={world?.coarse ? 'Look sensitivity' : 'Mouse sensitivity'} min={0.2} max={3} step={0.05} say={(v) => v.toFixed(2)} value={speed} onChange={(v) => {
        setSpeed(v)
        settings.set('look-speed', v)
        if (world) world.sensitivity = v
      }} />
      {!world?.coarse && <>
        <Switch label="Look by moving the mouse" note="Off: hold the button and drag" value={mouse} onChange={(v) => { settings.set('mouse-look', v); setMouse(v) }} />
        <Switch label="Turn up and down the other way round" value={flip} onChange={(v) => { settings.set('look-invert', v); setFlip(v); if (world) world.invert = v }} />
      </>}
      </Card>
      <Seen />
      {!world?.coarse && <Card title="Show the keys for">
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
      <Card title="How loud">
      <Switch label="Sound" value={!s.muted} onChange={() => audio.toggleMute()} />
      {[['master', 'Volume'], ['sfx', 'Things you use'], ['steps', 'Footsteps'], ['rain', 'Rain'], ['wind', 'Wind'], ['fire', 'Fire'], ['clock', 'Clock']].map(([id, n]) => <Slide key={id} label={n} value={s[id]} off={s.muted} onChange={(v) => audio.setLevel(id, v)} />)}
      </Card>
      <Card title="Keep playing in every room">
      {[['rain', 'Rain'], ['birds', 'Birds'], ['crickets', 'Crickets'], ['brown', 'Soft noise']].map(([id, n]) => <div key={id}><Switch label={n} value={s.playing[id]} onChange={(on) => audio.toggleAmbient(id, on)} />{id !== 'rain' && s.playing[id] && <Slide label={`${n} volume`} value={s[id]} onChange={(v) => audio.setLevel(id, v)} />}</div>)}
      </Card>
    </>
  )
}
function Seen() {
  const s = useOptions(), g = useGoals(), { world } = useWorld()
  return (
    <Card title="On screen">
      <Switch label="Goals on screen" value={g.show} onChange={(v) => goals.show(v)} />
      <Pick label="While you walk" note="The menu button and your goals" value={s.hud} list={[['fade', 'Fade away'], ['stay', 'Stay'], ['off', 'Hidden']]} onChange={(hud) => options.set({ hud })} />
      <Switch label="Names of things" note="And which key uses them" value={s.hints} onChange={(hints) => options.set({ hints })} />
      <Switch label="Dot in the middle" value={s.dot} onChange={(dot) => options.set({ dot })} />
      {!world?.coarse && <p className="note">Lost? Press {keys.name('way')} and the wind carries leaves towards your first goal.</p>}
    </Card>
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
      {s.body && <Pick label="Hair" note="In the bathroom mirror" value={s.hair ?? (s.build === 'woman' ? 1 : 0)} list={HAIR.map((n, i) => [i, n])} onChange={(hair) => options.set({ hair })} />}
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
      if (data.kind === 'full') setTimeout(() => window.location.reload(), 1200)
    } catch (e) { e instanceof BackupError ? toast(e.message, 'error') : reportError(e, 'That backup couldn’t be restored') } finally { setBusy(false); if (file.current) file.current.value = '' }
  }
  return (
    <>
      <Card title="Backup">
      <p>One file with every diary, photo and the way the house is arranged. It isn’t encrypted, so keep it somewhere private.</p>
      {vault === 'old' && <OldPin />}
      <div className="row">
        <button type="button" className="btn" disabled={busy || vault !== 'open'} onClick={save}>Save a backup</button>
        <button type="button" className="btn" disabled={busy || vault !== 'open'} onClick={() => file.current?.click()}>Restore</button>
        <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => restore(e.target.files?.[0])} />
      </div>
      {est && <p className="note">Using {size(est.usage)} of the {size(est.quota)} this browser allows.{!est.persisted && ' The browser may clear it if the device runs out of space.'}</p>}
      </Card>
      <Card title="What’s private">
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
