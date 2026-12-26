import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useApp } from '../app/AppProvider'
import { useWorld } from '../app/WorldProvider'
import { listEntries, saveEntry, deleteEntry } from '../services/storage'
import { exportDiary } from '../services/backup'
import { uid } from '../services/db'
import { audio } from '../services/audio'
import { goals } from '../services/goals'
import { COVERS, RIBBON } from '../three/props'

const day = new Intl.DateTimeFormat(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
const short = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short' })
const hour = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' })
const MOODS = ['calm', 'tender', 'hopeful', 'grateful', 'tired', 'restless', 'heavy']
const blank = (diaryId) => ({ id: uid('entry-'), diaryId, createdAt: Date.now(), title: '', body: '', mood: null, isNew: true })
const first = (e) => e.title?.trim() || e.body?.trim().split('\n')[0]?.slice(0, 80) || 'Untitled'
const filled = (e) => Boolean(e.title?.trim() || e.body?.trim() || e.mood)

export default function Notebook({ diary, onClose, onCover }) {
  const { key, reportError } = useApp()
  const { world } = useWorld()
  const [entries, setEntries] = useState([])
  const [loading, setLoading] = useState(true)
  const [draft, setDraft] = useState(() => blank(diary.id))
  const [dirty, setDirty] = useState(false)
  const [state, setState] = useState('')
  const [q, setQ] = useState('')
  const [mood, setMood] = useState('')
  const [turn, setTurn] = useState(0)
  const [list, setList] = useState(false) // phones show one page at a time
  const [sure, setSure] = useState(false)
  const timer = useRef(0)
  const now = useRef(draft)
  now.current = draft
  const body = useRef(null)

  // the room can rest while the book covers it
  useEffect(() => { world?.setPaused(true); return () => world?.setPaused(false) }, [world])

  useEffect(() => {
    let on = true
    listEntries(key, diary.id).then((l) => {
      if (!on) return
      setEntries(l)
      if (l.length) setDraft(l[0])
      setLoading(false)
    }).catch((e) => { reportError(e, 'This diary couldn’t be opened'); setLoading(false) })
    return () => { on = false }
  }, [key, diary.id, reportError])

  const persist = useCallback(async (entry) => {
    if (!filled(entry) && entry.isNew) return
    setState('Saving')
    try {
      const { isNew: _n, ...clean } = entry
      const s = await saveEntry(key, clean); goals.did('page')
      setEntries((l) => { const i = l.findIndex((e) => e.id === s.id); if (i < 0) return [s, ...l]; const c = l.slice(); c[i] = s; return c })
      setDraft((d) => (d.id === s.id ? { ...d, isNew: false } : d))
      setState('Saved')
    } catch (e) { setState('Not saved'); reportError(e, 'This page couldn’t be saved. Your words are still here.') }
  }, [key, reportError])
  useEffect(() => { if (!dirty) return; timer.current = setTimeout(() => { setDirty(false); persist(now.current) }, 600); return () => clearTimeout(timer.current) }, [draft, dirty, persist])
  const flush = useCallback(() => { clearTimeout(timer.current); if (dirty) { setDirty(false); return persist(now.current) } }, [dirty, persist])
  const last = useRef(flush)
  last.current = flush
  useEffect(() => () => void last.current(), [])

  const edit = (p) => { setDraft((d) => ({ ...d, ...p })); setDirty(true); setState('') }
  const show = async (e) => { await flush(); setList(false); if (e.id === draft.id) return; audio.play('paper'); setTurn((t) => t + 1); setDraft(e); setSure(false); setState('') }
  const fresh = async () => {
    await flush()
    audio.play('paper')
    setTurn((t) => t + 1)
    setDraft(blank(diary.id))
    setSure(false)
    setState('')
    setList(false)
    requestAnimationFrame(() => body.current?.focus())
  }
  const tear = async () => {
    try {
      clearTimeout(timer.current)
      setDirty(false)
      if (!draft.isNew) await deleteEntry(draft.id)
      const rest = entries.filter((e) => e.id !== draft.id)
      setEntries(rest)
      setDraft(rest[0] ?? blank(diary.id))
      setSure(false)
      setTurn((t) => t + 1)
    } catch (e) { reportError(e, 'That page couldn’t be deleted') }
  }
  const shown = useMemo(() => {
    const s = q.trim().toLowerCase()
    return entries.filter((e) => (!mood || e.mood === mood) && (!s || `${e.title} ${e.body}`.toLowerCase().includes(s)))
  }, [entries, q, mood])
  const i = entries.findIndex((e) => e.id === draft.id)

  return createPortal(
    <div className="book-scene" role="dialog" aria-modal="true" aria-label={diary.title}>
      <div className={`book ${list ? 'show-list' : ''}`} style={{ '--cloth': COVERS[diary.color] ?? COVERS.sage }}>
        <div className="leaf leaf-left">
          <h2>{diary.title}</h2>
          <div className="find">
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search" aria-label="Search this diary" />
            <select value={mood} onChange={(e) => setMood(e.target.value)} aria-label="Filter by mood"><option value="">Any mood</option>{MOODS.map((m) => <option key={m} value={m}>{m[0].toUpperCase() + m.slice(1)}</option>)}</select>
          </div>
          <ol className="contents">
            {!loading && !shown.length && <li className="empty">{entries.length ? 'No pages match' : 'No pages yet'}</li>}
            {shown.map((e) => <li key={e.id}><button type="button" aria-current={e.id === draft.id} onClick={() => show(e)}><time>{short.format(e.createdAt)}</time><span>{first(e)}</span></button></li>)}
          </ol>
          <div className="row"><button type="button" className="link" onClick={() => exportDiary(key, diary).catch((e) => reportError(e, 'The copy couldn’t be saved'))}>Save a copy</button><button type="button" className="link" onClick={onCover}>Change the cover</button></div>
        </div>
        <div className={`leaf leaf-right is-${diary.paper || 'lined'}`}>
          <i className="ribbon" style={{ background: RIBBON[diary.ribbon] ?? RIBBON.rose }} aria-hidden="true" />
          <div className="page" key={turn}>
            <time dateTime={new Date(draft.createdAt).toISOString()}>{day.format(draft.createdAt)}, {hour.format(draft.createdAt)}</time>
            <input className="title" value={draft.title} onChange={(e) => edit({ title: e.target.value })} placeholder="Title" aria-label="Title" maxLength={120} />
            <textarea ref={body} value={draft.body} onChange={(e) => edit({ body: e.target.value })} onBlur={flush} aria-label="Page" placeholder="Start writing" />
          </div>
          <div className="page-foot">
            <label className="mood"><span className="sr-only">Mood</span><select value={draft.mood ?? ''} onChange={(e) => edit({ mood: e.target.value || null })}><option value="">Mood</option>{MOODS.map((m) => <option key={m} value={m}>{m[0].toUpperCase() + m.slice(1)}</option>)}</select></label>
            <span className="state" role="status">{state}</span>
            {sure ? <><span>Delete this page?</span><button type="button" className="link" onClick={tear}>Delete</button><button type="button" className="link" onClick={() => setSure(false)}>Keep</button></> : <button type="button" className="link" disabled={draft.isNew && !filled(draft)} onClick={() => setSure(true)}>Delete page</button>}
          </div>
        </div>
      </div>
      <div className="book-bar">
        <button type="button" className="btn only-phone" onClick={() => setList(!list)}>{list ? 'Back to page' : 'All pages'}</button>
        <button type="button" className="btn" disabled={i <= 0} onClick={() => show(entries[i - 1])}>Newer</button>
        <button type="button" className="btn" disabled={i < 0 || i >= entries.length - 1} onClick={() => show(entries[i + 1])}>Older</button>
        <button type="button" className="btn" onClick={fresh}>New page</button>
        <button type="button" className="btn primary" onClick={async () => { await flush(); onClose() }}>Close diary</button>
      </div>
    </div>,
    document.body,
  )
}
