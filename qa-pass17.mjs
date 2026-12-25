import { chromium } from 'playwright'
import { createMiguServer } from './server.mjs'
import fs from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { randomBytes, randomUUID } from 'node:crypto'
import assert from 'node:assert/strict'

const temp = fs.mkdtempSync(join(tmpdir(), 'pass17-'))
const staffKey = randomBytes(18).toString('hex')
const server = createMiguServer({ dataDir: temp, staffKey })
await new Promise((r) => server.listen(0, '127.0.0.1', r))
const url = 'http://127.0.0.1:' + server.address().port + '/'
const b = await chromium.launch({ channel: 'chrome' })
const opts = { locale: 'zh-CN', viewport: { width: 1366, height: 840 }, reducedMotion: 'reduce' }
const p = await b.newPage(opts),
  staff = await b.newPage(opts)
const errors = []
for (const page of [p, staff]) {
  page.setDefaultTimeout(8500)
  page.on('pageerror', (e) => {
    console.error(e.message)
    errors.push(e.message)
  })
  page.on('response', (r) => {
    if (r.status() >= 400 && r.url().startsWith(url)) console.log(r.status(), r.url())
  })
  await page.route('**/*', (r) => (r.request().url().startsWith(url) ? r.continue() : r.abort()))
}
const shot = async (page, name) => {
  if (process.env.PASS17_SHOTS)
    await page.screenshot({ path: join(process.env.PASS17_SHOTS, name + '.jpg'), quality: 89 })
  assert(
    await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
    name + ' 超出页面',
  )
}
const click = (scope, name) => scope.getByRole('button', { name, exact: true }).click()
const modal = p.locator('dialog[open]')
const switchSub = (name) => staff.getByRole('switch', { name: name + '包月', exact: true }).click()
const menu = p.locator('.perk-panel11')
const save = async () => {
  await click(staff, '保存包月设置')
  await staff.getByText('已保存，全店机位将自动同步', { exact: true }).waitFor()
}
const refresh = async () => {
  await p.evaluate(() => window.dispatchEvent(new Event('focus')))
}
const post = async (path, body) =>
  fetch(url + path, {
    method: 'POST',
    headers: { 'X-Player': randomUUID(), 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
try {
  assert.equal(
    (await post('api/pass17', { type: 'configure', games: [], tier: '黄金', revision: 0 })).status,
    403,
  )
  assert.equal(
    (await post('api/pass17?view=ops', { type: 'configure', games: [], tier: '黄金', revision: 0 })).status,
    403,
  )
  assert.equal((await post('api/market', { type: 'start', kind: 'pass', game: 'lol' })).ok, false)
  assert.equal((await post('api/pilot15', { type: 'pass', enabled: false })).ok, false)
  await p.goto(url + '#home')
  await p.locator('.hero14 .passLine15').waitFor()
  await p.locator('.perk-trigger11').click()
  await menu.locator('.perk-row11').first().waitFor()
  assert.equal(await menu.locator('.perk-row11').count(), 4)
  assert.doesNotMatch(await menu.innerText(), /核验|礼包|活动|加速|开通|领取/)
  await shot(p, 'menu')
  await menu.locator('[data-game="lol"]').click()
  await modal.waitFor()
  assert.doesNotMatch(await modal.innerText(), /资格|订单|领取特权|启用|120 分钟|倒计时|报名|付费开通/)
  await shot(p, 'info')
  await click(modal, '立即开玩')
  await modal
    .getByRole('button', { name: /^模拟启动/ })
    .first()
    .click()
  await modal.locator('.bubble18').waitFor()
  await click(modal, '退出游戏')
  await modal.locator('.recapBody13').waitFor()
  await click(modal, '关闭')
  await p.goto(url + '#perks')
  await p.locator('.pk-game').first().waitFor()
  assert.equal(await p.locator('.pk-game').count(), 4)
  await shot(p, 'perks')
  await staff.goto(url + '#ops/' + staffKey)
  await staff.getByRole('switch', { name: '英雄联盟包月' }).waitFor()
  await shot(staff, 'ops')
  await switchSub('无畏契约')
  await staff.getByLabel('英雄联盟档位').selectOption('黄金')
  await save()
  await refresh()
  await p.locator('.pk-game').filter({ hasText: '黄金档' }).waitFor()
  assert.equal(await p.locator('.pk-game').count(), 3)
  assert.equal(await p.locator('.pk-page .pk-portrait').count(), 0)
  await p.goto(url + '#game/val')
  await p.locator('.dock8').waitFor()
  assert.equal(await p.locator('.gameDetails .crown13').count(), 0)
  await p.goto(url + '#game/lol')
  await p.locator('.passLine15').waitFor()
  await p.locator('.ev17-game').waitFor()
  assert.equal(await p.locator('.rewardRow15').count(), 0)
  assert.doesNotMatch(await p.locator('.passLine15').innerText(), /皮肤/)
  for (const name of ['英雄联盟', '三角洲行动', '永劫无间']) await switchSub(name)
  await save()
  await refresh()
  await p.locator('.passLine15').waitFor({ state: 'hidden' })
  await p.locator('.ev17-game').waitFor()
  assert.equal(await p.locator('.rewardRow15').count(), 0)
  await p.goto(url + '#perks')
  await p.getByText('本店暂未开通包月特权', { exact: true }).waitFor()
  await shot(p, 'disabled')
  await staff.reload()
  await staff.getByText('已开通 0 款', { exact: true }).waitFor()
  await switchSub('无畏契约')
  await save()
  await refresh()
  await p.locator('.pk-game').first().waitFor()
  assert.equal(await p.locator('.pk-game').count(), 1)
  assert.match(await p.locator('.pk-game').innerText(), /无畏契约/)
  await p.goto(url + '#home')
  await click(p.locator('.filters10'), '网吧特权')
  await p.locator('.type-pass').first().waitFor()
  assert.equal(await p.locator('.type-pass').count(), 1)
  assert.equal(await p.locator('.ev17-feed').count(), 0)
  await p.setViewportSize({ width: 390, height: 844 })
  await staff.setViewportSize({ width: 390, height: 844 })
  await p.locator('.perk-trigger11').click()
  await menu.locator('.perk-row11').waitFor()
  await shot(p, 'mobile-menu')
  await shot(staff, 'mobile-ops')
  await menu.locator('[data-game="val"]').click()
  await modal.waitFor()
  await shot(p, 'mobile-info')
  assert.deepEqual(errors, [])
  console.log('PASS 门店多款包月、单款开关、档位、停购、跨机位同步、无下单启动、活动独立、店员权限')
} catch (e) {
  await shot(p, 'failed-player')
  await shot(staff, 'failed-staff')
  throw e
} finally {
  await b.close()
  server.closeAllConnections()
  server.close()
  fs.rmSync(temp, { recursive: true, force: true })
}
