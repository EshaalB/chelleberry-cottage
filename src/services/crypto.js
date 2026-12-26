// Local-device encryption.
//
// The key to everything personal is made by this browser on the first visit and kept in it as a non-extractable
// CryptoKey: pages can use it, but its bytes can't be read out. There is nothing to type, which also means that
// anyone who can open Chelleberry Cottage in this browser can open the diaries.
//
// Houses made before that had a PIN. Theirs worked like this, and is only still here to let them in once:
// PIN ──PBKDF2-SHA256 (random 16-byte salt, 600k iterations)──▶ key-encryption key (never stored)
// A random 256-bit AES-GCM data key encrypts everything personal. That data key is stored
// only in wrapped form (AES-GCM under the PIN-derived key). A wrong PIN fails the GCM tag
// check, so no PIN, hash of the PIN, or usable key is ever written to disk. In memory the
// data key is a non-extractable CryptoKey.

const te = new TextEncoder()
const td = new TextDecoder()

export const toB64 = (buf) => {
  const bytes = buf instanceof Uint8Array ? buf : new Uint8Array(buf)
  let s = ''
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(s)
}
export const fromB64 = (b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))
export const randomBytes = (n) => crypto.getRandomValues(new Uint8Array(n))

export function cryptoAvailable() {
  return Boolean(window.isSecureContext && crypto?.subtle)
}

async function deriveKEK(pin, salt, iterations) {
  const base = await crypto.subtle.importKey('raw', te.encode(pin), 'PBKDF2', false, ['deriveKey'])
  return crypto.subtle.deriveKey(
    { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' },
    base,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  )
}

const importDataKey = (raw) => crypto.subtle.importKey('raw', raw, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt'])

/** First visit: a fresh key that never leaves the browser. */
export const newKey = () => crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])

export class WrongPinError extends Error {
  constructor() {
    super('wrong-pin')
    this.name = 'WrongPinError'
  }
}

async function unwrapRaw(pin, meta) {
  const kek = await deriveKEK(pin, fromB64(meta.salt), meta.iterations)
  try {
    return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64(meta.iv) }, kek, fromB64(meta.wrapped)))
  } catch {
    throw new WrongPinError()
  }
}

/** The old PIN unlocks the data key, or throws WrongPinError. */
export async function openVault(pin, meta) {
  const raw = await unwrapRaw(pin, meta)
  const key = await importDataKey(raw)
  raw.fill(0)
  return key
}

export async function encryptBytes(key, data) {
  const iv = randomBytes(12)
  const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, data)
  return { iv, data: ct }
}
export async function decryptBytes(key, box) {
  return crypto.subtle.decrypt({ name: 'AES-GCM', iv: box.iv }, key, box.data)
}
export async function encryptJSON(key, value) {
  return encryptBytes(key, te.encode(JSON.stringify(value)))
}
export async function decryptJSON(key, box) {
  return JSON.parse(td.decode(await decryptBytes(key, box)))
}
