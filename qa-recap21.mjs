// Run against a built client. Set MIGU_TEST_DIST for a separate build and SHOTS21 for full-window JPEGs.
import { chromium } from 'playwright'
import { createMiguServer } from './server.mjs'
import { mkdtempSync, mkdirSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import assert from 'node:assert/strict'

const dataDir = mkdtempSync(join(tmpdir(), 'recap21-'))
const shots = process.env.SHOTS21
const server = createMiguServer({ dataDir, distDir: process.env.MIGU_TEST_DIST })
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
const base = 'http://127.0.0.1:' + server.address().port
const endpoint = base + '/api/events17'
const rival = randomUUID()
const errors = []
const posts = []

async function ledger(player, action) {
  const res = await fetch(endpoint, {
    method: action ? 'POST' : 'GET',
    headers: { Origin: base, 'X-Player': player, 'Content-Type': 'application/json' },
    body: action && JSON.stringify(action),
  })
  const data = await res.json()
  assert.ok(res.ok, JSON.stringify(data))
  assert.ok(data.signedIn)
  return data
}

const activity = (data, game) => data.events.find((e) => e.game === game)
const rank = (event) => event.rows.find((r) => r.me)?.rank ?? null
const cases = {
  val: [
    { kills: 19, rank: 2, credit: 0, line: /19杀.*差一/ },
    { kills: 23, rank: 1, credit: 500, line: /23杀.*5元/ },
  ],
  lol: [
    { kills: 11, rank: null, credit: 0, line: /11杀.*五杀/ },
    { kills: 12, rank: 2, credit: 1000, line: /五杀.*10元/ },
  ],
}

async function seedOpponent() {
  const start = await ledger(rival)
  for (const game of Object.keys(cases)) {
    const { id, version } = activity(start, game)
    const penta = game === 'lol'
    const next = await ledger(rival, {
      type: 'demoMatch',
      id,
      version,
      match: randomUUID(),
      kills: penta ? 12 : 20,
      deaths: 3,
      penta,
    })
    assert.equal(rank(activity(next, game)), 1)
  }
}

async function round(page, game, scenario, previous) {
  const { kills, credit, line } = scenario
  const penta = game === 'lol' && kills === 12
  const label = penta ? '五杀' : kills + ' 杀'
  await page.locator('.gameShell18[data-game=' + game + '] .bubble18').click()
  const panel = page.locator('.panel18')
  if (previous) {
    const carry = panel.locator('.retry21')
    assert.ok((await carry.innerText()).includes('上局 ' + previous.kills + ' 杀'))
    assert.match(await carry.innerText(), game === 'val' ? /本局冲 20 杀/ : /本局争取五杀/)
    assert.equal(
      await panel.getByRole('button', { name: '固定挑战进度' }).getAttribute('aria-pressed'),
      'true',
    )
    if (shots)
      await page.screenshot({ path: join(shots, game + '-again.jpg'), quality: 95, animations: 'disabled' })
  }
  await panel.locator('.resultChoices21').getByRole('button', { name: label, exact: true }).click()
  await panel.getByRole('button', { name: '退出游戏', exact: true }).click()
  const result = page.locator('.result21')
  const claim = result.locator('.claim21')
  const comment = result.locator('.recapMila20 small + b')
  await claim.click({ trial: true })
  assert.match(await comment.innerText(), line)
  assert.doesNotMatch(await comment.innerText(), /已到账/)
  assert.equal(await result.locator('.compare21').count(), previous ? 1 : 0)
  if (previous) {
    const comparison = (await result.locator('.compare21').innerText()).replace(/\s/g, '')
    assert.ok(comparison.includes('上局' + previous.kills + '杀本局' + kills + '杀'), comparison)
  }
  const { token, report } = await page.evaluate(() => {
    const token = sessionStorage.getItem('migu.key')
    return { token, report: JSON.parse(sessionStorage.getItem('migu.reports13.' + token))[0] }
  })
  assert.equal(report.game, game)
  assert.equal(report.from21 ?? null, previous?.uid ?? null)
  for (const data of [report.match19, report.inPlay.challenge]) {
    assert.equal(data.kills, kills)
    assert.equal(data.penta, penta)
  }
  const before = await ledger(token)
  const prevEvent = activity(before, game)
  assert.equal(prevEvent.myAttempts21.length, previous ? 1 : 0)
  const count = posts.length
  // Double-click in the same task to exercise the reentry guard before React re-renders.
  await claim.evaluate((el) => {
    el.click()
    el.click()
  })
  await claim.waitFor({ state: 'detached' })
  assert.equal(posts.length, count + 1)
  const action = posts.at(-1)
  assert.equal(action.match, report.uid)
  const after = await ledger(token)
  assert.equal(after.balance, before.balance + credit)
  const event = activity(after, game)
  const receipt = event.myAttempts21.at(-1)
  assert.equal(event.myAttempts21.length, prevEvent.myAttempts21.length + 1)
  assert.equal(receipt.id, report.uid)
  assert.equal(receipt.score, game === 'val' ? kills : Number(penta))
  assert.equal(receipt.credit, credit)
  assert.equal(receipt.rankBefore, rank(prevEvent))
  assert.equal(receipt.rankAfter, scenario.rank)
  assert.equal(rank(event), scenario.rank)
  const status = await result.locator('.submit18').innerText()
  assert.match(status, credit ? /模拟网费已到账/ : /未达标/)
  assert.equal(await result.locator('.board21 li').count(), scenario.rank ? 2 : 1)
  const me = result.locator('.board21 .me21')
  assert.equal(await me.count(), scenario.rank ? 1 : 0)
  if (scenario.rank) assert.equal(Number(await me.locator('b').innerText()), scenario.rank)
  const settled = await comment.innerText()
  assert.match(settled, credit ? /已到账/ : line)
  if (scenario.rank) assert.ok(settled.includes('暂列第' + scenario.rank + '名'), settled)
  // A retry from a stale client must also be harmless on the server.
  const duplicate = await ledger(token, action)
  assert.equal(duplicate.result.duplicate, true)
  assert.equal(duplicate.result.credit, 0)
  assert.deepEqual(activity(duplicate, game).myAttempts21, event.myAttempts21)
  assert.deepEqual(duplicate.awards, after.awards)
  const layout = await result.evaluate((el) => ({
    overflow: [el, ...el.querySelectorAll('.story21,.foot21,.board21,.recapMila20,.goal21')]
      .filter((x) => x.scrollWidth > x.clientWidth + 2)
      .map((x) => x.className),
    bottom: el.querySelector('.again21').getBoundingClientRect().bottom,
    max: innerHeight,
  }))
  assert.deepEqual(layout.overflow, [])
  assert.ok(layout.bottom <= layout.max)
  if (shots) {
    await result.locator('.toast').waitFor({ state: 'hidden' })
    await page.mouse.move(3, 3)
    await page.evaluate(() => document.fonts.ready)
    await page.screenshot({ path: join(shots, game + kills + '.jpg'), quality: 95, animations: 'disabled' })
  }
  const summary = result.locator('.perf21 summary')
  assert.match(await summary.innerText(), /平均.+FPS.+1% Low.+FPS/)
  await summary.click()
  assert.ok(await result.locator('.perf21[open]').isVisible())
  await summary.click()
  console.log(game + ' ' + kills + ' 杀', settled)
  if (!previous) {
    await result.locator('.again21').click()
  } else {
    await result.getByRole('button', { name: '查看完整报告', exact: true }).click()
    await page.waitForURL(base + '/#reports/' + report.uid)
    await page.reload()
    const full = page.locator('.report13')
    await full
      .locator('.submit18')
      .filter({ hasText: /模拟网费已到账/ })
      .waitFor()
    assert.match(await full.locator('.recapMila20 small + b').innerText(), line)
    await full.getByRole('button', { name: '再来一局', exact: true }).waitFor()
    await full.getByRole('button', { name: '查看上局报告', exact: true }).click()
    await page.waitForURL(base + '/#reports/' + previous.uid)
    await full
      .locator('.submit18')
      .filter({ hasText: /本局未达标/ })
      .waitFor()
    assert.doesNotMatch(await full.locator('.recapMila20 small + b').innerText(), /已到账/)
  }
  return { uid: report.uid, kills, token }
}

let browser
try {
  if (shots) mkdirSync(shots, { recursive: true })
  await seedOpponent()
  browser = await chromium.launch({ channel: 'chrome' })
  const page = await browser.newPage({
    locale: 'zh-CN',
    viewport: { width: Number(process.env.WIDTH21 || 1440), height: Number(process.env.HEIGHT21 || 960) },
    reducedMotion: 'reduce',
  })
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('request', (r) => {
    if (r.url() === endpoint && r.method() === 'POST') posts.push(r.postDataJSON())
  })
  page.setDefaultTimeout(8000)
  await page.route('https://**/*', (route) => route.abort())
  for (const [game, [first, second]] of Object.entries(cases)) {
    await page.goto(base + '/#game/' + game)
    await page.locator('.theater .whiteCta').click()
    await page
      .getByRole('button', { name: /^模拟启动/ })
      .first()
      .click()
    const prev = await round(page, game, first)
    const current = await round(page, game, second, prev)
    assert.equal(current.token, prev.token)
  }
  const mine = await ledger(await page.evaluate(() => sessionStorage.getItem('migu.key')))
  const other = await ledger(rival)
  assert.equal(mine.balance, 1500)
  assert.equal(mine.awards.length, 2)
  assert.equal(other.balance, 1500)
  assert.equal(rank(activity(other, 'val')), 2)
  assert.equal(rank(activity(other, 'lol')), 1)
  assert.equal(posts.length, 4)
  assert.deepEqual(errors, [])
  console.log(
    'PASS: two members, linked rounds, recap commentary, event standings, idempotent credits, report history',
  )
} finally {
  await browser?.close()
  server.closeAllConnections()
  server.close()
  rmSync(dataDir, { recursive: true, force: true })
}
