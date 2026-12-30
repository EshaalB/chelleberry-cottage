import { useState } from 'react'
import { Check as Tick, Pencil, Plus, Shuffle, X } from 'lucide-react'
import { useApp } from '../app/AppProvider'
import { useWorld } from '../app/WorldProvider'
import { useGoals } from '../hooks/useGoals'
import { goals, guess, READY, REPEATS, worth } from '../services/goals'
import { money, usePurse } from '../services/purse'
import { useOptions } from '../hooks/useOptions'
import { THEMES, options } from '../services/options'
import { ROOMS } from '../three/plan'
import { CLOTHES, TOWEL } from '../three/clothes'
import { audio } from '../services/audio'
import PetLook from './PetLook'
import Settings, { Card, Line, Pick, Slide, Switch, You } from './Settings'
import { lightAt, SKIES, TIMES } from '../content/weather'
import { clock, hhmm } from '../services/clock'
import { APP_NAME } from '../content/personal'

const HOUSE = ['hall', 'living', 'kitchen', 'bath', 'garden']
/** 'pet-kitten' and the like go straight to what that one looks like. */
export const isPage = (p) => ['menu', 'goals', 'settings', 'pets'].includes(p) || Boolean(p?.startsWith('pet-'))

/** The game stops and this opens: one page with everything on it, the settings too. */
export default function Menu({ page, onClose, onOpen, onStyle, onLeave }) {
  const { world, place } = useWorld(), { when, setWhen, sky, setSky } = useApp(), s = useOptions(), own = page.startsWith('pet-') && page.slice(4), [who, setWho] = useState(own || null)
  if (who) return <div className="dressing"><PetLook kind={who} onClose={() => (own ? onClose() : setWho(null))} /></div>
  const line = (name, note, fn) => <Line name={name} note={note} onClick={() => { audio.ensure(); audio.play('soft'); fn() }} />
  const things = world ? world.here().filter((t) => t.go) : []
  const weather = (
      <Card title="Outside" also="time weather">
        <Pick label="Time of day" note={when === 'now' ? clock.slept ? `It’s ${hhmm()} in the house since you slept. Press Real time to go back to your clock` : `By your clock. It’s ${lightAt()} now` : 'Real time follows your clock'} value={when} list={TIMES} onChange={(v) => { audio.ensure(); setWhen(v) }} />
        <Pick label="Weather" value={sky} list={SKIES} onChange={(v) => { audio.ensure(); setSky(v) }} />
        <Slide label="Wind" max={2} step={0.1} value={s.wind} onChange={(wind) => options.set({ wind })} />
      </Card>
  )
  const walk = (
      <Card title="Walk to a room" also="go hall living kitchen bathroom garden">
        <div className="rooms">{HOUSE.map((id) => <button key={id} type="button" className="btn" aria-current={id === place ? 'location' : undefined} onClick={() => { onClose(); world?.visit(id) }}>{ROOMS[id].name.replace(/^The /, '').replace(/^./, (c) => c.toUpperCase())}</button>)}</div>
        {things.length > 0 && <details><summary>Something in this room</summary><div className="rooms">{things.map((t) => <button key={t.id} type="button" className="btn" onClick={async () => { onClose(); if (await world.approach(t)) onOpen(t) }}>{world.label(t)}</button>)}</div></details>}
        {line('Arrange the house', 'Move furniture, small things and pets from above, or buy more', () => onOpen({ id: 'doll', now: true }))}
        {line('Take a photo', null, () => onOpen({ id: 'photo' }))}
      </Card>
  )
  const theme = (
      <Card title="Theme colour" also={`color accent ${Object.values(THEMES).map(([n]) => n).join(' ')}`}>
        <p>The colour of the menus, the buttons and the name on the first screen.</p>
        <div className="picks" role="group" aria-label="Theme colour">{Object.entries(THEMES).map(([id, [n, c]]) => <button key={id} type="button" className="btn is-theme" aria-pressed={s.theme === id} onClick={() => options.set({ theme: id })}><i style={{ background: c }} />{n}</button>)}</div>
      </Card>
  )
  const house = (
      <Card title="The house">
        {line('Furnish', 'Colours, fabrics and furniture', onStyle)}
        {!ROOMS[place].out && line('Decorate', 'Move and hang things in this room', () => onOpen({ id: 'decorate' }))}
      </Card>
  )
  return <Settings title={APP_NAME} first={{ goals: 'goals', pets: 'pets' }[page]} onClose={onClose} walk={walk} leave={onLeave} more={[
    { id: 'goals', name: 'Goals', hint: 'What to do next', node: <Goals onWay={(g) => { onClose(); world?.guide(g.where, g.at) }} /> },
    { id: 'custom', name: 'Customize', hint: 'You, your clothes, pets, the house and the weather', kids: [
      { id: 'you', name: 'You', hint: 'Your hands, skin and cardigan', rows: true, node: <You /> },
      { id: 'clothes', name: 'Clothes', hint: 'What you have on, and what is clean', node: <Clothes done={onClose} /> },
      { id: 'pets', name: 'Pets', hint: 'Names, looks and who is home', node: <Pets cage={page === 'pets'} done={onClose} setWho={setWho} /> },
      { id: 'house', name: 'House', hint: 'Furniture, colours and decorations', rows: true, node: house },
      { id: 'theme', name: 'Theme colour', hint: 'The colour of menus and buttons', rows: true, node: theme },
      { id: 'weather', name: 'Time and weather', hint: 'Day or night, rain, snow and wind', rows: true, node: weather },
    ] },
  ]} />
}

