// 仅使用随机回环端口、临时目录、虚拟时钟和一次性上机身份。
import test from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createMiguServer } from './server.mjs'
import { cap, offers } from './src/offers.js'
import { holdsCapacity } from './src/providerData.js'

test('陪玩和租号的售后不重新占用已释放的库存或档期，未完成的订单保留至退款通过', () => {
  for (const kind of ['play', 'rent']) {
    for (const before of ['waiting', 'active', 'done']) {
      const order = { kind, status: before }
      const reserved = before !== 'done'
      assert.equal(holdsCapacity(order), reserved)
      assert.equal(holdsCapacity({ ...order, status: 'reviewing', before }), reserved)
      assert.equal(holdsCapacity({ ...order, status: 'back', before }), false)
    }
  }
})

const minute = 60_000
const boost = { type: 'start', kind: 'boost', game: 'cs2' }
const event = { type: 'start', kind: 'event', game: 'cs2' }
const mate = { type: 'start', kind: 'mate', game: 'lol', adult: true }
const toggle = (kind, on) => ({ type: 'toggle', kind, on })

async function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'migu-commerce-'))
  const dataDir = join(root, 'data')
  let now = Date.UTC(2026, 0, 1),
    server,
    url
  async function close() {
    if (server?.listening) await new Promise((resolve) => server.close(resolve))
  }
  const staffKey = randomUUID()
  async function restart() {
    await close()
    server = createMiguServer({ staffKey, dataDir, distDir: join(root, 'dist'), clock: () => now })
    await new Promise((resolve, reject) => server.once('error', reject).listen(0, '127.0.0.1', resolve))
    url = 'http://127.0.0.1:' + server.address().port
  }
  t.after(async () => {
    await close()
    rmSync(root, { recursive: true, force: true })
  })
  await restart()
  // 经营演练通过独立视图切换，角色在本地模拟，未对接真实管理员登录。
  function visit(key = randomUUID(), view = '') {
    return async (action = null, expected = 200) => {
      const response = await fetch(url + '/api/market' + view, {
        method: action ? 'POST' : 'GET',
        headers: {
          'X-Player': key,
          ...(view && { 'X-Migu-Staff': staffKey }),
          'Content-Type': 'application/json',
          Origin: url,
        },
        body: action ? JSON.stringify(action) : undefined,
      })
      const state = await response.json()
      assert.equal(response.headers.get('cache-control'), 'no-store')
      assert.ok(
        [expected].flat().includes(response.status),
        JSON.stringify({ action, expected, status: response.status, error: state.error }),
      )
      if (response.status !== 200) assert.ok(state.error)
      return state
    }
  }
  return {
    player: visit(),
    visit,
    ops: visit(randomUUID(), '?view=ops'),
    restart,
    tick: (ms) => {
      now += ms
    },
    saved: () => readFileSync(join(dataDir, 'market.json'), 'utf8'),
    seed: (db) => writeFileSync(join(dataDir, 'market.json'), JSON.stringify(db)),
  }
}

async function twice(dispatch, action) {
  const replies = await Promise.all([dispatch(action, [200, 409]), dispatch(action, [200, 409])])
  assert.equal(replies.filter((r) => !r.error).length, 1)
  return replies.find((r) => !r.error)
}

function amounts({ ledger }) {
  return ledger.map(({ fee, store, platform }) => [fee, store, platform])
}

test('玩家只见本次上机记录，经营视图不含身份，客户端不能指定订单金额和归属', async (t) => {
  const { visit, ops, saved } = await fixture(t)
  const key = randomUUID(),
    a = visit(key),
    b = visit()
  await visit('invalid-session')(null, 401)
  const state = await a({
    ...boost,
    price: 1,
    fee: 1,
    owner: 'other',
    nickname: '临时玩家',
    token: 'sample-only',
  })
  const order = state.orders[0],
    id = order.id
  assert.equal(order.price, 600)
  assert.ok(!('owner' in order) && !('ledger' in state))
  assert.deepEqual((await b()).orders, [])
  for (const type of ['fulfil', 'refund', 'stop']) await b({ type, id }, 409)
  await a(toggle('boost', false), 409)
  await a({ type: 'fulfil', id })
  await a({ type: 'settle', id }, 409)
  assert.deepEqual((await b()).orders, [])
  const report = await ops()
  assert.equal(report.orders.length, 1)
  assert.equal(report.orders[0].status, 'done')
  assert.ok(!('owner' in report.orders[0]))
  assert.deepEqual(report.ledger, [])
  for (const text of [key, '临时玩家', 'sample-only']) {
    assert.ok(!JSON.stringify(report).includes(text))
    assert.ok(!saved().includes(text))
  }
})

