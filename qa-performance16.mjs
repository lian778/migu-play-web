import { chromium } from 'playwright'
import { createMiguServer } from './server.mjs'
import fs from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import assert from 'node:assert/strict'
const temp = fs.mkdtempSync(join(tmpdir(), 'migu-frames16-'))
const s = createMiguServer({
  dataDir: temp,
  ...(process.env.REPORT_DIST ? { distDir: process.env.REPORT_DIST } : {}),
})
await new Promise((r) => s.listen(0, '127.0.0.1', r))
const url = 'http://127.0.0.1:' + s.address().port + '/#'
const b = await chromium.launch({ channel: 'chrome' })
const p = await b.newPage({
  locale: 'zh-CN',
  viewport: { width: 1248, height: 902 },
  reducedMotion: 'reduce',
})
const errors = []
p.setDefaultTimeout(5500)
p.on('pageerror', (e) => {
  errors.push(e.message)
  console.error(e.message)
})
await p.route(/https:\/\//, (r) => r.abort())
const modal = p.locator('dialog[open]')
const btn = (name, q = modal) => q.getByRole('button', { name, exact: true }).click()
const capture = async (name) => {
  if (process.env.CAPTURE16)
    await p.screenshot({ path: join(process.env.CAPTURE16, name + '.jpg'), quality: 90 })
}
try {
  for (const [id, channel] of [
    ['delta', '帧率'],
    ['lol', '网络延迟'],
    ['steam1091500', 'GPU 负载'],
    ['steam1426210', '帧时间'],
  ]) {
    if (id === 'steam1426210') await p.setViewportSize({ width: 390, height: 844 })
    await p.goto(url + 'game/' + id)
    await p.locator('.theater .whiteCta').click()
    await modal
      .getByRole('button', { name: /^模拟启动/ })
      .first()
      .click()
    if (id === 'lol') await btn('打开局内助手')
    const hud = modal.locator(id === 'lol' ? '.panel18' : '.perf16')
    await hud.waitFor()
    await p.waitForFunction(
      () => document.querySelector('.simStage13 > img,.matchView18 img')?.naturalWidth > 0,
    )
    await capture('live-' + id)
    await btn('展开性能明细')
    await btn('查看帧时间')
    const graph = hud.locator('.osdGraph16 path').last()
    const path = await graph.getAttribute('d')
    await p.waitForTimeout(560)
    assert.notEqual(path, await graph.getAttribute('d'))
    await btn('暂停回放')
    const frozen = await graph.getAttribute('d')
    await p.waitForTimeout(400)
    assert.equal(frozen, await graph.getAttribute('d'))
    await hud.locator('.osdNumbers16').evaluate((n) => {
      if (n.scrollWidth > n.clientWidth + 1) throw Error('悬浮窗溢出')
    })
    await capture('hud-' + id)
    if (id === 'lol') await p.keyboard.press('Escape')
    else await btn('关闭悬浮窗')
    assert.equal(await hud.isVisible(), false)
    if (id === 'lol') await p.keyboard.press('Alt+g')
    else await btn('性能悬浮窗')
    await btn('退出游戏')
    const report = modal.locator('.recapBody13')
    await report.waitFor()
    if (id === 'lol') await report.locator('.perf21 summary').click()
    assert.match(await modal.innerText(), /示例数据/)
    assert.match(await report.innerText(), /1% Low/)
    assert.match(await report.innerText(), /平均帧时间/)
    assert.equal(await report.locator('.channels16 [aria-pressed=true]').innerText(), channel)
    await btn('帧时间')
    await report.getByRole('slider').press('End')
    assert.match(await report.locator('.cursor13').innerText(), /ms/)
    await report.locator('.focus16 button').click()
    await capture('recap-' + id)
    assert(await modal.evaluate((d) => d.scrollWidth <= d.clientWidth + 1))
    const stats = await report.locator('.stats13 div:first-child dd').innerText()
    await btn('查看完整报告')
    await p.locator('.reportHead13').waitFor()
    await p.reload()
    await p.locator('.reportHead13').waitFor()
    await btn('性能报告', p)
    assert(
      (await p.locator('.facts13').innerText()).includes(stats.replace(/\s/g, '').replace('FPS', ' FPS')),
    )
    console.log('PASS', id, channel, stats)
  }
  await p.setViewportSize({ width: 1248, height: 902 })
  await p.goto(url + 'game/delta')
  await p.locator('.dock8 [aria-label="启动设置"]').click()
  await btn('启动流程')
  const record = modal.getByRole('switch', { name: '自动录屏' })
  await record.click()
  await modal.getByRole('switch', { name: '游戏加速' }).click()
  await btn('保存并运行')
  for (const on of [true, false]) {
    if (!on) await record.click()
    const boost = modal.getByRole('switch', { name: '游戏加速' })
    if (!on && (await boost.count())) await boost.click()
    const accelerating = !!(await boost.count()) && (await boost.getAttribute('aria-checked')) === 'true'
    await btn('继续启动')
    await modal
      .getByRole('button', { name: /^模拟启动/ })
      .first()
      .click()
    await modal.locator('.perf16').waitFor()
    assert.equal((await modal.innerText()).includes('录屏演示中'), on)
    assert.equal((await modal.innerText()).includes('加速中 · 演示'), accelerating)
    if (on) await capture('live-plan')
    await btn('退出游戏')
    await modal.locator('.recapBody13').waitFor()
    assert.equal((await modal.innerText()).includes('录屏演示已结束，未生成视频'), on)
    assert.equal((await modal.innerText()).includes('加速演示已结束'), accelerating)
    console.log('PASS', '录屏', on, '加速', accelerating)
    if (on) await btn('再玩一局')
  }
  assert.deepEqual(errors, [])
} finally {
  await b.close()
  s.closeAllConnections()
  s.close()
  fs.rmSync(temp, { recursive: true, force: true })
}
