import { chromium } from 'playwright'
import { createMiguServer } from './server.mjs'
import { mkdtempSync, mkdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import assert from 'node:assert/strict'

const dataDir = mkdtempSync(join(tmpdir(), 'migu-wallet201-'))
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
const sheet = p.locator('dialog[open].reward10')
const click = (scope, name) => scope.getByRole('button', { name, exact: true }).click()
const q = (s) => p.locator(s)
const tab = (label) => click(q('.filters10'), label)
const card = (id) => q('[data-feed="' + id + '"]')
const stats = (id) =>
  p.evaluate((key) => {
    const raw = sessionStorage.getItem('migu.feed10.' + sessionStorage.getItem('migu.key'))
    const row = JSON.parse(raw || '[]').find((entry) => entry.id === key)
    return row ? [row.view, row.open, row.claim] : [0, 0, 0]
  }, id)
async function checkWallet() {
  await q('.wallet11[aria-pressed=true]').waitFor()
  await p.waitForFunction(() => {
    const el = document.querySelector('#discover')
    return el && el.getBoundingClientRect().top < innerHeight / 2
  })
  assert.equal(await q('dialog[open]').count(), 0)
  assert.notEqual(await p.evaluate(() => document.body.style.overflow), 'hidden')
  assert.equal(new URL(p.url()).hash, '#discover')
}
try {
  // The home feed is already mounted under the recap, assistant and reward modal.
  await p.goto(url + '#home')
  await click(p, '推荐 无畏契约')
  await q('.theater .whiteCta').click()
  const launch = p.getByRole('button', { name: /^模拟启动/ }).first()
  await launch.waitFor()
  // Enlarging the viewport can bring more cards into the layout behind this dialog.
  const before = await stats('supply')
  await p.setViewportSize({ width: 1248, height: 1800 })
  await p.waitForTimeout(250)
  assert.deepEqual(await stats('supply'), before, '启动弹窗遮挡时不计入广告曝光')
  await p.setViewportSize({ width: 1248, height: 902 })
  await launch.click()
  await q('.bubble18').click()
  await click(q('.panel18'), '退出游戏')
  await q('.recapMila20>button').first().click()
  await click(q('.milaPanel20'), '送我礼包')
  await click(q('.milaPanel20'), '收下礼包')
  await click(q('.milaPanel20'), '查看兑换方式')
  await click(sheet, '我的礼包')
  await checkWallet()
  await p.reload()
  await checkWallet()
  assert.deepEqual((await stats('warmup')).slice(1), [0, 0])
  console.log('PASS 首页开局、退游、米辣收礼、钱包定位和刷新，角色送礼不计入发现转化')
  await p.goto(url + '#space')
  const entry = q('.myRow17').filter({ hasText: '我的礼包' })
  await entry.getByText('1 份待兑换').waitFor()
  await entry.click()
  await checkWallet()
  await click(card('warmup'), '去兑换')
  await click(sheet, '模拟兑换')
  await click(sheet, '关闭')
  assert.deepEqual((await stats('warmup')).slice(1), [0, 0])
  await p.goto(url + '#space')
  await entry.waitFor()
  assert.doesNotMatch(await entry.innerText(), /待兑换/)
  await entry.click()
  await checkWallet()
  await tab('服务礼包')
  await card('supply').locator('.redeem19').dblclick()
  await card('supply').locator('[data-stage=ready]').waitFor()
  assert.equal(await sheet.count(), 0)
  assert.deepEqual(await stats('supply'), [1, 1, 1])
  await tab('游戏活动')
  await card('aim').locator('.main-tile10').click()
  await click(sheet, '立即报名')
  await click(sheet, '关闭')
  await tab('进行中')
  await card('aim').locator('.type10').filter({ hasText: /已报名/ }).waitFor()
  const baseline = await stats('aim')
  assert.deepEqual(baseline, [1, 1, 1])
  await card('aim').locator('.main-tile10').click()
  await click(sheet, '模拟完成挑战')
  await click(sheet, '我的礼包')
  await checkWallet()
  await card('aim').locator('.type10').filter({ hasText: /待兑换/ }).waitFor()
  await card('aim').locator('.main-tile10').click()
  await click(sheet, '模拟兑换')
  await click(sheet, '关闭')
  await card('aim').locator('.type10').filter({ hasText: /已兑换/ }).waitFor()
  assert.deepEqual(await stats('aim'), baseline)
  console.log('PASS 我的资产和待兑换数、直领双击、活动报名及兑换状态，个人回看不重复计数')
  await p.goto(url + '#space/account')
  await p.getByText('菜单与个性化', { exact: true }).click()
  await p.getByRole('switch', { name: '只看游戏图标' }).click()
  await p.goto(url + '#space')
  await entry.click()
  await checkWallet()
  await click(q('#discover'), '返回游戏菜单')
  await q('#discover').waitFor({ state: 'detached' })
  await p.reload()
  await q('.restore14').waitFor()
  assert.equal(await q('#discover').count(), 0)
  assert.equal(new URL(p.url()).hash, '#home')
  assert.deepEqual(errors, [])
  console.log('PASS 纯游戏模式临时查看礼包后，返回顶部和刷新均保留精简偏好')
} catch (e) {
  if (out) await p.screenshot({ path: join(out, 'error-wallet.jpg') })
  throw e
} finally {
  await browser.close()
  server.closeAllConnections()
  server.close()
  rmSync(dataDir, { recursive: true, force: true })
}
