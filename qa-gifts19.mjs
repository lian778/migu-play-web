import { chromium } from 'playwright'
import { createMiguServer } from './server.mjs'
import { mkdtempSync, mkdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import assert from 'node:assert/strict'

const dataDir = mkdtempSync(join(tmpdir(), 'migu-gift19-'))
const out = process.env.GIFTS19_SHOTS
if (out) mkdirSync(out, { recursive: true })
const server = createMiguServer({ dataDir, distDir: process.env.MIGU_TEST_DIST })
await new Promise((r) => server.listen(0, '127.0.0.1', r))
const url = 'http://127.0.0.1:' + server.address().port + '/'
const b = await chromium.launch({ channel: 'chrome' })
const p = await b.newPage({
  locale: 'zh-CN',
  viewport: { width: 1248, height: 902 },
  reducedMotion: 'reduce',
})
p.setDefaultTimeout(5500)
const errors = []
p.on('pageerror', (e) => errors.push(e.message))
p.on('response', (r) => {
  if (r.status() >= 400 && r.url().startsWith(url)) errors.push(r.url())
})
await p.route('**/*', (r) => (r.request().url().startsWith(url) ? r.continue() : r.abort()))
const sheet = p.locator('dialog[open]').last()
const gun = p.locator('[data-feed="pass-val"]')
const supply = p.locator('[data-feed="supply"]')
const fps = p.locator('[data-feed="fps"]')
const click = (scope, name) => scope.getByRole('button', { name, exact: typeof name === 'string' }).click()
const tab = (name) => click(p.locator('.filters10'), name)
async function shot(name) {
  await p.waitForTimeout(120)
  const failures = await p.evaluate(() =>
    [
      document.documentElement,
      ...document.querySelectorAll('.package19,.claimRow19,.inventory19,.arsenal19,dialog[open]'),
    ]
      .filter((n) => n.scrollWidth > n.clientWidth + 2)
      .map((n) => n.className || n.nodeName),
  )
  assert.deepEqual(failures, [], name + ' 横向溢出')
  if (out) await p.screenshot({ path: join(out, name + '.jpg'), quality: 91 })
}
try {
  await p.goto(url + '#home')
  await gun.waitFor()
  await tab('推荐')
  await shot('overview')
  for (const width of [1248, 1440, 1920, 766, 530, 390, 320]) {
    await p.setViewportSize({ width, height: 902 })
    await tab('网吧特权')
    await gun.scrollIntoViewIfNeeded()
    const swatches = gun.locator('.swatches19 button')
    assert.equal(await swatches.count(), 4)
    for (const i of [1, 2, 3, 0]) {
      const btn = swatches.nth(i)
      await btn.click()
      const choice = gun.locator('.gun19 img')
      await choice.evaluate((el) => el.decode())
      assert.equal(await btn.getAttribute('title'), await choice.getAttribute('alt'))
      assert.equal(await btn.getAttribute('aria-pressed'), 'true')
      assert.equal(await p.locator('dialog[open]').count(), 0)
    }
    await shot('pass-' + width)
    await click(gun, /精选枪械皮肤 查看权益/)
    await sheet.getByText(/无需领取/).waitFor()
    await click(sheet, '关闭')
    await tab('服务礼包')
    await p.locator('.package19').first().waitFor()
    assert.equal(await p.locator('.package19').count(), 8)
    assert.equal(await p.locator('.redeem19').count(), 8)
    assert.equal(await p.locator('.claimRow19 .inventory19 span').count(), 11)
    assert.match(await supply.innerText(), /7 天外观体验卡/)
    await shot('items-' + width)
    await fps.locator('.giftArt19').click()
    const list = sheet.locator('.inventory19')
    assert.equal(await list.innerText(), await fps.locator('.inventory19').innerText())
    await shot('rules-' + width)
    await click(sheet, '关闭')
    assert.equal(await fps.locator('.redeem19').innerText(), '领取')
  }
  await click(supply, '领取')
  await click(supply, '已领取')
  await click(sheet, '我的礼包')
  await click(supply, '去兑换')
  await click(sheet, '模拟兑换')
  await sheet.getByText('已兑换', { exact: true }).waitFor()
  await shot('redeemed')
  await click(sheet, '关闭')
  await tab('服务礼包')
  await click(supply, '已兑换')
  assert.equal(await sheet.getByRole('button',{name:'模拟兑换',exact:true}).count(), 0)
  await click(sheet, '关闭')
  await fps.locator('.giftArt19').click()
  await click(sheet, '领取礼包')
  await click(sheet, '我的礼包')
  assert.equal(await p.locator('.package19').count(), 2)
  await shot('wallet')
  await p.reload()
  await click(supply, '已兑换')
  await click(sheet, '关闭')
  await click(fps, '去兑换')
  await click(sheet, '模拟兑换')
  await click(sheet, '关闭')
  await p.setViewportSize({ width: 1248, height: 902 })
  await tab('服务礼包')
  await shot('claimed')
  await click(supply, '隐藏绝地求生 · 空投补给包')
  await tab(/我的礼包/)
  assert.equal(await p.locator('.package19').count(), 2)
  await tab('服务礼包')
  assert.equal(await supply.count(), 0)
  await click(p.locator('.feed10 header'), '恢复隐藏')
  await supply.waitFor()
  assert.deepEqual(errors, [])
  console.log(
    'PASS 7 种屏宽，四款枪皮预览与门店权益、八种礼包及明细、直领/弹窗领取、兑换防重、刷新与隐藏恢复',
  )
} catch (e) {
  if (out) await p.screenshot({ path: join(out, 'error.jpg') })
  throw e
} finally {
  await b.close()
  server.closeAllConnections()
  server.close()
  rmSync(dataDir, { recursive: true, force: true })
}
