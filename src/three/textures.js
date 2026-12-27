// The house's own surfaces: oak, plaster, brick, linen and the rest. They were painted from the recipes in
// tools/textures (npm run textures) and arrive as small images, because painting them here froze slow computers.
import * as THREE from 'three'
import SIZES from '../assets/textures/sizes.json'

const URLS = import.meta.glob('../assets/textures/*.map.*.webp', { eager: true, query: '?url', import: 'default' })
const url = (name, big) => URLS[`../assets/textures/${name}.map.${big ? 'l' : 's'}.webp`] ?? URLS[`../assets/textures/${name}.map.s.webp`]

/** Fetches every surface at the size this device can use. Returns { name: { map, size } }. */
export async function surfaces(renderer, tier, tell = () => {}) {
  const aniso = Math.min(tier ? 8 : 4, renderer.capabilities.getMaxAnisotropy()), out = {}
  const one = async (name) => {
    const img = new Image(); img.src = url(name, tier === 2)
    await img.decode() // off the main thread, so nothing stutters when it is first used
    const t = new THREE.Texture(img); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; t.needsUpdate = true; t.colorSpace = THREE.SRGBColorSpace
    return t
  }
  const all = Object.entries(SIZES); let got = 0
  await Promise.all(all.map(async ([name, size]) => { out[name] = { map: await one(name), size }; tell(++got, all.length) }))
  let n = 0; for (const t of Object.values(out)) { renderer.initTexture(t.map); if (++n % 4 === 0) await new Promise((ok) => setTimeout(ok)) }
  return out
}
