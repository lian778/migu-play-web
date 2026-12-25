import { chromium } from 'playwright'
import { createMiguServer } from './server.mjs'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import assert from 'node:assert/strict'

const dataDir = mkdtempSync(join(tmpdir(), 'guides16-'))
const server = createMiguServer({ dataDir, distDir: resolve(process.env.GUIDES_DIST || 'dist') })
await new Promise((r) => server.listen(0, '127.0.0.1', r))
const base = 'http://127.0.0.1:' + server.address().port + '/'
const browser = await chromium.launch({ channel: 'chrome' })
const errors = []
try {
  for (const width of [1248, 390]) {
    const page = await browser.newPage({
      locale: 'zh-CN',
      reducedMotion: 'reduce',
      viewport: { width, height: 860 },
      permissions: ['clipboard-read', 'clipboard-write'],
    })
    page.on('pageerror', (err) => errors.push(err.message))
    await page.route('**/*', (r) => (r.request().url().startsWith(base) ? r.continue() : r.abort()))
    page.setDefaultTimeout(8000)
    const cards = page.locator('.g16-card')
    const modal = page.locator('dialog[open]')
    const capture = async (name) => {
      if (process.env.GUIDES_QA)
        await page.screenshot({ path: join(process.env.GUIDES_QA, width + '-' + name + '.png') })
      assert(
        await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
        'page overflow',
      )
      if (await modal.isVisible())
        assert(await modal.evaluate((el) => el.scrollWidth <= el.clientWidth), 'modal overflow')
    }
    const go = async (id) => {
      await page.goto(base + '#game/' + id)
      if (['val', 'lol', 'delta'].includes(id)) await page.locator('[data-section18=tips12]').click()
      await page.locator('#tips12').scrollIntoViewIfNeeded()
      if (id === 'lol') return
      await page.locator('.g16-grid').scrollIntoViewIfNeeded()
      await page.waitForFunction(
        () =>
          document.querySelectorAll('.g16-card img').length === 2 &&
          Array.from(document.querySelectorAll('.g16-card img')).every((i) => i.naturalWidth),
      )
      await capture(id)
    }
    const close = async () => {
      await modal.getByRole('button', { name: '关闭', exact: true }).click()
      await modal.waitFor({ state: 'detached' })
    }
    const copy = async (name, prefix) => {
      await modal.getByRole('button', { name, exact: true }).click()
      const code = await modal.locator('textarea').inputValue()
      assert(code.startsWith(prefix))
      await modal.locator('.g16-copy button', { hasText: '已复制' }).waitFor()
      assert.equal(await page.evaluate(() => navigator.clipboard.readText()), code)
    }
    await go('val')
    await cards.first().click()
    await modal.locator('.g16-preview button').first().click()
    await modal.locator('.g16-preview button').last().click()
    for (const name of ['TenZ', 'ZmjjKK', 'runi', 'something']) {
      await modal.getByRole('button', { name, exact: true }).click()
      await copy('复制准星代码', '0;')
      if (name === 'ZmjjKK') await capture('crosshair')
    }
    await close()
    await cards.last().click()
    assert.match(await modal.locator('output').innerText(), /0.75/)
    await close()
    await page.locator('.g16-extra summary').click()
    await page.locator('.g16-extra button').first().click()
    await modal.locator('ol').waitFor()
    await close()
    await go('delta')
    await cards.first().click()
    for (const name of ['K437', 'AN94', 'PKM']) {
      await modal.getByRole('button', { name, exact: true }).click()
      await copy('复制改枪码', name)
    }
    await capture('codes')
    await close()
    await cards.last().click()
    await modal.getByText('东侧出生', { exact: true }).click()
    await modal.getByText(/靠南就近/).waitFor()
    await capture('route')
    const result = modal.locator('.g16-projection b')
    assert.match(await result.innerText(), /212/)
    const inputs = modal.locator('.g16-inputs input')
    for (const [i, value, expected] of [
      [1, '0', /暂时/],
      [0, '10000', /已经/],
      [1, '11', /检查/],
      [1, '', /检查/],
    ]) {
      await inputs.nth(i).fill(value)
      assert.match(await result.innerText(), expected)
    }
    await close()
    await go('lol')
    assert.equal(await cards.count(), 0)
    assert((await page.locator('#tips12 .article12').count()) > 0)
    await page.close()
    console.log('Guides tested', width)
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  server.closeAllConnections()
  server.close()
  rmSync(dataDir, { recursive: true, force: true })
}
