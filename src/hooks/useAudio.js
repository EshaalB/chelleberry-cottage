import { useEffect, useState } from 'react'
import { audio } from '../services/audio'

/** Live snapshot of audio levels and which ambient loops are playing. */
export function useAudio() {
  const [snap, setSnap] = useState(() => audio.snapshot())
  useEffect(() => audio.subscribe(setSnap), [])
  return snap
}

export const sfx = (name, opts) => audio.play(name, opts)
