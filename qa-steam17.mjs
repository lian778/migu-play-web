import { chromium } from 'playwright'
import { createMiguServer } from './server.mjs'
import fs from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import assert from 'node:assert/strict'
const dir = fs.mkdtempSync(join(tmpdir(), 'steam17-'))
const s = createMiguServer({ dataDir: dir })
await new Promise((r) => s.listen(0, '127.0.0.1', r))
const base = 'http://127.0.0.1:' + s.address().port + '/#game/'
const b = await chromium.launch({ channel: 'chrome' })
const errors = []
try {
  const p = await b.newPage({ locale: 'zh-CN', reducedMotion: 'reduce' })
  p.setDefaultTimeout(5500)
  p.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(e.message)
  })
  await p.route('https://**/*', (r) => r.abort())
  for (const [width, id, app] of [
    [1440, 'steam1091500', 1091500],
    [780, 'cs2', 730],
    [390, 'steam2358720', 2358720],
  ]) {
    await p.setViewportSize({ width, height: 900 })
    await p.goto(base + id, { waitUntil: 'domcontentloaded' })
    const bar = p.locator('.steam17 > button')
    await bar.getByText(/\d+%/).first().waitFor()
    const data = await bar.innerText()
    assert.match(data, /在线/)
    assert.match(data, /快照|更新/)
    assert(!(await bar.evaluate((e) => e.scrollWidth > e.clientWidth + 1)))
    if (process.env.STEAM_QA) await p.screenshot({ path: join(process.env.STEAM_QA, width + '-steam.png') })
    await bar.click()
    const dialog = p.locator('dialog.steam17-modal')
    await dialog.waitFor()
    assert.equal(await dialog.locator('.steam17-fact').count(), 2)
    assert.match(await dialog.locator('.actions a').getAttribute('href'), new RegExp('/app/' + app + '/'))
    assert(!(await dialog.evaluate((e) => e.scrollWidth > e.clientWidth + 1)))
    if (process.env.STEAM_QA) await p.screenshot({ path: join(process.env.STEAM_QA, width + '-reviews.png') })
    await dialog.getByRole('button', { name: '关闭', exact: true }).click()
    console.log('PASS', width, id, data.replaceAll('\n', ' '))
  }
  await p.goto(base + 'lol')
  await p.locator('.gameDetails').waitFor()
  assert.equal(await p.locator('.steam17').count(), 0)
  await p.route('**/api/steam17?*', (r) => r.abort())
  await p.goto(base + 'steam1091500')
  await p.locator('.steam17').getByText('暂无数据').waitFor()
  assert.deepEqual(errors, [])
  console.log('PASS non-Steam and disconnected state')
} finally {
  await b.close()
  s.closeAllConnections()
  s.close()
  fs.rmSync(dir, { recursive: true, force: true })
}
