import { test, expect } from '@playwright/test'

const errors = []
async function start(page) {
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('/')
  await page.locator('.home button').first().click()
  await page.waitForFunction(() => window.world?.whole, null, { timeout: 150_000 })
  const pause = page.locator('.pausebtn'), hello = page.getByRole('button', { name: 'Come in' })
  await expect(pause.or(hello)).toBeVisible()
  if (await hello.isVisible()) { await page.getByRole('radio', { name: 'A woman' }).check(); await hello.click() } // a first visit is asked whose hands these are
  await expect(pause).toBeVisible()
}
/** Opens something in the house as if you had walked up and used it. */
const open = (page, id) => page.evaluate((id) => {
  const el = document.querySelector('.pausebtn')
  let f = el[Object.keys(el).find((k) => k.startsWith('__reactFiber'))]
  while (f && !f.memoizedProps?.onOpen) f = f.return
  f.memoizedProps.onOpen({ id })
}, id)

test.afterEach(() => { expect(errors.splice(0)).toEqual([]) })

test('lying down, you cannot turn into your own shoulder', async ({ page }) => {
  await start(page)
  for (const seat of ['bed', 'charpai']) {
    await open(page, seat)
    // the walk there takes as long as the machine's frames take: wait until you are lying and the view has stopped moving
    await page.waitForFunction(() => {
      const w = window.world, now = w.me.yaw + w.me.pitch, at = performance.now()
      if (!w.seat || w.blend || Math.abs(now - (window.was?.now ?? 99)) > 0.001) { window.was = { now, at }; return false }
      return at - window.was.at > 1500
    }, null, { timeout: 60_000, polling: 100 })
    const [off, was] = await page.evaluate(() => {
      const w = window.world, far = () => { const d = w.me.yaw - w.body.yaw; return Math.atan2(Math.sin(d), Math.cos(d)) }
      const at = [`settled ${far().toFixed(2)} pitch ${w.me.pitch.toFixed(2)}`], reached = []
      w.me.yaw = w.body.yaw // start along the body, then turn as far as it lets you, each way
      for (const dx of [-40, 40]) { for (let i = 0; i < 300; i++) w.look(dx, 0); reached.push(far()); at.push(far().toFixed(2)) }
      return [Math.max(...reached.map(Math.abs)), at.join(' ')]
    })
    console.log(seat, was)
    expect(off, `${seat}: ${was}`).toBeLessThanOrEqual(1.21)
    await page.locator('.seated button').last().click()
    await page.waitForTimeout(2500)
  }
})

test.describe('a phone on its side', () => {
  test.use({ viewport: { width: 740, height: 360 }, hasTouch: true, isMobile: true })
  test('sleep times sit clear of the buttons, and buttons fit a finger', async ({ page }) => {
    await start(page)
    await open(page, 'bed')
    await page.waitForTimeout(6000)
    await page.locator('.seated button', { hasText: 'Sleep' }).click()
    await page.waitForTimeout(800)
    const card = await page.locator('.naps').boundingBox(), tray = await page.locator('.seated').boundingBox()
    expect(card.y).toBeGreaterThanOrEqual(0)
    expect(card.y + card.height).toBeLessThanOrEqual(tray.y)
    for (const b of await page.locator('.seated button, .naps button').all()) expect((await b.boundingBox()).height).toBeGreaterThanOrEqual(43.5)
  })
})

test('a setting survives a reload', async ({ page }) => {
  await start(page)
  const options = async () => {
    await page.locator('.pausebtn').click()
    await page.getByRole('button', { name: 'Settings' }).click()
    return page.locator('.opt', { hasText: 'Button hints' })
  }
  let row = await options()
  await expect(row).toContainText('On')
  await row.locator('button, input').first().click()
  await expect(row).toContainText('Off')
  await page.waitForTimeout(1500) // goals are written to the browser's database in the background: an instant reload can beat it
  await start(page)
  row = await options()
  await expect(row).toContainText('Off')
})
