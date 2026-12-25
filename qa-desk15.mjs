import { chromium } from 'playwright'
import { createMiguServer } from './server.mjs'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import assert from 'node:assert/strict'

const dataDir = mkdtempSync(join(tmpdir(), 'desk15-'))
const server = createMiguServer({ dataDir, distDir: resolve(process.env.DESK_DIST || 'dist') })
await new Promise((r) => server.listen(0, '127.0.0.1', r))
const base = 'http://127.0.0.1:' + server.address().port + '/'
const browser = await chromium.launch({ channel: 'chrome' })
const p = await browser.newPage({ locale: 'zh-CN', reducedMotion: 'reduce' })
const errors = []
p.on('pageerror', (e) => {
  errors.push(e.message)
  console.error('Page failed', e.message)
})
await p.route('**/*', (r) => (r.request().url().startsWith(base) ? r.continue() : r.abort()))
p.setDefaultTimeout(3800)
const bar = p.locator('.desk15'),
  modal = p.locator('dialog[open]')
const btn = (name, loc = modal) => loc.getByRole('button', { name, exact: true }).click()
const q = async (text) => {
  await p.keyboard.press('Control+k')
  const input = modal.locator('input[type=search],input').first()
  await input.fill(text)
  await input.press('Enter')
}
const go = async (s) => {
  await p.goto(base + '#' + s, { waitUntil: 'domcontentloaded' })
  await p.waitForTimeout(270)
}
const apps = ['steam', 'wegame', 'epic', 'ea', 'battle']
try {
  await go('home')
  await bar.waitFor()
  for (const [width, height] of [
    [1920, 1080],
    [1366, 768],
    [1248, 902],
    [766, 902],
    [390, 844],
  ]) {
    await p.setViewportSize({ width, height })
    await p.waitForTimeout(180)
    const info = await bar.evaluate((node) => ({
      y: node.getBoundingClientRect().bottom,
      overflow: document.documentElement.scrollWidth - innerWidth,
      visible: [...node.querySelectorAll('.d9-links')].map((el) => el.scrollWidth - el.clientWidth),
      icons: [...node.querySelectorAll('img')].map((i) => i.naturalWidth),
    }))
    console.log(width, info)
    if (process.env.DESK_PREVIEW)
      await bar.screenshot({ path: join(process.env.DESK_PREVIEW, width + '.png') })
    assert.equal(info.overflow, 0)
    assert(info.icons.length === 5 && info.icons.every((n) => n > 0))
    if (width >= 1248) {
      assert(info.y <= height)
      assert(info.visible.every((n) => n <= 1))
    }
  }
  await p.setViewportSize({ width: 1366, height: 768 })
  for (const id of apps) {
    await bar.locator('[data-shortcut="' + id + '"]').click()
    await modal.getByText('尝试打开', { exact: true }).waitFor()
    assert.equal(await modal.getByRole('link', { name: '打开官网' }).count(), 1)
    const change = (value) => modal.locator('select').selectOption(value)
    for (const state of ['absent', 'disabled']) {
      await change(state)
      assert.equal(await modal.locator('.d9-actions button.d9-primary').count(), 0)
    }
    await change('installed')
    await btn('模拟打开客户端')
    await modal.getByText(/已收到客户端启动回执/).waitFor()
    await btn('模拟切到前台')
    await modal.getByText(/已将应用窗口切到前台/).waitFor()
    await btn('关闭')
  }
  console.log('五个平台 · 状态演练通过')
  await btn('全部本地应用', bar)
  await modal.getByRole('searchbox').fill('橘子')
  await modal.getByRole('button', { name: 'Origin / EA app', exact: true }).waitFor()
  await modal.getByRole('searchbox').fill('')
  await btn('上移Epic')
  await btn('隐藏暴雪战网')
  await btn('关闭')
  await p.reload()
  await bar.waitFor()
  assert.deepEqual(
    await bar
      .locator('.desk15-group [data-shortcut]')
      .evaluateAll((nodes) => nodes.map((n) => n.dataset.shortcut)),
    ['steam', 'epic', 'wegame', 'ea'],
  )
  await btn('全部本地应用', bar)
  await btn('恢复默认')
  await btn('关闭')
  await btn('全部游戏工具', bar)
  await btn('网络检测')
  await btn('开始检测')
  await modal.getByText(/菜单服务可达/).waitFor()
  await btn('关闭')
  console.log('全部、搜索、隐藏、排列、恢复、网络检查通过')
  for (const [keyword, name] of [
    ['打开 Steam', 'Steam'],
    ['打开WeGame', 'WeGame'],
    ['Epic', 'Epic'],
    ['暴雪', '暴雪战网'],
    ['战网', '暴雪战网'],
    ['Battle.net', '暴雪战网'],
    ['Origin', 'Origin / EA app'],
    ['orign', 'Origin / EA app'],
    ['橘子', 'Origin / EA app'],
    ['EA', 'Origin / EA app'],
  ]) {
    await q(keyword)
    await p.getByRole('dialog', { name, exact: true }).waitFor()
    await btn('关闭')
  }
  await q('游戏报告')
  await p.waitForURL('**/#reports')
  await q('安装仁王2')
  await p.waitForURL('**/#space/install')
  await p.locator('[data-pool-id="steam1325200"]').waitFor()
  await q('仁王2游戏成就')
  await p.waitForURL('**/#records/steam1325200')
  await p.getByText('暂无这款游戏的游玩记录和成就。').waitFor()
  await q('我们五个人，只剩四十分钟')
  await p.waitForURL('**/#lobby')
  console.log('工具、别名、安装、组局、单款空态通过')
  await go('records')
  await btn('关联游戏库', p)
  await btn('Steam 关联', modal)
  await modal.locator('input[type=file]').setInputFiles({
    name: 'local.json',
    mimeType: 'application/json',
    buffer: Buffer.from(
      JSON.stringify({ response: { games: [{ appid: 1426210, playtime_forever: 59940 }] } }),
    ),
  })
  await p.getByRole('switch', { name: '同时保留游玩时长' }).click()
  await btn('确认导入')
  await btn('关闭')
  await go('records/steam1426210')
  await p.locator('main').getByText('999 小时', { exact: true }).waitFor()
  assert(!(await p.locator('main').innerText()).includes('11.1 小时'))
  await p.locator('.rc-page .rc-brief').click()
  await btn('移除关联')
  await btn('确认移除')
  await btn('关闭')
  await p.getByText('暂无这款游戏的游玩记录和成就。').waitFor()
  assert(!/(11\.1|999|223\.4) 小时/.test(await p.locator('main').innerText()))
  await btn('查看模拟战绩', p)
  await p.locator('.rc-log').first().waitFor()
  console.log('999 小时导入及解绑正确，模拟战绩需手动查看')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  server.closeAllConnections()
  server.close()
  rmSync(dataDir, { recursive: true, force: true })
}
