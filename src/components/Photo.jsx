import { useCallback, useEffect, useRef, useState } from 'react'
import { Camera } from 'lucide-react'
import { useApp } from '../app/AppProvider'
import { useWorld } from '../app/WorldProvider'
import { useOptions } from '../hooks/useOptions'
import { LOOKS, options } from '../services/options'
import { audio } from '../services/audio'

/** Nothing on screen but the picture and a strip to take it with. Drag to look, walk as usual. */
export default function Photo({ onClose }) {
  const { world } = useWorld(), { toast, reportError } = useApp(), s = useOptions()
  const [lens, setLens] = useState(s.fov), [flash, setFlash] = useState(0), before = useRef(s.look)
  useEffect(() => { if (world) { world.lens = lens; world.wake() } }, [world, lens])
  useEffect(() => { const look = before.current; return () => { options.set({ look }); if (world) { world.lens = null; world.wake() } } }, [world])
  const take = useCallback(async () => {
    try {
      const b = await world.snap(), a = document.createElement('a'), d = new Date(), n = (v) => String(v).padStart(2, '0')
      a.href = URL.createObjectURL(b)
      a.download = `chelleberry-cottage-${d.getFullYear()}-${n(d.getMonth() + 1)}-${n(d.getDate())}-${n(d.getHours())}${n(d.getMinutes())}${n(d.getSeconds())}.png`
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 4000)
      audio.play('pop'); setFlash((f) => f + 1); toast('Saved with your downloads')
    } catch (e) { reportError(e, 'The photo couldn’t be saved') }
  }, [world, toast, reportError])
  useEffect(() => {
    const k = (e) => { if (e.key === 'Escape') { e.preventDefault(); onClose() } else if (e.key === 'Enter' && !e.target.closest?.('button')) { e.preventDefault(); take() } }
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k)
  }, [onClose, take])
  return (
    <section className="photo" role="dialog" aria-label="Take a photo">
      {flash > 0 && <i key={flash} className="flash" aria-hidden="true" />}
      <div className="photobar">
        <label className="slider inline"><span>Zoom</span><input type="range" min="0" max="1" step="0.01" value={(90 - lens) / 72} onChange={(e) => setLens(90 - Number(e.target.value) * 72)} /></label>
        <select aria-label="Colours" value={s.look} onChange={(e) => options.set({ look: e.target.value })}>{Object.entries(LOOKS).map(([id, [n]]) => <option key={id} value={id}>{n}</option>)}</select>
        <button type="button" className="btn primary" onClick={take} autoFocus><Camera size={18} strokeWidth={2} />Take it</button>
        <button type="button" className="btn" onClick={onClose}>Done</button>
      </div>
    </section>
  )
}
