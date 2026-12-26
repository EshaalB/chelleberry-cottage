import { useEffect, useMemo, useState } from 'react'
import { Closeup } from './Shell'
import { useWorld, Spot } from '../app/WorldProvider'
import { GUIDES } from '../content/guides'
import { audio } from '../services/audio'

export default function Books({ onClose }) {
  const { world } = useWorld()
  const [id, setId] = useState(null)
  const g = GUIDES.find((x) => x.id === id)
  const on = useMemo(() => Object.fromEntries(GUIDES.map((x) => [x.id, world?.find(`guide-${x.id}`)])), [world])
  const pick = (x) => { audio.play('paper'); setId(x) }
  useEffect(() => {
    if (!world) return
    const o = id && on[id]
    if (!o) return
    const z = o.position.z, y = o.position.y
    world.animate(0.45, (k) => { const e = 1 - (1 - k) ** 3; o.position.z = z + e * 0.045; o.position.y = y + e * 0.012 }, 'guide')
    return () => { o.position.z = z; o.position.y = y; world.refresh() }
  }, [world, id, on])
  return (
    <Closeup shot="books" dim={0.5} label="Pocket guides" onClose={onClose} onEscape={g ? () => setId(null) : undefined} back={g ? 'All guides' : 'Back'} side={
      g ? (
        <article className="reading" key={g.id}>
          <h2>{g.title}</h2>
          <p>{g.intro}</p>
          {g.pages.map((p) => (
            <section key={p.heading}>
              <h3>{p.heading}</h3>
              {p.body && <p>{p.body}</p>}
              {p.list && <ul>{p.list.map((l) => <li key={l}>{l}</li>)}</ul>}
              {p.pairs && <dl>{p.pairs.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>}
            </section>
          ))}
        </article>
      ) : (
        <><h2>Pocket guides</h2><ul className="list">{GUIDES.map((x) => <li key={x.id}><button type="button" onClick={() => pick(x.id)}>{x.title}</button></li>)}</ul></>
      )
    }>
      <div className="spots">{world && GUIDES.map((x) => <Spot key={x.id} id={`guide-${x.id}`} target={on[x.id]} label={x.title} showLabel={false} onClick={() => pick(x.id)} />)}</div>
    </Closeup>
  )
}
