import { chromium } from 'playwright'
import { createMiguServer } from './server.mjs'
import { mkdtempSync, mkdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import assert from 'node:assert/strict'

const dataDir = mkdtempSync(join(tmpdir(), 'migu-gift20-'))
const out = process.env.GIFTS20_SHOTS
if (out) mkdirSync(out, { recursive: true })
const server = createMiguServer({ dataDir, distDir: process.env.MIGU_TEST_DIST })
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
const url = 'http://127.0.0.1:' + server.address().port + '/'
const browser = await chromium.launch({ channel: 'chrome' })
const p = await browser.newPage({
  locale: 'zh-CN',
  viewport: { width: 1248, height: 902 },
  reducedMotion: 'reduce',
})
p.setDefaultTimeout(6000)
const errors = []
p.on('pageerror', (e) => errors.push(e.message))
await p.route('**/*', (r) => (r.request().url().startsWith(url) ? r.continue() : r.abort()))
const gift = p.locator('.spotActions .giftButton20')
const sheet = p.locator('dialog[open].reward10')
const badge = (id) => p.locator('[data-quick-id="' + id + '"] .giftBadge20')
const click = (scope, name) => scope.getByRole('button', { name, exact: true }).click()
async function checkWidths(place) {
  const bad = []
  for (const width of [1248, 1920, 766, 530, 390, 360, 320]) {
    await p.setViewportSize({ width, height: 902 })
    await gift.waitFor()
    await p.waitForTimeout(140)
    const clipped = await p.locator('.spotActions').evaluate((el) => {
      const buttons = Array.from(el.querySelectorAll('button')).filter((n) => n.offsetWidth)
      const top = buttons[0].getBoundingClientRect().top
      return buttons
        .filter((btn) => {
          const r = btn.getBoundingClientRect()
          return (
            r.left < 0 ||
            r.right > innerWidth ||
            Math.abs(top - r.top) > 8 ||
            btn.scrollWidth > btn.clientWidth + 2
          )
        })
        .map((btn) => [btn.className, btn.clientWidth, btn.scrollWidth])
    })
    if (clipped.length) bad.push([width, clipped])
    if (out) await p.screenshot({ path: join(out, place + '-' + width + '.jpg'), quality: 91 })
  }
  await p.setViewportSize({ width: 1248, height: 902 })
  assert.deepEqual(bad, [], place + ' 按钮挤压、换行或溢出')
}
try {
  await p.goto(url + '#home')
  await badge('lol').waitFor()
  assert.equal(await badge('naraka').count(), 0)
  await click(p, '推荐 英雄联盟')
  assert.equal(await gift.getAttribute('data-stage'), 'available')
  await checkWidths('home')
  await click(p, '推荐 黑神话：悟空')
  assert.equal(await gift.count(), 0)
  await click(p, '推荐 英雄联盟')
  await gift.click()
  await sheet.getByText(/冰饮券/).waitFor()
  await sheet.getByRole('button', { name: '领取礼包' }).dblclick()
  await click(sheet, '关闭')
  assert.equal(await badge('lol').count(), 0)
  assert.equal(await gift.getAttribute('data-stage'), 'ready')
  await p.locator('[data-quick-id="lol"] .q-tap').click()
  await p.locator('.detail .giftButton20[data-stage="ready"]').waitFor()
  await gift.click()
  await click(sheet, '模拟兑换')
  await click(sheet, '我的礼包')
  await p.locator('.wallet11[aria-pressed=true]').waitFor()
  await p.locator('[data-feed="duo-snack"] [data-stage="used"]').waitFor()
  assert.ok(await p.locator('#discover').evaluate((n) => n.getBoundingClientRect().top < innerHeight / 2))
  await p.reload()
  await p.locator('[data-feed="duo-snack"] [data-stage="used"]').waitFor()
  await p.goto(url + '#game/val')
  await p.locator('.detail .giftButton20').waitFor()
  await checkWidths('detail')
  await gift.click()
  await click(sheet, '领取礼包')
  await click(sheet, '我的礼包')
  await p.locator('[data-feed="warmup"] [data-stage="ready"]').waitFor()
  assert.equal(await badge('val').count(), 0)
  await click(p, '推荐 无畏契约')
  assert.equal(await gift.getAttribute('data-stage'), 'ready')
  await gift.click()
  await click(sheet, '我的礼包')
  await p.locator('.wallet11[aria-pressed=true]').waitFor()
  assert.equal(await p.locator('.package19').count(), 2)
  await p.goto(url + '#game/steam2358720')
  await p.locator('.detail').waitFor()
  assert.equal(await gift.count(), 0)
  await p.goto(url + '#space/account')
  await p.getByText('菜单与个性化', { exact: true }).click()
  await p.getByRole('switch', { name: '只看游戏图标' }).click()
  await p.goto(url + '#home')
  await p.locator('.restore14').waitFor()
  assert.equal(await p.locator('#discover').count(), 0)
  await p.locator('[data-quick-id="val"] .q-tap').click()
  await gift.click()
  await click(sheet, '我的礼包')
  await p.locator('[data-feed="warmup"] [data-stage="ready"]').waitFor()
  await p.locator('.restore14').waitFor()
  assert.deepEqual(errors, [])
  console.log('PASS 礼包标记、轮播、详情、领取、兑换、钱包同步、刷新、无礼包隐藏、只看图标与七种屏宽')
} catch (e) {
  if (out) await p.screenshot({ path: join(out, 'error.jpg') })
  throw e
} finally {
  await browser.close()
  server.closeAllConnections()
  server.close()
  rmSync(dataDir, { recursive: true, force: true })
}
