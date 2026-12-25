import { chromium } from 'playwright'
import { createMiguServer } from './server.mjs'
import { rank18 } from './src/rank18.js'
import { tmpdir } from 'node:os'
import { mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import assert from 'node:assert/strict'
const dataDir = mkdtempSync(join(tmpdir(), 'migu-rank18-'))
const server = createMiguServer({ dataDir, distDir: process.env.MIGU_TEST_DIST })
await new Promise((r) => server.listen(0, '127.0.0.1', r))
const url = 'http://127.0.0.1:' + server.address().port + '/'
const b = await chromium.launch({ channel: 'chrome' })
try {
  const errors = []
  const p = await b.newPage({ locale: 'zh-CN', reducedMotion: 'reduce' })
  p.setDefaultTimeout(5500)
  p.on('pageerror', (e) => errors.push(e.message))
  await p.route('**/*', (r) => (r.request().url().startsWith(url) ? r.continue() : r.abort()))
  for (const [id, width] of [
    ['val', 1248],
    ['lol', 766],
    ['val', 390],
    ['lol', 320],
  ]) {
    const board = rank18(id)
    const shot = async (suffix) => {
      if (process.env.QA_RANK18)
        await p.screenshot({ path: join(process.env.QA_RANK18, width + '-' + suffix + '.png') })
    }
    await p.setViewportSize({ width, height: 890 })
    await p.goto(url + '#game/' + id)
    const banner = p.locator('.r18-open')
    await banner.waitFor()
    await p.waitForTimeout(230)
    await banner.scrollIntoViewIfNeeded()
    assert(await banner.evaluate((n) => n.scrollWidth <= n.clientWidth + 1))
    assert(await banner.evaluate((n) => n.offsetHeight <= 120))
    await shot('banner')
    await banner.click()
    const sheet = p.locator('dialog[open].r18-dialog')
    await sheet.waitFor()
    await p.waitForTimeout(250)
    assert.equal(await sheet.locator('.r18-player').count(), 5)
    assert(await sheet.evaluate((n) => n.scrollWidth <= n.clientWidth + 1))
    assert(
      await sheet
        .locator('.r18-self')
        .innerText()
        .then((s) => s.includes(board.score.toFixed(1))),
    )
    await shot('dialog')
    const slider = sheet.getByRole('slider')
    await slider.press('Home')
    assert.equal(await slider.inputValue(), '0')
    await sheet.getByText('重置目标').click()
    assert.equal(+(await slider.inputValue()), board.nextScore)
    await sheet.getByText('全店 ' + board.total + ' 人').click()
    assert.equal(await sheet.locator('.r18-player').count(), board.total)
    await sheet.getByText('计分规则').click()
    await sheet.getByText(/至少 5 场/).waitFor()
    await p.keyboard.press('Escape')
    await sheet.waitFor({ state: 'detached' })
    console.log('PASS', id, width, 'banner, preview, full list, rules and dismiss')
  }
  assert.deepEqual(errors, [])
} finally {
  await b.close()
  server.closeAllConnections()
  server.close()
  rmSync(dataDir, { recursive: true, force: true })
}
