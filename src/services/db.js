// A small promise wrapper around IndexedDB. One database, versioned schema.

const DB_NAME = 'm-hut' // the first name of the game; it stays, or everyone's diaries would seem to be gone
const DB_VERSION = 1

export class StorageFullError extends Error {
  constructor() {
    super('This device is out of storage space for Chelleberry Cottage.')
    this.name = 'StorageFullError'
  }
}

function upgrade(db, oldVersion) {
  // Version 1: initial schema. Future versions add `if (oldVersion < 2) { ... }` blocks.
  if (oldVersion < 1) {
    db.createObjectStore('kv', { keyPath: 'key' })
    db.createObjectStore('diaries', { keyPath: 'id' })
    const entries = db.createObjectStore('entries', { keyPath: 'id' })
    entries.createIndex('diaryId', 'diaryId', { unique: false })
    db.createObjectStore('images', { keyPath: 'id' })
  }
}

let dbPromise = null

export function openDB() {
  if (dbPromise) return dbPromise
  dbPromise = new Promise((resolve, reject) => {
    if (!('indexedDB' in window)) {
      reject(new Error('IndexedDB is not available in this browser.'))
      return
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION)
    req.onupgradeneeded = (e) => upgrade(req.result, e.oldVersion)
    req.onsuccess = () => {
      const db = req.result
      db.onversionchange = () => {
        db.close()
        dbPromise = null
      }
      resolve(db)
    }
    req.onerror = () => {
      dbPromise = null
      reject(req.error)
    }
    req.onblocked = () => reject(new Error('Please close other Chelleberry Cottage tabs and reload.'))
  })
  return dbPromise
}

function wrapError(err) {
  if (err && (err.name === 'QuotaExceededError' || err.name === 'NS_ERROR_DOM_QUOTA_REACHED')) return new StorageFullError()
  return err
}

function request(req) {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result)
    req.onerror = () => reject(wrapError(req.error))
  })
}

/** Run `fn(stores)` inside one transaction; resolves when the transaction commits. */
export async function transaction(storeNames, mode, fn) {
  const db = await openDB()
  const names = Array.isArray(storeNames) ? storeNames : [storeNames]
  return new Promise((resolve, reject) => {
    let result
    let tx
    try {
      tx = db.transaction(names, mode)
    } catch (err) {
      reject(wrapError(err))
      return
    }
    const stores = Object.fromEntries(names.map((n) => [n, tx.objectStore(n)]))
    tx.oncomplete = () => resolve(result)
    tx.onerror = () => reject(wrapError(tx.error))
    tx.onabort = () => reject(wrapError(tx.error) || new Error('Transaction aborted'))
    let pending
    try { pending = fn(stores) } catch (err) {
      tx.abort()
      reject(wrapError(err))
      return
    }
    Promise.resolve(pending)
      .then((r) => (result = r))
      .catch((err) => {
        try {
          tx.abort()
        } catch {
          /* already finished */
        }
        reject(err)
      })
  })
}

export const db = {
  get: (store, key) => transaction(store, 'readonly', (s) => request(s[store].get(key))),
  getAll: (store) => transaction(store, 'readonly', (s) => request(s[store].getAll())),
  getAllByIndex: (store, index, value) => transaction(store, 'readonly', (s) => request(s[store].index(index).getAll(value))),
  put: (store, value) => transaction(store, 'readwrite', (s) => request(s[store].put(value))),
  putMany: (store, values) =>
    transaction(store, 'readwrite', (s) => Promise.all(values.map((v) => request(s[store].put(v))))),
  delete: (store, key) => transaction(store, 'readwrite', (s) => request(s[store].delete(key))),
  clear: (store) => transaction(store, 'readwrite', (s) => request(s[store].clear())),
  async clearAll() {
    await transaction(['kv', 'diaries', 'entries', 'images'], 'readwrite', (s) =>
      Promise.all(Object.values(s).map((st) => request(st.clear()))),
    )
  },
}

export async function storageEstimate() {
  if (!navigator.storage?.estimate) return null
  try {
    const { usage = 0, quota = 0 } = await navigator.storage.estimate()
    return { usage, quota, persisted: (await navigator.storage.persisted?.()) ?? false }
  } catch {
    return null
  }
}

export async function requestPersistence() {
  try {
    return (await navigator.storage?.persist?.()) ?? false
  } catch {
    return false
  }
}

export const uid = (prefix = '') =>
  prefix + (crypto.randomUUID ? crypto.randomUUID() : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`)
