import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createPilot15 } from './pilot15.mjs'

function setup(t) {
  const dataDir = mkdtempSync(join(tmpdir(), 'pilot15-'))
  t.after(() => rmSync(dataDir, { recursive: true, force: true }))
  const options = {
    dataDir,
    clock: () => Date.parse('2026-12-21T10:10:00+08:00'),
    check(ok, status, message) {
      if (!ok) throw Object.assign(Error(message), { status })
    },
  }
  let api = createPilot15(options)
  const actor =
    (owner, ops = false) =>
    (type, fields = {}) =>
      api(owner, type ? { type, ...fields } : null, ops)
  const p = actor('p'),
    q = actor('q'),
    op = actor('staff', true)
  p('identify', { identity: 'lin' })
  q('identify', { identity: 'chen' })
  return {
    p,
    q,
    op,
    restart: () => {
      api = createPilot15(options)
    },
  }
}

test('T05 单店最后一个名额原子预留，同账号重复提交与重登仅返回原单', (t) => {
  const { p, q, op, restart } = setup(t)
  op('config', { ...op().config, capacity: 1 })
  const id = p('join').order.id
  assert.equal(p('join').order.id, id)
  assert.throws(() => q('join'), /满/)
  assert.equal(p('logout').identity, null)
  assert.equal(p().order, null)
  assert.equal(q().order, null)
  restart()
  assert.equal(p('identify', { identity: 'lin' }).order.id, id)
  assert.equal(op().orders.length, 1)
})

test('T06 按完局发生时间核验，晚到回执及重复补发不重发', (t) => {
  const { p, q, op } = setup(t)
  const { id, deadline } = p('join').order
  op('advance', { minutes: 120 })
  p('wait', { id })
  op('advance', { minutes: 1440 })
  const verified = p('finish', { id, delay: true }).order
  assert.equal(verified.endedAt, deadline)
  assert.equal(verified.status, 'issuing')
  assert.equal(p('finish', { id }).order.coupon, undefined)
  assert.throws(() => q('retry', { id }), /未找到/)
  const o = op('resend', { id }).orders[0]
  assert.equal(o.coupon, p('retry', { id }).order.coupon)
  assert.equal(o.usableAt, Date.parse('2026-12-23T00:00:00+08:00'))
  assert.equal(o.expiresAt, Date.parse('2026-12-30T00:00:00+08:00'))
  assert.equal(op().summary.issued, 1)
})

test('T06 到期仍未获得回执时保留预留，核查明确未达标后才能释放', (t) => {
  const { p, op } = setup(t)
  const { id } = p('join').order
  op('advance', { minutes: 121 })
  assert.equal(p().order.status, 'pending')
  assert.throws(() => p('finish', { id }), /未找到/)
  assert.throws(() => op('checkMatch', { id }), /尚无/)
  assert.equal(p().remaining, 9)
  op('advance', { minutes: 1440 })
  op('checkMatch', { id })
  assert.equal(p().remaining, 10)
  assert.equal(op().summary.qualified, 0)
})

test('T07 暂停新报名不妨碍旧单核验；过期券保留完局及到账记录', (t) => {
  const { p, q, op } = setup(t)
  const { id } = p('join').order
  op('toggle', { open: false })
  assert.equal(p().enabled, false)
  assert.throws(() => q('join'), /暂停/)
  p('finish', { id })
  op('advance', { minutes: 1440 * 8 })
  assert.equal(p().order.status, 'expired')
  assert.throws(() => p('redeem', { id }), /过期/)
  assert.equal(op().summary.qualified, 1)
  assert.equal(op().summary.issued, 1)
  assert.equal(op().summary.redeemed, 0)
})

test('T08 同店同身份次日起才可抵扣，丢回执时重查原单，复核只冲正一次', (t) => {
  const { p, q, op, restart } = setup(t)
  const { id } = p('join').order
  p('finish', { id })
  assert.throws(() => p('redeem', { id }), /次日/)
  p('advance', { id, minutes: 1440 })
  assert.throws(() => q('redeem', { id }), /未找到/)
  assert.throws(() => p('redeem', { id, store: '别店' }), /本店/)
  assert.equal(p('redeem', { id, delay: true }).order.redeemPending, true)
  restart()
  const o = p('redeem', { id }).order
  assert.equal(o.status, 'redeemed')
  assert.equal(o.redemption, p('redeem', { id }).order.redemption)
  assert.equal(op().summary.redeemed, 1)
  assert.ok(op('void', { id }).orders[0].review)
  const rev = op('resolve', { id, reverse: true }).orders[0].reversal
  assert.equal(op('resolve', { id, reverse: true }).orders[0].reversal, rev)
  assert.equal(p('finish', { id }).order.status, 'void')
  assert.equal(op().summary.net, 0)
})

test('T12 权限、不同版本按单核对、资格及重置隔离', (t) => {
  const { p, q, op } = setup(t)
  assert.throws(() => p('toggle', { open: false }), /演练入口/)
  assert.throws(() => op('finish'), /演练入口/)
  assert.equal(p().orders, undefined)
  const id = p('join').order.id
  op('config', { ...op().config, basis: 'coupon' })
  const oid = q('join').order.id
  p('finish', { id })
  q('finish', { id: oid })
  assert.equal(op().summary.net, 1)
  p('advance', { id, minutes: 1440 })
  q('redeem', { id: oid })
  assert.equal(op().summary.net, 2)
  assert.throws(() => op('pass', { enabled: false }), /演练入口/)
  assert.equal(Object.hasOwn(p(), 'passEnabled'), false)
  assert.equal(q('identify', { identity: 'new' }).eligible, false)
  assert.throws(() => q('join'), /回归资格/)
  assert.equal(op('reset').summary.joined, 0)
  assert.equal(p().order, null)
})
