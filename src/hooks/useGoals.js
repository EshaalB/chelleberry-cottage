import { useEffect, useState } from 'react'
import { goals } from '../services/goals'
/** The goals as they stand. `onDone` hears the words of each one as it is finished. */
export function useGoals(onDone) {
  const [s, set] = useState(goals.s)
  useEffect(() => goals.subscribe((n, text, pts) => { set(n); if (text) onDone?.(text, pts) }), [onDone])
  return s
}
