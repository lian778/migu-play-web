import assert from 'node:assert/strict'
import test from 'node:test'
import {
  rankProfile13,
  rankSeats13,
  rankRows13,
  mockPlayers13,
  mine13,
  mineRow13,
  formatTime13,
} from './src/rankData13.js'
test('6 款门店演示的机位榜独立于实测和其它游戏', () => {
  const keys = new Set()
  for (const id of ['delta', 'lol', 'val', 'cs2', 'dota', 'steam2358720']) {
    const profile = rankProfile13(id)
    assert.equal(profile.groups.length, 2)
    for (const group of profile.groups) {
      assert(!keys.has(group.key))
      keys.add(group.key)
      assert.equal(rankSeats13(group, profile.metric).length, 5)
      assert(group.rows.every((s) => s.demo && s.count >= 3 && s.fps >= s.low1 && s.low1 > 0))
    }
    assert(mockPlayers13(id).every((p) => p.demo && p.week <= p.month))
  }
  assert.equal(rankProfile13('gta6'), null)
})
test('拒绝跨版本、跨场景、样本不足和真实机位混排，平分同名次', () => {
  const [a, b] = rankProfile13('delta').groups
  const [first] = a.rows
  const data = {
    ...a,
    rows: [
      first,
      { ...first, seat: '99' },
      { ...first, count: 1 },
      { ...first, demo: false },
      { ...first, low1: 0 },
      ...b.rows,
      a.rows.at(-1),
    ],
  }
  assert.deepEqual(
    rankSeats13(data, 'low1').map((x) => x.rank),
    [1, 1, 3],
  )
  assert.deepEqual(
    rankSeats13(data, 'fps').map((x) => x.seat),
    [first.seat, '99', a.rows.at(-1).seat],
  )
  assert.deepEqual(rankSeats13(data, 'hz'), [])
  assert.equal(rankRows13(a.rows, 'low1')[1].seat, '19')
  assert.equal(rankRows13(a.rows, 'fps')[1].seat, '26')
})
test('个人时长按退游记录去重，只纳入本游戏模拟上机经过时间，截断跨周时段', () => {
  const day = 86400000,
    now = Date.now()
  const sample = { game: 'delta', demo: true, source: 'demo', endedAt: now, seconds: 80, uid: 'a' }
  const data = [
    sample,
    sample,
    ...[
      { game: 'val' },
      { source: 'import' },
      { demo: false },
      { seconds: -1 },
      { endedAt: now + 1 },
      { endedAt: now - 31 * day },
      { endedAt: now - 15 * day },
      { endedAt: now - 7 * day + 10000 },
    ].map((patch, i) => ({ ...sample, uid: i + 1, ...patch })),
  ]
  assert.deepEqual(mine13('delta', data, now), { week: 90, month: 240 })
  assert.equal(formatTime13(12), '12 秒')
  assert.equal(formatTime13(3660), '1 小时 1 分')
})
test('时长榜默认不上榜，匿名后不暴露原昵称头像', () => {
  const me = { name: 'private', avatar: 3, account: 'never' }
  const totals = { week: 60, month: 120 }
  assert.equal(mineRow13('off', totals, me), null)
  assert.equal(mineRow13('nickname', { week: 0, month: 0 }, me), null)
  const anon = mineRow13('anonymous', totals, me)
  assert.equal(anon.avatar, null)
  assert.equal(anon.name, '匿名玩家')
  assert.equal(anon.account, undefined)
  assert.equal(mineRow13('nickname', totals, me).name, 'private')
})