export function Goals({ onWay }) {
  const s = useGoals(), { key } = useApp(), [form, setForm] = useState(null), coins = usePurse().n
  const all = goals.list(), day = all.filter((g) => !g.own), mine = all.filter((g) => g.own), rest = READY.filter((g) => !s.active.includes(g.id)), later = s.own.filter((o) => !mine.some((m) => m.id === o.id))
  const save = (e) => { e.preventDefault(); if (!form.text.trim()) return; goals.write(form); audio.play('paper'); setForm(null) }
  const box = (on) => (on ? <Tick size={16} strokeWidth={3} /> : null)
  const editor = form && (
    <form className="goalform" onSubmit={save}>
      <label><span>What</span><input value={form.text} maxLength={90} autoFocus autoComplete="off" placeholder="Read ten pages" onChange={(e) => setForm({ ...form, text: e.target.value })} /></label>
      <label><span>How often</span><select value={form.repeat} onChange={(e) => setForm({ ...form, repeat: e.target.value })}>{REPEATS.map(([id, n]) => <option key={id} value={id}>{n}</option>)}</select></label>
      <label><span>Reward in coins (1 coin shows as {money(1)})</span><input type="number" inputMode="numeric" min={1} max={100} value={form.pts ?? ''} placeholder={`Leave empty and the game decides: ${guess(form.text, form.repeat)}`} onChange={(e) => setForm({ ...form, pts: e.target.value === '' ? null : Number(e.target.value) })} /></label>
      <div className="row is-tight"><button type="submit" className="btn primary" disabled={!form.text.trim()}>{form.id ? 'Save' : 'Add it'}</button><button type="button" className="btn" onClick={() => setForm(null)}>Cancel</button>{form.id && <button type="button" className="btn" onClick={() => { goals.remove(form.id); setForm(null) }}>Delete</button>}</div>
    </form>
  )
  return (
    <>
      <Card title="Today">
        <p>Three new ones every morning. They tick themselves when you do them. You have {money(coins)}.</p>
        <ul className="goals">{day.map((g) => (
          <li key={g.id} className={g.done ? 'is-done' : ''}>
            <i className="tickbox is-auto" aria-hidden="true">{box(g.done)}</i>
            <span>{g.text}{g.done ? <span className="sr-only">, done</span> : null}</span>
            <em>{g.far && !g.done ? `${g.far[0]} of ${g.far[1]}, ` : ''}{money(g.pts)}</em>
            {onWay && !g.done && g.where && <button type="button" className="link" onClick={() => onWay(g)}>Show the way</button>}
            {!g.done && (g.daily ? <button type="button" className="icon" aria-label={`Another instead of ${g.text}`} title="Another one" onClick={() => { audio.play('paper'); goals.swap(g.id) }}><Shuffle size={18} strokeWidth={1.75} /></button> : <button type="button" className="icon" aria-label={`Remove ${g.text}`} onClick={() => goals.drop(g.id)}><X size={18} strokeWidth={1.75} /></button>)}
          </li>))}</ul>
      </Card>
      <Card title="Your own">
        {mine.length > 0 && <ul className="goals">{mine.map((g) => (
          <li key={g.id} className={g.done ? 'is-done' : ''}>
            <button type="button" className="tickbox" role="checkbox" aria-checked={Boolean(g.done)} aria-label={g.text} onClick={() => { audio.play('soft'); goals.tick(g.id) }}>{box(g.done)}</button>
            <span>{g.text}</span><em>{g.repeat && g.repeat !== 'once' ? `${REPEATS.find(([id]) => id === g.repeat)[1]}, ` : ''}{money(g.pts)}</em>
            <button type="button" className="icon" aria-label={`Change ${g.text}`} onClick={() => { const o = s.own.find((q) => q.id === g.id); setForm({ id: o.id, text: o.text, repeat: o.repeat ?? 'once', pts: o.pts ?? null }) }}><Pencil size={18} strokeWidth={1.75} /></button>
          </li>))}</ul>}
        {editor ?? <button type="button" className="btn" onClick={() => setForm({ text: '', repeat: 'once', pts: null })}><Plus size={18} strokeWidth={2} /> Add a goal</button>}
        {!key && <p className="note">They won’t be kept after you close this page.</p>}
      </Card>
      {[['More to try', rest.filter((g) => !g.long)], ['Takes a while', rest.filter((g) => g.long)]].map(([t, l]) => l.length > 0 && <details key={t} className="fold"><summary>{t}<em>{l.length}</em></summary><ul className="tries">{l.map((g) => <li key={g.id}><button type="button" onClick={() => {
        audio.play('paper')
        goals.choose(g.id)
      }}><Plus size={18} strokeWidth={2} />{g.text}<em>{money(worth(g))}</em></button></li>)}</ul></details>)}
      {later.length > 0 && <details className="fold"><summary>Finished, or for another day<em>{later.length}</em></summary><ul className="goals">{later.map((o) => <li key={o.id}><span>{o.text}</span><button type="button" className="icon" aria-label={`Delete ${o.text}`} onClick={() => goals.remove(o.id)}><X size={18} strokeWidth={1.75} /></button></li>)}</ul></details>}
      <Switch label="Show goals while I play" value={s.show} onChange={(v) => goals.show(v)} />
    </>
  )
}

