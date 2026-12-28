import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { createMiguServer } from './server.mjs'

const dataDir = mkdtempSync(join(tmpdir(), 'migu-live202-'))
const server = createMiguServer({ dataDir })
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
const url = 'http://127.0.0.1:' + server.address().port + '/#services/stats/lol'
const browser = await chromium.launch({ channel: 'chrome' })
const p = await browser.newPage({ viewport: { width: 1248, height: 902 }, locale: 'zh-CN' })
const L = (sel) => p.locator(sel)
const dialog = L('.milaPanel20')
const b = (name) => dialog.getByRole('button', { name, exact: true })
const sleep = (ms) => p.waitForTimeout(ms)
const errors = []
p.on('pageerror', (e) => errors.push(e.message))
await p.addInitScript(() => {
  window.speechSynthesis.getVoices = () => []
  window.pieces = []
  const orig = AudioBufferSourceNode.prototype.start
  AudioBufferSourceNode.prototype.start = function (at, ...rest) {
    window.pieces.push(at)
    return orig.call(this, at, ...rest)
  }
})
p.setDefaultTimeout(6000)
const q = async (text) => {
  await dialog.locator('input').fill(text)
  await dialog.locator('input').press('Enter')
}
const caption = () => dialog.locator('h2').textContent()
try {
  await p.route('https://**/*', (r) => r.abort())
  let broken = false
  const packets = []
  // Inject a response delay and a missing speaker, including on Macs with a model installed.
  await p.route('**/api/mila-voice', async (r) => {
    packets.push(r.request().postDataJSON())
    if (broken) return r.fulfill({ status: 503, body: '{}' })
    await new Promise((res) => setTimeout(res, 850))
    await r
      .fulfill({ status: 200, headers: { 'X-Migu-Voice': 'pcm-s16le-24000' }, body: Buffer.alloc(48000 * 2) })
      .catch(() => {})
  })
  await p.goto(url)
  await L('.roastBtn20').click()
  await b('开启米辣语音').click()
  await L('.wait202').waitFor()
  await q('最近五把胜率多少')
  assert.match(await caption(), /这5场.+80%/)
  await q('那最近三把呢？')
  assert.match(await caption(), /这3场.+胜率/)
  await q('那这局呢？')
  assert.match(await caption(), /只看这1场/)
  await b('停止播放').click()
  await sleep(1100)
  assert.equal(await p.evaluate(() => pieces.length), 0)
  console.log('PASS 连续切换范围、中止准备，旧响应不播放')
  await q('这把几杀几死')
  await dialog.locator('.speak20.on').waitFor()
  await b('关闭米辣语音').click()
  assert.equal(await p.evaluate(() => pieces.length), 1)
  await b('开启米辣语音').click()
  await dialog.locator('.speak20.on').waitFor()
  await p.keyboard.press('Escape')
  await dialog.waitFor({ state: 'hidden' })
  assert.equal(await p.evaluate(() => pieces.length), 2)
  console.log('PASS 静音、命中缓存、Esc 退出')
  broken = true
  await L('.st-match19').nth(1).click()
  await L('.callMila20').click()
  await p
    .getByText('本机实时语音暂不可用，已保留文字点评', { exact: true })
    .last()
    .waitFor({ state: 'attached' })
  assert.match(await caption(), /75%/)
  await b('只听这一句').waitFor()
  assert.equal(await p.evaluate(() => pieces.length), 2)
  await q('这局爆头率多少')
  assert.match(await caption(), /没法算/)
  console.log('PASS 缺少语音服务、系统无可用中文声线、指标不支持')
  await b('关闭米辣语音').click()
  await b('关闭').click()
  assert.deepEqual(errors, [])
  assert.ok(packets.length >= 3)
} finally {
  await browser.close()
  server.closeAllConnections()
  await new Promise((resolve) => server.close(resolve))
  rmSync(dataDir, { recursive: true, force: true })
}
