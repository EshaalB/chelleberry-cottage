// JSON backups. Exports are decrypted on purpose so they can be restored on a new
// device with a different PIN — the UI warns that the file is readable.

import { db } from './db'
import { fromB64, toB64, encryptBytes } from './crypto'
import { deleteDiary, listDiaries, listEntries, saveDiary, saveEntry, kvGet, kvSet, loadImage } from './storage'

import { upgradeDecor } from '../three/world'

const FORMAT = 'm-hut-backup' // the first name of the game; it stays, or older backups could not be opened
const VERSION = 1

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

export async function exportEverything(key) {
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
    room: { decor, desk, style: await kvGet('style', null), house: await kvGet('house', null) },
    images,
  }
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
  if (data?.format !== FORMAT || !Array.isArray(data.diaries)) throw new BackupError('That doesn’t look like a Chelleberry Cottage backup.')
  if (data.version > VERSION) throw new BackupError('This backup was made by a newer version of Chelleberry Cottage.')
  return data
}

/** Merge a backup into this device. Existing entries are kept; newer copies win. */
export async function restoreBackup(key, data) {
  const existing = new Map((await listDiaries(key)).map((d) => [d.id, d]))
  let diaries = 0
  let entries = 0
  for (const d of data.diaries) {
    const { entries: list = [], ...meta } = d
    if (typeof meta.id !== 'string') continue
    const mine = existing.get(meta.id)
    if (!mine || (meta.updatedAt ?? 0) > (mine.updatedAt ?? 0)) {
      await saveDiary(key, { ...meta, title: String(meta.title ?? 'Restored diary').slice(0, 80) })
      diaries++
    }
    const myEntries = mine ? new Map((await listEntries(key, meta.id)).map((e) => [e.id, e])) : new Map()
    for (const e of list) {
      if (typeof e.id !== 'string') continue
      const cur = myEntries.get(e.id)
      if (cur && (cur.updatedAt ?? 0) >= (e.updatedAt ?? 0)) continue
      await saveEntry(key, { id: e.id, diaryId: meta.id, createdAt: e.createdAt, title: String(e.title ?? ''), body: String(e.body ?? ''), mood: e.mood ?? null })
      entries++
    }
  }
  // the blank diary every new house starts with has done its job once real ones arrive
  for (const mine of existing.values()) if (data.diaries.length && !data.diaries.some((d) => d.id === mine.id) && mine.createdAt === mine.updatedAt && !(await listEntries(key, mine.id)).length) await deleteDiary(mine.id)
  let images = 0
  for (const img of data.images ?? []) {
    if (typeof img.id !== 'string' || typeof img.data !== 'string') continue
    if (await db.get('images', img.id)) continue
    const enc = await encryptBytes(key, fromB64(img.data))
    await db.put('images', { id: img.id, type: img.type, w: img.w, h: img.h, enc, createdAt: Date.now() })
    images++
  }
  if (data.kind === 'full' && data.room) {
    if (Array.isArray(data.room.decor)) await kvSet('decor-3d', upgradeDecor(data.room.decor))
    for (const k of ['style', 'house']) if (data.room[k] && typeof data.room[k] === 'object') await kvSet(k, data.room[k])
    if (data.room.desk?.tape) await kvSet('desk-3d', data.room.desk)
  }
  return { diaries, entries, images }
}
