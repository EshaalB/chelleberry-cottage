import { useCallback, useEffect, useRef, useState } from 'react'
import { settings, kvGet, kvSet, flushers } from '../services/storage'

/** Small values in localStorage. */
export function useLocalState(name, initial) {
  const [value, setValue] = useState(() => settings.get(name, initial))
  const set = useCallback(
    (next) =>
      setValue((prev) => {
        const v = typeof next === 'function' ? next(prev) : next
        settings.set(name, v)
        return v
      }),
    [name],
  )
  return [value, set]
}

/**
 * Larger, non-sensitive structured values in IndexedDB (room layout, desk layout).
 * Writes are debounced so dragging doesn't hammer the database.
 */
export function useStoredState(key, initial, { onError, delay = 300 } = {}) {
  const [value, setValue] = useState(initial)
  const [ready, setReady] = useState(false)
  const timer = useRef(0)
  const latest = useRef(initial)
  const unread = useRef(false) // it is there but couldn't be read this time: nothing may be written over it
  const flush = useCallback(async () => {
    if (!timer.current) return
    clearTimeout(timer.current)
    timer.current = 0
    if (unread.current) return
    await kvSet(key, latest.current)
  }, [key])

  useEffect(() => {
    let alive = true
    kvGet(key, null)
      .then((v) => {
        if (!alive) return
        if (v != null) {
          latest.current = v
          setValue(v)
        }
        setReady(true)
      })
      .catch((err) => {
        unread.current = true
        onError?.(err)
        setReady(true)
      })
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  const set = useCallback(
    (next) => {
      setValue((prev) => {
        const v = typeof next === 'function' ? next(prev) : next
        latest.current = v
        clearTimeout(timer.current)
        timer.current = setTimeout(() => flush().catch((err) => onError?.(err)), delay)
        return v
      })
    },
    [flush, delay, onError],
  )

  useEffect(() => {
    flushers.add(flush)
    return () => { flushers.delete(flush); flush().catch(err => onError?.(err)) }
  }, [flush, onError])

  return [value, set, ready]
}