test('单次加速仅履约后入账，重复下单、履约、对账和重启重试均不会重复计费', async (t) => {
  const { player, ops, restart, tick } = await fixture(t)
  const order = (await twice(player, boost)).orders[0],
    id = order.id
  assert.equal(order.status, 'paid')
  await ops({ type: 'settle', id }, 409)
  const delivered = (await twice(player, { type: 'fulfil', id })).orders[0]
  assert.ok(delivered.receipt)
  assert.equal(delivered.until - delivered.created, 120 * minute)
  assert.deepEqual((await ops()).ledger, [])
  const state = await twice(ops, { type: 'settle', id })
  assert.deepEqual(amounts(state), [[120, 36, 84]])
  assert.equal(state.ledger[0].receipt, delivered.receipt)
  assert.equal(state.ledger[0].order, id)
  assert.deepEqual(
    state.orders[0].history.map((x) => x.status),
    ['paid', 'done', 'settled'],
  )
  await restart()
  await ops({ type: 'settle', id }, 409)
  await player({ ...boost, game: 'apex' }, 409)
  assert.deepEqual(await ops(), state)
  tick(120 * minute - 1)
  await player(boost, 409)
  tick(1)
  const next = (await player(boost)).orders[0]
  assert.notEqual(next.id, id)
  assert.equal(next.status, 'paid')
  assert.deepEqual((await ops()).ledger, state.ledger)
})

test('退款按履约阶段处理，未履约直接退，对账前退款不入账，对账后只冲回一次', async (t) => {
  const { player, ops } = await fixture(t)
  for (const stage of ['paid', 'done', 'settled']) {
    const { id } = (await player(boost)).orders[0]
    if (stage !== 'paid') await player({ type: 'fulfil', id })
    if (stage === 'settled') await ops({ type: 'settle', id })
    const request = await twice(player, { type: 'refund', id })
    if (stage !== 'paid') {
      assert.equal(request.orders[0].status, 'refund')
      await player(boost, 409)
      await player({ type: 'approve', id }, 409)
      await ops({ type: 'settle', id }, 409)
      await twice(ops, { type: 'approve', id })
    }
    assert.equal((await player()).orders[0].status, 'returned')
    await ops({ type: 'approve', id }, 409)
    await player({ type: 'refund', id }, 409)
    const report = await ops()
    if (stage !== 'settled') assert.deepEqual(report.ledger, [])
    else {
      assert.deepEqual(amounts(report), [
        [-120, -36, -84],
        [120, 36, 84],
      ])
      assert.equal(report.ledger[0].receipt, report.ledger[1].receipt)
      assert.notEqual(report.ledger[0].batch, report.ledger[1].batch)
    }
  }
})

test('未履约的加速满十分钟自动退回，不进入结算', async (t) => {
  const { player, tick, ops } = await fixture(t)
  const { id } = (await player(boost)).orders[0]
  tick(10 * minute - 1)
  assert.equal((await player()).orders[0].status, 'paid')
  tick(1)
  await player({ type: 'fulfil', id }, 409)
  assert.equal((await player()).orders[0].status, 'returned')
  assert.deepEqual((await ops()).ledger, [])
})

test('活动预占预算，最后一个名额只分一次，未完成与待核销记录到期均释放额度', async (t) => {
  const { player, visit, ops, tick } = await fixture(t)
  const slots = cap / offers.event.fee
  const { id } = (await player(event)).orders[0]
  await player({ type: 'finish', id })
  for (let i = 1; i < slots - 1; i++) await visit()(event)
  assert.equal((await ops()).remaining, offers.event.fee)
  const last = await Promise.all([visit()(event, [200, 409]), visit()(event, [200, 409])])
  assert.equal(last.filter((r) => !r.error).length, 1)
  tick(30 * minute - 1)
  const full = await ops()
  assert.equal(full.remaining, 0)
  assert.equal(full.orders.length, slots)
  assert.deepEqual(full.ledger, [])
  await visit()(event, 409)
  tick(1)
  await player({ type: 'redeem', game: 'cs2', id }, 409)
  const expired = await ops()
  assert.equal(expired.remaining, cap)
  assert.ok(expired.orders.every((o) => o.status === 'expired'))
  await player(event, 409)
  assert.equal((await visit()(event)).remaining, cap - offers.event.fee)
})

