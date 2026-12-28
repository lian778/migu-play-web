// Run with FULL_LAYOUT=1 to check every game at each breakpoint.
import { chromium } from 'playwright'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import assert from 'node:assert/strict'
import { createMiguServer } from './server.mjs'
import { catalog } from './src/data.js'
const dataDir = mkdtempSync(join(tmpdir(), 'migu-layout201-'))
const server = createMiguServer({ dataDir, distDir: process.env.LAYOUT_DIST })
const failures = []
await new Promise((r) => server.listen(0, '127.0.0.1', r))
const url = 'http://127.0.0.1:' + server.address().port + '/#'
const browser = await chromium.launch({ channel: 'chrome' })
const sizes = [
  [320, 720],
  [365, 810],
  [366, 740],
  [375, 700],
  [390, 844],
  [430, 812],
  [480, 750],
  [590, 860],
  [591, 820],
  [701, 870],
  [766, 902],
  [946, 740],
  [980, 711],
  [1024, 768],
  [1248, 902],
  [1366, 768],
  [1440, 900],
  [1920, 1080],
]
const selected = [
  'delta',
  'cs2',
  'val',
  'lol',
  'steam2358720',
  'steam1551360',
  'steam1091500',
  'steam1850570',
  'steam1659420',
  'steam2767030',
  'steam105600',
  'steam1222670',
  'steam394360',
  'steam250900',
]
const games = process.env.FULL_LAYOUT ? catalog : catalog.filter((g) => selected.includes(g.id))
async function probe(size) {
  const [width, height] = size
  const p = await browser.newPage({ locale: 'zh-CN', reducedMotion: 'reduce', viewport: { width, height } })
  await p.route('https://**/*', (r) => r.abort())
  await p.route('**/api/steam**', (r) => r.abort())
  p.on('pageerror', (e) => failures.push([width, 'pageerror', String(e)]))
  await p.goto(url + 'game/val')
  await p.locator('.theater.detail').waitFor()
  for (const g of games) {
    await p.evaluate((id) => (location.hash = '#game/' + id), g.id)
    await p.waitForFunction((n) => document.querySelector('.theater.detail h1')?.textContent === n, g.name, {
      polling: 10,
      timeout: 6000,
    })
    const result = await p.evaluate(() => {
      const Q = (s) =>
        Array.from(document.querySelectorAll(s)).filter(
          (el) => el.getBoundingClientRect().width && getComputedStyle(el).visibility !== 'hidden',
        )
      function name(n) {
        return n.className || n.tagName
      }
      const overlap = (a, b) =>
        Math.min(a.right, b.right) > Math.max(a.left, b.left) + 0.5 &&
        Math.min(a.bottom, b.bottom) > Math.max(a.top, b.top) + 0.5
      let issues = []
      const buttons = Q('.theater.detail button, .top button, .callMila20')
      for (const el of buttons) {
        const a = el.getBoundingClientRect()
        if (el.matches('.callMila20') && a.right < 1) continue
        if (el.matches('.reviewHint20,.miniMila20,.giftButton20') && a.height < 30)
          issues.push('small-' + name(el))
        if (a.left < -0.1 || a.right > innerWidth + 0.1) issues.push('X-' + name(el))
        if (!el.contains(document.elementFromPoint(a.left + a.width / 2, a.top + a.height / 2)))
          issues.push('hit-' + name(el))
        if (el.matches('.reviewHint20,.mediaControls button'))
          for (const target of Q(
            '.detail h1,.detail .english,.detail .spotInfo button,.detail .spotInfo p,.detail .spotInfo a,.top button,.detail .mediaControls button',
          )) {
            if (target === el) continue
            let parts = [target.getBoundingClientRect()]
            if (!target.matches('button,a')) {
              const range = document.createRange()
              range.selectNodeContents(target)
              parts = Array.from(range.getClientRects()).map((z) => ({
                left: z.left,
                top: z.top,
                right: Math.min(z.right, target.getBoundingClientRect().right),
                bottom: z.bottom,
              }))
            }
            if (parts.some((z) => overlap(a, z))) issues.push(name(el) + ' cuts ' + name(target))
          }
      }
      const r = Q('.reviewHint20 strong')[0]
      if (r && r.clientHeight + 2 < r.scrollHeight) issues.push('longReview')
      if (document.documentElement.scrollWidth > innerWidth + 2) issues.push('pageOverflow')
      return [...new Set(issues)]
    })
    if (result.length) failures.push([width, g.id, result])
  }
  await p.close()
}
try {
  const queue = [...sizes]
  await Promise.all(
    Array.from({ length: 3 }, async () => {
      while (queue.length) await probe(queue.shift())
    }),
  )
  assert.deepEqual(failures, [])
  console.log(
    'PASS',
    games.length,
    'games ×',
    sizes.length,
    'viewports – game hero, actions, reviews, character & mobile controls',
  )
} finally {
  await browser.close()
  server.closeAllConnections()
  server.close()
  rmSync(dataDir, { recursive: true, force: true })
}
