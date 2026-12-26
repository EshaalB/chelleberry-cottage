import { useSyncExternalStore } from 'react'
import { options } from '../services/options'

/** The game's options, live. */
export const useOptions = () => useSyncExternalStore((f) => options.on(f), () => options.s)
