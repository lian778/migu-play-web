// Requires a built site and local Chrome. Uses a temporary demonstration store.
import { chromium } from 'playwright'
import { createMiguServer } from './server.mjs'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
const dataDir = mkdtempSync(join(tmpdir(), 'play19-'))
const server = createMiguServer({ dataDir, distDir: process.env.MIGU_TEST_DIST })
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
const base = 'http://127.0.0.1:' + server.address().port + '/#game/'
const browser = await chromium.launch({ channel: 'chrome' })
const errors = []
const shots = process.env.SHOTS19
if (shots) mkdirSync(shots, { recursive: true })
const near = (value, expected) => assert(Math.abs(value - expected) < 2, value + ' vs ' + expected)
const button = (scope, name) => scope.getByRole('button', { name, exact: true })
const click = (scope, name) => button(scope, name).click()
async function test(width, height, id) {
  const p = await browser.newPage({
    locale: 'zh-CN',
    reducedMotion: 'reduce',
    viewport: { width, height },
    hasTouch: true,
  })
  p.setDefaultTimeout(5200)
  p.on('pageerror', (err) => errors.push(err.message))
  if (!process.env.FILM19) await p.route('https://**/*', (r) => r.abort())
  const panel = p.locator('.panel18')
  const grip = panel.locator('.panelTop18')
  const shot = async (name) => {
    if (shots) await p.screenshot({ path: join(shots, width + '-' + name + '.jpg'), quality: 92 })
    const overflow = await p.evaluate(() =>
      [
        ...document.querySelectorAll(
          '.gameShell18,.panel18,.trayTabs18,.trayBody18,.panelTop18,.kook19,.kookGuest19,.trayFoot18',
        ),
      ]
        .filter((n) => n.clientWidth + 2 < n.scrollWidth)
        .map((n) => n.className),
    )
    assert.deepEqual(overflow, [], name)
  }
  try {
    await p.goto(base + id)
    await p.locator('.theater .whiteCta').click()
    await p
      .locator('dialog[open]')
      .getByRole('button', { name: /^模拟启动/ })
      .first()
      .click()
    await p.locator('.bubble18').waitFor()
    await p.keyboard.press('Alt+g')
    await panel.waitFor()
    await shot('home')
    const box = await panel.boundingBox()
    const pad = width < 600 ? 9 : 14
    near(width - box.x - box.width, pad)
    near(box.y, (height - box.height) / 2)
    assert.equal(await p.locator('.shade18').evaluate((n) => getComputedStyle(n).backgroundImage), 'none')
    const dst = { x: pad + 17, y: pad + Math.min(17, 0.1 * (height - box.height - 2 * pad)) }
    await p.mouse.move(box.x + 72, box.y + 30)
    await p.mouse.down()
    await p.mouse.move(dst.x + 72, dst.y + 30, { steps: 6 })
    await p.mouse.up()
    const snapped = await panel.boundingBox()
    near(snapped.y, pad)
    near(snapped.x, pad)
    await shot('docked')
    await click(panel, '战绩')
    await shot('stats')
    near((await panel.boundingBox()).x, snapped.x)
    await p.keyboard.press('Escape')
    await p.locator('.bubble18').click()
    near((await panel.boundingBox()).y, pad)
    await click(panel, '复位局内助手位置')
    near((await panel.boundingBox()).x, box.x)
    near((await panel.boundingBox()).y, box.y)
    await grip.press('Shift+ArrowDown')
    near((await panel.boundingBox()).y, height - box.height - pad)
    await grip.press('Home')
    near((await panel.boundingBox()).y, box.y)
    // Chromium touch actions allow a real pointer capture drag without a native device.
    const touch = await p.context().newCDPSession(p)
    const input = (type, x, y) =>
      touch.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: type === 'touchEnd' ? [] : [{ x: Math.round(x), y: Math.round(y) }],
      })
    await input('touchStart', box.x + 86, box.y + 28)
    await input('touchMove', box.x + 86, height - box.height + 24)
    await input('touchEnd')
    near((await panel.boundingBox()).y, height - box.height - pad)
    await click(panel, '复位局内助手位置')
    await click(panel, 'KOOK 语音')
    await shot('room')
    await click(panel, '静音加入')
    await panel.getByText('已闭麦').waitFor()
    await shot('joined')
    await click(panel, '开麦')
    await click(panel, '静音 月见')
    await panel.getByText('已开麦').waitFor()
    await click(panel, '全员静音')
    assert(await button(panel, '取消静音 月见').isDisabled())
    await click(panel, '恢复声音')
    await click(panel, '取消静音 月见')
    await click(panel, '性能')
    await p.keyboard.press('Escape')
    await shot('mini')
    await click(p, '模拟闭麦')
    await click(p, '返回 KOOK 语音房')
    await panel.getByText('已闭麦').waitFor()
    await click(panel, '退出语音房')
    await button(panel, '静音加入').waitFor()
    await p.keyboard.press('Escape')
    await p.locator('.bubble18').waitFor()
    assert.equal(await p.locator('.miniVoice19').count(), 0)
    await p.locator('.bubble18').click()
    await click(panel, '语音指令预演')
    await click(panel, '打开 KOOK 语音')
    await button(panel, '静音加入').waitFor()
    await click(panel, '语音指令预演')
    await click(panel, '查一下近期战绩')
    assert.equal(await button(panel, '战绩').getAttribute('aria-pressed'), 'true')
    await p.setViewportSize({ width: 336, height: 447 })
    await shot('short')
    const small = await panel.boundingBox()
    assert(small.x >= 0 && small.y >= 0 && small.x + small.width <= 336 && small.y + small.height <= 447)
    await p.setViewportSize({ width, height })
    near((await panel.boundingBox()).x, box.x)
    if (width > 400) await p.mouse.click(5, height / 2)
    else await click(panel, '返回游戏')
    await p.locator('.bubble18').waitFor()
    await click(p, '退出游戏')
    await p.locator('.recapBody13').waitFor()
    console.log('PASS', width, id, '拖动、吸附、恢复、战绩与 KOOK 语音演示')
  } catch (e) {
    if (shots) await p.screenshot({ path: join(shots, width + '-error.jpg') })
    throw e
  } finally {
    await p.close()
  }
}
try {
  for (const size of [
    [1440, 900, 'val'],
    [1248, 902, 'lol'],
    [766, 900, 'val'],
    [390, 820, 'lol'],
    [320, 700, 'val'],
  ])
    await test(...size)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  server.closeAllConnections()
  server.close()
  rmSync(dataDir, { recursive: true, force: true })
}