test('活动仅对有效核销收费，停投后仅履行已承诺的兑换，撤销释放预算并按原账冲回', async (t) => {
  const { player, ops, visit } = await fixture(t)
  const { id } = (await player(event)).orders[0]
  const redeem = { type: 'redeem', game: 'apex', id }
  await player(redeem, 409)
  await twice(player, { type: 'finish', id })
  await player({ ...redeem, game: 'lol' }, 409)
  await ops(toggle('event', false))
  await visit()(event, 409)
  await ops({ type: 'settle', id }, 409)
  const ticket = (await twice(player, redeem)).orders[0]
  await ops(toggle('event', true))
  assert.equal(ticket.price, 0)
  assert.equal(ticket.game, 'apex')
  const settled = await twice(ops, { type: 'settle', id })
  assert.deepEqual(amounts(settled), [[200, 60, 140]])
  assert.equal(settled.remaining, cap - 200)
  const cancelled = await twice(ops, { type: 'void', id })
  assert.equal(cancelled.remaining, cap)
  assert.equal(cancelled.orders[0].status, 'void')
  assert.deepEqual(amounts(cancelled), [
    [-200, -60, -140],
    [200, 60, 140],
  ])
  await player(event, 409)
  const next = visit()
  const newId = (await next(event)).orders[0].id
  await next({ type: 'finish', id: newId })
  await next({ ...redeem, id: newId })
  const beforeSettlement = await ops({ type: 'void', id: newId })
  assert.equal(beforeSettlement.remaining, cap)
  assert.deepEqual(beforeSettlement.ledger, cancelled.ledger)
})

test('停服禁止新单和待履约订单激活，仍可退款，未配置的租号与账号交易不能下单', async (t) => {
  const { player, visit, ops } = await fixture(t)
  for (const kind of ['rent', 'trade']) await player({ ...boost, kind }, 409)
  await ops(toggle('rent', true), 409)
  await ops(toggle('boost', 'false'), 409)
  const { id } = (await player(boost)).orders[0]
  await ops(toggle('boost', false))
  await visit()(boost, 409)
  await player({ type: 'fulfil', id }, 409)
  assert.equal((await player({ type: 'refund', id })).orders[0].status, 'returned')
  await ops(toggle('boost', true))
  assert.equal((await player(boost)).orders[0].status, 'paid')
  assert.deepEqual((await ops()).ledger, [])
})

test('已下线的单独陪玩商品不能通过旧下单接口或者后台开关恢复', async (t) => {
  const { player, ops } = await fixture(t)
  assert.equal((await player()).enabled.mate, undefined)
  await player(mate, 409)
  await ops(toggle('mate', true), 409)
  assert.equal((await player()).orders.length, 0)
})

test('服务、游戏、操作、订单号必须是合法字符串，错误类型不改变订单或开关', async (t) => {
  const { player, ops } = await fixture(t)
  const initial = await ops()
  for (const kind of [null, ['boost'], { service: 'boost' }, 1]) {
    await player({ ...boost, kind }, 409)
    await ops(toggle(kind, false), 409)
  }
  await player({ ...boost, game: ['cs2'] }, 409)
  await player({ ...boost, type: ['start'] }, 409)
  await ops(toggle('boost', 1), 409)
  assert.deepEqual(await ops(), initial)
  const created = await player(boost)
  await player({ type: 'fulfil', id: [created.orders[0].id] }, 409)
  assert.deepEqual(await player(), created)
})
test('同款游戏的加速券与付费权益不可重复覆盖，过期可购买，另款游戏保留选择', async (t) => {
  const { player, visit, tick } = await fixture(t)
  const id = (await player(event)).orders[0].id
  await player({ type: 'finish', id })
  await player({ type: 'redeem', id, game: 'cs2' })
  await player(boost, 409)
  tick(31 * 60000)
  await player(boost)
  const second = visit()
  await second(boost)
  const ticket = (await second(event)).orders[0]
  await second({ type: 'finish', id: ticket.id })
  await second({ type: 'redeem', id: ticket.id, game: 'cs2' }, 409)
  await second({ type: 'redeem', id: ticket.id, game: 'apex' })
})
test('全店特权和厂商回归礼均不能作为个人商品购买、配置或结算', async (t) => {
  const { player, ops } = await fixture(t)
  const init = await ops()
  for (const kind of ['pass', 'revive']) {
    await player({ type: 'start', kind, game: 'lol', optIn: true }, 409)
    await ops(toggle(kind, true), 409)
    assert(!Object.hasOwn(init.enabled, kind))
  }
  await ops({ type: 'configure', field: 'tier', value: '黄金' }, 409)
  for (const field of ['tier', 'reviveRemaining', 'legacyFacts']) assert(!Object.hasOwn(init, field))
  assert.deepEqual(await ops(), init)
  const { id } = (await player(event)).orders[0]
  for (const type of ['claim', 'stop']) await player({ type, id }, 409)
  for (const type of ['exclude', 'match']) await ops({ type, id }, 409)
  assert.equal((await player()).orders[0].status, 'joined')
  assert.deepEqual((await ops()).ledger, [])
})

