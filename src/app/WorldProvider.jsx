import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { World } from '../three/world'
import { useApp } from './AppProvider'
import { audio } from '../services/audio'
import { settings } from '../services/storage'

const Ctx = createContext({ world: null, failed: false })
export const useWorld = () => useContext(Ctx)

/** Owns the canvas. Everything else is ordinary DOM laid over it. */
export function WorldProvider({ children }) {
  const { calm } = useApp()
  const canvas = useRef(null)
  const [world, setWorld] = useState(null)
  const [failed, setFailed] = useState(false)
  const [, bump] = useState(0)
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    let w, gone = false
    const onSize = () => w?.ready && w.resize()
    ;(async () => {
      try {
        w = new World(canvas.current)
        w.coarse = matchMedia('(pointer: coarse)').matches
        await w.build((k) => !gone && setProgress(k))
        if (gone) return w.dispose()
        onSize() // the phone may have been turned while the house was being built
        w.hooks.sound = (name, o) => audio.play(name, o)
        w.hooks.air = (mix) => audio.air(mix)
        w.sensitivity = settings.get('look-speed', 1); w.invert = settings.get('look-invert', false)
        w.on(() => bump((n) => n + 1))
        if (import.meta.env.DEV) window.world = w
        setWorld(w)
      } catch (err) {
        console.error(err)
        if (!gone) setFailed(true)
      }
    })()
    const ro = new ResizeObserver(onSize)
    ro.observe(canvas.current.parentElement)
    const lost = (e) => { e.preventDefault(); setFailed(true); setWorld(null) }
    const c = canvas.current
    c.addEventListener('webglcontextlost', lost)
    return () => {
      gone = true
      ro.disconnect()
      c.removeEventListener('webglcontextlost', lost)
      if (w?.ready) w.dispose()
    }
  }, [])

  useEffect(() => {
    if (!world) return
    const mq = matchMedia('(prefers-reduced-motion: reduce)')
    const set = () => (world.calm = calm || mq.matches)
    set()
    mq.addEventListener('change', set)
    return () => mq.removeEventListener('change', set)
  }, [world, calm])

  return (
    <Ctx.Provider value={{ world, failed, progress, place: world?.place ?? 'hall', prompt: world?.prompt ?? null, portrait: world?.portrait }}>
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
