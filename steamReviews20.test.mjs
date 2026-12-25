import test from 'node:test'
import assert from 'node:assert/strict'
import { catalog } from './src/data.js'
import { reviews20 } from './src/steamReviews20.js'
import { requestUrl20, reviewCandidates20 } from './tools/reviews20.mjs'

test('V20 快照逐一匹配 Steam 应用，官网版无同名替代', () => {
  const otherStores = new Map([['naraka', 1203220], ['delta', 2507950]])
  const ids = new Set()
  const apps = new Set()
  for (const game of catalog) {
    const expected = game.steam || otherStores.get(game.id)
    const review = reviews20(game.id)
    if (!expected) {
      assert.equal(review, null, game.id)
      continue
    }
    assert.equal(review?.appId, expected, game.id)
    assert.equal(apps.has(expected), false)
    apps.add(expected)
    assert.equal(review.url, `https://store.steampowered.com/app/${expected}/?l=schinese#app_reviews_hash`)
    assert.ok(review.summary.length <= 48)
    assert.match(review.summary, /^[^。！？]+[。！？]([^。！？]+[。！？])?$/)
    assert.ok(review.items.length >= 2 && review.items.length <= 3)
    let previous = Infinity
    for (const item of review.items) {
      assert.equal(ids.has(item.id), false)
      ids.add(item.id)
      assert.match(item.id, /^\d+$/)
      assert.deepEqual(Object.keys(item).sort(), ['date', 'id', 'language', 'note', 'url', 'votes'])
      assert.equal(item.language, 'schinese')
      assert.ok(item.note.length && item.note.length <= 60)
      assert.ok(item.date <= review.asOf)
      assert.equal(new Date(item.date).toISOString().slice(0, 10), item.date)
      assert.ok(Number.isSafeInteger(item.votes) && item.votes > 0 && item.votes <= previous)
      previous = item.votes
      const url = new URL(item.url)
      assert.equal(url.origin, 'https://steamcommunity.com')
      assert.match(url.pathname, /^\/profiles\/\d{17}\/recommended\/\d+\/$/)
      assert.ok(url.pathname.endsWith('/recommended/' + expected + '/'))
    }
  }
  assert.ok(apps.size >= 100)
  assert.ok(ids.size >= 219)
})

test('V20 查询未收录游戏时不返回模板，外部排序不改变原快照', () => {
  for (const id of [null, 'unknown', 'lol', 'val', 'gta6', '__proto__', 'constructor']) assert.equal(reviews20(id), null)
  const result = reviews20('steam2358720')
  result.items[0].note = ''
  assert.ok(reviews20('steam2358720').items[0].note)
})

test('V20 核对工具只请求库内 Steam ID，区分近一年与历年精选', () => {
  for (const bad of [0, 1, 'https://example.invalid', NaN]) assert.throws(() => requestUrl20(bad))
  const url = requestUrl20(730)
  assert.equal(url.origin, 'https://api.steampowered.com')
  const opts = JSON.parse(url.searchParams.get('input_json'))
  assert.deepEqual(opts.languages, ['schinese'])
  assert.equal(opts.day_range, 365)
  assert.equal(opts.review_type, 2)
  assert.equal(opts.filter, 0)
  assert.equal(JSON.parse(requestUrl20(620).searchParams.get('input_json')).day_range, 0)
})

test('V20 候选去重、去控制符、按有用票排序，剔除正评、错语言与异常来源', () => {
  const row = {
    voted_up: false, language: 'schinese', votes_up: 10, review: '一\u001b条\n测试',
    author: { steamid: '10000000000000000' }, recommendationid: '12',
    timestamp_created: 1704042000,
  }
  const result = reviewCandidates20(730, { reviews: [
    null, row, { ...row, recommendationid: '13', votes_up: 14 },
    { ...row, votes_up: 11 }, { ...row, language: 'english', recommendationid: '14' },
    { ...row, voted_up: true, recommendationid: '15' }, { ...row, votes_up: 0, recommendationid: '16' },
    { ...row, author: { steamid: 'invalid/path' }, recommendationid: '17' },
  ] })
  assert.deepEqual(result.map(c => c.votes), [14, 11])
  assert.equal(result[0].date, '2024-01-01')
  assert.equal(result[0].excerpt, '一 条 测试')
  assert.throws(() => reviewCandidates20(730, {}))
})
