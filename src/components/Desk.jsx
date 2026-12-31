import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Closeup } from './Shell'
import Settings, { Card } from './Settings'
import { Plus } from 'lucide-react'
import { useWorld, Spot } from '../app/WorldProvider'
import { useApp } from '../app/AppProvider'
import { useStoredState } from '../hooks/usePersistentState'
import { saveDiary, deleteDiary } from '../services/storage'
import { audio } from '../services/audio'
import { DESK_DEFAULT } from '../three/world'
import { DESK } from '../three/set'
import { COVERS, RIBBON, EMBLEM } from '../three/props'
import { DRINK } from './Kitchen'
import Notebook from './Notebook'
import Focus from './Focus'

const NAMES = { lamp: 'Lamp', mug: 'Mug', pens: 'Pencil case', candle: 'Focus candle' }
// big things first, so small ones in front of them can still be picked up
const ORDER = ['lamp', 'pens', 'candle', 'mug']
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))

export default function Desk({ onClose, diaries, refresh, served, setServed }) {
  const { world } = useWorld()
  const { key, reportError } = useApp()
  const [layout, setLayout] = useStoredState('desk-3d', DESK_DEFAULT, { onError: reportError })
  const [open, setOpen] = useState(null)
  const [form, setForm] = useState(null)
  const [focus, setFocus] = useState(false)
  const [sel, setSel] = useState(null)
  const [tab, setTab] = useState('diaries')

  useEffect(() => { world?.setDesk(layout) }, [world, layout])
  // the diary being made is a real book on the desk while you choose its cloth
  const shown = useMemo(() => (form ? (form.id ? diaries.map((d) => (d.id === form.id ? form : d)) : [{ ...form, id: 'new', title: form.title || 'New diary' }, ...diaries]) : diaries), [form, diaries])
  useEffect(() => { const t = setTimeout(() => world?.setDiaries(shown), form ? 160 : 0); return () => clearTimeout(t) }, [world, shown, form])

  const at = (id) => ({ ...DESK_DEFAULT[id], ...(layout?.[id] ?? {}) })
  const move = useCallback((id, p) => setLayout((l) => ({ ...l, [id]: { ...DESK_DEFAULT[id], ...(l?.[id] ?? {}), ...p } })), [setLayout])

  const sip = () => {
    const left = Math.max(0, (served.left ?? 1) - 0.25)
    audio.play(['toast', 'salad'].includes(served.kind) ? 'bite' : 'sip'); setServed(left < 0.05 ? null : { ...served, left })
  }
  const drag = useRef(null)
  const spin = (id, d) => { setSel(id); move(id, { r: (at(id).r || 0) + d }) }
  const hands = (id) => ({
    onPointerDown: (e) => {
      setSel(id)
      const p = world.onDeskTop(e.clientX, e.clientY)
      if (!p) return
      drag.current = { id, p, a: at(id), x: e.clientX, y: e.clientY }
      e.currentTarget.setPointerCapture(e.pointerId)
    },
    onPointerMove: (e) => {
      const g = drag.current
      if (!g || g.id !== id || (!g.moved && Math.hypot(e.clientX - g.x, e.clientY - g.y) < 5)) return
      g.moved = true
      const p = world.onDeskTop(e.clientX, e.clientY)
      if (p) move(id, { x: clamp(g.a.x + (p.x - g.p.x) / (DESK.x1 - DESK.x0), 0.04, 0.96), y: clamp(g.a.y + (p.z - g.p.z) / (DESK.z1 - DESK.z0), 0.1, 0.92) })
    },
    onPointerUp: () => { if (drag.current?.moved) { audio.play('knock'); setTimeout(() => (drag.current = null)) } else drag.current = null },
    onPointerCancel: () => { drag.current = null },
    onWheel: (e) => spin(id, e.deltaY > 0 ? 8 : -8),
    onClick: () => { if (drag.current?.moved) return; if (id === 'candle') setFocus(true); if (id === 'mug' && served) sip() },
    onKeyDown: (e) => {
      const s = e.shiftKey ? 0.06 : 0.015, m = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, -s * 2], ArrowDown: [0, s * 2] }[e.key]
      if (m) { e.preventDefault(); move(id, { x: clamp(at(id).x + m[0], 0.04, 0.96), y: clamp(at(id).y + m[1], 0.1, 0.92) }) }
      if (e.key === 'q' || e.key === 'e') spin(id, e.key === 'q' ? -10 : 10)
    },
  })
  const save = async (d) => {
    try {
      const s = await saveDiary(key, d.id ? d : { ...d, order: Date.now() })
      audio.play('paper'); setForm(null); await refresh(); if (!d.id) setOpen(s)
    } catch (e) { reportError(e, 'The diary couldn’t be saved') }
  }
  const remove = async () => { try { await deleteDiary(form.id); setForm(null); setOpen(null); await refresh() } catch (e) { reportError(e, 'The diary couldn’t be deleted') } }

  if (focus) return <Focus onClose={() => setFocus(false)} />
  const things = !open && !form && world
  const read = (d) => { audio.play('paper'); setOpen(d) }
  const tabs = form ? [{ id: 'form', name: 'Cover', node: <DiaryForm value={form} set={setForm} onSave={save} onDelete={form.id ? remove : null} /> }] : [
    { id: 'diaries', name: 'Diaries', node: <Card><div className="tiles">
      {diaries.map((d) => <button key={d.id} type="button" className="tile" onClick={() => read(d)}><Cover d={d} /><span>{d.title}</span></button>)}
      <button type="button" className="tile" onClick={() => setForm({ title: '', color: 'sage', icon: 'leaf', ribbon: 'rose', paper: 'lined' })}><span className="snap cover is-new"><Plus size={34} strokeWidth={1.5} aria-hidden="true" /></span><span>New diary</span></button>
    </div></Card> },
    { id: 'focus', name: 'Focus', node: <Card>
      <p className="note">Light the candle and sit with one thing for a while.</p>
      <div className="tiles"><button type="button" className="tile" onClick={() => setFocus(true)}><span className="snap cover is-candle"><svg viewBox="0 0 60 90" aria-hidden="true">
          <circle cx="30" cy="22" r="20" fill="#ffb347" opacity="0.18" /><path d="M30 6c9 11 9 18 0 24-9-6-9-13 0-24z" fill="#ffb347" /><path d="M30 17c4 5 4 9 0 12-4-3-4-7 0-12z" fill="#fff0c2" />
          <path d="M30 29v7" stroke="#2c201b" strokeWidth="2" /><rect x="19" y="35" width="22" height="42" rx="3" fill="#f3ecdc" /><path d="M19 38h7v10a3.5 3.5 0 0 1-7 0z" fill="#fffaf0" />
          <ellipse cx="30" cy="78" rx="24" ry="6" fill="#3a2c24" /><path d="M53 78c9-1 8-9 0-7" fill="none" stroke="#3a2c24" strokeWidth="3" />
        </svg></span><span>Light the candle</span></button></div>
      {served && DRINK[served.kind] && <div className="row"><button type="button" className="btn" onClick={sip}>{DRINK[served.kind].verb}</button></div>}
    </Card> },
  ]
  return (
    <Closeup shot={open ? 'page' : 'desk'} dim={open ? 1 : 0.85} label="Desk" back={null} onClose={onClose} onEscape={form ? () => setForm(null) : open ? () => setOpen(null) : undefined}>
      <div className="spots">
        {things && ORDER.map((id) => <Spot key={`${id}-${id === 'mug' ? served?.kind ?? '' : ''}`} id={`thing-${id}`} target={world.things[id]} label={NAMES[id]} showLabel={false} className={`movable ${sel === id ? 'is-selected' : ''}`} {...hands(id)} />)}
      </div>
      {!open && <Settings key={form ? 'form' : 'desk'} title={form ? (form.id ? 'Cover' : 'New diary') : 'Desk'} tabs={tabs} first={tab} onBack={form ? () => setForm(null) : null} onClose={onClose} onTab={setTab} />}
      {open && <Notebook diary={diaries.find((d) => d.id === open.id) ?? open} onClose={() => setOpen(null)} onCover={() => {
        setForm(diaries.find((d) => d.id === open.id) ?? open)
        setOpen(null)
      }} />}
    </Closeup>
  )
}

