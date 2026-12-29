// Coins for the furniture shop. They come from living in the house and are only good inside it: nothing here is ever sold for money.
// Each kind of thing pays once a day, so there is nothing to gain by doing one of them over and over, and nothing runs out.
import { useSyncExternalStore } from 'react'
import { settings } from './storage'

const START = { n: 150, day: '', got: [] }, today = () => new Date().toLocaleDateString('en-CA'), heard = new Set()
export const PAY = 10, GOAL = 30
const whole = (p) => ({ n: Number.isFinite(p?.n) && p.n >= 0 ? Math.floor(p.n) : START.n, day: typeof p?.day === 'string' ? p.day : '', got: Array.isArray(p?.got) ? p.got : [] })
let now = null
const get = () => (now ??= whole(settings.get('purse', START))), set = (p) => { now = p; settings.set('purse', p); heard.forEach((f) => f()) }
export const purse = {
  get, earn(kind) { const p = get(), d = today(), got = p.day === d ? p.got : []; if (!got.includes(kind)) set({ n: p.n + PAY, day: d, got: [...got, kind] }) },
  add(n) { const p = get(); set({ ...p, n: Math.max(0, p.n + n) }) },
  /** Takes the price, or answers false and takes nothing. */
  pay(n) { const p = get(); if (p.n < n) return false; set({ ...p, n: p.n - n }); return true },
}
export const usePurse = () => useSyncExternalStore((f) => { heard.add(f); return () => heard.delete(f) }, get)
