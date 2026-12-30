import { useEffect, useState } from 'react'
import { useWorld } from '../app/WorldProvider'
import { Sheet } from './Sheet'
import { Dots } from './Dots'
import { Tiles } from './Tiles'
import { ofShape } from '../three/booth'
import { PARTS, SEE, SWATCH, PATTERN_NAMES, PIGMENT, STYLE_DEFAULT } from '../content/style'

/** Colours, cloth and shapes. The room changes behind the panel as you choose. */
export default function Furnish({ style, setStyle, onClose, first }) {
  const { world } = useWorld(), start = PARTS.find((x) => x.id === first) ?? PARTS[0], [part, setPart] = useState(start.id), [on, setOn] = useState(start.rows[0].slot ?? start.rows[0].key) // what you are changing is what you see
  useEffect(() => { world?.preview(SEE[on]) }, [world, on])
  useEffect(() => () => world?.preview(null), [world])
  const p = PARTS.find((x) => x.id === part)
  const color = (slot, v) => setStyle({ ...style, color: { ...style.color, [slot]: v } })
  return (
    <Sheet title="Colours and fabrics" onClose={onClose}>
      <div className="tabs" role="tablist">{PARTS.map((x) => <button key={x.id} type="button" role="tab" aria-selected={part === x.id} aria-checked={part === x.id} onClick={() => { setPart(x.id); setOn(x.rows[0].slot ?? x.rows[0].key) }}>{x.name}</button>)}</div>
      {p?.rows.map((r) => <div key={r.slot ?? r.key} onPointerDownCapture={() => setOn(r.slot ?? r.key)} onFocusCapture={() => setOn(r.slot ?? r.key)}>
        {r.kind === 'shape' ? <Tiles label={r.name} value={style[r.key]} list={Object.entries(r.options).map(([v, n]) => [v, n, `${r.key}|${v}|${JSON.stringify(style.color)}${JSON.stringify(style.pattern)}`, ofShape(r.key, v)])} onChange={(v) => setStyle({ ...style, [r.key]: v })} />
          : <Dots label={r.name} first={[STYLE_DEFAULT.color[r.slot], PIGMENT[r.slot] ?? STYLE_DEFAULT.color[r.slot]]} value={style.color[r.slot]} of={r.set === 'floor' ? Object.entries(SWATCH.floor).map(([n, c]) => [c, n, { Slate: '#8b6d4e', Sand: '#a98f6d', Dark: '#4f3f31', Grey: '#7c7468' }[n]]) : SWATCH[r.set]} onChange={(c) => color(r.slot, c)} />}
        {r.pattern && <div className="cloths" role="radiogroup" aria-label={`${r.name} pattern`}>{Object.entries(PATTERN_NAMES).map(([id, n]) => <button key={id} type="button" role="radio" aria-checked={(style.pattern[r.slot] ?? 'plain') === id} onClick={() => setStyle({ ...style, pattern: { ...style.pattern, [r.slot]: id } })}><i className={`is-${id}`} style={{ backgroundColor: style.color[r.slot] }} /><span>{n}</span></button>)}</div>}
      </div>)}
      <button type="button" className="link" onClick={() => setStyle(STYLE_DEFAULT)}>Put the original colours back</button>
    </Sheet>
  )
}
