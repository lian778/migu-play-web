import { fixture202 } from './tools/voice-fixture202.mjs'
import { chromium } from 'playwright'
import { createMiguServer } from './server.mjs'
import { mkdtempSync, rmSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import assert from 'node:assert/strict'
const dataDir = mkdtempSync(join(tmpdir(), 'migu20-tests-'))
const s = createMiguServer({ dataDir, speaker: fixture202() })
await new Promise((r) => s.listen(0, '127.0.0.1', r))
const base = 'http://127.0.0.1:' + s.address().port + '/#'
const browser = await chromium.launch({ channel: 'chrome' })
const p = await browser.newPage({
  viewport: { width: 1440, height: 900 },
  locale: 'zh-CN',
  reducedMotion: 'reduce',
})
const errors = []
p.on('pageerror', (e) => errors.push(String(e)))
p.setDefaultTimeout(6200)
const L = (selector) => p.locator(selector)
const button = (name, container = p) => container.getByRole('button', { name, exact: true })
const sheet = L('.milaPanel20')
const say = async (q) => {
  await sheet.locator('input').fill(q)
  await sheet.locator('input').press('Enter')
}
const close = () => button('关闭', sheet).click()
const cta = () => L('.milaCta20').click()
const audioCheck = async (key) => p.waitForFunction((k) => window.heard20.at(-1) === k, key)
const shot = async (name) => {
  await p.waitForTimeout(220)
  const overflow = await p.evaluate(() =>
    [
      document.documentElement,
      ...document.querySelectorAll('dialog[open],.st-head19,.recapMila20,.milaInputs20'),
    ]
      .filter((e) => e.scrollWidth > e.clientWidth + 2)
      .map((e) => [e.className, e.scrollWidth, e.clientWidth]),
  )
  assert.deepEqual(overflow, [], name)
  if (process.env.MILA_SHOTS) {
    mkdirSync(process.env.MILA_SHOTS, { recursive: true })
    await p.screenshot({ path: join(process.env.MILA_SHOTS, name + '.jpg'), quality: 95 })
  }
}
try {
  await p.route('https://**/*', (r) => r.abort())
  let recapRequests = 0
  p.on('request', (req) => {
    if (
      req.url().endsWith('/api/mila-voice') &&
      req.postDataJSON()?.kind === 'recap21' &&
      req.postDataJSON()?.kills === 20
    )
      recapRequests++
  })
  await p.addInitScript(() => {
    window.heard20 = []
    const Audio = window.Audio
    window.Audio = class extends Audio {
      constructor(src) {
        super(src)
        this.addEventListener('playing', () => window.heard20.push(src.split('/').pop().split('.')[0]))
      }
    }
  })
  await p.goto(base + 'home')
  await L('.callMila20').waitFor()
  await shot('01_home')
  await L('.callMila20').click()
  await sheet.waitFor()
  assert.deepEqual(await p.evaluate(() => window.heard20), [])
  await button('开启米辣语音', sheet).click()
  await audioCheck('hi')
  await shot('02_meet')
  await say('米辣，三角洲有什么礼包？')
  await audioCheck('gift')
  assert.match(await sheet.innerText(), /改枪/)
  await shot('03_gift')
  await cta()
  await audioCheck('sent')
  assert.match(await sheet.innerText(), /礼包到手/)
  await shot('04_received')
  await cta()
  await button('我的礼包', L('dialog.reward10')).click()
  await sheet.waitFor({ state: 'hidden' })
  await L('#discover').waitFor()
  await p.goto(base + 'game/delta')
  await L('.spotActions .giftButton20[data-stage="ready"]').waitFor()
  await p.reload()
  await L('.spotActions .giftButton20[data-stage="ready"]').waitFor()
  console.log('PASS 首次静音、角色入口、中文语音播放、跨游戏送礼、钱包联动、刷新保持')
  await p.goto(base + 'game/steam2358720')
  await L('.reviewHint20').waitFor()
  await shot('05_reviewHint')
  const y = await L('.reviewHint20').evaluate((el) => {
    const y = el.parentElement.offsetHeight
    el.hidden = true
    el.style.display = 'none'
    const changed = el.parentElement.offsetHeight - y
    el.hidden = false
    el.style.display = ''
    return changed
  })
  assert.equal(y, 0)
  await L('.reviewHint20').click()
  await audioCheck('review')
  assert.equal(await L('.reviewList20>a').count(), 3)
  assert.match(
    await L('.reviewList20>a').first().getAttribute('href'),
    /steamcommunity\.com\/profiles\/\d+\/recommended\/2358720/,
  )
  await shot('06_reviews')
  await say('无畏契约的差评')
  await audioCheck('noReview')
  assert.equal(await L('.reviewList20').count(), 0)
  await say('我这把打得怎么样')
  await sheet.locator('.speak20.on').waitFor({ timeout: 30000 })
  assert.match(await sheet.locator('h2').innerText(), /22杀/)
  await shot('07_sharpshooter')
  await cta()
  await sheet.locator('.speak20.on').waitFor({ timeout: 30000 })
  assert.match(await sheet.innerText(), /换个架枪位/)
  await say('找队友')
  await cta()
  await p.getByText('找人一起玩', { exact: true }).waitFor()
  await p.keyboard.press('Escape')
  await p.goto(base + 'game/val')
  await L('.roastBtn20').waitFor()
  assert.equal(await L('.reviewHint20').count(), 0)
  const rows = L('.st-match19')
  await shot('08_val')
  await rows.nth(1).click()
  await L('.roastBtn20').click()
  assert.match(await sheet.innerText(), /216 ACS/)
  await close()
  await L('.st-actions19 select').selectOption({ label: '源工重镇' })
  await L('.roastBtn20').click()
  assert.match(await sheet.innerText(), /只有这一场/)
  await close()
  console.log('PASS 差评零增高、来源可追溯、缺失态、战绩选择和单场样本、组队')
  await L('.theater .whiteCta').click()
  await p
    .getByRole('button', { name: /^模拟启动/ })
    .first()
    .click()
  await L('.bubble18').click()
  await button('演示三次击杀', L('.panel18')).click()
  await button('退出游戏', L('.panel18')).click()
  await L('.recapMila20').waitFor()
  await L('.recapMila20 .speak20.on').waitFor({ timeout: 30000 })
  assert.match(await L('.recapMila20').innerText(), /20 杀/)
  await shot('09_result')
  await L('.recapMila20>button').first().click()
  assert.match(await sheet.innerText(), /278 ACS/)
  await shot('10_post')
  assert.equal(recapRequests, 1)
  await button('关闭米辣语音', sheet).click()
  await close()
  await p.locator('dialog.recap13').getByRole('button', { name: '查看完整报告' }).click()
  await L('.recapMila20').waitFor()
  assert.match(await L('.recapMila20 small + b').innerText(), /20杀/)
  console.log('PASS 退游触发、20 杀彩蛋、完整报告复看')
  for (const width of [1920, 1248, 980, 766, 590, 390, 320]) {
    await p.setViewportSize({ width, height: width === 980 ? 740 : 858 })
    await p.goto(base + 'game/cs2')
    await L('.reviewHint20').waitFor()
    await shot('detail-' + width)
    const covered = await L('.reviewHint20').evaluate((el) => {
      const a = el.getBoundingClientRect()
      return [
        ...document.querySelectorAll(
          '.detail .mediaControls button,.top button,.detail h1,.detail .spotActions button',
        ),
      ].some((x) => {
        const b = x.getBoundingClientRect()
        return a.x < b.right && b.x < a.right && a.y < b.bottom && b.y < a.bottom
      })
    })
    assert.equal(covered, false, 'overlap ' + width)
    await L('.reviewHint20').click()
    await shot('reviews-' + width)
    await say('三角洲战绩')
    await shot('roast-' + width)
    assert.match(await sheet.innerText(), /净收益/)
    await close()
  }
  await p.setViewportSize({ width: 1440, height: 900 })
  await p.goto(base + 'records')
  await L('.libraryMila20').click()
  assert.match(await sheet.innerText(), /黑神话：悟空占了 3 小时 52 分/)
  await shot('11_hours')
  await close()
  await button('WeGame', L('.rc-routing')).click()
  await L('.libraryMila20').click()
  assert.match(await sheet.innerText(), /2 款并列第一/)
  await close()
  await button('近 30 天', L('.rc-activity')).click()
  await L('.libraryMila20').click()
  assert.match(await sheet.innerText(), /4 小时 25 分/)
  await close()
  console.log('PASS 游戏时长点评跟随平台和时长周期，并列第一按实际显示')
  assert.deepEqual(errors, [])
  console.log('PASS 7 种宽度、无页面异常')
} finally {
  await browser.close()
  s.closeAllConnections()
  s.close()
  rmSync(dataDir, { recursive: true, force: true })
}
