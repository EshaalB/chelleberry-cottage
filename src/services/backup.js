// JSON backups. Exports are decrypted on purpose so they can be restored on a new
// device with a different device key — the UI warns that the file is readable.

import { db, transaction } from './db'
import { fromB64, toB64, encryptBytes, encryptJSON } from './crypto'
import { listDiaries, listEntries, kvGet, secureGet, loadImage, settings, flushSaves } from './storage'

import { upgradeDecor } from '../three/layout'

const FORMAT = 'm-hut-backup' // the first name of the game; it stays, or older backups could not be opened
const VERSION = 2
const preferences = [
  'garden', 'served', 'care', 'options', 'keys', 'audio', 'calm', 'time', 'sky',
  'mouse-look', 'look-speed', 'look-invert', 'start-at', 'walked', 'purse', 'alarm', 'last-game', 'currency',
  ...['jar', 'cairn', 'ice', 'lamps', 'rings', 'shelf', 'skip'].map(id => 'best-' + id),
]
const personal = ['goals', 'focus-tasks']

function download(name, obj) {
  const blob = new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}

const stamp = () => new Date().toLocaleDateString('en-CA')
const slug = (s) => (s || 'diary').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'diary'

async function diaryWithEntries(key, diary) {
  const entries = await listEntries(key, diary.id)
  return { ...diary, entries }
}

export async function exportDiary(key, diary) {
  const data = { format: FORMAT, version: VERSION, kind: 'diary', exportedAt: new Date().toISOString(), diaries: [await diaryWithEntries(key, diary)] }
  download(`chelleberry-cottage-${slug(diary.title)}-${stamp()}.json`, data)
}

export async function collectBackup(key) {
  await flushSaves()
  const diaries = await listDiaries(key)
  const full = await Promise.all(diaries.map((d) => diaryWithEntries(key, d)))
  const decor = (await kvGet('decor-3d', null)) ?? (await kvGet('decor', null))
  const desk = await kvGet('desk-3d', null)
  const imageIds = (await db.getAll('images')).map((r) => r.id)
  const images = []
  for (const id of imageIds) {
    const img = await loadImage(key, id)
    if (img) images.push({ id, type: img.blob.type, w: img.w, h: img.h, data: toB64(new Uint8Array(await img.blob.arrayBuffer())) })
  }
  const data = {
    format: FORMAT,
    version: VERSION,
    kind: 'full',
    exportedAt: new Date().toISOString(),
    diaries: full,
    preferences: Object.fromEntries(preferences.map(k => [k, settings.get(k, undefined)]).filter(([, v]) => v !== undefined)),
    personal: Object.fromEntries(await Promise.all(personal.map(async k => [k, await secureGet(key, k)]))),
    room: { decor, desk, style: await kvGet('style', null), house: await kvGet('house', null) },
    images,
  }
  validate(data)
  return data
}

export async function exportEverything(key) {
  const data = await collectBackup(key)
  const { diaries: full, images } = data
  download(`chelleberry-cottage-backup-${stamp()}.json`, data)
  return { diaries: full.length, entries: full.reduce((n, d) => n + d.entries.length, 0), images: images.length }
}

export class BackupError extends Error {}

export async function readBackupFile(file) {
  if (file.size > 300 * 1024 * 1024) throw new BackupError('That file is too large to be a Chelleberry Cottage backup.')
  let data
  try {
    data = JSON.parse(await file.text())
  } catch {
    throw new BackupError('That file isn’t valid JSON.')
  }
  validate(data)
  return data
}

