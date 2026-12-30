import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { DishArt } from './dishArt'
import { coinsFor, money, usePurse } from '../services/purse'
import { Closeup } from './Shell'
import { useWorld, Spot } from '../app/WorldProvider'
import { audio } from '../services/audio'
import { goals } from '../services/goals'
import { RECIPES } from '../three/recipe'
import { BLENDS } from '../three/blender'

// `is` for one thing, `are` where the name is plural; `with` says exactly what is in it
export const DRINK = {
  tea: { name: 'Chamomile tea', with: 'Chamomile flowers, water, honey', steps: ['Add the tea bag', 'Boil and pour the water', 'Stir in honey'], verb: 'Sip the tea' },
  matcha: { name: 'Matcha', with: 'Green tea powder, water', steps: ['Sift the powder', 'Boil and pour the water', 'Whisk it'], verb: 'Sip the matcha' },
  lemon: { name: 'Lemon and mint water', with: 'Lemon, mint, water', steps: ['Add the lemon', 'Pour the water', 'Add mint'], verb: 'Drink some water' },
  cocoa: { name: 'Hot chocolate', with: 'Cocoa, sugar, water, cinnamon', steps: ['Add the cocoa', 'Boil and pour the water', 'Add cinnamon'], verb: 'Sip the hot chocolate' },
  milk: { name: 'Warm milk', verb: 'Sip the milk' },
  yogurt: { name: 'Yogurt and berries', with: 'Plain yogurt, blueberries, raspberries, oats', steps: ['Spoon in the yogurt', 'Add the berries', 'Add the oats'], verb: 'Eat some yogurt' },
  salad: { name: 'Garden salad', with: 'Lettuce, tomato, cucumber, pumpkin seeds', steps: ['Tear the leaves', 'Add tomatoes and cucumber', 'Scatter the seeds'], verb: 'Eat some salad' },
  soup: { name: 'Vegetable soup', with: 'Carrot, potato, celery, vegetable stock, parsley', steps: ['Add the vegetables and stock', 'Boil and pour the water', 'Add parsley'], verb: 'Eat some soup' },
  ramen: { name: 'Vegetable ramen', with: 'Wheat noodles, vegetable broth, egg, spring onion', steps: ['Add the noodles and broth', 'Boil and pour the water', 'Add egg and spring onion'], verb: 'Eat some ramen' },
  toast: { name: 'Toast and butter', verb: 'Eat some toast' },
}
export const FOOD = ['yogurt', 'salad', 'soup', 'ramen', 'toast']
const DRY = ['yogurt', 'salad']

// The book's four tabs. 'q:' is made here at the counter in three steps, 'h:' on the hob, 'b:' in the blender.
const TABS = [['Drinks', ['q:tea', 'q:matcha', 'q:lemon', 'q:cocoa', 'h:chai', 'b:lassi', 'b:dateshake', 'b:berryshake']], ['Soups', ['q:soup', 'q:ramen', 'h:tomato', 'h:corn', 'h:soup']], ['Meals', ['h:qeema', 'h:karahi', 'h:daal', 'h:biryani', 'h:rice', 'h:fry']], ['Light bites', ['q:salad', 'q:yogurt', 'h:eggs']]]
const WORD = { tea: 'tea leaves', mince: 'minced beef', spice: 'spices', corn: 'sweetcorn', mangoes: 'mango', carrots: 'carrot', peppers: 'pepper', tomatoes: 'tomato', egg: 'egg' }
const MANY = { tomatoes: 'tomatoes', egg: 'eggs' }
const listed = (need) => need.map(([k, n]) => (n > 1 ? `${n} ${MANY[k] ?? k}` : WORD[k] ?? k)).join(', ')
// three words for each dish. 'q:soup' is the vegetable soup made at the counter, 'h:soup' the carrot and lentil one
const TRAITS = { 'q:tea': ['Warm', 'Floral', 'Calming'], 'q:matcha': ['Warm', 'Earthy', 'Fresh'], 'q:lemon': ['Cool', 'Zesty', 'Light'], 'q:cocoa': ['Warm', 'Sweet', 'Cosy'], 'h:chai': ['Warm', 'Spiced', 'Desi'], 'b:lassi': ['Cold', 'Creamy', 'Desi'], 'b:dateshake': ['Cold', 'Sweet', 'Filling'], 'b:berryshake': ['Cold', 'Fruity', 'Fresh'], 'q:soup': ['Warm', 'Veggie', 'Light'], 'q:ramen': ['Warm', 'Savoury', 'Filling'], 'h:tomato': ['Warm', 'Tangy', 'Light'], 'h:corn': ['Warm', 'Hearty', 'Mild'], 'h:soup': ['Warm', 'Veggie', 'Hearty'], 'h:qeema': ['Savoury', 'Spiced', 'Desi'], 'h:karahi': ['Spicy', 'Hearty', 'Desi'], 'h:daal': ['Comfort', 'Veggie', 'Desi'], 'h:biryani': ['Spiced', 'Filling', 'Desi'], 'h:rice': ['Veggie', 'Mild', 'Filling'], 'h:fry': ['Veggie', 'Quick', 'Light'], 'q:salad': ['Fresh', 'Crunchy', 'Light'], 'q:yogurt': ['Cool', 'Fruity', 'Quick'], 'h:eggs': ['Quick', 'Simple', 'Filling'] }

