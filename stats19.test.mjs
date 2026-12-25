import test from 'node:test'
import assert from 'node:assert/strict'
import { readDota19, validDota19, publicRows19 } from './dota19.mjs'
import { tools19 } from './src/statsTools19.js'
import { supported19, records19, summary19, comparison19, finished19, hasStats19 } from './src/records19.js'
test('15 款游戏工具与指标对应，示例玩家各自可查，单机游戏不混入', () => {
  assert.equal(supported19.length, 15)
  assert.deepEqual(Object.keys(tools19).sort(), [...supported19].sort())
  for (const id of supported19) {
    for (const [name, note, url] of tools19[id]) assert.ok(name && note && new URL(url).protocol === 'https:')
    for (let i = 0; i < 3; i++) {
      const rows = records19(id, [], i)
      assert.equal(new Set(rows.map((r) => r.key)).size, 10)
      assert.equal(summary19(id, rows).length, 4)
      for (const r of rows)
        assert.ok(
          r.role &&
            r.mode &&
            r.result &&
            [r.score, r.extra, r.kills, r.deaths, r.assists].every(Number.isFinite),
        )
    }
  }
  assert.equal(hasStats19('constructor'), false)
  assert.deepEqual(records19('steam2358720'), [])
  assert.equal(finished19('steam2358720', null, 'x', 0), null)
})
test('综合 KDA、撤离率、净收益按实际选中场次计算，比较排除本场', () => {
  const lol = records19('lol').slice(0, 5)
  assert.equal(summary19('lol', lol)[1][1], '5.67')
  assert.equal(summary19('lol', lol)[0][1], 80)
  assert.deepEqual(comparison19(lol[0], lol), { avg: 74.8, delta: 1.3, count: 4 })
  const delta = records19('delta').slice(0, 5)
  assert.equal(summary19('delta', delta)[0][1], 60)
  assert.equal(summary19('delta', delta)[2][1], '35.6')
  assert.equal(
    summary19(
      'delta',
      delta.filter((r) => r.role === '零号大坝'),
    )[0][1],
    100,
  )
  assert.equal(comparison19(delta[0], [delta[0]]), null)
  assert.equal(summary19('val', []), null)
})
test('退游同一局进入我的战绩，游戏、其他玩家、非模拟导入互相隔离', () => {
  const match19 = finished19('val', { kills: 20, deaths: 10, penta: false }, 'one', 0)
  const plays = [{ match19, game: 'val', demo: true }]
  assert.equal(records19('val', plays)[0].key, 'one')
  assert.equal(match19.score, 278)
  assert.deepEqual(records19('lol', plays), records19('lol'))
  assert.deepEqual(records19('val', plays, 1), records19('val', [], 1))
  assert.deepEqual(records19('val', [{ match19, game: 'val' }]), records19('val'))
  assert.equal(records19('val', [{ demo: true, game: 'val' }]).length, 10)
})
const r = {
  match_id: 1200,
  hero_id: 11,
  start_time: 1700000000,
  player_slot: 129,
  radiant_win: false,
  kills: 11,
  deaths: 3,
  assists: 9,
  gold_per_min: 500,
  xp_per_min: 590,
  other: 'not-for-client',
}
test('公开对局只提取所需值，过滤无效与重复场次，按阵营判定胜负', () => {
  const rows = publicRows19([
    null,
    r,
    r,
    { ...r, match_id: 1201, player_slot: 3 },
    { ...r, match_id: 1202, gold_per_min: null },
  ])
  assert.equal(rows.length, 2)
  assert.equal(rows[0].won, true)
  assert.equal(rows[1].won, false)
  assert.equal(rows[0].score, 500)
  assert.equal('other' in rows[0], false)
})
test('公开查询只接受数字好友 ID，不转发本机身份', async () => {
  let calls = 0
  const run = async (url, options) => {
    calls++
    assert.equal(url, 'https://api.opendota.com/api/players/123/recentMatches')
    assert.deepEqual(options.headers, { accept: 'application/json' })
    return { ok: true, json: async () => [r] }
  }
  for (const id of ['', null, 123, '12/3', ' 123', '-1', '0', '4294967295', '76561198000000000']) {
    assert.equal(validDota19(id), false)
    assert.ok((await readDota19(id, run)).error)
  }
  assert.equal(calls, 0)
  assert.equal((await readDota19('123', run)).rows.length, 1)
  assert.equal(calls, 1)
})
test('公开查询空结果、限流、断网不使用样例顶替', async () => {
  for (const [stub, message] of [
    [async () => ({ ok: true, json: async () => [] }), /暂无公开/],
    [async () => ({ status: 429 }), /频繁/],
    [
      async () => {
        throw Error('offline')
      },
      /无法连接/,
    ],
  ]) {
    const reply = await readDota19('123', stub)
    assert.match(reply.error, message)
    assert.ok(!reply.rows)
  }
})