const WHERE = { rail: ['On the rail', 'bath', 'wardrobe'], hook: ['On the towel rail', 'bath', 'dry'], basket: ['In the basket', 'bath'], drum: ['In the washing machine', 'garden'], line: ['On the line', 'garden'] }
/** What you have on, and where the rest of it is. */
function Clothes({ done }) {
  const { world } = useWorld(), l = world?.laundry
  if (!l) return null
  const on = l.worn, held = world.hands.held?.it, state = (i) => [l.wet[i] > 0.15 ? 'wet' : '', l.dirt[i] > 0.6 ? 'needs a wash' : ''].filter(Boolean).join(', ') || 'clean'
  const row = (i) => {
    const [n, c] = CLOTHES[i], p = l.at[i], mine = held?.list?.includes(i), it = p === 'loose' && [...world.hands.items.values()].find((q) => q.list?.includes(i)), [at, room, id] = mine ? ['In your hands'] : it ? [`Left in ${ROOMS[it.room]?.name.replace(/^The/, 'the') ?? 'the house'}`, it.room] : WHERE[p] ?? ['Put away']
    return (
      <li key={i}><i className="swatch" style={{ background: c }} aria-hidden="true" /><span>{n[0].toUpperCase() + n.slice(1)}<em>{i === on ? `You have it on, ${state(i)}` : `${at}, ${p === 'drum' && l.left > 0 ? 'being washed' : state(i)}`}</em></span>
        {i === on ? <button type="button" className="btn" disabled={Boolean(held) || l.bare} onClick={() => { done(); l.strip() }}>Take it off</button>
          : mine ? <button type="button" className="btn" disabled={l.wet[i] > 0.15 || held.list.length > 1 || (i === TOWEL && !l.bare)} onClick={() => { done(); l.wear() }}>Put it on</button>
            : <button type="button" className="btn" onClick={() => { done(); world.guide(room, id) }}>Show the way</button>}
      </li>)
  }
  return (
    <Card title="Clothes" also="wear jumper shirt laundry outfit">
      <ul className="clothes">{on !== null ? row(on) : <li><i className="swatch" style={{ background: '#b8af9f' }} aria-hidden="true" /><span>{l.bare ? 'Nothing yet' : 'A plain top'}<em>{l.bare ? 'The towel is on the rail in the bathroom' : 'You have it on'}</em></span></li>}</ul>
      <ul className="clothes">{CLOTHES.map((_, i) => i).filter((i) => i !== on).map(row)}</ul>
      <p className="note">Open the wardrobe in the bathroom to take something out. With it in your hands, press the second key, or the second button on a phone, to put it on.</p>
    </Card>
  )
}
const PET = { kitten: 'Kitten', rabbit: 'Rabbit', puppy: 'Puppy', green: 'Budgie', blue: 'Second budgie', parrot: 'Parrot' }, DOES = { preen: 'Tidying its feathers', talk: 'Chattering', sleep: 'Asleep', nap: 'Asleep', eat: 'Eating', munch: 'Eating', groom: 'Washing', bat: 'Playing', walk: 'Walking about' }
/** Who lives here: their names, where they are, and whether they are in the house at all. */
function Pets({ cage, done, setWho }) {
  const { world } = useWorld(), s = useOptions(), [, again] = useState(0), P = world?.pets, B = world?.birds
  if (!P) return null
  const change = (fn) => { fn(); world.keep(); world.wake(); again((n) => n + 1) }
  // K: whose it is, the pets or the birds. They answer to the same things
  const row = (K, kind, p) => { const n = PET[kind], out = K.out[kind], where = p && (K === B && p.in ? 'in the cage' : `in the ${ROOMS[p.room].name.replace(/^The /, '').toLowerCase()}`); return (
    <li key={kind}><i className="swatch" style={{ background: K.looks[kind].coat }} aria-hidden="true" />
      <label className="petname"><em>{out ? `${n}, not here` : `${n}. ${p.fly ? 'Flying' : DOES[p.state] ?? 'Sitting'} ${where}`}</em><input type="text" maxLength={20} autoComplete="off" spellCheck="false" placeholder="Name" aria-label={`Name of the ${n.toLowerCase()}`} value={K.names[kind] ?? ''} onChange={(e) => change(() => { K.names[kind] = e.target.value; world.emit() })} /></label>
      {!out && <button type="button" className="btn" onClick={() => setWho(kind)}>Dress up</button>}
      {!out && <button type="button" className="btn" onClick={() => { done(); K.call(p) }}>Call</button>}
      {!out && <button type="button" className="btn" aria-pressed={Boolean(K.with[kind])} onClick={() => change(() => K.lead(p))}>{K.with[kind] ? 'Following you' : 'Follow me'}</button>}
      <button type="button" className="btn" onClick={() => change(() => K.bring(kind, out))}>{out ? 'Bring in' : 'Send out'}</button>
    </li>) }
  const birds = s.pets && <Card title="Birds" also="budgie parrot cage choose name dress up">
      <ul className="clothes">{['green', 'blue', 'parrot'].map((k) => row(B, k, B.all.find((b) => b.kind === k)))}</ul>
      <p className="note">{B.all.length ? 'They live in the cage by the garden wall. Open it and they fly out; hold out your hand and one comes to you. A bird that follows you comes indoors too, as long as the doors on the way are open.' : 'The cage by the garden wall is empty. Bring in as many as you like, and dress them up.'}</p>
    </Card>
  // asked at the cage, the birds come first
  return (<>
    {cage && birds}
    <Card title="Pets" also="cat kitten dog puppy rabbit name dress up">
      <Switch label="Pets" value={s.pets} onChange={(pets) => options.set({ pets })} />
      {s.pets && <Switch label="More than one in the house" value={P.many} onChange={(v) => change(() => { P.many = v; P.one() })} />}
      {s.pets && !P.out.rabbit && <Switch label="The rabbit lives in the garden" value={P.yard} onChange={(v) => change(() => P.live(v))} />}
      {s.pets && <ul className="clothes">{P.all.map((p) => row(P, p.kind, p))}</ul>}
      <p className="note">They look after themselves. Stroke them, fill the bowl on the kitchen floor, or throw something small and soft for the puppy to fetch. The rabbit likes carrots and lettuce from the garden.</p>
    </Card>
    {!cage && birds}
  </>)
}
