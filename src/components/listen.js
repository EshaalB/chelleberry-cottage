/** listen([target, { event: fn }, capture?], …) adds them all and returns the one call that takes them away again. */
export function listen(...sets) {
  const stop = new AbortController()
  for (const [target, events, capture = false] of sets) for (const [name, fn] of Object.entries(events)) target.addEventListener(name, fn, { capture, signal: stop.signal })
  return () => stop.abort()
}