/** A row of cards that slides sideways: by its arrows, a swipe, the wheel or Tab. */
function Cards({ cards }) {
  const row = useRef(null)
  const [end, setEnd] = useState([true, true])
  const look = () => { const r = row.current; if (r) setEnd([r.scrollLeft < 4, r.scrollLeft > r.scrollWidth - r.clientWidth - 4]) }
  useEffect(() => { const r = row.current; r.scrollLeft = 0; look(); const o = new ResizeObserver(look); o.observe(r); return () => o.disconnect() }, [cards[0]?.key])
  const slide = (way) => { audio.play('paper'); row.current.scrollBy({ left: way * (row.current.clientWidth + parseFloat(getComputedStyle(row.current).columnGap)), behavior: 'smooth' }) }
  return (
    <div className="carousel">
      <div className="dishes" ref={row} onScroll={look}>
        {cards.map((c) => (
          <article key={c.key} className="dish">
            <DishArt id={c.art} />
            <h3>{c.name}</h3>
            <ul>{TRAITS[c.key].map((t) => <li key={t}>{t}</li>)}</ul>
            <p>Made with {c.with}.</p>
            <footer><span><small>Earn</small>{money(c.coins)}</span><button type="button" className="btn primary" aria-label={`Make ${c.name}`} onClick={c.pick}>Make this</button></footer>
          </article>
        ))}
      </div>
      {!(end[0] && end[1]) && <div className="more">
        <button type="button" className="btn" disabled={end[0]} onClick={() => slide(-1)}><ChevronLeft size={20} /> Previous</button>
        <button type="button" className="btn" disabled={end[1]} onClick={() => slide(1)}>View more <ChevronRight size={20} /></button>
      </div>}
    </div>
  )
}
export default function Kitchen({ onClose, setServed, onSit }) {
  const { world } = useWorld()
  const [kind, setKind] = useState(null)
  const [step, setStep] = useState(0)
  const [busy, setBusy] = useState(false)
  const [tab, setTab] = useState(0)
  const purse = usePurse()
  const paid = purse.day === new Date().toLocaleDateString('en-CA') && purse.got.includes('dish')
  useEffect(() => { if (world && !world.on_['at:book']) { world.on_['at:book'] = 1; world.keep() } return () => world?.scrap() }, [world])
  const choose = (k) => { audio.ensure(); audio.play('set-down'); setKind(k); setStep(0); world?.cook(k) }
  const go = async () => {
    if (busy) return
    setBusy(true)
    if (step === 0 || DRY.includes(kind)) audio.play(kind === 'matcha' ? 'paper' : 'pick')
    if (step === 2 && !DRY.includes(kind)) setTimeout(() => audio.play(kind === 'matcha' || kind === 'tea' ? 'stir' : 'pick'), 500)
    await world?.cookStep(step, () => audio.play('pour', { dur: 1.9 }))
    if (step === 2) goals.did('made', kind)
    setStep(step + 1); setBusy(false)
  }
  const again = () => { setKind(null); setStep(0); world?.scrap() }
  const take = (at) => {
    audio.play('pick')
    if (world) { world.hands.drop(); if (at === 'hand') world.hands.next = kind }
    setServed({ kind, left: 1, at, made: Date.now() })
    at === 'table' ? onSit() : onClose()
  }
  const d = DRINK[kind]
  const follow = (id) => { audio.ensure(); audio.play('paper'); world.recipe.start(id); onClose() }
  const card = (ref) => {
    const [how, id] = ref.split(':'), r = how === 'q' ? DRINK[id] : how === 'h' ? RECIPES[id] : BLENDS[id]
    if (how !== 'q' && !world) return null // without the 3D house there is no hob or blender
    return { key: ref, art: ref === 'q:soup' ? 'soup:close' : id, name: r.name, coins: coinsFor(id), with: how === 'q' ? r.with.toLowerCase() : listed(r.need), pick: how === 'q' ? () => choose(id) : () => follow(id) }
  }
  const cards = TABS[tab][1].map(card).filter(Boolean)
  const target = step === 1 && !DRY.includes(kind) ? world?.kettle : world?.extra
  return (
    <Closeup shot="kitchen" dim={0.6} label="Recipes" onClose={onClose} strip={
      !d ? <div className="recipes">
        <div className="row">{TABS.map(([t], i) => <button key={t} type="button" className="btn" aria-pressed={tab === i} onClick={() => { audio.play('paper'); setTab(i) }}>{t}</button>)}{world?.recipe.now && <button type="button" className="btn" onClick={() => { world.recipe.stop(); onClose() }}>Put the recipe away</button>}</div>
        <Cards cards={cards} />
        <p className="note">{paid ? 'Today’s dish money is already in your purse.' : 'The first dish you make today earns its money. It is play money for the furniture shop.'}</p>
      </div>
        : step < 3 ? <><p role="status">{d.name}, step {step + 1} of 3 <span className="note">{d.with}</span></p><div className="row"><button type="button" className="btn primary" disabled={busy} onClick={go}>{d.steps[step]}</button><button type="button" className="btn" disabled={busy} onClick={again}>Make something else</button></div></>
          : <><p role="status">{d.name}, ready</p><div className="row"><button type="button" className="btn primary" onClick={() => take(world ? 'hand' : 'desk')}>Take it with you</button><button type="button" className="btn" onClick={() => take('table')}>Sit at the table with it</button><button type="button" className="btn" onClick={again}>Make something else</button></div></>
    }>
      <div className="spots">{world && d && step < 3 && !busy && target && <Spot key={`${kind}-${step}`} id="cook" target={target} label={d.steps[step]} onClick={go} tabIndex={-1} />}</div>
    </Closeup>
  )
}
