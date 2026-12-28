import { fixture202 } from './tools/voice-fixture202.mjs'
// Run with node qa-voice201.mjs after npm run build.
import { chromium } from 'playwright'
import { createMiguServer } from './server.mjs'
import { mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import assert from 'node:assert/strict'
import { levels201 } from './src/voiceEnvelope201.js'

const dataDir = mkdtempSync(join(tmpdir(), 'migu-voice-'))
const server = createMiguServer({ dataDir, speaker: fixture202() })
await new Promise((r) => server.listen(0, '127.0.0.1', r))
const browser = await chromium.launch({ channel: 'chrome' })
const page = await browser.newPage({ viewport: { width: 1248, height: 902 }, locale: 'zh-CN' })
page.setDefaultTimeout(8000)
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
const panel = page.locator('.milaPanel20')
const click = (name) => panel.getByRole('button', { name, exact: true }).click()
const ask = async (text) => {
  await panel.locator('input').fill(text)
  await panel.locator('input').press('Enter')
}
const waitFor = (key) =>
  page.waitForFunction((k) => window.heard.at(-1) === k && !window.tracks.at(-1).paused, key)
const active = () =>
  page.evaluate(
    () =>
      window.tracks.filter((a) => !a.paused).length +
      window.contexts.filter((c) => c.state === 'running').length,
  )
const speaking = () => panel.locator('.speak20.on').waitFor({ timeout: 30000 })
try {
  await page.route('https://**/*', (r) => r.abort())
  await page.addInitScript(() => {
    window.tracks = []
    window.heard = []
    window.contexts = []
    window.AudioContext = class extends AudioContext {
      constructor() {
        super()
        window.contexts.push(this)
      }
    }
    window.Audio = class extends Audio {
      constructor(src) {
        super(src)
        if (!src?.includes('mila20/voice/')) return
        window.tracks.push(this)
        this.addEventListener('playing', () => window.heard.push(src.split('/').at(-1).split('.')[0]))
      }
    }
  })
  await page.goto('http://127.0.0.1:' + server.address().port + '/#home')
  await page.locator('.callMila20').click()
  await click('只听这一句')
  await waitFor('hi')
  assert.equal(await panel.locator('.audioToggle20').getAttribute('aria-pressed'), 'false')
  await page.waitForFunction(() => {
    const bars = document.querySelectorAll('.speak20.on i')
    return bars.length && [...bars].some((b) => b.style.height === '3px')
  })
  await click('停止播放')
  assert.equal(await active(), 0)
  await ask('瓦的战绩')
  assert.equal(await panel.locator('select').inputValue(), 'val')
  assert.equal(await active(), 0)
  await click('开启米辣语音')
  await speaking()
  await click('那我怎么打？')
  await speaking()
  assert.equal(await active(), 1)
  assert.match(await panel.innerText(), /换个架枪位/)
  await ask('那三角洲呢')
  await speaking()
  assert.equal(await panel.locator('select').inputValue(), 'delta')
  assert.equal(await active(), 1)
  const count = await page.evaluate(() => window.heard.length)
  await ask('别念了')
  assert.equal(await active(), 0)
  await page.waitForFunction(() => !window.tracks.some((x) => !x.paused))
  await ask('我的礼包')
  await click('打开我的礼包')
  await panel.waitFor({ state: 'hidden' })
  assert.equal(await page.evaluate(() => window.heard.length), count)
  console.log('PASS 单次试听、真实声波、战绩建议、跨游戏跟问、打断、静音和钱包')
  await page.reload()
  await page.locator('.callMila20').click()
  assert.equal(await panel.locator('.audioToggle20').getAttribute('aria-pressed'), 'false')
  await click('开启米辣语音')
  await waitFor('hi')
  await page.keyboard.press('Escape')
  await panel.waitFor({ state: 'hidden' })
  assert.equal(await active(), 0)
  await page.locator('.callMila20').click()
  await page.waitForFunction(() => window.tracks.length > 1)
  await page.evaluate(() => {
    location.hash = '#game/lol'
  })
  await panel.waitFor({ state: 'hidden' })
  assert.equal(await active(), 0)
  console.log('PASS 静音刷新保留、关闭弹窗和切页停止')
  const failures = await page.evaluate(async (entries) => {
    const ctx = new OfflineAudioContext(1, 1, 24000)
    const errors = []
    for (const [key, levels] of entries) {
      const resp = await fetch('/art/mila20/voice/' + key + '.mp3?v=201')
      const wav = await ctx.decodeAudioData(await resp.arrayBuffer())
      if (!resp.ok || Math.abs(wav.duration - levels.length / 20) > 0.12 || wav.numberOfChannels !== 1)
        errors.push(key)
    }
    return errors
  }, Object.entries(levels201))
  assert.deepEqual(failures, [])
  assert.deepEqual(errors, [])
  console.log('PASS 浏览器解码并核对声波时长', Object.keys(levels201).length)
} finally {
  await browser.close()
  server.closeAllConnections()
  server.close()
  rmSync(dataDir, { recursive: true, force: true })
}
