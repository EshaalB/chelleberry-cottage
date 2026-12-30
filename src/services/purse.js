// Coins for the furniture shop. They come from living in the house and are only good inside it: nothing here is ever sold for money.
// Each kind of thing pays once a day, so there is nothing to gain by doing one of them over and over, and nothing runs out.
import { useSyncExternalStore } from 'react'
import { settings } from './storage'

const START = { n: 150, day: '', got: [] }, today = () => new Date().toLocaleDateString('en-CA'), heard = new Set()
const PAY = 10
// What a dish from the recipe book is worth: drinks and light bites 5, soups 10, meals 15. Only the first dish of a day pays.
const DISH = { tea: 5, matcha: 5, lemon: 5, cocoa: 5, chai: 5, lassi: 5, dateshake: 5, berryshake: 5, salad: 5, yogurt: 5, eggs: 5, soup: 10, ramen: 10, tomato: 10, corn: 10, qeema: 15, karahi: 15, daal: 15, biryani: 15, rice: 15, fry: 15 }
export const coinsFor = (id) => DISH[id] ?? PAY
const COOKING = ['made', 'cooked', 'blended']
// What the coins are called where you live. Play money at fixed rates, only for showing: what is saved stays in coins. Nothing is looked up.
export const CURRENCIES = [['auto', 'Automatic'], ['PKR', 'Rs'], ['USD', '$'], ['GBP', '£'], ['EUR', '€'], ['coins', 'Coins']]
const MONEY = { PKR: ['Rs ', 100], USD: ['$', 1], GBP: ['£', 1], EUR: ['€', 1] }
const EURO = ['AT', 'BE', 'CY', 'DE', 'EE', 'ES', 'FI', 'FR', 'GR', 'HR', 'IE', 'IT', 'LT', 'LU', 'LV', 'MT', 'NL', 'PT', 'SI', 'SK']
/** The time zone says where you are better than the language: many phones outside America are set to American English. */
export function local(zone = Intl.DateTimeFormat().resolvedOptions().timeZone ?? '', language = globalThis.navigator?.language ?? '') {
  if (zone === 'Asia/Karachi') return 'PKR'
  if (zone === 'Europe/London') return 'GBP'
  const land = language.split('-').find((q, i) => i && q.length === 2)?.toUpperCase()
  if (EURO.includes(land) && zone.startsWith('Europe/')) return 'EUR'
  return land === 'US' && zone.startsWith('America/') ? 'USD' : land === 'PK' ? 'PKR' : land === 'GB' ? 'GBP' : EURO.includes(land) ? 'EUR' : land === 'US' && !zone.startsWith('Asia/') ? 'USD' : 'coins'
}
export const currency = () => { const c = settings.get('currency', 'auto'); return c === 'coins' || Object.hasOwn(MONEY, c) ? c : local() }
export function money(n) { const m = MONEY[currency()]; return m ? `${m[0]}${(n * m[1]).toLocaleString('en-US')}` : `${n} coins` }
const whole = (p) => ({ n: Number.isFinite(p?.n) && p.n >= 0 ? Math.floor(p.n) : START.n, day: typeof p?.day === 'string' ? p.day : '', got: Array.isArray(p?.got) ? p.got : [] })
let now = null
const get = () => (now ??= whole(settings.get('purse', START))), set = (p) => { now = p; settings.set('purse', p); heard.forEach((f) => f()) }
export const purse = {
  get, earn(kind, what) { const p = get(), d = today(), got = p.day === d ? p.got : [], dish = COOKING.includes(kind), key = dish ? 'dish' : kind; if (!got.includes(key)) set({ n: p.n + (dish ? coinsFor(what) : PAY), day: d, got: [...got, key] }) },
  add(n) { const p = get(); set({ ...p, n: Math.max(0, p.n + n) }) },
  /** Takes the price, or answers false and takes nothing. */
  pay(n) { const p = get(); if (p.n < n) return false; set({ ...p, n: p.n - n }); return true },
}
export const usePurse = () => useSyncExternalStore((f) => { heard.add(f); return () => heard.delete(f) }, get)
