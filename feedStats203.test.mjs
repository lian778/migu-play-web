import assert from 'node:assert/strict'
import { test } from 'node:test'
import { randomUUID } from 'node:crypto'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createMiguServer } from './server.mjs'

async function fixture(t) {
  const dataDir = mkdtempSync(join(tmpdir(), 'migu-feed203-'))
  const staffKey = randomUUID()
  let server
  const restart = async () => {
    if (server) await new Promise((resolve) => server.close(resolve))
    server = createMiguServer({ dataDir, staffKey })
    await new Promise((resolve, reject) => server.once('error', reject).listen(0, '127.0.0.1', resolve))
  }
  t.after(async () => {
    if (server?.listening) await new Promise((resolve) => server.close(resolve))
    rmSync(dataDir, { recursive: true, force: true })
  })
  await restart()
  const player = randomUUID(),
    other = randomUUID(),
    staff = randomUUID()
  async function call(path, token, data, code = 200, extra = {}) {
    const base = 'http://127.0.0.1:' + server.address().port
    const res = await fetch(base + path, {
      method: data ? 'POST' : 'GET',
      headers: { Origin: base, 'Content-Type': 'application/json', 'X-Player': token, ...extra },
      body: data ? JSON.stringify(data) : undefined,
    })
    const payload = await res.json()
    assert.equal(res.status, code, payload.error)
    return payload
  }
  const report = async () =>
    (await call('/api/market?view=ops', staff, null, 200, { 'X-Migu-Staff': staffKey })).feedStats203
  const track = (event, id, token = player, code = 200) => call('/api/feed203', token, { id, event }, code)
  return { report, track, call, player, other, restart }
}

test('店员可跨标签看发现汇总，每次上机同卡曝光、领取及兑换各计一次，点击按次计', async (t) => {
  const { report, track, player, other } = await fixture(t)
  assert.deepEqual(await report(), [])
  for (const token of [player, other]) {
    for (const event of ['view', 'view', 'open', 'open', 'claim', 'claim', 'redeem', 'redeem']) {
      assert.deepEqual(await track(event, 'warmup', token), { ok: true })
    }
  }
  assert.deepEqual(await report(), [
    {
      id: 'warmup',
      title: '无畏契约 · 热身训练包',
      category: '服务礼包',
      view: 2,
      open: 4,
      claim: 2,
      redeem: 2,
    },
  ])
  for (const id of ['pass-lol', 'game-steam2358720', 'return-lol', 'boost-pubg']) await track('view', id)
  assert.deepEqual(
    (await report()).map((r) => r.category),
    ['服务礼包', '网吧特权', '游戏推荐', '游戏活动', '游戏加速'],
  )
})

test('只认发现领取来源，不挪用其他卡片或其他人的领取，下机后保留汇总，服务重启清空', async (t) => {
  const { report, track, call, player, other, restart } = await fixture(t)
  await track('redeem', 'warmup')
  await track('claim', 'aim')
  await track('redeem', 'aim', other)
  await track('redeem', 'horizon')
  assert.deepEqual(
    (await report()).map((r) => [r.id, r.claim, r.redeem]),
    [['aim', 1, 0]],
  )
  await track('redeem', 'aim')
  await call('/api/action', player, { type: 'reset', closeSession: true })
  await track('open', 'aim', player, 401)
  assert.deepEqual(
    (await report()).map((r) => [r.id, r.claim, r.redeem]),
    [['aim', 1, 1]],
  )
  await restart()
  assert.deepEqual(await report(), [])
})

test('匿名发现统计拒绝任意上传文本、未知内容、跨源请求、无权限查询和特权领取', async (t) => {
  const { report, track, call, player } = await fixture(t)
  await track('view', '别名', player, 400)
  await track('claim', 'pass-val', player, 400)
  await track('redeem', 'boost-apex', player, 400)
  await track('start', 'aim', player, 400)
  await call('/api/feed203', player, { event: 'open', id: 'aim', title: '任意输入' }, 400)
  await call('/api/feed203', player, { event: 'open', id: 'aim' }, 403, { Origin: 'https://example.invalid' })
  await call('/api/feed203', player, null, 405)
  await call('/api/market?view=ops', player, null, 403)
  await track('view', 'aim')
  assert.equal((await report()).length, 1)
  assert.equal((await call('/api/market', player)).feedStats203, undefined)
})
