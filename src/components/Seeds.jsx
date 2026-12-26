import { useEffect } from 'react'
import { HOURS } from '../services/growth'

const SEEDS = [['strawberries', 'Strawberries', '#d3182a'], ['tomatoes', 'Tomatoes', '#c22a14'], ['peppers', 'Peppers', '#e0a012'], ['carrots', 'Carrots', '#dd6a16'], ['lettuce', 'Lettuce', '#5d8a30'], ['marigolds', 'Marigolds', '#f08a12']] // the colours are PACKET in plants.js; not brought in, so this card needs no 3D code
const long = (h) => (h < 0.04 ? 'any moment now' : h < 1 ? `in about ${Math.max(5, Math.round((h * 60) / 5) * 5)} minutes` : `in about ${Math.round(h)} ${Math.round(h) === 1 ? 'hour' : 'hours'}`)
/** An empty patch of soil: what shall go in it? Or one with something in: how is it doing? */
export default function Seeds({ plant, hours, grown, onSow, onClear, onClose }) {
  useEffect(() => {
    const key = (e) => {
      const k = e.key.toLowerCase(), s = !plant && SEEDS[Number(k) - 1]
      if (s) { e.preventDefault(); onSow(s[0]) } else if (['escape', 'e', 'w', 'a', 's', 'd'].includes(k)) { e.preventDefault(); onClose() }
    }
    window.addEventListener('keydown', key); return () => window.removeEventListener('keydown', key)
  }, [plant, onSow, onClose])
  return (
    <section className="seeds" role="dialog" aria-label={plant ? 'How it’s doing' : 'What to plant'}>
      {plant ? (
        <>
          <h2>{SEEDS.find(([c]) => c === plant.c)[1]}</h2>
          <p>{grown < 0.1 ? 'Nothing above the soil yet. ' : ''}Ready to pick {long(hours)}. Water it when the soil is dry and it’ll be sooner.</p>
          <div className="row"><button type="button" className="btn primary" autoFocus onClick={onClose}>Leave it to grow</button><button type="button" className="btn" onClick={onClear}>Dig it up</button></div>
        </>
      ) : (
        <>
          <h2>What shall go in here?</h2>
          <p>Pick one to put in the soil. The time is how long it takes to grow.</p>
          <ul>{SEEDS.map(([c, name, col], i) => <li key={c}><button type="button" autoFocus={!i} onClick={() => onSow(c)} style={{ '--seed': col }}><kbd>{i + 1}</kbd><b>{name}</b><small>{long(HOURS[c]).replace('in about ', '')}</small></button></li>)}</ul>
          <button type="button" className="btn" onClick={onClose}>Not now</button>
        </>
      )}
    </section>
  )
}
