import { APP_NAME } from '../content/personal'

const TILT = [-5, 3, -2, 4, -3, 2, -4, 3, -2, 4, -3]
/** One copy of the letters. Two lie on top of each other: a fat berry-coloured one, and the cream one, so no outline ever covers the letter beside it. */
const Letters = ({ back }) => (
  <span className={`logo-row ${back ? 'is-back' : ''}`} aria-hidden="true">{APP_NAME.split(' ').map((word, w) => (
    <span key={w} className="logo-word">{[...word].map((c, i) => (
      <span key={i} className="logo-letter" style={{ '--tilt': `${TILT[i % TILT.length]}deg`, '--up': `${i % 2 ? -0.03 : 0.03}em` }}>{c}
        {w === 1 && i === 1 && <svg className="logo-roof" viewBox="0 0 60 36"><path d="M42 6v12M8 29 30 9l22 20" /></svg>}
      </span>))}
      {w === 0 && <svg className="logo-berry" viewBox="0 0 60 70"><path className="stem" d="M20 46C22 30 30 18 40 10M43 50C44 34 42 20 40 10" /><path className="leaf" d="M40 10C24 2 12 6 8 16c12 6 24 4 32-6Z" /><circle cx="19" cy="52" r="12" /><circle cx="43" cy="56" r="11" /></svg>}
    </span>))}</span>)

/** The game's name, cut out like a sticker. */
export default function Logo() { return <h1 className="logo" aria-label={APP_NAME}><Letters back /><Letters /></h1> }
