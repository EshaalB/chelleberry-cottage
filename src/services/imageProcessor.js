// Shrink uploads to ≤800px on the longest side, keep transparency,
// prefer WebP-with-alpha and fall back to PNG where WebP encoding isn't supported.

export const MAX_DIMENSION = 800
const MAX_INPUT_BYTES = 40 * 1024 * 1024

export class ImageError extends Error {}

function toBlob(canvas, type, quality) {
  return new Promise((resolve) => canvas.toBlob((b) => resolve(b), type, quality))
}

async function decode(file) {
  if ('createImageBitmap' in window) {
    try {
      return await createImageBitmap(file)
    } catch {
      /* fall through to <img> decoding (e.g. some SVGs) */
    }
  }
  const url = URL.createObjectURL(file)
  try {
    const img = new Image()
    img.decoding = 'async'
    img.src = url
    await img.decode()
    return img
  } finally {
    URL.revokeObjectURL(url)
  }
}

export async function processImage(file) {
  if (!file || !file.type.startsWith('image/')) throw new ImageError('That file isn’t an image.')
  if (file.size > MAX_INPUT_BYTES) throw new ImageError('That image is very large (over 40 MB). Try a smaller copy.')

  let source
  try {
    source = await decode(file)
  } catch {
    throw new ImageError('This browser couldn’t read that image format. PNG, JPG or WebP work best.')
  }
  const sw = source.width || source.naturalWidth
  const sh = source.height || source.naturalHeight
  if (!sw || !sh) throw new ImageError('That image seems to be empty.')

  const scale = Math.min(1, MAX_DIMENSION / Math.max(sw, sh))
  const w = Math.max(1, Math.round(sw * scale))
  const h = Math.max(1, Math.round(sh * scale))
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d', { alpha: true })
  ctx.imageSmoothingQuality = 'high'
  ctx.clearRect(0, 0, w, h)
  ctx.drawImage(source, 0, 0, w, h)
  source.close?.()

  let blob = await toBlob(canvas, 'image/webp', 0.86)
  if (!blob || blob.type !== 'image/webp') blob = await toBlob(canvas, 'image/png')
  if (!blob) throw new ImageError('Something went wrong while preparing that image.')
  canvas.width = canvas.height = 0
  return { blob, w, h, type: blob.type }
}
