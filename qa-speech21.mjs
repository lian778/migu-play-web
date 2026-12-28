// Run after a build. SPEECH21_DIR requests real local PCM for listening tests, not the fixture.
import { chromium } from 'playwright'
import { createMiguServer } from './server.mjs'
import { fixture202 } from './tools/voice-fixture202.mjs'
import { mkdtempSync, rmSync, mkdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import assert from 'node:assert/strict'
const real = process.env.SPEECH21_DIR
if (real) mkdirSync(real, { recursive: true })
const dataDir = mkdtempSync(join(tmpdir(), 'migu-speech21-'))
const server = createMiguServer({
  dataDir,
  distDir: process.env.MIGU_TEST_DIST,
  ...(real ? {} : { speaker: fixture202() }),
})
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
const base = 'http://127.0.0.1:' + server.address().port + '/'
const browser = await chromium.launch({ channel: 'chrome' })
const page = await browser.newPage({ viewport: { width: 1248, height: 902 }, locale: 'zh-CN' })
page.setDefaultTimeout(12000)
const errors = [],
  requests = []
page.on('pageerror', (e) => errors.push(e.message))
page.on('request', (req) => {
  if (req.url().endsWith('/api/mila-voice') && req.postDataJSON().kind === 'recap21')
    requests.push(req.postDataJSON())
})
await page.route('https://**/*', (r) => r.abort())
await page.addInitScript(() => {
  const start = AudioBufferSourceNode.prototype.start
  window.pieces21 = []
  AudioBufferSourceNode.prototype.start = function (...args) {
    window.pieces21.push(this.context)
    return start.apply(this, args)
  }
})
const q = (sel) => page.locator(sel)
const button = (name) => q('.panel18').getByRole('button', { name, exact: true })
const voice = q('.recapMila20 .speak20.on')
const shot = async (name) => {
  if (real) await page.screenshot({ path: join(real, name + '.jpg'), quality: 95, animations: 'disabled' })
}
async function listen(name, action) {
  const before = requests.length
  const pcm = page.waitForResponse(
    (r) => r.url().endsWith('/api/mila-voice') && r.request().postDataJSON().kind === 'recap21',
    { timeout: 40000 },
  )
  await action()
  const response = await pcm
  assert.equal(response.status(), 200)
  assert.equal(response.headers()['x-migu-voice'], 'pcm-s16le-24000')
  await voice.waitFor({ timeout: 30000 })
  assert.equal(requests.length, before + 1)
  console.log(name, await q('.recapMila20 small + b').innerText())
  await shot(name)
  const bytes = await response.body()
  assert.ok(bytes.length > 1000)
  if (real) {
    assert.ok(bytes.some((x) => x > 0))
    writeFileSync(join(real, name + '.pcm'), bytes)
  }
  assert.ok(await page.evaluate(() => window.pieces21.length > 0))
}
try {
  for (const game of ['val', 'lol']) {
    await page.goto(base + '#game/' + game)
    await q('.theater .whiteCta').click()
    await q('.auto21').waitFor()
    if (game === 'val') {
      assert.equal(await q('.auto21').getAttribute('aria-checked'), 'false')
      await q('.auto21').click()
    }
    assert.equal(await q('.auto21').getAttribute('aria-checked'), 'true')
    await shot(game + '-start')
    await page
      .getByRole('button', { name: /^模拟启动/ })
      .first()
      .click()
    await q('.bubble18').click()
    await q('.resultChoices21')
      .getByRole('button', { name: game === 'val' ? '19 杀' : '五杀', exact: true })
      .click()
    await listen(game + '-exit', () => button('退出游戏').click())
    const first = requests.at(-1)
    assert.equal(first.activity.submitted, false)
    await listen(game + '-confirm', () => q('.claim21').click())
    assert.equal(requests.at(-1).activity.submitted, true)
    assert.equal(requests.at(-1).activity.status, game === 'lol' ? 'paid' : 'open')
    if (game === 'val') {
      await q('.again21').click()
      await q('.bubble18').click()
      await page.waitForFunction(() => window.pieces21.every((ctx) => ctx.state === 'closed'))
      await q('.resultChoices21').getByRole('button', { name: '23 杀', exact: true }).click()
      await listen('val-win', () => button('退出游戏').click())
      await listen('val-paid', () => q('.claim21').click())
      await q('.board21 .link21').click()
      await q('.ev17-sheet').waitFor()
      assert.equal(await q('.ev17-sheet').getByText('提交模拟战绩', { exact: true }).count(), 0)
      await page.keyboard.press('Escape')
      await q('.ev17-sheet').waitFor({ state: 'hidden' })
    } else {
      await q('.recapMila20 .audioToggle20').click()
      await page.waitForFunction(() => window.pieces21.every((ctx) => ctx.state === 'closed'))
      await q('.again21').click()
      await q('.bubble18').click()
      await button('退出游戏').click()
      await q('.recapMila20').waitFor()
      await page.waitForTimeout(500)
      assert.equal(await voice.count(), 0)
      assert.equal(requests.length, 6)
    }
    await page.keyboard.press('Escape')
    await q('.result21').waitFor({ state: 'hidden' })
  }
  assert.deepEqual(errors, [])
  console.log('PASS: opt-in, receipt changes, live playback, replay interruption, board, mute')
} finally {
  await browser.close()
  server.closeAllConnections()
  server.close()
  rmSync(dataDir, { recursive: true, force: true })
}
