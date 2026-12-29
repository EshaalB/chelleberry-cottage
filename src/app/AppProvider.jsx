import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { cryptoAvailable, newKey, openVault, WrongPinError } from '../services/crypto'
import { flushSaves, getVaultMeta, kvGet, kvSet, settings } from '../services/storage'
import { db, requestPersistence, StorageFullError } from '../services/db'
import { goals } from '../services/goals'
import { audio } from '../services/audio'
import { lightAt } from '../content/weather'
import { clock } from '../services/clock'

const AppContext = createContext(null)
export const useApp = () => useContext(AppContext)

const DEVICE = 'device-key', MAX_TRIES = 5, COOLDOWN_MS = 30 * 1000
const freshKey = async () => { const k = await newKey(); await kvSet(DEVICE, k); return k }

export function AppProvider({ children }) {
  const [status, setStatus] = useState('loading') // loading | ready
  // open: diaries can be read and written. old: they were made when there was a PIN, which is needed once more. none: this browser can't keep them.
  const [vault, setVault] = useState({ state: 'none', key: null })
  const [when, setWhenState] = useState(() => settings.get('time', 'now')), [sky, setSkyState] = useState(() => settings.get('sky', 'clear')), [hour, setHour] = useState(() => lightAt())
  useEffect(() => { const look = () => setHour(lightAt()), t = setInterval(look, 30000), off = clock.subscribe(look); return () => { clearInterval(t); off() } }, []) // it gets dark while you play
  const time = when === 'now' ? hour : when
  const [calm, setCalmState] = useState(() => settings.get('calm', false))
  const [toasts, setToasts] = useState([])

  /* ---------- boot: nothing to type. The key to the diaries was made by this browser and never leaves it ---------- */
  useEffect(() => {
    let alive = true
    ;(async () => {
      let v = { state: 'none', key: null }
      try {
        if (cryptoAvailable()) {
          const key = await kvGet(DEVICE)
          v = key ? { state: 'open', key } : (await getVaultMeta()) ? { state: 'old', key: null } : { state: 'open', key: await freshKey() }
          requestPersistence()
        }
      } catch (err) { console.error(err) }
      if (alive) { setVault(v); setStatus('ready') }
    })()
    return () => { alive = false }
  }, [])
  const key = vault.key
  useEffect(() => { if (status === 'ready') goals.load(key) }, [status, key])

  /* ---------- toasts ---------- */
  const toast = useCallback((message, tone = 'info') => {
    const id = Math.random().toString(36).slice(2)
    setToasts((t) => [...t.slice(-2), { id, message, tone }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), tone === 'error' ? 6500 : 3800)
  }, [])
  const reportError = useCallback((err, fallback = 'Something went wrong. Nothing was lost.') => {
    console.error(err)
    if (err instanceof StorageFullError) toast('This device is out of space. Save a backup or remove a few photos to make room.', 'error')
    else toast(fallback, 'error')
  }, [toast])

  /* ---------- diaries from before, when there was a PIN ---------- */
  const openOld = useCallback(async (pin) => {
    const a = settings.get('attempts', { n: 0, until: 0 }), wait = a.until - Date.now()
    if (wait > 0) return { ok: false, wait }
    try {
      const k = await openVault(pin, await getVaultMeta())
      await kvSet(DEVICE, k); await db.delete('kv', 'vault'); settings.remove('attempts') // from now on nobody is asked
      setVault({ state: 'open', key: k })
      return { ok: true }
    } catch (err) {
      if (!(err instanceof WrongPinError)) throw err
      const n = a.n + 1, until = n >= MAX_TRIES ? Date.now() + COOLDOWN_MS : 0
      settings.set('attempts', { n: until ? 0 : n, until })
      return { ok: false, wait: until ? COOLDOWN_MS : 0 }
    }
  }, [])
  /** The PIN is forgotten: what it kept can't be read by anyone, so it goes, and the house stays as it is. */
  const forgetOld = useCallback(async () => {
    for (const s of ['diaries', 'entries', 'images']) await db.clear(s)
    for (const r of await db.getAll('kv')) if (r.enc || r.key === 'vault') await db.delete('kv', r.key)
    settings.remove('seeded'); settings.remove('attempts')
    setVault({ state: 'open', key: await freshKey() })
  }, [])

  const eraseEverything = useCallback(async () => {
    audio.stopAllAmbient()
    await db.clearAll()
    settings.clearAll()
  }, [])

  /* ---------- preferences ---------- */
  const setWhen = useCallback((v) => { setWhenState(v); settings.set('time', v); clock.reset() }, []), sleepTo = useCallback((d) => { setWhenState('now'); clock.to(d) }, []), setSky = useCallback((v) => { setSkyState(v); settings.set('sky', v) }, [])
  const setCalm = useCallback((v) => { setCalmState(v); settings.set('calm', v) }, [])
  useEffect(() => { document.documentElement.classList.toggle('calm-motion', calm) }, [calm])
  useEffect(() => {
    const onVis = () => { document.documentElement.classList.toggle('page-hidden', document.hidden); if (document.hidden) flushSaves().catch(reportError) } // a phone may never come back to it
    document.addEventListener('visibilitychange', onVis)
    return () => document.removeEventListener('visibilitychange', onVis)
  }, [reportError])

  const value = useMemo(
    () => ({ status, vault: vault.state, key, openOld, forgetOld, eraseEverything, when, setWhen, sleepTo, time, sky, setSky, calm, setCalm, toast, reportError, toasts }),
    [status, vault, key, openOld, forgetOld, eraseEverything, when, setWhen, sleepTo, time, sky, setSky, calm, setCalm, toast, reportError, toasts],
  )
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}
