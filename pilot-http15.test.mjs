// 仅在临时目录、随机回环端口验证测试身份、单店权限与活动记录。
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createMiguServer } from './server.mjs'

async function setup(t) {
  const dataDir = mkdtempSync(join(tmpdir(), 'migu-http15-'))
  const staffKey = randomUUID()
  const clock = () => Date.parse('2026-12-21T11:10:00+08:00')
  const server = createMiguServer({ dataDir, distDir: join(dataDir, 'dist'), clock, staffKey })
  t.after(async () => {
    if (server.listening) await new Promise((resolve) => server.close(resolve))
    rmSync(dataDir, { recursive: true, force: true })
  })
  await new Promise((resolve, reject) => server.once('error', reject).listen(0, '127.0.0.1', resolve))
  const host = 'http://127.0.0.1:' + server.address().port
  const actor = (ops = false, key = null) => {
    const id = randomUUID()
    return async (body, status = 200, path = ops ? '/api/pilot15?view=ops' : '/api/pilot15') => {
      const response = await fetch(host + path, {
        headers: {
          Origin: host,
          'Content-Type': 'application/json',
          'X-Player': id,
          ...(key ? { 'X-Migu-Staff': key } : {}),
        },
        method: body ? 'POST' : 'GET',
        body: body ? JSON.stringify(body) : undefined,
      })
      const result = await response.json()
      assert.ok([status].flat().includes(response.status), result.error || body?.type || '查询活动数据')
      if (response.status !== 200) assert.deepEqual(Object.keys(result), ['error'])
      return result
    }
  }
  return { p: actor(), q: actor(), ops: actor(true, staffKey), actor }
}

test('HTTP T12 店员独立鉴权；玩家看不到工作台，分店与非店员均不能改活动', async (t) => {
  const { p, ops, actor } = await setup(t)
  const noKey = actor(true),
    other = actor(true, randomUUID())
  await noKey(null, 403)
  await other(null, 403)
  await noKey({ type: 'reset' }, 403)
  await other({ type: 'toggle', open: false }, 403)
  await p({ type: 'toggle', open: false }, 403)
  await p({ type: 'reset' }, 403)
  await ops({ type: 'toggle', open: false, store: '其他门店' }, 403)
  await ops({ type: 'finish', id: 'none' }, 403)
  await noKey(null, 403, '/api/market?view=ops')
  await p({ type: 'reclaim', id: 'steam1448440' }, 403, '/api/pool')
  const player = await p(),
    staff = await ops()
  for (const field of ['orders', 'config', 'summary']) {
    assert.equal(Object.hasOwn(player, field), false)
    assert.ok(Object.hasOwn(staff, field))
  }
  assert.equal(staff.enabled, true)
  assert.equal(staff.orders.length, 0)
})

test('HTTP T05/T07 并发报名、停投、查历史与旧单履约，完局不随过期消失', async (t) => {
  const { p, q, ops, actor } = await setup(t)
  await p({ type: 'identify', identity: 'lin' })
  await q({ type: 'identify', identity: 'chen' })
  const { config } = await ops()
  await ops({ ...config, type: 'config', capacity: 1 })
  const candidates = [p, q]
  const attempted = await Promise.all(candidates.map((a) => a({ type: 'join', source: '发现' }, [200, 409])))
  const winnerIndex = attempted.findIndex((x) => x.order)
  assert.equal(attempted.filter((x) => x.order).length, 1)
  const win = candidates[winnerIndex],
    lose = candidates[1 - winnerIndex]
  const { id } = attempted[winnerIndex].order
  assert.equal((await ops()).orders.length, 1)
  const current = await ops()
  await ops({ ...current.config, type: 'config', capacity: 2 })
  await ops({ type: 'toggle', open: false })
  assert.equal((await win()).enabled, false)
  assert.equal((await lose()).enabled, false)
  await lose({ type: 'join' }, 409)
  assert.equal((await lose()).order, null)
  await lose({ type: 'wait', id }, 404)
  assert.equal((await win({ type: 'join' })).order.id, id)
  await win({ type: 'wait', id })
  await ops({ type: 'advance', minutes: 121 })
  const qualified = await win({ type: 'finish', id, delay: true })
  assert.equal(qualified.order.status, 'issuing')
  const issued = (await ops({ type: 'resend', id })).orders[0]
  assert.equal((await win({ type: 'finish', id })).order.coupon, issued.coupon)
  await ops({ type: 'advance', minutes: 8 * 1440 })
  const history = await win()
  assert.equal(history.order.status, 'expired')
  assert.equal(history.order.source, '发现')
  assert.equal(history.order.proof, issued.proof)
  assert.equal(history.enabled, false)
  await win({ type: 'redeem', id }, 409)
  const saved = await ops()
  assert.equal(saved.summary.qualified, 1)
  assert.equal(saved.summary.issued, 1)
  assert.equal(saved.summary.redeemed, 0)
  assert.equal(saved.summary.net, 1)
  await win({ type: 'reset', closeSession: true }, 200, '/api/action')
  await win(null, 401)
  const renewed = actor()
  assert.equal((await renewed()).order, null)
  const restored = await renewed({ type: 'identify', identity: history.identity })
  assert.deepEqual(restored.order.history, history.order.history)
  assert.equal(restored.order.coupon, issued.coupon)
  assert.deepEqual((await ops()).summary, saved.summary)
})

test('HTTP T08 玩家仅限本人新券演练次日一次；店员可独立推进时间', async (t) => {
  const { p, q, ops } = await setup(t)
  const initial = (await p()).now
  const advance = { type: 'advance', minutes: 1440 }
  await p(advance, 403)
  await p({ type: 'identify', identity: 'lin' })
  await q({ type: 'identify', identity: 'chen' })
  const { id } = (await p({ type: 'join' })).order
  const request = { ...advance, id }
  await p(request, 403)
  await p({ type: 'finish', id, delay: true })
  await p(request, 403)
  await p({ type: 'retry', id })
  await q(request, 403)
  await p(advance, 403)
  await p({ ...request, minutes: 1439 }, 403)
  await p({ ...request, minutes: 1441 }, 403)
  assert.equal((await ops()).now, initial)
  const tick = await p(request)
  assert.equal(tick.now, initial + 86400000)
  await p(request, 403)
  assert.equal((await ops()).now, tick.now)
  await p({ type: 'redeem', id })
  await p(request, 403)
  assert.equal((await ops({ type: 'advance', minutes: 121 })).now, tick.now + 121 * 60000)
})
