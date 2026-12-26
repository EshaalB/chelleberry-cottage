import { useEffect, useState } from 'react'
import { useWorld } from '../app/WorldProvider'
import { Sheet } from './Sheet'
import { PARTS, SEE, SWATCH, PATTERN_NAMES, STYLE_DEFAULT } from '../content/style'

/** Colours, cloth and shapes. The room changes behind the panel as you choose. */
export default function Furnish({ style, setStyle, onClose }) {
  const { world } = useWorld(), [part, setPart] = useState('bed'), [on, setOn] = useState('bed') // what you are changing is what you see
  useEffect(() => { world?.preview(SEE[on]) }, [world, on])
  useEffect(() => () => world?.preview(null), [world])
  const p = PARTS.find((x) => x.id === part)
  const color = (slot, v) => setStyle({ ...style, color: { ...style.color, [slot]: v } })
  return (
    <Sheet title="Furnish" onClose={onClose}>
      <div className="tabs" role="tablist">{PARTS.map((x) => <button key={x.id} type="button" role="tab" aria-selected={part === x.id} aria-checked={part === x.id} onClick={() => { setPart(x.id); setOn(x.rows[0].slot ?? x.rows[0].key) }}>{x.name}</button>)}</div>
      {p?.rows.map((r) => r.kind === 'shape' ? (
        <fieldset key={r.key} onPointerDownCapture={() => setOn(r.key)} onFocusCapture={() => setOn(r.key)}><legend>{r.name}</legend><div className="tabs" role="radiogroup" aria-label={r.name}>{Object.entries(r.options).map(([id, n]) => <button key={id} type="button" role="radio" aria-checked={style[r.key] === id} onClick={() => setStyle({ ...style, [r.key]: id })}>{n}</button>)}</div></fieldset>
      ) : (
        <fieldset key={r.slot} onPointerDownCapture={() => setOn(r.slot)} onFocusCapture={() => setOn(r.slot)}>
          <legend>{r.name}</legend>
          <div className="swatches is-round">{Object.entries(SWATCH[r.set]).map(([n, c]) => <button key={n} type="button" style={{ background: r.set === 'floor' ? { Oak: '#8b6d4e', Pale: '#a98f6d', Dark: '#4f3f31', Grey: '#7c7468' }[n] : c }} aria-label={n} title={n} aria-pressed={style.color[r.slot] === c} onClick={() => color(r.slot, c)} />)}
            <label className="own" title="Any colour"><input type="color" value={style.color[r.slot]} aria-label={`${r.name}, any colour`} onChange={(e) => color(r.slot, e.target.value)} /></label></div>
          {r.pattern && <div className="tabs is-small" role="radiogroup" aria-label={`${r.name} pattern`}>{Object.entries(PATTERN_NAMES).map(([id, n]) => <button key={id} type="button" role="radio" aria-checked={(style.pattern[r.slot] ?? 'plain') === id} onClick={() => setStyle({ ...style, pattern: { ...style.pattern, [r.slot]: id } })}>{n}</button>)}</div>}
        </fieldset>
      ))}
      <button type="button" className="link" onClick={() => setStyle(STYLE_DEFAULT)}>Put the original colours back</button>
    </Sheet>
  )
}
