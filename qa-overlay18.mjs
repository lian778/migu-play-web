import { chromium } from 'playwright'
import { createMiguServer } from './server.mjs'
import fs from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import assert from 'node:assert/strict'
const temp = fs.mkdtempSync(join(tmpdir(), 'overlay18-'))
const server = createMiguServer({ dataDir: temp })
await new Promise((r) => server.listen(0, '127.0.0.1', r))
const url = 'http://127.0.0.1:' + server.address().port + '/#'
const b = await chromium.launch({ channel: 'chrome' })
const p = await b.newPage({
  locale: 'zh-CN',
  viewport: { width: 1440, height: 900 },
  reducedMotion: 'reduce',
  permissions: ['clipboard-read', 'clipboard-write'],
})
const errors = []
p.setDefaultTimeout(5900)
p.on('pageerror', (e) => {
  errors.push(e.message)
  console.error(e.message)
})
p.on('response', (r) => {
  if (r.status() >= 400 && r.url().startsWith(url.split('#')[0])) console.log(r.url(), r.status())
})
if (!process.env.FILM18) await p.route('https://**/*', (r) => r.abort())
const shot = async (name) => {
  if (process.env.SHOTS18) await p.screenshot({ path: join(process.env.SHOTS18, name + '.jpg'), quality: 90 })
  const overflow = await p.evaluate(() =>
    [document.documentElement, ...document.querySelectorAll('.panel18,.trayBody18,.scene18')]
      .filter((el) => el.scrollWidth > el.clientWidth + 2)
      .map((e) => e.className),
  )
  assert.deepEqual(overflow, [], name + ' 横向溢出')
}
const click = (text, where = p) => where.getByRole('button', { name: text, exact: true }).click()
const scene = p.locator('.scene18')
const panel = scene.locator('.panel18')
const bubble = scene.locator('.bubble18')
const key = () => p.keyboard.press('Alt+g')
async function start(id) {
  await p.goto(url + 'game/' + id)
  await p.locator('.theater .whiteCta').waitFor()
  await p.waitForTimeout(350)
  await shot(id + '-detail-' + p.viewportSize().width)
  await p.locator('.theater .whiteCta').click()
  const launch = p
    .locator('dialog[open]')
    .getByRole('button', { name: /^模拟启动/ })
    .first()
  await launch.waitFor()
  await shot(id + '-launch-' + p.viewportSize().width)
  await launch.click()
  await bubble.waitFor()
  if (process.env.FILM18) {
    const v = p.locator('.matchView18 video')
    await p
      .waitForFunction(
        () => {
          const v = document.querySelector('.matchView18 video')
          return (v.videoWidth && v.currentTime > 0.15) || v.error
        },
        null,
        { timeout: 12000 },
      )
      .catch(() => {})
    console.log(id, await v.evaluate((v) => [v.videoWidth, v.currentTime, v.error?.message]))
  }
  await shot(id + '-bubble-' + p.viewportSize().width)
}
try {
  await p.goto(url + 'services')
  const avatar = p.locator('aside .mine18 .user')
  await avatar.waitFor()
  const rect = await avatar.boundingBox()
  assert(rect.y > p.viewportSize().height - 95)
  assert.equal(await p.locator('aside').getByRole('button', { name: '我的', exact: true }).count(), 1)
  await avatar.click()
  await p.waitForURL('**/#space')
  await p.waitForTimeout(350)
  await shot('mine')
  await click('个人信息', p.locator('aside .mine18'))
  await p.waitForURL('**/#space/account')
  for (const id of ['val', 'lol']) {
    const val = id === 'val'
    await start(id)
    await key()
    await panel.waitFor()
    await shot(id + '-home')
    await click('固定挑战进度', panel)
    await click(val ? '演示三次击杀' : '演示一次五杀', panel)
    await panel.locator('.objMain18').click()
    await shot(id + '-challenge')
    await p.keyboard.press('Escape')
    await bubble.waitFor()
    await p.keyboard.press('Escape')
    await bubble.waitFor()
    assert.match(await scene.locator('.pill18').innerText(), val ? /20 \/ 20/ : /五杀达成/)
    await bubble.click()
    await panel.locator('.standing18').click()
    await panel.locator('.r18-tabs').waitFor()
    await shot(id + '-rank')
    await click('计分规则', panel)
    await click('返回本局', panel)
    await click('性能', panel)
    await panel.locator('.perfSelector18 button').nth(5).click()
    await click('收起后显示显卡温度', panel)
    await shot(id + '-perf')
    await key()
    await scene.getByText(/显卡温度/).click()
    await click('取消固定显卡温度', panel)
    await click('语音指令预演', panel)
    await click('显示显卡温度和帧率', panel)
    await panel.getByRole('button', { name: '查看显卡温度', pressed: true }).waitFor()
    await click('语音指令预演', panel)
    await shot(id + '-voice')
    await panel.getByRole('textbox').fill('看看我的排名')
    await p.keyboard.press('Enter')
    await panel.locator('.r18-tabs').waitFor()
    if (val) {
      await click('准星', panel)
      await panel.locator('.sights18 button').nth(1).click()
      await click('保存准星', panel)
      await shot('val-tool')
      await key()
      await scene.locator('.crossCenter18').waitFor()
    } else {
      await click('计时', panel)
      await click('用 5 秒试一下提醒', panel)
      await shot('lol-tool')
      await key()
      await scene.getByText('时间到了').waitFor({ timeout: 7000 })
    }
    await shot(id + '-pinned')
    await key()
    await click('服务', panel)
    assert.ok((await panel.locator('.partyRow18').count()) >= 2)
    for (const i of [0, 1]) await panel.locator('.party18').nth(i).locator('button').first().click()
    await shot(id + '-services')
    await click('退出游戏', panel)
    const recap = p.locator('.recapBody13')
    await recap.waitFor()
    assert.equal(await recap.locator('.held18').count(), 2)
    await shot(id + '-recap')
    await recap.locator('.submit18').click()
    const event = p.locator('.ev17-sheet')
    await event.waitFor()
    await shot(id + '-receipt')
    await click('提交模拟战绩', event)
    await event
      .getByText(/模拟网费已到账/)
      .first()
      .waitFor()
    await shot(id + '-reward')
    await click('关闭', event)
    await click('查看完整报告', recap)
    await p.locator('.report13').waitFor()
    await p.reload()
    await p.locator('.report13 .held18').first().waitFor()
    await shot(id + '-report')
    await p.locator('.held18').first().click()
    await p.waitForURL('**/#mall/play/' + id + '/*')
    await p.goBack()
    await p.locator('.held18').nth(1).click()
    await p.waitForURL('**/#mall/rent/' + id + '/*')
    console.log(id, '局内快捷键、性能、榜单、游戏工具、活动结算和赛后服务通过')
  }
  for (const width of [766, 390]) {
    await p.setViewportSize({ width, height: 820 })
    await start(width === 766 ? 'val' : 'lol')
    await bubble.click()
    await shot(width + '-opened')
    await click('服务', panel)
    await shot(width + '-services')
    await click('返回游戏', panel)
    await click('退出游戏', scene)
    await click('返回菜单', p.locator('.recapBody13'))
  }
  assert.deepEqual(errors, [])
  console.log('两种窄屏与页面异常检查通过')
} catch (err) {
  if (process.env.SHOTS18) await p.screenshot({ path: join(process.env.SHOTS18, 'error.jpg') })
  throw err
} finally {
  await b.close()
  server.closeAllConnections()
  server.close()
  fs.rmSync(temp, { recursive: true, force: true })
}
