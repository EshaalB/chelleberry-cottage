import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { World } from '../three/world'
import { useApp } from './AppProvider'
import { audio } from '../services/audio'
import { options } from '../services/options'
import { settings } from '../services/storage'
import { controller } from '../services/controller'

/** The graphics chip was reset (too much asked of it, or the phone needed it): start again by itself. A second time within two minutes, on a lighter level. */
function again() {
  if (document.querySelector('textarea')) return false // never while something is being written
  try {
    const last = Number(sessionStorage.getItem('mhut.reset') ?? 0), soon = Date.now() - last < 12e4
    if (soon && options.s.preset === 'low') return false // nothing lighter is left
    if (soon) options.preset('low')
    sessionStorage.setItem('mhut.reset', String(Date.now()))
  } catch { return false } // it couldn't be remembered, so it might go round for ever
  location.reload(); return true
}

const Ctx = createContext({ world: null, failed: false, progress: { k: 0, what: 'Opening the box' } })
export const useWorld = () => useContext(Ctx)

/** Owns the canvas. Everything else is ordinary DOM laid over it. */
export function WorldProvider({ children }) {
  const { calm } = useApp()
  const [started, setStarted] = useState(() => Boolean(options.s.build || settings.get('quality-chosen', false)))
  const begin = (preset) => {
    if (started) return
    options.preset(preset)
    settings.set('quality-chosen', true)
    setStarted(true)
  }
  const canvas = useRef(null)
  const [world, setWorld] = useState(null)
  const [failed, setFailed] = useState(false)
  const [, bump] = useState(0)
  const [progress, setProgress] = useState({ k: 0, what: 'Opening the box' })

  useEffect(() => {
    if (!started) return
    let w, gone = false
    const onSize = () => w?.ready && w.resize()
    ;(async () => {
      try {
        w = new World(canvas.current)
        w.coarse = matchMedia('(pointer: coarse)').matches
        await w.build((k, what) => !gone && setProgress({ k, what }))
        if (gone) return w.dispose()
        onSize() // the phone may have been turned while the house was being built
        w.hooks.sound = (name, o) => { audio.play(name, o); controller.feel(name) }
        w.hooks.air = (mix) => { audio.air(mix); audio.stand(w.place) }
        w.sensitivity = settings.get('look-speed', 1); w.invert = settings.get('look-invert', false)
        w.on(() => bump((n) => n + 1))
        if (import.meta.env.DEV) window.world = w
        if (/[?&]tune/.test(location.search)) import('../services/tune').then((m) => m.tune(w))
        setWorld(w)
      } catch (err) {
        console.error(err)
        if (!gone) setFailed(true)
      }
    })()
    const ro = new ResizeObserver(onSize)
    ro.observe(canvas.current.parentElement)
    const lost = (e) => { e.preventDefault(); if (again()) return; setFailed(true); setWorld(null) }
    const c = canvas.current
    c.addEventListener('webglcontextlost', lost)
    return () => {
      gone = true
      ro.disconnect()
      c.removeEventListener('webglcontextlost', lost)
      if (w?.ready) w.dispose()
    }
  }, [started])

  useEffect(() => (world ? controller.start(world) : undefined), [world])

  useEffect(() => {
    if (!world) return
    const mq = matchMedia('(prefers-reduced-motion: reduce)')
    const set = () => (world.calm = calm || mq.matches)
    set()
    mq.addEventListener('change', set)
    return () => mq.removeEventListener('change', set)
  }, [world, calm])

  return (
    <Ctx.Provider value={{ world, failed, progress, started, begin, place: world?.place ?? 'hall', prompt: world?.prompt ?? null, portrait: world?.portrait }}>
      <div className={`stage ${world ? 'is-ready' : ''}`} aria-hidden="true">
        <canvas ref={canvas} />
      </div>
      {children}
    </Ctx.Provider>
  )
}

/** A real button pinned over something in the room, so it can be clicked, tabbed to and read aloud. */
export function Spot({ id, target, label, showLabel = true, className = '', ...rest }) {
  const { world } = useWorld()
  const ref = useRef(null)
  useLayoutEffect(() => {
    if (!world || !target) return
    world.track(id, ref.current, target)
    world.wake()
    return () => world.track(id, null)
  }, [world, id, target])
  return (
    <button ref={ref} type="button" className={`spot ${className}`} aria-label={label} {...rest}>
      {showLabel && <span className="spot-label" aria-hidden="true">{label}</span>}
    </button>
  )
}
