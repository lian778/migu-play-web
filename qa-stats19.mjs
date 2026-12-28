import { chromium } from 'playwright'
import { createMiguServer } from './server.mjs'
import { supported19, games19 } from './src/records19.js'
import fs from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import assert from 'node:assert/strict'
const temp = fs.mkdtempSync(join(tmpdir(), 'stats19-'))
const server = createMiguServer({ dataDir: temp, distDir: process.env.MIGU_TEST_DIST })
await new Promise((r) => server.listen(0, '127.0.0.1', r))
const url = 'http://127.0.0.1:' + server.address().port + '/#'
const b = await chromium.launch({ channel: 'chrome' })
const p = await b.newPage({
  locale: 'zh-CN',
  viewport: { width: 1248, height: 902 },
  reducedMotion: 'reduce',
})
const errors = []
p.on('pageerror', (e) => {
  errors.push(e.message)
  console.error(e.message)
})
p.setDefaultTimeout(5000)
await p.route('https://**/*', (r) => r.abort())
const shot = async (name) => {
  await p.waitForTimeout(160)
  if (process.env.STAT_SHOTS)
    await p.screenshot({ path: join(process.env.STAT_SHOTS, name + '.jpg'), quality: 94 })
  const overflow = await p.evaluate(() =>
    [
      document.documentElement,
      ...document.querySelectorAll(
        '.dock8,.st-page19,.st-board19,.st-matchlist19,.st-recap19,.st-head19,.trayBody18,.st-summary19,.st-picker19,.st-quick19',
      ),
    ]
      .filter((e) => e.scrollWidth > e.clientWidth + 3)
      .map((e) => [e.className, e.scrollWidth, e.clientWidth]),
  )
  assert.deepEqual(overflow, [], name + ' overflow ' + JSON.stringify(overflow))
}
const btn = (name, context = p) => context.getByRole('button', { name, exact: true })
const L = (s) => p.locator(s)
const rows = L('.st-board19:visible .st-match19')
async function detail(id) {
  await p.goto(url + 'game/' + id)
  await L('.st-board19:visible').waitFor()
  await p.waitForTimeout(120)
  assert.equal(await rows.count(), 5, id)
  assert.ok((await L('.st-values19').innerText()).includes(games19[id].score), id)
}
async function dock() {
  await p.waitForTimeout(260)
  const pos = await L('.dock8').evaluate((el) => {
    let r = el.getBoundingClientRect(),
      d = el.closest('.gameDetails').getBoundingClientRect()
    return [
      getComputedStyle(el).position,
      Math.round(innerHeight - r.bottom),
      Math.round(r.x - d.x),
      Math.round(r.width - d.width),
      Math.round(r.x),
      Math.round(innerWidth - r.right),
    ]
  })
  assert.ok(
    pos[0] === 'fixed' &&
      pos[1] >= 0 &&
      pos[1] < 35 &&
      Math.abs(pos[2]) < 2 &&
      Math.abs(pos[3]) < 2 &&
      pos[4] >= 0 &&
      pos[5] >= 0,
    'dock ' + pos,
  )
}
try {
  await p.goto(url + 'services')
  await L('.st-quick19').first().waitFor()
  await shot('services')
  await btn('战绩查询', L('.serviceNav18')).click()
  await L('.st-titles19 button').first().waitFor()
  assert.equal(await L('.st-titles19 button').count(), 15)
  await p.getByLabel('搜索游戏或战绩工具').fill('csstats')
  assert.equal(await L('.st-titles19 button').count(), 1)
  await L('.st-titles19 button').click()
  await p.waitForURL('**/#services/stats/cs2')
  await L('.st-caption19').getByText('CS2', { exact: true }).waitFor()
  await shot('cs2')
  await btn('查询玩家').click()
  const input = p.getByLabel('搜索示例玩家')
  await input.fill('很长的不存在的名字')
  await p.getByText(/未找到示例玩家/).waitFor()
  await input.fill('#2086')
  await input.press('Enter')
  await L('.st-name19').getByText('白茶').waitFor()
  await btn('近10场').click()
  assert.equal(await rows.count(), 10)
  await shot('player')
  await btn('返回我的').click()
  await p.getByLabel('按地图筛选').selectOption({ index: 1 })
  assert.ok((await rows.count()) < 10)
  await L('.st-plot19 button').first().click()
  await L('.st-insight19').waitFor()
  await shot('compare')
  console.log('PASS 服务中心、工具检索、昵称/编号、空状态、筛选、走势图联动')
  for (const id of supported19) {
    await detail(id)
    await dock()
    if (['val', 'delta', 'lol', 'dota'].includes(id)) await shot(id)
  }
  console.log('PASS 15 款游戏默认页和对应指标')
  await detail('dota')
  await btn('OpenDota 查询').click()
  const field = p.getByLabel('DOTA 2 好友 ID')
  await field.fill('bad')
  await btn('查公开战绩').click()
  await L('.st-public19 [role=alert]').waitFor()
  assert.equal(await rows.count(), 0)
  if (process.env.LIVE19) {
    await field.fill('86745912')
    await btn('查公开战绩').click()
    await L('.st-time19,.st-public19 [role=alert]').first().waitFor({ timeout: 13000 })
    assert.equal(await L('.st-public19 [role=alert]').count(), 0, await L('.st-public19').allInnerTexts())
    await btn('近10场').click()
    assert.equal(await rows.count(), 10)
    await rows.first().click()
    assert.match(await L('.st-insight19 a').getAttribute('href'), /opendota.com\/matches\/\d+$/)
    await btn('返回我的').click()
    assert.ok((await L('.st-name19').innerText()).includes('演示'))
    console.log('PASS OpenDota 真实公开数据 10 场、比赛链接、切回示例')
  }
  for (const width of [1920, 1248, 980, 766, 390, 320]) {
    await p.setViewportSize({ width, height: 902 })
    await detail('lol')
    await shot('lol-' + width)
    await L('[data-section18=events12]').click()
    assert.equal(await L('.rewardRow15').count(), 0)
    await L('[data-section18=tips12]').click()
    await dock()
    await shot('guide-' + width)
    await L('[data-section18=stats19]').click()
    await p.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
    await dock()
    await shot('bottom-' + width)
    await p.goto(url + 'services/stats/steam1240440')
    await L('.st-page19').waitFor()
    await shot('tools-' + width)
  }
  console.log('PASS 6 种宽度、长短内容、滚动定位、旧回归礼已移除')
  await p.setViewportSize({ width: 1248, height: 902 })
  await detail('val')
  await L('.theater .whiteCta').click()
  await p
    .getByRole('button', { name: /^模拟启动/ })
    .first()
    .click()
  const scene = L('.scene18'),
    panel = L('.panel18')
  await L('.bubble18').click()
  await btn('演示三次击杀', panel).click()
  await btn('战绩', panel).click()
  await panel.locator('.st-inplay19').waitFor()
  assert.ok((await panel.locator('.st-inplay19').innerText()).includes('20 击杀'))
  await shot('overlay')
  await p.goBack()
  await btn('继续对局').click()
  assert.ok((await panel.locator('.st-inplay19').innerText()).includes('20 击杀'))
  await p.goBack()
  await btn('结束并复盘').click()
  const recap = L('.st-recap19')
  await recap.waitFor()
  assert.match(await recap.innerText(), /20\s*\/\s*10\s*\/\s*7/)
  await recap.click()
  await L('.st-before19').waitFor()
  await shot('recap')
  await p.reload()
  await rows.first().waitFor()
  assert.ok((await rows.first().innerText()).includes('本次'))
  assert.match(await rows.first().innerText(), /20\s*\/\s*10\s*\/\s*7/)
  assert.equal(await rows.filter({ hasText: '本次' }).count(), 1)
  await detail('lol')
  assert.equal(await rows.filter({ hasText: '本次' }).count(), 0)
  console.log('PASS 局内战绩、后退保护、继续、结算、刷新、游戏间数据隔离')
  await detail('delta')
  await L('.theater .whiteCta').click()
  await p
    .getByRole('button', { name: /^模拟启动/ })
    .first()
    .click()
  await L('.sim16 .finish13').click()
  await L('.submit18').waitFor()
  assert.match(await L('.submit18').innerText(), /K.D 5.00/)
  await L('.submit18').click()
  const sheet = L('.ev17-sheet')
  await btn('提交模拟战绩', sheet).click()
  await sheet
    .getByText(/模拟网费已到账/)
    .first()
    .waitFor()
  await shot('delta-earned')
  await btn('关闭', sheet).click()
  await btn('查看完整报告', L('.recapBody13')).click()
  await L('.report13 .st-recap19').waitFor()
  assert.match(await L('.report13 .submit18').innerText(), /已到账/)
  console.log('PASS 三角洲模拟对局 K/D 与活动网费核对、完整报告')
  assert.deepEqual(errors, [])
} catch (e) {
  console.error(p.url(), (await L('body').innerText()).slice(-350))
  if (process.env.STAT_SHOTS) await p.screenshot({ path: join(process.env.STAT_SHOTS, 'err.jpg') })
  throw e
} finally {
  await b.close()
  server.closeAllConnections()
  server.close()
  fs.rmSync(temp, { recursive: true, force: true })
}
