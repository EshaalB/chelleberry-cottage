import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Closeup, Check } from './Shell'
import { useWorld, Spot } from '../app/WorldProvider'
import { useApp } from '../app/AppProvider'
import { useStoredState } from '../hooks/usePersistentState'
import { saveDiary, deleteDiary } from '../services/storage'
import { audio } from '../services/audio'
import { DESK_DEFAULT } from '../three/world'
import { DESK } from '../three/set'
import { CARE, COVERS, RIBBON, EMBLEM } from '../three/props'
import { DRINK } from './Kitchen'
import Notebook from './Notebook'
import Focus from './Focus'

const NAMES = { lamp: 'Lamp', mug: 'Mug', succulent: 'Succulent', pens: 'Pens', candle: 'Focus candle', care: 'Care note', pencil: 'Pencil', tape: 'Tape' }
// big things first, so small ones in front of them can still be picked up
const ORDER = ['lamp', 'succulent', 'pens', 'care', 'tape', 'candle', 'mug', 'pencil']
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))

export default function Desk({ onClose, diaries, refresh, care, toggleCare, served, setServed }) {
  const { world } = useWorld()
  const { key, reportError } = useApp()
  const [layout, setLayout] = useStoredState('desk-3d', DESK_DEFAULT, { onError: reportError })
  const [open, setOpen] = useState(null)
  const [form, setForm] = useState(null)
  const [focus, setFocus] = useState(false)
  const [sel, setSel] = useState(null)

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
      const p = world.hitPlane(e.clientX, e.clientY, DESK.y)
      if (!p) return
      drag.current = { id, p, a: at(id), x: e.clientX, y: e.clientY }
      e.currentTarget.setPointerCapture(e.pointerId)
    },
    onPointerMove: (e) => {
      const g = drag.current
      if (!g || g.id !== id || (!g.moved && Math.hypot(e.clientX - g.x, e.clientY - g.y) < 5)) return
      g.moved = true
      const p = world.hitPlane(e.clientX, e.clientY, DESK.y)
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
  return (
    <Closeup shot="desk" dim={0.75} label="Desk" onClose={onClose} onEscape={form ? () => setForm(null) : open ? () => setOpen(null) : undefined} back={form ? 'Cancel' : 'Back'} side={
      form ? <DiaryForm value={form} set={setForm} onSave={save} onDelete={form.id ? remove : null} /> : (
        <>
          <h2>Diaries</h2>
          <ul className="list">
            {diaries.map((d) => <li key={d.id}><button type="button" onClick={() => {
              audio.play('paper')
              setOpen(d)
            }}><i className="cloth" style={{ background: COVERS[d.color] ?? COVERS.sage }} aria-hidden="true" />{d.title}</button></li>)}
            <li><button type="button" className="is-new" onClick={() => setForm({ title: '', color: 'sage', icon: 'moon', ribbon: 'rose', paper: 'lined' })}>New diary</button></li>
          </ul>
          <h3>Today</h3>
          <div className="checks">{CARE.map((c, i) => <Check key={c} checked={care.done.includes(i)} onChange={() => toggleCare(i)}>{c}</Check>)}</div>
          <h3>On the desk</h3>
          <div className="row">
            <button type="button" className="btn" onClick={() => setFocus(true)}>Light the focus candle</button>
            {served && DRINK[served.kind] && <button type="button" className="btn" onClick={sip}>{DRINK[served.kind].verb}</button>}
          </div>
          <p className="note">{sel ? <>{NAMES[sel]}: drag to move. <button type="button" className="link" onClick={() => spin(sel, 15)}>Turn it</button></> : 'Anything on the desk can be dragged.'}</p>
        </>
      )
    }>
      <div className="spots">
        {things && diaries.slice(0, 4).map((d) => {
          const b = world.diaries.find((x) => x.userData.id === d.id)
          return b && <Spot key={d.id} id={`diary-${d.id}`} target={b} label={d.title} onClick={() => { audio.play('paper'); setOpen(d) }} tabIndex={-1} />
        })}
        {things && ORDER.map((id) => <Spot key={`${id}-${id === 'mug' ? served?.kind ?? '' : ''}`} id={`thing-${id}`} target={world.things[id]} label={NAMES[id]} showLabel={false} className={`movable ${sel === id ? 'is-selected' : ''}`} {...hands(id)} />)}
      </div>
      {open && <Notebook diary={diaries.find((d) => d.id === open.id) ?? open} onClose={() => setOpen(null)} onCover={() => {
        setForm(diaries.find((d) => d.id === open.id) ?? open)
        setOpen(null)
      }} />}
    </Closeup>
  )
}

const IDEAS = ['Daily Thoughts', 'Midnight Vent', 'Dreams & Goals', 'Letters to Myself']
function DiaryForm({ value: d, set, onSave, onDelete }) {
  const [sure, setSure] = useState(false)
  const on = (p) => set({ ...d, ...p })
  const ok = d.title.trim()
  return (
    <form className="stack" onSubmit={(e) => { e.preventDefault(); if (ok) onSave({ ...d, title: ok.slice(0, 60) }) }}>
      <h2>{d.id ? 'Cover' : 'New diary'}</h2>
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
