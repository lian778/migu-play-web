// One player, multiple rounds. Isolate billing, event and preference data.
import { chromium } from 'playwright'
import { createMiguServer } from './server.mjs'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import assert from 'node:assert/strict'

const dataDir = mkdtempSync(join(tmpdir(), 'round201-'))
const server = createMiguServer({ dataDir, distDir: process.env.MIGU_TEST_DIST })
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
const browser = await chromium.launch({ channel: 'chrome' })
const p = await browser.newPage({
  locale: 'zh-CN',
  viewport: { width: 1248, height: 902 },
  reducedMotion: 'reduce',
})
const errors = []
p.on('pageerror', (e) => errors.push(e.message))
p.setDefaultTimeout(6500)
await p.route('https://**/*', (r) => r.abort())
const panel = p.locator('.panel18')
const recap = p.locator('.recapBody13')
const submit = recap.locator('.submit18')
const sheet = p.locator('.ev17-sheet')
const button = (name, scope = panel) => scope.getByRole('button', { name, exact: true })
const check = (ok, msg) => {
  if (!ok) errors.push(msg)
}
async function launch(id) {
  await p.goto('http://127.0.0.1:' + server.address().port + '/#game/' + id)
  await p.locator('.theater .whiteCta').click()
  await p.getByRole('button', { name: /^模拟启动/ }).first().click()
  if (id === 'lol' || id === 'val') await p.locator('.bubble18').click()
}
async function closeReport() {
  await recap.waitFor()
  await p.keyboard.press('Escape')
  await recap.waitFor({ state: 'hidden' })
}
try {
  await launch('val')
  await button('演示三次击杀').click()
  await button('准星').click()
  const sight = panel.locator('.sights18 button').nth(1)
  await sight.click()
  await button('保存准星').click()
  await button('退出游戏').click()
  await submit.click()
  await button('提交模拟战绩', sheet).click()
  await sheet.getByText(/模拟网费已到账/).first().waitFor()
  await button('关闭', sheet).click()
  const first = await submit.innerText()
  check(first.includes('模拟网费已到账'), first)
  await closeReport()

  await launch('val')
  await panel.getByText('本期奖励已领取').waitFor()
  await button('准星').click()
  check(await p.locator('.crossCenter18').isVisible(), 'saved reticle missing')
  check((await sight.getAttribute('aria-pressed')) === 'true', 'reticle not selected')
  await button('退出游戏').click()
  const second = await submit.innerText()
  check(second.includes('本局未达标') && second.includes('本期已领取'), second)
  await closeReport()

  await launch('lol')
  await button('计时').click()
  await button('5 分钟').click()
  await button('开始计时').click()
  await button('战绩').click()
  await button('计时').click()
  check((await button('5 分钟').getAttribute('aria-pressed')) === 'true', 'timer preset reset')
  await button('退出游戏').click()
  await closeReport()

  await launch('delta')
  const stamp = await p.locator('.osdLegend16 button').innerText()
  check(/^00:0/.test(stamp), 'replay started at ' + stamp)
  assert.deepEqual(errors, [])
  console.log('PASS: award per match, saved reticle, timer persistence, replay origin')
} finally {
  await browser.close()
  server.closeAllConnections()
  server.close()
  rmSync(dataDir, { recursive: true, force: true })
}
