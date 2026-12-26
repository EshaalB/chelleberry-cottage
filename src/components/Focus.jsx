import { useEffect, useRef, useState } from 'react'
import { X } from 'lucide-react'
import { Closeup, Check } from './Shell'
import { useWorld } from '../app/WorldProvider'
import { useApp } from '../app/AppProvider'
import { useAudio } from '../hooks/useAudio'
import { audio } from '../services/audio'
import { secureGet, secureSet } from '../services/storage'

const clock = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` }

export default function Focus({ onClose }) {
  const { world } = useWorld()
  const { key, reportError } = useApp()
  const snd = useAudio()
  const [mins, setMins] = useState(25)
  const [state, setState] = useState('idle')
  const [left, setLeft] = useState(25 * 60000)
  const end = useRef(0)
  const [tasks, setTasks] = useState([])
  const [text, setText] = useState('')
  const loaded = useRef(false)

  useEffect(() => { secureGet(key, 'focus-tasks', []).then((t) => { setTasks(Array.isArray(t) ? t : []); loaded.current = true }).catch(reportError) }, [key, reportError])
  useEffect(() => { if (!loaded.current) return; const t = setTimeout(() => secureSet(key, 'focus-tasks', tasks).catch(reportError), 300); return () => clearTimeout(t) }, [tasks, key, reportError])
  useEffect(() => {
    if (state !== 'running') return
    const tick = () => { const l = end.current - Date.now(); if (l <= 0) { setLeft(0); setState('done'); audio.play('settle') } else setLeft(l) }
    tick(); const t = setInterval(tick, 500); return () => clearInterval(t)
  }, [state])
  useEffect(() => { world?.setCandle(state === 'idle' ? 1 : left / (mins * 60000), state !== 'done') }, [world, state, left, mins])
  useEffect(() => () => world?.setCandle(0.82, true), [world])

  const start = () => { audio.ensure(); audio.play('soft'); end.current = Date.now() + (state === 'paused' ? left : mins * 60000); setState('running') }
  const add = (e) => {
    e.preventDefault()
    const t = text.trim()
    if (t) { setTasks((a) => [...a, { id: Math.random().toString(36).slice(2), text: t.slice(0, 120), done: false }].slice(-8)); setText('') }
  }
  return (
    <Closeup shot="focus" dim={0.12} label="Focus candle" onClose={onClose} side={
      <>
        <h2 className="count">{state === 'idle' ? `${mins}:00` : clock(left)}</h2>
        {state === 'idle' && <div className="tabs" role="radiogroup" aria-label="Length">{[15, 25, 45].map((m) => <button key={m} type="button" role="radio" aria-checked={mins === m} onClick={() => {
          setMins(m)
          setLeft(m * 60000)
        }}>{m} minutes</button>)}</div>}
        {state === 'done' && <p role="status">The candle has burnt down. Stand up for a minute.</p>}
        <div className="row">
          {(state === 'idle' || state === 'paused') && <button type="button" className="btn primary" onClick={start}>{state === 'paused' ? 'Continue' : 'Start'}</button>}
          {state === 'running' && <button type="button" className="btn" onClick={() => { setLeft(end.current - Date.now()); setState('paused') }}>Pause</button>}
          {state !== 'idle' && <button type="button" className="btn" onClick={() => { setState('idle'); setLeft(mins * 60000) }}>{state === 'done' ? 'New candle' : 'Stop'}</button>}
        </div>
        <Check checked={snd.playing.rain} onChange={(on) => audio.toggleAmbient('rain', on)}>Play rain</Check>
        <h3>Working on</h3>
        <ul className="tasks">{tasks.map((t) => <li key={t.id}><Check checked={t.done} onChange={(d) => setTasks((a) => a.map((x) => (x.id === t.id ? { ...x, done: d } : x)))}>{t.text}</Check><button type="button" className="icon" aria-label={`Remove ${t.text}`} onClick={() => setTasks((a) => a.filter((x) => x.id !== t.id))}><X size={14} strokeWidth={1.5} /></button></li>)}</ul>
        <form className="row" onSubmit={add}><input value={text} onChange={(e) => setText(e.target.value)} aria-label="Add a task" placeholder="Add a task" maxLength={120} /><button className="btn" disabled={!text.trim()}>Add</button></form>
      </>
    } />
  )
}