test('旧订单与历史流水只读留存，不混入当前机位、活动预算或门店结算', async (t) => {
  const { player, ops, restart, seed, saved, tick } = await fixture(t)
  const { id } = (await player(boost)).orders[0]
  const db = JSON.parse(saved())
  const [paid] = db.orders
  const old = [
    { ...paid, kind: 'pass', id: 'P', status: 'done', receipt: 'old-P' },
    { ...paid, kind: 'revive', id: 'R', status: 'qualified', proof: 'old-R' },
  ]
  const ledger = { kind: 'revive', order: 'R', fee: 200, store: 60, platform: 140 }
  db.orders.push(...old)
  db.ledger.push(ledger)
  db.enabled.pass = db.enabled.revive = true
  db.tier = '黄金'
  seed(db)
  await restart()
  await ops({ type: 'settle', id: 'P' }, 409)
  await player({ type: 'claim', id: 'R' }, 409)
  await player({ type: 'fulfil', id })
  await ops({ type: 'settle', id })
  tick(125 * minute)
  await player(event)
  const report = await ops()
  assert.deepEqual(
    report.orders.map((o) => o.kind),
    ['event', 'boost'],
  )
  assert.equal(report.remaining, cap - offers.event.fee)
  assert.deepEqual(amounts(report), [[120, 36, 84]])
  assert(!Object.hasOwn(report.enabled, 'pass'))
  assert(!Object.hasOwn(report.enabled, 'revive'))
  assert(!Object.hasOwn(report, 'tier'))
  await restart()
  assert.deepEqual(await ops(), report)
  const persisted = JSON.parse(saved())
  assert.deepEqual(persisted.orders.slice(-2), old)
  assert.deepEqual(persisted.ledger.at(-1), ledger)
})

test('下机只释放本机未使用加速券与未履约订单，其他机位保留', async (t) => {
  const { player, visit, ops } = await fixture(t)
  const other = visit()
  await other(event)
  const { id } = (await player(event)).orders[0]
  await player({ type: 'finish', id })
  await player(boost)
  const left = await player({ type: 'leave15' })
  assert.deepEqual(
    left.orders.map((o) => o.status),
    ['returned', 'expired'],
  )
  assert.deepEqual(await player({ type: 'leave15' }), left)
  assert.equal((await other()).orders[0].status, 'joined')
  assert.equal((await ops()).remaining, cap - offers.event.fee)
})

test('包月席位免单免佣，方案切换不误扣，已承诺券保留可用范围', async (t) => {
  const { player, visit, ops } = await fixture(t)
  const item = { ...boost, game: 'pubg' }
  await player(item, 409)
  const free = (await player({ ...item, included: true })).orders[0]
  assert.equal(free.price, 0)
  assert.equal(free.status, 'done')
  await ops({ type: 'settle', id: free.id }, 409)
  await player({ type: 'refund', id: free.id }, 409)
  const before = visit()
  const { id } = (await before(boost)).orders[0]
  const all = { type: 'configure', field: 'plan', value: '全部包月' }
  await ops(all)
  await before({ type: 'fulfil', id }, 409)
  await before({ type: 'refund', id })
  await visit()(event, 409)
  await visit()(boost, 409)
  await ops({ ...all, value: '按次购买' })
  await visit()({ ...boost, included: true }, 409)
  await visit()(event)
  await ops(all, 409)
  assert.deepEqual((await ops()).ledger, [])
})

test('V9 门店首页展示优先级仅接受已有类型，不改变权益和结算', async (t) => {
  const { ops, player, restart } = await fixture(t)
  const before = await player()
  const action = { type: 'configure', field: 'highlight', value: '游戏活动' }
  await ops(action)
  await ops({ ...action, value: '其他内容' }, 409)
  await restart()
  const after = await player()
  assert.equal(after.highlight, '游戏活动')
  assert.deepEqual(after.orders, before.orders)
  assert.equal(after.plan, before.plan)
  assert.deepEqual(after.enabled, before.enabled)
})
