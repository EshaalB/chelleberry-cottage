import { db, uid, transaction } from './db'
import { decryptBytes, decryptJSON, encryptBytes, encryptJSON } from './crypto'

/* ---------------- Small settings: localStorage only ---------------- */
const LS_PREFIX = 'mhut.' // from the first name of the game; it stays, or saved settings would be lost
export const settings = {
  get(name, fallback) {
    try {
      const raw = localStorage.getItem(LS_PREFIX + name)
      return raw == null ? fallback : JSON.parse(raw)
    } catch {
      return fallback
    }
  },
  set(name, value) {
    try {
      localStorage.setItem(LS_PREFIX + name, JSON.stringify(value))
    } catch {
      /* storage full or blocked: settings are a convenience, never fatal */
    }
  },
  remove(name) {
    try {
      localStorage.removeItem(LS_PREFIX + name)
    } catch {
      /* ignore */
    }
  },
  clearAll() {
    try {
      Object.keys(localStorage)
        .filter((k) => k.startsWith(LS_PREFIX))
        .forEach((k) => localStorage.removeItem(k))
    } catch {
      /* ignore */
    }
  },
}

/* ---------------- Key/value in IndexedDB ---------------- */
export async function kvGet(key, fallback = null) {
  const row = await db.get('kv', key)
  return row ? row.value : fallback
}
export const kvSet = (key, value) => db.put('kv', { key, value })

/** Encrypted key/value: for anything personal (task notes etc.). */
export async function secureGet(cryptoKey, key, fallback = null) {
  const row = await db.get('kv', key)
  if (!row?.enc) return fallback
  return decryptJSON(cryptoKey, row.enc)
}
export async function secureSet(cryptoKey, key, value) {
  return db.put('kv', { key, enc: await encryptJSON(cryptoKey, value) })
}

/* ---------------- What a PIN used to unlock ---------------- */
export const getVaultMeta = () => kvGet('vault')

/* ---------------- Diaries & entries (encrypted at rest) ---------------- */
// Stored shape: { id, createdAt, updatedAt, enc }  — title, colours etc. live inside `enc`.

export async function listDiaries(key) {
  const rows = await db.getAll('diaries')
  const out = await Promise.all(rows.map(async (r) => ({ ...(await decryptJSON(key, r.enc)), id: r.id, createdAt: r.createdAt, updatedAt: r.updatedAt })))
  return out.sort((a, b) => (a.order ?? a.createdAt) - (b.order ?? b.createdAt))
}

export async function saveDiary(key, diary) {
  const now = Date.now()
  const { id = uid('diary-'), createdAt = now, updatedAt: _u, ...data } = diary
  await db.put('diaries', { id, createdAt, updatedAt: now, enc: await encryptJSON(key, data) })
  return { ...data, id, createdAt, updatedAt: now }
}

export async function deleteDiary(id) {
  const entries = await db.getAllByIndex('entries', 'diaryId', id)
  await transaction(['diaries', 'entries'], 'readwrite', (s) => {
    s.diaries.delete(id)
    entries.forEach((e) => s.entries.delete(e.id))
  })
}

export async function listEntries(key, diaryId) {
  const rows = await db.getAllByIndex('entries', 'diaryId', diaryId)
  const out = await Promise.all(rows.map(async (r) => ({ ...(await decryptJSON(key, r.enc)), id: r.id, diaryId: r.diaryId, createdAt: r.createdAt, updatedAt: r.updatedAt })))
  return out.sort((a, b) => b.createdAt - a.createdAt)
}

export async function saveEntry(key, entry) {
  const now = Date.now()
  const { id = uid('entry-'), diaryId, createdAt = now, updatedAt: _u, ...data } = entry
  await db.put('entries', { id, diaryId, createdAt, updatedAt: now, enc: await encryptJSON(key, data) })
  return { ...data, id, diaryId, createdAt, updatedAt: now }
}

export const deleteEntry = (id) => db.delete('entries', id)

/* ---------------- Images (encrypted blobs) ---------------- */
export async function saveImage(key, blob, extra = {}) {
  const id = extra.id || uid('img-')
  const enc = await encryptBytes(key, await blob.arrayBuffer())
  await db.put('images', { id, type: blob.type, w: extra.w, h: extra.h, enc, createdAt: Date.now() })
  return id
}
export async function loadImage(key, id) {
  const row = await db.get('images', id)
  if (!row) return null
  const buf = await decryptBytes(key, row.enc)
  return { blob: new Blob([buf], { type: row.type }), w: row.w, h: row.h }
}
export const deleteImage = (id) => db.delete('images', id)

// Keep rapid edits in order and let backup wait for the latest write.
const pending = new Map()
export function savePersonal(key, name, value) {
  const write = (pending.get(name) ?? Promise.resolve()).catch(() => {}).then(() => secureSet(key, name, value))
  pending.set(name, write)
  write.then(() => { if (pending.get(name) === write) pending.delete(name) }, () => {})
  return write
}
export const flushers = new Set()
export async function flushSaves() {
  await Promise.all([...flushers].map(flush => flush()))
  await Promise.all(pending.values())
}
