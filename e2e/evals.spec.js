// EVALS.md, as far as a machine can walk it: rooms, things in the hand, a narrow weak phone, nothing fetched from outside.
import { test, expect } from '@playwright/test'

const errors = [], outside = []
async function start(page) {
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('request', (r) => { const u = r.url(); if (/^https?:/.test(u) && !u.startsWith('http://localhost:5173')) outside.push(u) })
  await page.goto('/')
  await page.locator('.home button').first().click()
  await page.waitForFunction(() => window.world?.whole, null, { timeout: 150_000 })
  const pause = page.locator('.pausebtn'), hello = page.getByRole('button', { name: 'Come in' })
  await expect(pause.or(hello)).toBeVisible()
  if (await hello.isVisible()) { await page.getByRole('radio', { name: 'A woman' }).check(); await hello.click() }
  await expect(pause).toBeVisible()
}
test.afterEach(() => { expect(errors.splice(0)).toEqual([]); expect(outside.splice(0)).toEqual([]) })

test('getting in: every room can be walked to', async ({ page }) => {
  await start(page)
  for (const room of ['hall', 'living', 'kitchen', 'bath', 'garden']) {
    const got = await page.evaluate((id) => Promise.race([window.world.visit(id), new Promise((r) => setTimeout(r, 40_000, 'slow'))]).then((v) => [v, window.world.place]), room)
    expect(got, room).toEqual([true, room])
  }
  // a shader that will not compile draws nothing and says nothing: ask the graphics chip
  const broken = await page.evaluate(() => { const r = window.world.r, gl = r.getContext(); return r.info.programs.filter((p) => !gl.getProgramParameter(p.program, gl.LINK_STATUS)).map((p) => p.name || p.cacheKey.slice(0, 40)) })
  expect(broken).toEqual([])
})

test('hands: each thing is taken, touched by the hand, and goes home', async ({ page }) => {
  test.setTimeout(600_000)
  await start(page)
  const bad = []
  for (const room of ['kitchen', 'living', 'bath', 'garden', 'hall']) {
    await page.evaluate((id) => window.world.visit(id), room)
    const ids = await page.evaluate((id) => [...window.world.hands.items.values()].filter((i) => i.room === id && !i.gone && !i.away && !i.fly).map((i) => i.id), room)
    for (const id of ids) {
      const r = await page.evaluate(async (id) => {
        const w = window.world, h = w.hands, it = h.items.get(id), wait = (ms) => new Promise((ok) => setTimeout(ok, ms))
        if (!it || it.away) return null
        const at = it.g.position.clone(), room = it.room, V = at.constructor, shadows = () => { let n = 0; it.g.traverse((m) => { if (m.isMesh && m.userData.cast && !m.castShadow) n++ }); return n }
        const t0 = performance.now(); await h.take(id); const took = performance.now() - t0
        if (h.held?.it !== it) return null
        await wait(900)
        // the nearest the hand's points come to the thing's points
        const points = (root, most) => { const out = []; root.updateWorldMatrix(true, true); root.traverse((m) => { const p = m.isMesh && m.visible && m.geometry.attributes.position; if (!p) return; const step = Math.max(1, Math.floor(p.count / most)); for (let i = 0; i < p.count; i += step) out.push(m.getVertexPosition(i, new V()).applyMatrix4(m.matrixWorld)) }); return out }
        // distance from the hand to each piece's own box, not to its corners: a board has only eight of those
        const arms = w.body.arms.flatMap((a) => points(a.userData.h, 400)), q = new V(); let gap = Infinity
        it.g.updateWorldMatrix(true, true)
        it.g.traverse((m) => { if (!m.isMesh || !m.visible) return; const geo = m.geometry; if (!geo.boundingBox) geo.computeBoundingBox(); const inv = m.matrixWorld.clone().invert(); for (const a of arms) { q.copy(a).applyMatrix4(inv); geo.boundingBox.clampPoint(q, q); gap = Math.min(gap, q.applyMatrix4(m.matrixWorld).distanceTo(a)) } })
        h.drop(id, true); await wait(100)
        return { gap: +gap.toFixed(3), took: Math.round(took), home: +it.g.position.distanceTo(it.home.p).toFixed(3), shadows: shadows(), room: it.room === room || it.room === it.home.room }
      }, id)
      if (r) { console.log('ITEM', room, id, JSON.stringify(r)); if (r.gap > 0.02 || r.home > 0.001 || r.shadows || !r.room) bad.push(`${id} ${JSON.stringify(r)}`) }
    }
  }
  expect.soft(bad).toEqual([])
})

test.describe('a small phone', () => {
  test.use({ viewport: { width: 375, height: 740 }, hasTouch: true, isMobile: true })
  test('every button of every close-up is on the screen', async ({ page }) => {
    await start(page)
    const off = []
    for (const id of ['books', 'window', 'desk', 'kitchen', 'knit', 'mat']) {
      await page.evaluate((id) => { const el = document.querySelector('.pausebtn'); let f = el[Object.keys(el).find((k) => k.startsWith('__reactFiber'))]; while (f && !f.memoizedProps?.onOpen) f = f.return; window.P = f.memoizedProps; f.memoizedProps.onOpen({ id }) }, id)
      await page.waitForTimeout(5000)
      off.push(...await page.evaluate((id) => [...document.querySelectorAll('button')].filter((b) => {
        const r = b.getBoundingClientRect(); if (!r.width || !b.checkVisibility({ visibilityProperty: true })) return false
        let p = b.parentElement; while (p && !(p.scrollHeight > p.clientHeight && /auto|scroll/.test(getComputedStyle(p).overflowY))) p = p.parentElement // one you can scroll to is on the screen
        return !p && (r.left < -1 || r.right > innerWidth + 1 || r.top < -1 || r.bottom > innerHeight + 1)
      }).map((b) => `${id}: ${b.textContent.trim() || b.ariaLabel}`), id))
      await page.locator('.back, [aria-label=Close], .seated button:last-child').first().click()
      await page.waitForTimeout(2000)
    }
    expect(off).toEqual([])
  })
})

test('hands: a mug is filled, drunk, washed and put back, and a moved one stays moved', async ({ page }) => {
  await start(page)
  await page.evaluate(() => window.world.visit('kitchen'))
  const took = await page.evaluate(async () => {
    const w = window.world, h = w.hands, it = h.items.get('mug-1'), t = {}
    const timed = async (name, f) => { const a = performance.now(); await f(); t[name] = Math.round(performance.now() - a) }
    await timed('take', () => h.take('mug-1'))
    await timed('fill', () => h.do('draw')); t.full = +(it.full ?? 0).toFixed(2)
    await timed('drink', () => h.do('sip')); t.left = +(it.full ?? 0).toFixed(2)
    await timed('wash', () => h.do('wash'))
    h.drop('mug-1', true); t.home = +it.g.position.distanceTo(it.home.p).toFixed(3)
    return t
  })
  console.log('TIMES', JSON.stringify(took))
  expect(took.full).toBeGreaterThan(0.5); expect(took.left).toBeLessThan(took.full); expect(took.home).toBe(0)
  const put = await page.evaluate(() => { const w = window.world, h = w.hands, it = h.items.get('mug-2'), p = it.g.position; const to = { room: it.room, x: p.x + 0.12, y: p.y, z: p.z }; h.grasp(it); h.release(it, to); w.keep(); return to })
  await page.waitForTimeout(2000)
  await start(page)
  await expect.poll(() => page.evaluate(() => +window.world.hands.items.get('mug-2').g.position.x.toFixed(2)), { timeout: 20_000 }).toBeCloseTo(put.x, 1)
})
