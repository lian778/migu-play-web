import { test } from 'node:test'
import assert from 'node:assert/strict'
import { setImmediate } from 'node:timers/promises'
import { catalog } from './src/data.js'
import { sources17 } from './steam17Sources.mjs'
import { createSteam17, steamSummary, steamURL } from './steam17.mjs'
test('Steam 每个历史样本对应本菜单的 App ID，有独立的统计来源与时间', () => {
  const ids = Object.keys(sources17).map(Number)
  assert.deepEqual(
    ids,
    catalog
      .map((g) => g.steam)
      .filter(Boolean)
      .sort((a, b) => a - b),
  )
  for (const key of ids) {
    const { reviews: r, players: p } = sources17[key]
    assert.equal(r.via, 'steamdb')
    assert.equal(p.via, 'charts')
    assert(Number.isSafeInteger(p.count) && p.count >= 0)
    assert(Number.isSafeInteger(r.pct) && r.pct >= 0 && r.pct <= 100)
    for (const row of [p, r]) assert(Number.isSafeInteger(row.at) && row.at > 0)
  }
})
test('Steam 仅向 Valve 发送 App ID 与公开查询条件', () => {
  const url = new URL(steamURL(730, 'reviews'))
  assert.equal(url.origin, 'https://api.steampowered.com')
  assert.equal(url.pathname, '/IUserReviewsService/GetAppReviews/v1/')
  assert.deepEqual(JSON.parse(url.searchParams.get('input_json')), {
    appid: 730,
    languages: ['all'],
    display_language: 'schinese',
    num_per_page: 1,
  })
  assert.match(steamURL(730, 'players'), /GetNumberOfCurrentPlayers\/v1\/\?appid=730$/)
  assert.throws(() => steamURL('730?x=9', 'players'))
})
test('Steam 无效、缺失、失败字段不可当作 0 或好评，0 人在线保留', () => {
  for (const row of [
    { result: 3, player_count: 4 },
    { result: 1, player_count: -1 },
    { result: 1, player_count: null },
  ])
    assert.throws(() => steamSummary('players', { response: row }))
  for (const q of [{ total_positive: 3, total_negative: 2, total_reviews: 3 }, { total_reviews: 0 }, {}])
    assert.throws(() => steamSummary('reviews', { response: { query_summary: q } }))
  assert.deepEqual(steamSummary('players', { response: { result: 1, player_count: 0 } }), { count: 0 })
})
test('Steam 并发合并、分开回退；在线更新失败沿用原时刻，恢复后取新数据', async () => {
  let time = 1_800_000_000_000,
    failures = false
  const urls = []
  const game = { steam: 730 }
  const read = createSteam17({
    now: () => time,
    fetcher: async (url) => {
      urls.push(url)
      if (failures) throw Error('模拟不可达')
      if (url.includes('GetAppReviews'))
        return Response.json({
          response: { query_summary: { total_reviews: 31, total_positive: 30, total_negative: 1 } },
        })
      return Response.json({ response: { player_count: 123, result: 1 } })
    },
  })
  const [warm, dup] = await Promise.all([read(game), read(game)])
  assert.deepEqual(warm, dup)
  assert.equal(warm.refreshing, true)
  assert.equal(warm.players.via, 'charts')
  await setImmediate()
  const first = await read(game)
  assert.equal(urls.length, 2)
  assert.equal(first.players.count, 123)
  assert.equal(first.reviews.pct, 96)
  assert.equal(first.players.cached, false)
  time += 91000
  failures = true
  await read(game)
  await setImmediate()
  const second = await read(game)
  assert.equal(second.players.cached, true)
  assert.equal(second.players.at, first.players.at)
  assert.equal(second.reviews.cached, false)
  assert.equal(urls.length, 3)
  time += 31000
  failures = false
  await read(game)
  await setImmediate()
  assert.equal((await read(game)).players.at, time)
  assert.equal(urls.length, 4)
})
test('Steam 未关联不发请求；上游限流不重复拉取，未收录游戏不虚构数据', async () => {
  let hits = 0
  const read = createSteam17({
    sources: {},
    fetcher: async () => {
      hits++
      return { status: 429, ok: false }
    },
  })
  assert.equal((await read({ steam: null })).unavailable, true)
  assert.equal(hits, 0)
  await read({ steam: 730 })
  await setImmediate()
  const next = await read({ steam: 570 })
  assert.equal(hits, 2)
  assert.equal(next.players, null)
  assert.equal(next.reviews, null)
})
