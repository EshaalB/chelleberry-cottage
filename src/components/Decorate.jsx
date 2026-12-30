import { DECOR_VERSION } from '../three/layout'
import { useEffect, useRef, useState } from 'react'
import { ImagePlus, RotateCcw, RotateCw } from 'lucide-react'
import { useApp } from '../app/AppProvider'
import { useWorld, Spot } from '../app/WorldProvider'
import { DECOR } from '../three/props'
import { DECOR_DEFAULT } from '../three/world'
import { ROOMS } from '../three/plan'
import { processImage, ImageError } from '../services/imageProcessor'
import { saveImage, deleteImage } from '../services/storage'
import { uid } from '../services/db'
import { audio } from '../services/audio'
import { Snap } from './Tiles'
import { ofPiece } from '../three/booth'

const nameOf = (d) => (d.kind === 'photo' ? 'Your photo' : DECOR[d.preset]?.name ?? 'Decoration')
const surface = (d) => (d.kind === 'photo' ? 'wall' : DECOR[d.preset]?.on ?? 'stand')

/** Bought, or moved, from above: see DollView. */
const furniture = (d) => d.kind === 'set' || Boolean(DECOR[d.preset]?.price)

export default function Decorate({ decor, setDecor, onClose, first = null }) {
  const { key, toast, reportError } = useApp()
  const { world } = useWorld()
  const [sel, setSel] = useState(first)
  const [busy, setBusy] = useState(false)
  const [sure, setSure] = useState(false)
  const file = useRef(null)
  const item = decor.find((d) => d.id === sel)
  const patch = (id, p) => setDecor((l) => l.map((d) => (d.id === id ? { ...d, ...p } : d)))

  useEffect(() => {
    const k = (e) => e.key === 'Escape' && (sel ? setSel(null) : onClose())
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [sel, onClose])

  // new things arrive where you're looking
  const spot = (on) => {
    const b = world.canvas.getBoundingClientRect()
    for (const k of [0.38, 0.5, 0.62, 0.74]) { const p = world.landing(b.left + b.width / 2, b.top + b.height * k, on); if (p) return p }
    const [x0, , x1] = ROOMS[world.place].size, x = (x0 + x1) / 2
    return { room: world.place, ...(on === 'wall' ? { x, y: 1.7, z: 0, face: 'n' } : { x, y: 0, z: 2.2 }) }
  }
  const add = (preset) => { const id = uid('d-'); setDecor((l) => [...l, { id, kind: 'preset', preset, ...spot(DECOR[preset].on), rot: 0, scale: 1, v: DECOR_VERSION }]); setSel(id); audio.play('knock') }
  const upload = async (f) => {
    if (!f) return
    setBusy(true)
    try {
      const { blob, w, h } = await processImage(f), imageId = await saveImage(key, blob, { w, h }), id = uid('d-')
      setDecor((l) => [...l, { id, kind: 'photo', imageId, w, h, frame: 'polaroid', ...spot('wall'), rot: 0, scale: 1, v: DECOR_VERSION }]); setSel(id)
    } catch (e) { e instanceof ImageError ? toast(e.message, 'error') : reportError(e, 'That photo couldn’t be saved') } finally { setBusy(false); if (file.current) file.current.value = '' }
  }
  const remove = () => { setDecor((l) => l.filter((d) => d.id !== sel)); setSel(null); if (item.kind === 'photo') deleteImage(item.imageId).catch(reportError) }
  const reset = () => { const ph = decor.filter((d) => d.kind === 'photo'); setDecor([...DECOR_DEFAULT, ...decor.filter(furniture)]); setSel(null); setSure(false); ph.forEach((p) => deleteImage(p.imageId).catch(() => {})) }

  const drag = useRef(null)
  const handlers = (d) => ({
    onPointerDown: (e) => {
      e.stopPropagation()
      setSel(d.id)
      const p = world.landing(e.clientX, e.clientY, surface(d))
      drag.current = { id: d.id, dy: p && surface(d) === 'wall' ? d.y - p.y : 0, x: e.clientX, y: e.clientY }
      e.currentTarget.setPointerCapture(e.pointerId)
    },
    onPointerMove: (e) => {
      const g = drag.current
      if (!g || g.id !== d.id || (!g.moved && Math.hypot(e.clientX - g.x, e.clientY - g.y) < 4)) return
      g.moved = true
      const p = world.landing(e.clientX, e.clientY, surface(d))
      if (p) patch(d.id, surface(d) === 'wall' ? { ...p, y: Math.min(2.5, Math.max(1, p.y + g.dy)) } : p)
    },
    onPointerUp: () => { if (drag.current?.moved) audio.play('knock'); drag.current = null },
    onPointerCancel: () => { drag.current = null },
    onFocus: () => setSel(d.id),
    onKeyDown: (e) => {
      const s = e.shiftKey ? 0.2 : 0.04, m = { ArrowLeft: [-s, 0], ArrowRight: [s, 0], ArrowUp: [0, s], ArrowDown: [0, -s] }[e.key]
      if (!m) return
      e.preventDefault(); e.stopPropagation()
      patch(d.id, surface(d) === 'wall' ? { ...(d.face === 'e' || d.face === 'w' ? { z: d.z + m[0] * (d.face === 'e' ? 1 : -1) } : { x: d.x + m[0] * (d.face === 's' ? -1 : 1) }), y: Math.min(2.5, Math.max(1, d.y + m[1])) } : { x: d.x + m[0], z: Math.max(0.05, d.z - m[1]) })
    },
  })

  return (
    <div className="decorate">
      <div className="spots">{world && decor.filter((d) => d.room === world.place && !furniture(d)).map((d) => <Spot key={d.id} id={`decor-${d.id}`} target={world.decor.get(d.id)?.g} label={nameOf(d)} showLabel={false} className={`movable ${sel === d.id ? 'is-selected' : ''}`} {...handlers(d)} />)}</div>
      <div className="strip is-tall" role="group" aria-label="Decorate">
        <div className="strip-head"><h2>{item ? nameOf(item) : 'Decorate'}</h2><button type="button" className="btn primary" onClick={onClose}>Done</button></div>
        {item ? (
          <div className="row">
            <button type="button" className="btn" onClick={() => patch(sel, { rot: (item.rot || 0) + 5 })} aria-label="Turn left"><RotateCcw size={16} strokeWidth={1.5} /></button>
            <button type="button" className="btn" onClick={() => patch(sel, { rot: (item.rot || 0) - 5 })} aria-label="Turn right"><RotateCw size={16} strokeWidth={1.5} /></button>
            <label className="slider inline"><span>Size</span><input type="range" min="0.4" max="2" step="0.05" value={item.scale} onChange={(e) => patch(sel, { scale: Number(e.target.value) })} /></label>
            {item.kind === 'photo' && <div className="tabs" role="radiogroup" aria-label="Frame">{[['polaroid', 'White border'], ['wood', 'Wood frame'], ['none', 'Cut-out']].map(([f, n]) => <button key={f} type="button" role="radio" aria-checked={(item.frame || 'polaroid') === f} onClick={() => patch(sel, { frame: f })}>{n}</button>)}</div>}
            <button type="button" className="btn" onClick={remove}>Take down</button>
            <button type="button" className="link" onClick={() => setSel(null)}>Add something else</button>
          </div>
        ) : (
          <>
            <p className="note">Drag anything outlined to move it. Prints and photos go on any wall. You can walk to another room and carry on there.</p>
            <div className="tiles">
              <button type="button" className="tile" disabled={busy} onClick={() => file.current?.click()}><span className="snap"><ImagePlus size={40} strokeWidth={1.5} aria-hidden="true" /></span><span>{busy ? 'Preparing' : 'Your photo'}</span></button>
              <input ref={file} type="file" accept="image/*" hidden onChange={(e) => upload(e.target.files?.[0])} />
              {Object.entries(DECOR).filter(([, d]) => !d.price).map(([id, d]) => <button key={id} type="button" className="tile" onClick={() => add(id)}><Snap id={id} make={ofPiece(d)} /><span>{d.name}</span></button>)}
            </div>
            {sure ? <div className="row"><span>Take down your additions and hang everything where it was? Furniture stays.</span><button type="button" className="btn" onClick={reset}>Put it back</button><button type="button" className="link" onClick={() => setSure(false)}>Cancel</button></div>
              : <button type="button" className="link" onClick={() => setSure(true)}>Restore the original house</button>}
          </>
        )}
      </div>
    </div>
  )
}
