import { chromium } from 'playwright'
import { createMiguServer } from './server.mjs'
import { mkdtempSync, mkdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { randomBytes, randomUUID } from 'node:crypto'
import assert from 'node:assert/strict'

const dataDir = mkdtempSync(join(tmpdir(), 'migu-discovery203-'))
const staffKey = randomBytes(18).toString('hex')
const server = createMiguServer({ dataDir, staffKey, distDir: process.env.MIGU_TEST_DIST })
await new Promise((r) => server.listen(0, '127.0.0.1', r))
const base = 'http://127.0.0.1:' + server.address().port
const browser = await chromium.launch({ channel: 'chrome' })
const errors = []
const create = async (width) => {
  const p = await browser.newPage({
    locale: 'zh-CN',
    viewport: { width, height: 902 },
    reducedMotion: 'reduce',
  })
  await p.route('**/*', (r) =>
    r
      .request()
      .url()
      .startsWith(base + '/')
      ? r.continue()
      : r.abort(),
  )
  p.setDefaultTimeout(5500)
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('response', (r) => {
    if (r.status() >= 400 && r.url().startsWith(base + '/')) errors.push([r.status(), r.url().split('?')[0]])
  })
  return p
}
const out = process.env.DISCOVERY_SHOTS
const shot = async (p, name) => {
  if (!out) return
  mkdirSync(out, { recursive: true })
  await p.waitForTimeout(300)
  await p.screenshot({ path: join(out, name + '.jpg'), quality: 95 })
}
const click = (p, name) => p.getByRole('button', { name, exact: true }).click()
const top = async (p) => {
  await p.waitForFunction(
    () => Math.abs(document.querySelector('#discover')?.getBoundingClientRect().top) < 2,
  )
  await p.waitForTimeout(180)
  assert.ok(Math.abs((await p.locator('#discover').boundingBox()).y) < 2)
}
try {
  const staff = randomUUID()
  const report = async () => {
    const r = await fetch(base + '/api/market?view=ops', {
      headers: { Origin: base, 'X-Player': staff, 'X-Migu-Staff': staffKey },
    })
    return (await r.json()).feedStats203.find((x) => x.id === 'supply')
  }
  for (const width of [320, 390, 766, 980, 1248, 1920]) {
    const p = await create(width)
    await p.goto(base + '/#discover')
    await p.locator('.stage203').waitFor()
    await top(p)
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1))
    assert.ok(
      await p.locator('.filters10').evaluate((n) => n.scrollWidth <= n.clientWidth + 1),
      'tabs at ' + width,
    )
    const filter = p.locator('#discover header')
    await click(filter, '游戏推荐')
    await click(p.locator('.formats203'), '双人合作')
    await p.locator('[data-feed="game-steam1426210"]').waitFor()
    await p.locator('[data-feed="game-steam728880"]').waitFor()
    assert.equal(await p.locator('[data-feed="game-steam2358720"]').count(), 0)
    await click(filter, '推荐')
    await click(filter, '按游戏筛选')
    const query = p.getByRole('searchbox', { name: '搜索发现中的游戏' })
    await query.fill('不存在的游戏')
    await p.getByText(/当前分类下没找到/).waitFor()
    await query.fill('VALORANT')
    await query.press('Enter')
    await p
      .locator('.chip203')
      .getByText('无畏契约')
      .or(p.locator('.chip203').filter({ hasText: '无畏契约' }))
      .first()
      .waitFor()
    await top(p)
    assert.deepEqual(
      (await p.locator('[data-feed]').evaluateAll((nodes) => nodes.map((n) => n.dataset.feed))).sort(),
      ['aim', 'game-val', 'pass-val', 'warmup'],
    )
    await shot(p, 'val' + width)
    await click(p.locator('.focus203'), '游戏详情')
    await p.locator('.gameDetails').waitFor()
    await p.goBack()
    await p.locator('.focus203').waitFor()
    await top(p)
    assert.match(await p.locator('.chip203').innerText(), /无畏契约/)
    await click(p, '清除游戏筛选')
    await p.locator('.switch203').waitFor()
    await p.close()
    console.log('PASS direct, filter, return and layout', width)
  }
  const baseline = (await report())?.view || 0
  const p = await create(1248)
  await p.goto(base + '/#home')
  const header = p.locator('#discover header'),
    modal = p.locator('dialog[open]').last()
  await click(p.locator('aside nav'), '发现')
  await top(p)
  await click(header, '按游戏筛选')
  await modal.waitFor()
  await p.waitForTimeout(1150)
  assert.equal((await report())?.view || 0, baseline, '短暂出现及被弹窗遮挡不算曝光')
  await p.keyboard.press('Escape')
  await modal.waitFor({ state: 'hidden' })
  for (let tries = 0; tries < 30 && (await report())?.view !== baseline + 1; tries++)
    await p.waitForTimeout(100)
  assert.equal((await report())?.view, baseline + 1, '弹窗关闭后连续可见才计曝光')
  await click(p, '切换到无畏契约挑战')
  await p.locator('.evt18-feature').click()
  await click(modal, '模拟一场对局')
  await click(modal, '未达标样例')
  await click(modal, '提交模拟战绩')
  await modal.getByText(/距目标差 1 击杀/).waitFor()
  await click(modal, '关闭')
  await click(header, '进行中')
  await p
    .locator('.stage203')
    .getByText(/距目标差 1 击杀/)
    .waitFor()
  await p.getByText(/个人最佳 19 击杀/).waitFor()
  await shot(p, 'progress')
  await click(p.locator('.resume203'), '继续挑战')
  await modal.waitFor()
  assert.match(await modal.innerText(), /无畏契约/)
  await p.keyboard.press('Escape')
  await p.reload()
  await p
    .locator('.stage203')
    .getByText(/距目标差 1 击杀/)
    .waitFor()
  await p.locator('.evt18-feature').click()
  await click(modal, '模拟一场对局')
  await click(modal, '提交模拟战绩')
  await modal.getByText(/模拟网费已到账/).waitFor()
  await click(modal, '关闭')
  await p.getByText('还没有进行中的任务').waitFor()
  console.log('PASS store progress, reload, finish and removal')
  await click(header, '服务礼包')
  const supply = p.locator('[data-feed=supply]')
  await click(supply, '领取')
  await click(header, '我的礼包')
  await p.getByText('1 份可兑换').waitFor()
  await click(supply, '去兑换')
  await click(modal, '模拟兑换')
  await modal.getByText('已兑换', { exact: true }).waitFor()
  await click(modal, '关闭')
  await p.getByText('领取与兑换记录').waitFor()
  for (let tries = 0; tries < 20 && (await report())?.redeem !== 1; tries++) await p.waitForTimeout(100)
  const { view, open, claim, redeem } = await report()
  assert.deepEqual([view - baseline, open, claim, redeem], [1, 1, 1, 1])
  console.log('PASS staff receives one view, click, claim and redeem')
  await click(header, '返回顶部')
  await p.waitForFunction(() => scrollY === 0 && location.hash === '#home')
  await p.goto(base + '/#game/val')
  await p.locator('.dock8 [aria-label="启动设置"]').click()
  await click(modal, '启动流程')
  for (const name of ['反应热身', '自动录屏']) {
    const control = modal.getByRole('switch', { name })
    if ((await control.getAttribute('aria-checked')) !== 'true') await control.click()
  }
  await click(modal, '保存设置')
  await p.locator('.dock8 [aria-label="更多服务"]').click()
  await click(modal, '开局热身')
  await modal.locator('.skip').click()
  await click(modal, '继续启动')
  await modal
    .getByRole('button', { name: /^模拟启动/ })
    .first()
    .waitFor()
  console.log('PASS manual warm-up skips the second warm-up and keeps the pre-game plan')
  await p.close()
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  server.closeAllConnections()
  server.close()
  rmSync(dataDir, { force: true, recursive: true })
}
