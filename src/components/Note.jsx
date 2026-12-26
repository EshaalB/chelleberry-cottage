import { useEffect } from 'react'
import { Closeup } from './Shell'
import { DRAWER_NOTE } from '../content/personal'
import { audio } from '../services/audio'

export default function Note({ onClose }) {
  useEffect(() => audio.play('paper'), [])
  return <Closeup shot="note" dim={0.6} light label="A note from the drawer" onClose={onClose} back="Put it back" side={<article className="letter">{DRAWER_NOTE.map((p) => <p key={p}>{p}</p>)}</article>} />
}