/** The diary's own front, drawn small: its cloth, its stamp and its ribbon. */
const Cover = ({ d }) => <span className="snap cover" style={{ background: COVERS[d.color] ?? COVERS.sage, color: d.color === 'cream' ? '#4b3222' : '#e6c98a' }} aria-hidden="true">
  <svg viewBox="0 0 60 60" width="44" height="44"><path d={EMBLEM[d.icon] ?? EMBLEM.moon} fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg>
  <i style={{ background: RIBBON[d.ribbon] ?? RIBBON.rose }} />
</span>

const IDEAS = ['Daily Thoughts', 'Midnight Vent', 'Dreams & Goals', 'Letters to Myself']
function DiaryForm({ value: d, set, onSave, onDelete }) {
  const [sure, setSure] = useState(false)
  const on = (p) => set({ ...d, ...p })
  const ok = d.title.trim()
  return (
    <form className="stack" onSubmit={(e) => { e.preventDefault(); if (ok) onSave({ ...d, title: ok.slice(0, 60) }) }}>
      <label className="field"><span>Title</span><input value={d.title} maxLength={60} autoFocus onChange={(e) => on({ title: e.target.value })} list="ideas" /></label>
      {!d.id && <div className="picks">{IDEAS.map((t) => <button key={t} type="button" className="btn" onClick={() => on({ title: t })}>{t}</button>)}</div>}
      <fieldset><legend>Cloth</legend><div className="swatches">{Object.entries(COVERS).map(([n, c]) => <button key={n} type="button" style={{ background: c }} aria-label={n} aria-pressed={d.color === n} onClick={() => on({ color: n })} />)}</div></fieldset>
      <fieldset><legend>Stamp</legend><div className="stamps">{Object.entries(EMBLEM).map(([n, p]) => <button key={n} type="button" aria-label={n} aria-pressed={d.icon === n} onClick={() => on({ icon: n })}><svg viewBox="0 0 60 60" width="24" height="24" aria-hidden="true"><path d={p} /></svg></button>)}</div></fieldset>
      <fieldset><legend>Ribbon</legend><div className="swatches">{Object.entries(RIBBON).map(([n, c]) => <button key={n} type="button" style={{ background: c }} aria-label={n} aria-pressed={d.ribbon === n} onClick={() => on({ ribbon: n })} />)}</div></fieldset>
      <fieldset><legend>Pages</legend><div className="tabs" role="radiogroup">{['lined', 'dotted', 'plain'].map((p) => <button key={p} type="button" role="radio" aria-checked={d.paper === p} onClick={() => on({ paper: p })}>{p[0].toUpperCase() + p.slice(1)}</button>)}</div></fieldset>
      <div className="row"><button className="btn primary" disabled={!ok}>{d.id ? 'Save cover' : 'Make it'}</button>
        {onDelete && (sure ? <><span>Delete it and every page?</span><button type="button" className="btn danger" onClick={onDelete}>Delete</button><button type="button" className="link" onClick={() => setSure(false)}>Keep</button></> : <button type="button" className="link" onClick={() => setSure(true)}>Delete diary</button>)}
      </div>
    </form>
  )
}
