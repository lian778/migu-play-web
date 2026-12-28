import test from 'node:test'
import assert from 'node:assert/strict'
import {
  challenges203,
  leadChallenge203,
  wallet203,
  formatMatches203,
  recommendations203,
} from './src/discovery203.js'

test('挑战首位优先保留未完成的进度，零次击杀也算参加，发完或已领不再提示', () => {
  const event = { game: 'val', target: 20, best: null, remaining: 2 }
  const never = { ...event, game: 'delta' }
  const started = { ...event, best: 0 }
  const pool = [never, { ...event, remaining: 0, best: 10 }, { ...event, best: 20, earned: true }, started]
  assert.equal(leadChallenge203(pool, ['delta']), started)
  assert.deepEqual(challenges203(pool, '', true), [started])
  assert.deepEqual(challenges203(pool, 'delta', true), [])
  assert.deepEqual(challenges203(pool, 'delta', false), [never])
  assert.equal(leadChallenge203([event, never], ['delta']), never)
  assert.equal(leadChallenge203([]), undefined)
})

test('我的礼包统计可用数量，保留已兑换历史，核验中的回归礼不可兑换', () => {
  const items = [
    { id: 'a' },
    { id: 'b' },
    { id: 'c' },
    { id: 'd', shop: 'revive', status: 'issued' },
    { id: 'e', shop: 'event', status: 'joined' },
    { id: 'f' },
  ]
  const fields = { a: 'used', b: 'joined', c: 'ready' }
  const ids = (rows) => rows.map((x) => x.id)
  const view = (order) => wallet203(items, fields, { order, now: 12 })
  const w = view({ usableAt: 12 })
  assert.deepEqual(ids(w.wallet), ['a', 'b', 'c', 'd', 'e'])
  assert.deepEqual(ids(w.ready), ['c', 'd'])
  assert.deepEqual(ids(w.pending), ['b', 'e'])
  for (const order of [{ usableAt: 13 }, { usableAt: 9, review: true }, { usableAt: 9, redeemPending: true }])
    assert.deepEqual(ids(view(order).ready), ['c'])
})

test('发现页双人合作与首页兼容，包含支持超过两人的本地合作', () => {
  assert.ok(formatMatches203({ cap: 4, steam: 728880 }, '双人合作'))
  assert.ok(formatMatches203({ cap: 4, local: true }, '双人合作'))
  assert.ok(formatMatches203({ cap: 2 }, '双人合作'))
  assert.ok(!formatMatches203({ cap: 1 }, '双人合作'))
  assert.ok(!formatMatches203({ cap: 5 }, '支持手柄'))
  assert.ok(formatMatches203({ cap: 1 }, '单人体验'))
  assert.ok(formatMatches203({ cap: 5 }, '多人同玩'))
})

test('探索首屏跨游戏选内容，遵从有效门店设置，内容不会重复或丢失', () => {
  const pool = ['服务礼包', '网吧特权', '游戏推荐', '游戏活动', '游戏推荐', '服务礼包', '网吧特权'].map(
    (category, i) => ({
      id: i,
      category,
      game: ['a', 'a', 'b', 'c', 'd', 'e', 'f'][i],
      shop: i === 6 ? 'pass' : null,
    }),
  )
  const ranked = recommendations203(pool, [], 'z')
  assert.equal(new Set(ranked.slice(0, 6).map((x) => x.game)).size, 6)
  assert.equal(recommendations203(pool, ['e'])[0].game, 'e')
  assert.equal(recommendations203(pool, [], 'z', '游戏特权')[0], pool[6])
  assert.equal(new Set(ranked).size, pool.length)
  assert.deepEqual(recommendations203([], [], '', '包月加速'), [])
})
