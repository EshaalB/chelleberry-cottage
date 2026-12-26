import { useEffect, useRef } from 'react'
import { X } from 'lucide-react'

export function Sheet({ title, onClose, children }) {
  const ref = useRef(null)
  const from = useRef(null)
  useEffect(() => {
    from.current = document.activeElement
    return () => { const f = from.current; requestAnimationFrame(() => { if (document.activeElement === document.body && f?.isConnected) f.focus({ preventScroll: true }) }) }
  }, []) // back to the button that opened it
  useEffect(() => { ref.current?.focus({ preventScroll: true }) }, [])
  useEffect(() => {
    const k = (e) => { if (e.key === 'Escape' && !e.defaultPrevented) { e.preventDefault(); onClose() } }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [onClose])
  return (
    <aside ref={ref} className="sheet" role="dialog" aria-label={title} tabIndex={-1}>
      <header><h2>{title}</h2><button type="button" className="icon" aria-label="Close" onClick={onClose}><X size={18} strokeWidth={1.5} /></button></header>
      {children}
    </aside>
  )
}
