import { chromium } from 'playwright'
import { createMiguServer } from './server.mjs'
import { mallGames } from './src/providerData.js'
import { catalog } from './src/data.js'
import fs from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import assert from 'node:assert/strict'
const dir = fs.mkdtempSync(join(tmpdir(), 'catalog16-'))
const srv = createMiguServer({ dataDir: dir, distDir: process.env.MALL_DIST })
await new Promise((r) => srv.listen(0, '127.0.0.1', r))
const url = 'http://127.0.0.1:' + srv.address().port + '/#'
const b = await chromium.launch({ channel: 'chrome' })
const p = await b.newPage({
  locale: 'zh-CN',
  viewport: { width: 1366, height: 768 },
  reducedMotion: 'reduce',
})
p.setDefaultTimeout(5000)
const errors = []
p.on('pageerror', (e) => {
  errors.push(p.url() + ' ' + e.message)
  console.error(e.message)
})
await p.route(/https:\/\//, (r) => r.abort())
try {
  let count = 0
  for (const g of catalog) {
    await p.goto(url + 'game/' + g.id)
    await p.locator('.dock8 strong').filter({ hasText: g.name }).first().waitFor()
    await p.locator('.dock8 [aria-label="更多服务"]').click()
    const modal = p.locator('dialog[open]')
    await modal.locator('.extras16').waitFor()
    assert.doesNotMatch(await modal.innerText(), /预览|第二个玩家/)
    for (const label of ['游戏陪玩', '游戏租号']) {
      assert.equal(
        await modal.getByRole('button', { name: label, exact: true }).count(),
        mallGames.includes(g.id) ? 1 : 0,
        g.id + ' ' + label,
      )
    }
    assert.equal(await p.locator('main #tips12').count(), 1)
    assert.equal(await p.locator('main #ranks12').count(), 1)
    assert.equal(await p.locator('main #events12').count(), 1)
    assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1))
    await p.keyboard.press('Escape')
    await p.locator('.dock8 [aria-label="启动设置"]').click()
    assert.equal(await modal.locator('[aria-label="选择游戏"]').inputValue(), g.id)
    await p.keyboard.press('Escape')
    count++
  }
  for (const game of mallGames) {
    for (const [label, kind] of [
      ['游戏陪玩', 'play'],
      ['游戏租号', 'rent'],
    ]) {
      await p.goto(url + 'game/' + game)
      await p.locator('.dock8 [aria-label="更多服务"]').click()
      await p.locator('dialog[open]').getByRole('button', { name: label, exact: true }).click()
      await p.waitForURL(url + 'mall/' + kind + '/' + game)
      await p
        .locator('.m10-' + kind)
        .first()
        .waitFor()
      assert.equal(await p.locator('.pm-card').count(), 4)
    }
  }
  console.log('PASS', count, 'game details + services + launch settings')
  assert.deepEqual(errors, [])
} catch (e) {
  console.error(p.url())
  throw e
} finally {
  await b.close()
  srv.closeAllConnections()
  srv.close()
  fs.rmSync(dir, { recursive: true, force: true })
}
