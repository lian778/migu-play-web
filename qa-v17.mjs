import { chromium } from 'playwright'
import { createMiguServer } from './server.mjs'
import fs from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import assert from 'node:assert/strict'
const dir = fs.mkdtempSync(join(tmpdir(), 'mine17-')),
  out = process.env.SHOTS17 || join(tmpdir(), 'mg-shots17')
fs.mkdirSync(out, { recursive: true })
const server = createMiguServer({ dataDir: dir })
await new Promise((r) => server.listen(0, '127.0.0.1', r))
const base = 'http://127.0.0.1:' + server.address().port + '/#'
const chrome = await chromium.launch({ channel: 'chrome' }),
  errors = []
try {
  const p = await chrome.newPage({
    locale: 'zh-CN',
    reducedMotion: 'reduce',
    viewport: { width: 1440, height: 940 },
  })
  p.setDefaultTimeout(6200)
  p.on('pageerror', (e) => {
    errors.push(e.message)
    console.log(e.message)
  })
  p.on('dialog', (d) => d.accept())
  await p.route('https://**/*', (r) => r.abort())
  const go = async (id) => {
    await p.goto(base + id)
    await p.locator('main').waitFor()
    await p.waitForTimeout(450)
  }
  const btn = (name, within = p) => within.getByRole('button', { name, exact: true }).first().click()
  const modal = p.locator('dialog[open]')
  const shot = async (label) => {
    await p.waitForTimeout(180)
    await p.screenshot({ path: join(out, label + '.jpg'), quality: 89 })
    assert(
      await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
      label + ' overflow',
    )
  }
  const synced = () => p.locator('.sync17.ok').first().waitFor()
  const openBilling = async () => {
    await synced()
    await p.locator('.sync17.ok').first().click()
    await modal.locator('.seat17').waitFor()
  }
  const edit = async (game) => {
    await p.getByLabel('为游戏添加配置').selectOption(game)
    await modal.locator('.editGame17').waitFor()
  }
  try {
    for (const id of [
      'home',
      'services',
      'mall/play',
      'game/lol',
      'game/steam1091500',
      'perks',
      'space',
      'space/account',
      'space/rewards',
      'space/windows',
      'space/games',
    ]) {
      await go(id)
      await shot(id.replace('/', '-'))
    }
    await openBilling()
    const member = await modal.locator('.seat17 span').innerText(),
      seat = await modal.locator('.seat17 b').innerText()
    await p.keyboard.press('Escape')
    await edit('val')
    await modal.getByLabel('鼠标 DPI').fill('1250')
    await modal.getByLabel('游戏灵敏度').fill('0.33')
    await modal.getByLabel('分辨率').selectOption('1440p')
    await shot('edit')
    await btn('启动流程', modal)
    await modal.getByRole('switch', { name: '自动录屏' }).click()
    await btn('保存设置', modal)
    await synced()
    await edit('steam1091500')
    assert.equal(await modal.getByLabel('鼠标 DPI').count(), 0)
    await modal.getByLabel('画质').selectOption('高画质')
    await btn('保存设置', modal)
    await synced()
    await shot('configs')
    await openBilling()
    let lost = false
    await p.route('**/api/billing17', async (r) => {
      if (!lost && r.request().method() === 'POST' && r.request().postDataJSON().type === 'move') {
        lost = true
        const response = await r.fetch()
        assert.equal(response.status(), 200)
        return r.abort()
      }
      return r.continue()
    })
    await btn('模拟换机', modal)
    await p.waitForURL(/#space$/)
    await openBilling()
    assert(lost)
    assert.equal(await modal.locator('.seat17 span').innerText(), member)
    assert.notEqual(await modal.locator('.seat17 b').innerText(), seat)
    await shot('billing')
    await p.keyboard.press('Escape')
    await btn('游戏设置', p.locator('.my17 .rail17'))
    await edit('val')
    assert.equal(await modal.getByLabel('鼠标 DPI').inputValue(), '1250')
    assert.equal(await modal.getByLabel('游戏灵敏度').inputValue(), '0.33')
    assert.equal(await modal.getByLabel('分辨率').inputValue(), '1440p')
    await btn('启动流程', modal)
    assert.equal(await modal.getByRole('switch', { name: '自动录屏' }).getAttribute('aria-checked'), 'true')
    await p.keyboard.press('Escape')
    await edit('steam1091500')
    assert.equal(await modal.getByLabel('画质').inputValue(), '高画质')
    await p.keyboard.press('Escape')
    console.log('PASS independent game configs, same member after lost move response')
    for (const width of [766, 390]) {
      await p.setViewportSize({ width, height: 864 })
      for (const id of ['services', 'space', 'space/account', 'space/windows', 'space/games']) {
        await go(id)
        await shot(width + '-' + id.replace('/', '-'))
      }
      await edit('val')
      await shot(width + '-edit')
      await p.keyboard.press('Escape')
    }
    await openBilling()
    await btn('下机', modal)
    await btn('确认下机', modal)
    await btn('模拟新会员上机')
    await p.locator('.home').waitFor()
    await go('space/games')
    await openBilling()
    assert.notEqual(await modal.locator('.seat17 span').innerText(), member)
    await p.keyboard.press('Escape')
    await edit('val')
    assert.equal(await modal.getByLabel('鼠标 DPI').inputValue(), '')
    await p.keyboard.press('Escape')
    await p.setViewportSize({ width: 1280, height: 870 })
    await go('services')
    await p
      .getByRole('button', { name: /游戏加速/ })
      .first()
      .click()
    await modal.getByRole('combobox').selectOption('cs2')
    await modal
      .getByRole('button', { name: /模拟支付/ })
      .first()
      .click()
    await btn('模拟服务商履约', modal)
    await modal.getByText(/已收到模拟服务回执/).waitFor()
    await btn('我的订单', modal)
    await p.waitForURL(/mall\/orders$/)
    await p.getByText('游戏加速器', { exact: true }).first().waitFor({ state: 'attached' })
    await shot('orders')
    console.log('PASS tools to boost receipt and single order list')
    assert.deepEqual(errors, [])
    console.log('PASS responsive pages, logout and fresh member isolation')
  } catch (e) {
    await p.screenshot({ path: join(out, 'error.jpg') })
    throw e
  }
} finally {
  await chrome.close()
  server.closeAllConnections()
  server.close()
  fs.rmSync(dir, { recursive: true, force: true })
}
