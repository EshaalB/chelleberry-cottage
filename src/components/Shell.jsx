import { Component, useEffect, useRef } from 'react'
import { ArrowLeft, Check as Tick } from 'lucide-react'
import { useWorld } from '../app/WorldProvider'
import { useApp } from '../app/AppProvider'

/**
 * A close-up. Moves the camera to `shot`, dims the rest of the room, and puts the words
 * either in a side column (`side`) or along the bottom (`strip`).
 */
export function Closeup({ shot, label, side, strip, onClose, onEscape, children, dim = 0.4, back = 'Back', light, keep }) {
  const { world } = useWorld()
  const ref = useRef(null)
  useEffect(() => { ref.current?.focus({ preventScroll: true }) }, [])
  useEffect(() => {
    if (!world || keep) return
    world.go(shot)
    world.setDim(dim)
  }, [world, shot, dim, keep])
  useEffect(() => () => { if (!keep) { world?.go(null); world?.setDim(1) } }, [world, keep])
  useEffect(() => {
    const key = (e) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return
      e.preventDefault()
      ;(onEscape ?? onClose)()
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  }, [onClose, onEscape])
  return (
    <section ref={ref} className="closeup" role="dialog" aria-modal="true" aria-label={label} tabIndex={-1}>
      {back !== null && <button type="button" className="back" onClick={onEscape ?? onClose}>
        <ArrowLeft size={16} strokeWidth={1.5} /> {back}
      </button>}
      {children}
      {side && <div className={`side ${light ? 'is-paper' : ''}`}>{side}</div>}
      {strip && <div className="strip">{strip}</div>}
    </section>
  )
}

export function Check({ checked, onChange, children }) {
  return (
    <label className="check">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>{children}</span>
    </label>
  )
}

export function Toasts() {
  const { toasts } = useApp()
  return (
    <div className="toasts" role="status" aria-live="polite">
      {toasts.map((t) => <p key={t.id} className={`is-${t.tone}`}>{t.tone === 'good' && <Tick size={20} strokeWidth={3} aria-hidden="true" />}{t.message}</p>)}
    </div>
  )
}

/** If one close-up breaks, the rest of the room keeps working. */
export class Guard extends Component {
  state = { error: null }
  static getDerivedStateFromError(error) { return { error } }
  componentDidCatch(error) { console.error(error) }
  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="closeup" role="alert">
        <div className="side">
          <h2>Something broke here</h2>
          <p>Nothing you saved was touched.</p>
          <button type="button" className="btn" onClick={() => { this.setState({ error: null }); this.props.onReset?.() }}>Back to the house</button>
        </div>
      </div>
    )
  }
}
