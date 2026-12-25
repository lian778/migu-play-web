import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { chromium } from 'playwright'
import { createMiguServer } from './server.mjs'

const dataDir = mkdtempSync(join(tmpdir(), 'migu-seat19-'))
const server = createMiguServer({ dataDir, distDir: process.env.MIGU_TEST_DIST })
await new Promise((r) => server.listen(0, '127.0.0.1', r))
const base = 'http://127.0.0.1:' + server.address().port + '/'
const billing = () => Object.values(JSON.parse(readFileSync(join(dataDir, 'billing17', 'sessions.json'))))
const occupied = () => billing().filter(Boolean)
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const context = await browser.newContext({
    locale: 'zh-CN',
    viewport: { width: 1248, height: 902 },
    reducedMotion: 'reduce',
  })
  const errors = []
  context.on('page', (page) => page.on('pageerror', (e) => errors.push(e.message)))
  context.setDefaultTimeout(5500)
  await context.route('https://**/*', (r) => r.abort())
  const p = await context.newPage()
  const modal = p.locator('dialog[open]').last()
  const button = (name, where = p) => where.getByRole('button', { name, exact: true })
  const checkIn = () => button('模拟新会员上机').click()
  const openSeat = async () => {
    await button('计费账号与下机').click()
    await modal.locator('.seat17').waitFor()
    return modal.locator('.seat17 span').innerText()
  }
  const closeSeat = async () => {
    await openSeat()
    await button('下机', modal).click()
    await button('确认下机', modal).click()
    await p.waitForURL(/#signed-out$/)
  }
  const signedOut = async (page = p) => {
    await button('模拟新会员上机', page).waitFor()
    await page.waitForURL(/#signed-out$/)
    assert.equal(await page.locator('main').count(), 0)
    const keys = await page.evaluate(() => Object.keys(sessionStorage).filter((k) => k.startsWith('migu.')))
    assert.deepEqual(keys, ['migu.signedOut19'])
  }
  let logins = 0
  p.on('request', (r) => {
    if (r.method() === 'GET' && r.url() === base + 'api/billing17') logins++
  })
  await p.goto(base + '#home')
  const first = await openSeat()
  await p.keyboard.press('Escape')
  await p.locator('aside .starlist button').filter({ hasText: '英雄联盟' }).first().click()
  await p.locator('.ev17-game').click()
  await button('模拟一场对局', modal).click()
  await button('提交模拟战绩', modal).click()
  await modal.getByText(/模拟网费已到账/).waitFor()
  await button('关闭', modal).click()
  assert.equal(occupied().length, 1)
  const oldToken = await p.evaluate(() => sessionStorage.getItem('migu.key'))
  assert(oldToken)
  await closeSeat()
  await signedOut()
  const before = logins
  // Walk through the actual pre-logout history entries, including a hard refresh.
  await p.goBack()
  await signedOut()
  await p.goForward()
  await signedOut()
  await p.reload()
  await signedOut()
  await p.goto(base + '#space/rewards')
  await signedOut()
  await p.goto(base + '#game/val')
  await signedOut()
  assert.equal(logins, before)
  assert.equal(occupied().length, 0)
  assert.equal(billing().length, 1)
  console.log('PASS 下机后后退、前进、刷新和直接路由均无上机请求，无残留会员资料或占座')

  await checkIn()
  await p.locator('.home').waitFor()
  assert.equal(logins, before + 1)
  assert.equal(occupied().length, 1)
  assert.equal(occupied()[0].seat, 1)
  const second = await openSeat()
  assert.notEqual(second, first)
  await p.keyboard.press('Escape')
  await p.goto(base + '#space/rewards')
  await p.locator('.ev17-credits').getByText(/暂无入账记录/).waitFor()
  const secondToken = await p.evaluate(() => sessionStorage.getItem('migu.key'))
  assert(secondToken && secondToken !== oldToken)
  assert.equal(await p.evaluate((t) => Object.keys(sessionStorage).some((k) => k.includes(t)), oldToken), false)
  await p.reload()
  assert.equal(await openSeat(), second)
  assert.equal(occupied().length, 1)
  console.log('PASS 明确点击上机只创建一个会员，原机位可用，活动奖励隔离，刷新保留当前身份')

  await button('模拟换机', modal).click()
  await p.waitForURL(/#space$/)
  assert.equal(await openSeat(), second)
  assert.equal(occupied().length, 1)
  assert.notEqual(occupied()[0].seat, 1)
  await p.keyboard.press('Escape')
  const copyReady = context.waitForEvent('page')
  await p.evaluate(() => { window.open('/#home', '_blank') })
  const copy = await copyReady
  await copy.locator('.home').waitFor()
  assert.equal(occupied().length, 1)
  await closeSeat()
  await signedOut()
  await signedOut(copy)
  await copy.reload()
  await signedOut(copy)
  assert.equal(occupied().length, 0)
  console.log('PASS 换机保持同一会员，复制标签页同步下机且刷新不恢复')

  await copy.close()
  await checkIn()
  await p.locator('.home').waitFor()
  const offlineBefore = logins
  await p.route('**/api/action', (r) => r.request().postDataJSON().closeSession ? r.abort() : r.continue())
  await p.route('**/api/seat-end', (r) => r.abort())
  await closeSeat()
  await signedOut()
  assert.equal(occupied().length, 1)
  const hasPending = () =>
    Object.keys(localStorage).some((k) => k.startsWith('migu.ended15.') && localStorage.getItem(k) === 'pending')
  assert(await p.evaluate(hasPending))
  await p.unroute('**/api/seat-end')
  await p.reload()
  await signedOut()
  await p.waitForFunction(() =>
    Object.keys(localStorage).every((k) => !k.startsWith('migu.ended15.') || localStorage.getItem(k) !== 'pending'),
  )
  assert.equal(occupied().length, 0)
  assert.equal(logins, offlineBefore)
  assert.deepEqual(errors, [])
  console.log('PASS 下机确认暂时失败时本地立即退出，恢复连接后仅补交下机，不生成会员')
} finally {
  await browser.close()
  server.closeAllConnections()
  server.close()
  rmSync(dataDir, { recursive: true, force: true })
}
