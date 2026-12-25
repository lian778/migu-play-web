import { chromium } from 'playwright'
import { createMiguServer } from './server.mjs'
import { tmpdir } from 'node:os'
import { mkdtempSync, rmSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import assert from 'node:assert/strict'

const dataDir = mkdtempSync(join(tmpdir(), 'migu-carousel-'))
const srv = createMiguServer({ dataDir, distDir: process.env.MIGU_TEST_DIST })
await new Promise((r) => srv.listen(0, '127.0.0.1', r))
const url = 'http://127.0.0.1:' + srv.address().port + '/#home'
const b = await chromium.launch({ channel: 'chrome' })
const errors = []
const common = { locale: 'zh-CN', viewport: { width: 1248, height: 902 } }
const out = process.env.HERO19_SHOTS || 'output/playwright/'
mkdirSync(out, { recursive: true })
try {
  const p = await b.newPage({ ...common, reducedMotion: 'no-preference' })
  p.setDefaultTimeout(7000)
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('response', (r) => {
    if (r.status() >= 400) console.log(r.status(), r.url().slice(0, 85))
  })
  const btn = (n, page = p) => page.getByRole('button', { name: n, exact: true }).click()
  const wait = (t) => p.waitForTimeout(t)
  const photo = async (key) => {
    if (process.env.CAPTURE || process.env.HERO19_SHOTS)
      await p.screenshot({ path: join(out, key + '.jpg'), quality: 94 })
  }
  const playing = async (id, page = p) => {
    const selector = '.hero14 .bg-' + id + ':not(.previous14).rolling video'
    await page.waitForFunction(
      (sel) => {
        const v = document.querySelector(sel)
        return (
          v &&
          !v.paused &&
          v.readyState >= 2 &&
          v.videoWidth > 0 &&
          v.getVideoPlaybackQuality().totalVideoFrames >= 3
        )
      },
      selector,
      { timeout: 18000 },
    )
    const loc = page.locator(selector)
    const m = await loc.evaluate((v) => [
      v.currentTime,
      v.videoWidth,
      v.videoHeight,
      v.getVideoPlaybackQuality().totalVideoFrames,
      v.muted,
    ])
    assert(m[4], id + ' 初次起播应静音')
    await page.waitForTimeout(720)
    const state = await loc.evaluate((v) => [
      v.currentTime,
      v.getVideoPlaybackQuality().totalVideoFrames,
      getComputedStyle(v).opacity,
    ])
    assert(state[1] > m[3] && state[0] !== m[0] && Number(state[2]) > 0.95, id + ' 帧数或画面错误 ' + state)
    assert(await page.locator('.hero14 .wordmark14 img').evaluate((i) => i.complete && i.naturalWidth > 0))
    console.log(
      id,
      '画面',
      m[1] + '×' + m[2],
      m[0].toFixed(2) + '→' + state[0].toFixed(2),
      '帧',
      m[3] + '→' + state[1],
    )
  }
  await p.goto(url)
  await p.mouse.move(110, 655)
  await playing('lol')
  assert.equal(await p.locator('.hero19 .v7-details,.hero19 .v7-switch').count(), 0)
  assert.equal(await p.locator('.hero19 .slide19').count(), 7)
  await photo('lol')
  await btn('小游戏')
  await btn('翻牌配对')
  await p.waitForFunction(() => document.querySelector('.hero14 video').paused)
  await btn('关闭')
  await p.waitForFunction(() => !document.querySelector('.hero14 video').paused)
  await p.locator('.genres').getByRole('button', { name: '全部', exact: true }).click()
  await btn('推荐 双人成行')
  await wait(110)
  const layers = await p
    .locator('.hero14 .artwork')
    .evaluateAll((nodes) =>
      nodes.map((n) => [n.className, getComputedStyle(n).opacity, n.querySelector('video')?.paused]),
    )
  console.log('换片瞬间', layers)
  assert(layers[0][0].includes('previous14') && layers[0][2] === true && layers[1][1] < 1)
  await playing('steam1426210')
  await photo('it')
  await btn('暂停轮播')
  await playing('steam1426210')
  await btn('暂停背景视频')
  await p.waitForFunction(() => document.querySelector('.hero14 video')?.paused)
  await btn('播放背景视频')
  await playing('steam1426210')
  await btn('打开背景声音')
  await p.waitForFunction(() => !document.querySelector('.hero14 video').muted)
  await btn('搜索游戏、玩法或服务')
  await p.waitForFunction(() => document.querySelector('.hero14 video').paused)
  await p.keyboard.press('Escape')
  await p.waitForFunction(() => !document.querySelector('.hero14 video').paused)
  await wait(420)
  await photo('it2')
  await p.evaluate(() => scrollTo(0, 1200))
  await p.waitForFunction(() => document.querySelector('.hero14 video').paused)
  await p.evaluate(() => scrollTo(0, 0))
  await p.waitForFunction(() => !document.querySelector('.hero14 video').paused)
  await p.locator('[data-quick-id="cs2"] .q-tap').hover()
  await p.waitForSelector('.hero14 .focus-cs2')
  assert.equal(await p.locator('.hero19 .slide19').count(), 8)
  await p.locator('.slide19[aria-current]').press('ArrowRight')
  await p.waitForSelector('.hero14 .focus-lol')
  await p.locator('.slide19[aria-current]').press('ArrowLeft')
  await p.waitForSelector('.hero14 .focus-cs2')
  for (const name of ['黑神话：悟空', '三角洲行动', '英雄联盟', '极限竞速：地平线 5', '无畏契约'])
    await btn('推荐 ' + name)
  await playing('val')
  assert.equal(await p.locator('.hero14 video').count(), 1)
  await photo('val')
  for (const [id, name] of [
    ['steam2358720', '黑神话：悟空'],
    ['delta', '三角洲行动'],
    ['steam1551360', '极限竞速：地平线 5'],
  ]) {
    await btn('推荐 ' + name)
    await playing(id)
    await photo(id)
  }
  await btn('推荐 GTA VI · PC 移植版')
  await wait(800)
  assert.equal(await p.locator('.hero14 video').count(), 0)
  await btn('推荐 双人成行')
  await playing('steam1426210')
  await p.setViewportSize({ width: 390, height: 844 })
  await wait(650)
  assert.equal(await p.locator('.hero14 .focus-steam1426210').count(), 1, '调整窗口打断当前游戏')
  await photo('phone')
  await p.setViewportSize({ width: 1248, height: 902 })
  await btn('推荐 英雄联盟')
  await btn('开始轮播')
  await p.mouse.move(100, 655)
  await p.waitForSelector('.hero14 .focus-delta', { timeout: 15000 })
  console.log('自动换片、点击切换、临时选中后往返、暂停恢复、弹窗和离屏暂停、GTA 按需加载通过')
  await p.close()
  const reduced = await b.newPage({ ...common, reducedMotion: 'reduce' })
  reduced.setDefaultTimeout(6500)
  reduced.on('pageerror', (e) => errors.push(e.message))
  await reduced.goto(url.replace('/#home', '/?feature=steam1426210#home'))
  await reduced.waitForSelector('.hero14 .focus-steam1426210')
  await btn('推荐 英雄联盟', reduced)
  await reduced.waitForSelector('.hero14 .focus-lol')
  await reduced.waitForTimeout(820)
  assert.equal(await reduced.locator('.hero14 video').count(), 0)
  await reduced.route('**/ability_0103_R1.mp4', (r) => r.abort())
  await btn('播放背景视频', reduced)
  await reduced.getByRole('button', { name: '重试背景视频' }).waitFor()
  assert(await reduced.locator('.hero14 .artwork img').evaluate((i) => i.naturalWidth > 0))
  await reduced.unroute('**/ability_0103_R1.mp4')
  await btn('重试背景视频', reduced)
  await playing('lol', reduced)
  await reduced.locator('.slide19[aria-current]').press('ArrowRight')
  await reduced.waitForTimeout(700)
  assert.equal(await reduced.locator('.hero14 video').count(), 0)
  for (const width of [1920, 1248, 766, 390, 320]) {
    await reduced.setViewportSize({ width, height: width === 1920 ? 1080 : 902 })
    await btn('推荐 英雄联盟', reduced)
    const strip = reduced.locator('.heroStrip19')
    const first = await strip.boundingBox()
    await btn('推荐 黑神话：悟空', reduced)
    const now = await strip.boundingBox()
    assert(Math.abs(first.x - now.x) < 2 && Math.abs(first.y - now.y) < 2, width + 'px 切换海报时图标跳动')
    await strip.locator('img').evaluateAll((images) => Promise.all(images.map((i) => i.decode())))
    assert(
      await reduced.evaluate(() => {
        const items = Array.from(document.querySelectorAll('.slide19'), (n) => n.getBoundingClientRect())
        return (
          scrollY === 0 &&
          items[0].left >= 0 &&
          items.at(-1).right <= innerWidth &&
          document.querySelector('.hero19 .spotActions').getBoundingClientRect().bottom < items[0].top &&
          items.every((r) => Math.abs(r.top - items[0].top) < 1) &&
          document.querySelector('.slide19[aria-current]')?.title === '黑神话：悟空'
        )
      }),
      width + 'px 图标行遮挡、越界或选中态错误',
    )
  }
  await btn('黑神话：悟空 · 游戏详情', reduced)
  await reduced.waitForURL('**#game/steam2358720')
  console.log('1920、1248、766、390、320 布局稳定，Logo 打开游戏详情通过')
  assert.deepEqual(errors, [])
  console.log('减少动态效果、断网海报与重试、切换后关闭手动播放通过')
} finally {
  await b.close()
  srv.closeAllConnections()
  srv.close()
  rmSync(dataDir, { recursive: true, force: true })
}