const record = v => v !== null && typeof v === 'object' && !Array.isArray(v)
const string = v => typeof v === 'string' && v.length > 0
const date = v => Number.isSafeInteger(v) && v >= 0 && v <= 8640000000000000
function check(ok) {
  if (!ok) throw new BackupError('That backup contains invalid data. Nothing was restored.')
}
function unique(list, seen = new Set()) {
  check(Array.isArray(list))
  for (const item of list) {
    check(record(item) && string(item.id) && !seen.has(item.id))
    seen.add(item.id)
  }
}
function validate(data) {
  if (data?.version > VERSION) throw new BackupError('This backup was made by a newer version of Chelleberry Cottage.')
  check(data?.format === FORMAT && [1, VERSION].includes(data.version) && ['diary', 'full'].includes(data.kind))
  unique(data.diaries)
  const ids = new Set()
  for (const d of data.diaries) {
    check(date(d.createdAt) && date(d.updatedAt) && typeof d.title === 'string')
    unique(d.entries, ids)
    for (const e of d.entries) {
      check(date(e.createdAt) && date(e.updatedAt) && (!e.diaryId || e.diaryId === d.id))
      check(typeof e.title === 'string' && typeof e.body === 'string' && (e.mood == null || string(e.mood)))
    }
  }
  if (data.kind === 'diary') return
  unique(data.images)
  for (const img of data.images) check(['image/webp', 'image/png', 'image/jpeg'].includes(img.type) && string(img.data))
  const room = data.room
  check(record(room))
  for (const k of ['desk', 'style', 'house']) check(room[k] == null || record(room[k]))
  if (room.decor != null) {
    unique(room.decor)
    for (const d of room.decor) {
      check(Number.isFinite(d.x) && Number.isFinite(d.y) && (Number.isFinite(d.z) || (d.v == null && !d.room)))
      if (d.kind === 'set') check(string(d.preset) && Number.isFinite(d.rot))
      if (d.color != null) check(typeof d.color === 'string' && /^#[0-9a-f]{6}$/i.test(d.color))
      if (d.v != null) check(Number.isInteger(d.v) && ['hall','living','bedroom','kitchen','bath','garden','porch'].includes(d.room))
    }
  }
  for (const p of Object.values(room.desk ?? {})) check(record(p) && [p.x, p.y].every(Number.isFinite))
  if (room.style) {
    for (const field of ['color', 'pattern']) if (field in room.style) check(record(room.style[field]) && Object.values(room.style[field]).every(string))
  }
  const h = room.house ?? {}
  if (h.plan != null) check(Number.isInteger(h.plan) && h.plan > 0)
  if (h.grub?.spills) check(Array.isArray(h.grub.spills) && h.grub.spills.every(q => Array.isArray(q?.p) && q.p.every(Number.isFinite)))
  if (h.clothes?.loose) check(Array.isArray(h.clothes.loose) && h.clothes.loose.every(l => Array.isArray(l) && Array.isArray(l[0]) && Array.isArray(l[2]) && Array.isArray(l[3])))
  for (const pet of [h.pets, h.birds]) if (pet?.names) check(record(pet.names) && Object.values(pet.names).every(n => typeof n === 'string'))
  for (const k of ['loose', 'doors', 'on', 'pets', 'birds', 'clothes', 'knit', 'grub']) check(h[k] == null || record(h[k]))
  for (const a of Object.values(h.loose ?? {})) check(a != null && (string(a) || (Array.isArray(a) && string(a[0]) && a.length >= 4 && a.slice(1).every(Number.isFinite))))
  if (data.version === 1) return
  const p = data.preferences
  check(record(p) && record(data.personal))
  for (const k of ['keys', 'audio', 'options', 'garden', 'care']) if (k in p) check(record(p[k]))
  if (p.purse) check(record(p.purse) && Number.isFinite(p.purse.n) && p.purse.n >= 0 && Array.isArray(p.purse.got))
  if (p.care) check(Array.isArray(p.care.done) && p.care.done.every(Number.isInteger))
  if (p.audio) for (const [k,v] of Object.entries(p.audio)) check(k === 'muted' ? typeof v === 'boolean' : Number.isFinite(v) && v >= 0 && v <= 1)
  if ('look-speed' in p) check(Number.isFinite(p['look-speed']) && p['look-speed'] >= 0.2 && p['look-speed'] <= 3)
  for (const k of ['calm', 'walked', 'mouse-look', 'look-invert']) if (k in p) check(typeof p[k] === 'boolean')
  if (p.keys) check(Object.values(p.keys).every(string))
  if (p.options) {
    if ('detail' in p.options) check([0,1,2].includes(p.options.detail))
    if ('build' in p.options) check([null,'woman','man'].includes(p.options.build))
    if ('theme' in p.options) check(['green','pink','blue','lavender','peach','butter'].includes(p.options.theme))
    for (const [k, min, max] of [['sharp',0.3,1.5],['grass',0,1.5],['fov',50,90],['bright',0.6,1.6],['wind',0,2],['grain',0,3],['bob',0,1.5]]) {
      if (k in p.options) check(Number.isFinite(p.options[k]) && p.options[k] >= min && p.options[k] <= max)
    }
    check(['auto','lightest','low','medium','high','best'].includes(p.options.preset))
    check(['house','vivid','golden','mist','faded','film'].includes(p.options.look))
  }
  if (p.garden) {
    check(record(p.garden.plots) && record(p.garden.wet))
    for (const plant of Object.values(p.garden.plots)) check(record(plant) && ['tomatoes','marigolds','peppers','lettuce','strawberries','carrots'].includes(plant.c) && record(plant.picked) && date(plant.at) && Number.isFinite(plant.extra))
  }
  if ('sky' in p) check(['clear','rain','snow'].includes(p.sky))
  if ('time' in p) check(['now','day','sunset','night'].includes(p.time))
  if ('start-at' in p) check(['porch','living','kitchen','garden'].includes(p['start-at']))
  const g = data.personal.goals
  if (g != null) {
    check(Array.isArray(g.active) && g.active.every(string) && record(g.done) && record(g.got) && Object.values(g.got).every(Array.isArray))
    unique(g.own)
    check(g.own.every(o => string(o.text) && (o.repeat === undefined || ['once','day','weekdays','week'].includes(o.repeat)) && (o.pts == null || (Number.isFinite(o.pts) && o.pts >= 1 && o.pts <= 100))))
    check(g.daily === undefined || (Array.isArray(g.daily) && g.daily.every(string)))
    check(g.day === undefined || typeof g.day === 'string')
  }
  const tasks = data.personal['focus-tasks']
  if (tasks != null) {
    unique(tasks)
    check(tasks.every(t => string(t.text) && typeof t.done === 'boolean'))
  }
}

// Finish decoding and encryption before opening the single write transaction.
export async function restoreBackup(key, data) {
  validate(data)
  await flushSaves()
  const writes = { diaries: [], entries: [], images: [], kv: [] }
  for (const { id, createdAt, updatedAt, entries, ...meta } of data.diaries) {
    const mine = await db.get('diaries', id)
    if (!mine || mine.updatedAt < updatedAt) writes.diaries.push({ id, createdAt, updatedAt, enc: await encryptJSON(key, meta) })
    for (const e of entries) {
      const cur = await db.get('entries', e.id)
      check(!cur || cur.diaryId === id)
      if (cur && cur.updatedAt >= e.updatedAt) continue
      const enc = await encryptJSON(key, { title: e.title, body: e.body, mood: e.mood ?? null })
      writes.entries.push({ id: e.id, diaryId: id, createdAt: e.createdAt, updatedAt: e.updatedAt, enc })
    }
  }
  const local = new Map()
  if (data.kind === 'full') {
    for (const { id, type, data: encoded } of data.images) {
      let bytes, bitmap
      try {
        bytes = fromB64(encoded)
        bitmap = await createImageBitmap(new Blob([bytes], { type }))
      } catch { check(false) }
      const { width: w, height: h } = bitmap
      bitmap.close()
      if (!await db.get('images', id)) writes.images.push({ id, type, w, h, createdAt: Date.now(), enc: await encryptBytes(key, bytes) })
    }
    const { decor, desk, style, house } = data.room
    for (const [name, value] of Object.entries({ 'decor-3d': decor && upgradeDecor(decor), 'desk-3d': desk, style, house })) {
      if (value != null) writes.kv.push({ key: name, value })
    }
    if (data.version === 2) {
      for (const name of personal) {
        const value = data.personal[name]
        if (value != null) writes.kv.push({ key: name, enc: await encryptJSON(key, value) })
      }
      for (const name of preferences) if (Object.hasOwn(data.preferences, name)) local.set('mhut.' + name, JSON.stringify(data.preferences[name]))
    }
  }
  // localStorage cannot join an IndexedDB transaction. Keep originals until commit.
  const previous = new Map()
  try {
    for (const [name, value] of local) {
      previous.set(name, localStorage.getItem(name))
      localStorage.setItem(name, value)
    }
    await transaction(Object.keys(writes), 'readwrite', stores => {
      for (const [store, rows] of Object.entries(writes)) for (const row of rows) stores[store].put(row)
    })
  } catch (err) {
    for (const [name, value] of [...previous].reverse()) {
      if (value === null) localStorage.removeItem(name)
      else localStorage.setItem(name, value)
    }
    throw err
  }
  return { diaries: writes.diaries.length, entries: writes.entries.length, images: writes.images.length }
}
