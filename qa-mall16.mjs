import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, mkdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { createMiguServer } from './server.mjs'

const dataDir = mkdtempSync(join(tmpdir(), 'migu-mall16-'))
const s = createMiguServer({ dataDir, distDir: resolve(process.env.MALL_DIST || 'dist') })
await new Promise((r) => s.listen(0, '127.0.0.1', r))
const base = 'http://127.0.0.1:' + s.address().port + '/'
const browser = await chromium.launch({ channel: 'chrome' })
const p = await browser.newPage({ reducedMotion: 'reduce', locale: 'zh-CN' })
p.setDefaultTimeout(6500)
const errors = []
p.on('pageerror', (e) => {
  errors.push(e.message)
  console.error('browser', e.message)
})
await p.route('**/*', (r) => (r.request().url().startsWith(base) ? r.continue() : r.abort()))
const out = process.env.MALL_PREVIEW || join(tmpdir(), 'migu-mall16-screens')
mkdirSync(out, { recursive: true })
const shot = async (key) => {
  await p.waitForTimeout(185)
  await p.screenshot({ path: join(out, key + '.jpg'), quality: 90 })
}
const goto = async (hash) => {
  await p.goto(base + '#' + hash)
  await p.locator('.pm-page').waitFor()
  await p.waitForTimeout(100)
}
const modal = p.locator('dialog[open]').last()
const click = (name, root = modal) => root.getByRole('button', { name, exact: true }).click()
const close = async () => {
  await p.keyboard.press('Escape')
  await p.waitForTimeout(80)
}
const price = async (total) =>
  assert.equal(await modal.locator('.pm-total b').innerText(), '¥' + total.toFixed(2))
const place = async (total) => {
  await click('核对订单')
  const button = modal.getByRole('button', { name: '模拟支付 ¥' + total.toFixed(2) })
  assert(await button.isDisabled())
  await modal.locator('input[type=checkbox]').check()
  await button.click()
  await modal.locator('.pm-summary').waitFor()
}
try {
  await goto('services')
  await p.locator('.gallery18').waitFor()
  for (const [width, height] of [
    [1440, 900],
    [1248, 902],
    [766, 902],
    [390, 844],
    [320, 720],
  ]) {
    await p.setViewportSize({ width, height })
    await shot('featured' + width)
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), width)
    assert.equal(await p.locator('[data-service]').count(), 6)
  }
  await p.setViewportSize({ width: 1366, height: 820 })
  for (const game of ['delta', 'lol', 'val', 'cs2', 'naraka', 'pubg']) {
    await p.getByLabel('按游戏查看服务').selectOption(game)
    await shot('showcase-' + game)
    assert.equal(await p.locator('[data-service]').count(), 6)
    assert(await p.locator('[data-service] img').evaluateAll((list) => list.every((i) => i.naturalWidth)))
  }
  await p.getByLabel('按游戏查看服务').selectOption('val')
  await p.locator('[data-service=p2]').click()
  await price(32)
  await close()
  await p.locator('[data-service=r14]').click()
  await price(14)
  await close()
  await click('全部租号', p)
  await p.waitForURL(/#mall\/rent\/val$/)
  await p.locator('.m10-rent').first().waitFor()
  await goto('services')
  await p.getByLabel('按游戏查看服务').selectOption('lol')
  await click('全部陪玩', p)
  await p.waitForURL(/#mall\/play\/lol$/)
  await p.locator('.m10-play').first().waitFor()
  await goto('services')
  await click('更多工具', p)
  await p.waitForURL(/#services\/tools$/)
  await p.locator('.svcGrid').waitFor()
  await click('精选', p.locator('.serviceNav18'))
  await p.locator('.gallery18').waitFor()
  await p.goto(base + '?guest=1#mall')
  await goto('mall')
  await p.waitForFunction(
    () =>
      Array.from(document.querySelectorAll('.pm-feature-art16,.pm-card .m10-face')).every(
        (i) => i.naturalWidth > 0,
      ),
    {},
    { timeout: 30000 },
  )
  for (const [width, height] of [
    [1366, 768],
    [1920, 1080],
    [1248, 902],
    [766, 902],
    [390, 844],
  ]) {
    await p.setViewportSize({ width, height })
    await shot('play' + width)
    assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), width)
    assert.equal(await p.locator('.pm-card').count(), 24)
  }
  await p.setViewportSize({ width: 1366, height: 800 })
  assert(
    await p
      .locator('.pm-feature-art16,.pm-card .m10-face')
      .evaluateAll((list) => list.every((i) => i.naturalWidth > 0)),
  )
  await p.locator('[data-feature=p13]').click()
  await price(42)
  await shot('deal')
  await click('2 小时')
  await price(94)
  await place(94)
  await click('模拟接单')
  await click('确认服务完成')
  await click('5 星')
  await click('完成')
  await p.reload()
  await p.locator('[data-listing=p1]').click()
  await price(24)
  assert.equal(await modal.locator('.pm-deal16').count(), 0)
  await close()
  await goto('mall/orders')
  await p.locator('[data-partner-order]').first().click()
  await click('申请退款')
  await click('提交退款申请')
  await click('模拟同意退款')
  await click('完成')
  await goto('mall/play')
  await p.locator('[data-listing=p1]').click()
  await price(14)
  await close()
  await goto('mall/rent')
  await p.locator('.m10-rent').first().waitFor()
  await p.waitForFunction(
    () =>
      Array.from(document.querySelectorAll('.pm-feature-art16,.item-gear16 img')).every(
        (i) => i.naturalWidth > 0,
      ),
    {},
    { timeout: 30000 },
  )
  assert.equal(await p.locator('.item-gear16 img').count(), 32)
  await shot('rent')
  await p.locator('[data-listing=r4]').click()
  await price(5)
  await click('领取并使用')
  await price(3)
  await click('4 小时')
  await price(16)
  await click('预览第 2 张')
  assert((await modal.locator('.m10-gallery').innerText()).includes('AWP'))
  await shot('rent-view')
  await place(16)
  await click('模拟分配')
  await click('结束模拟体验')
  await click('完成')
  await p.getByRole('searchbox', { name: '搜索商品' }).fill('印花集')
  assert.equal(await p.locator('.pm-card').count(), 1)
  await p.locator('[data-listing=r15]').click()
  await price(9)
  await close()
  await goto('mall/rent/val/r14')
  await modal.waitFor()
  await price(16)
  await close()
  await p.locator('.pm-filter16').click()
  await p.locator('select[aria-label=区服]').selectOption('国服')
  await shot('val')
  assert.deepEqual(errors, [])
  console.log(
    '商城 5 宽度、陪玩领取抵扣、加时、二次确认、接单及退款返券、租号组合折扣、商品预览与筛选、重新进入通过',
  )
} catch (e) {
  console.error(e, p.url(), (await p.locator('dialog[open]').allTextContents()).join(' ').slice(-450))
  await shot('failure')
  throw e
} finally {
  await browser.close()
  s.closeAllConnections()
  s.close()
  rmSync(dataDir, { recursive: true, force: true })
}
