// Fixture-only input. These tests use a private temporary store, random loopback port and no remote feeds.
import test from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { activeOffers } from './src/reference12.js'
import { parseSteam, parseValve } from './publicFeeds12.mjs'
import { createMiguServer } from './server.mjs'

test('活动日期使用北京时间，起止日包含全天，跨年不受主机时区影响', () => {
  const items = [
    { id: 'always' },
    { id: 'season', start: '2026-12-31', end: '2027-01-01' },
    { id: 'until', end: '2026-12-30' },
    { id: 'from', start: '2027-01-02' },
  ]
  const visible = (utc) => activeOffers(items, Date.parse(utc)).map((x) => x.id)
  assert.deepEqual(visible('2026-12-30T15:59:59.999Z'), ['always', 'until'])
  assert.deepEqual(visible('2026-12-30T16:00:00.000Z'), ['always', 'season'])
  assert.deepEqual(visible('2027-01-01T15:59:59.999Z'), ['always', 'season'])
  assert.deepEqual(visible('2027-01-01T16:00:00.000Z'), ['always', 'from'])
})

test('指定活动时刻时，开场即生效，截止瞬间下线，无效时间不展示', () => {
  const timed = {
    start: '2026-12-18',
    end: '2026-12-20',
    startAt: '2026-12-18T11:00:00+08:00',
    endAt: '2026-12-20T18:30:00+08:00',
  }
  const items = [timed, { startAt: 'invalid' }, { endAt: 'invalid' }]
  const at = (utc) => activeOffers(items, Date.parse(utc))
  assert.deepEqual(at('2026-12-18T02:59:59.999Z'), [])
  assert.deepEqual(at('2026-12-18T03:00:00Z'), [timed])
  assert.deepEqual(at('2026-12-20T10:29:59.999Z'), [timed])
  assert.deepEqual(at('2026-12-20T10:30:00Z'), [])
})

const title = '<![CDATA[ 限时  &amp;  &#x6D3B;&#21160; ]]>'
const posted = 'Mon, 05 Jan 2026 08:00:00 GMT'
const base = 'https://store.steampowered.com/news/app/730/view/'
function item(link, text = title, date = posted) {
  return '<item><title>' + text + '</title><link>' + link + '</link><pubDate>' + date + '</pubDate></item>'
}

test('Steam 仅接受本游戏官方公告，排除其他域名、跳转参数、未来及无效内容', () => {
  const url = base + '100'
  const xml = [
    item(url.replace('https:', 'http:')),
    item(url.replace('.com/', '.com.example/')),
    item(url.replace('/730/', '/570/')),
    item(url + '?next=example'),
    item(base + '101/extra'),
    item(base + ''),
    item(base + '102', '  '),
    item(base + '103', '标题', 'bad-date'),
    item(base + '104', '尚未发布', 'Mon, 05 Jan 2026 08:00:01 GMT'),
    item(url),
    item(url, '重复'),
  ].join('')
  assert.deepEqual(parseSteam(xml, 730, Date.parse(posted)), [
    { title: '限时 & 活动', url, posted: Date.parse(posted), source: 'Steam' },
  ])
})

test('Steam 去重后最多四条并限制标题长度', () => {
  const xml = Array.from({ length: 6 }, (_, i) => item(base + i, '长'.repeat(175))).join('')
  const result = parseSteam(xml, 730, Date.parse(posted))
  assert.deepEqual(
    result.map((x) => x.url),
    [0, 1, 2, 3].map((i) => base + i),
  )
  assert.ok(result.every((x) => x.title.length <= 160))
})

test('Valve 天梯忽略空记录和非法名次，只保留十条公开排行字段', () => {
  const valid = Array.from({ length: 12 }, (_, i) => ({
    rank: i + 1,
    name: '玩家' + i,
    team_tag: 'T',
    account_id: i,
  }))
  const invalid = [
    null,
    {},
    { rank: '1', name: 'A' },
    { rank: 0, name: 'B' },
    { rank: 1.5, name: 'C' },
    { rank: 1, name: '  ' },
    { rank: 2, name: 12 },
  ]
  const result = parseValve({ time_posted: 1700000000, leaderboard: [...invalid, ...valid] })
  assert.equal(result.posted, 1700000000000)
  assert.deepEqual(
    result.rows,
    valid.slice(0, 10).map(({ rank, name }) => ({ rank, name, team: 'T' })),
  )
})

test('Valve 无效时间、未来快照或空榜单不生成名次', () => {
  const leaderboard = [{ rank: 1, name: 'A' }]
  for (const time_posted of [null, '1700000000', -1, 0, Math.floor(Date.now() / 1000) + 86400])
    assert.throws(() => parseValve({ time_posted, leaderboard }))
  assert.throws(() => parseValve({ time_posted: 1700000000, leaderboard: [] }))
  assert.throws(() => parseValve({ time_posted: 1700000000, leaderboard: {} }))
})

async function fixture(t) {
  const dataDir = await mkdtemp(join(tmpdir(), 'migu-detail12-'))
  let now = Date.now()
  const server = createMiguServer({ dataDir, clock: () => now })
  t.after(async () => {
    server.closeAllConnections()
    await new Promise((resolve) => server.close(resolve))
    await rm(dataDir, { recursive: true, force: true })
  })
  await new Promise((resolve, reject) => server.once('error', reject).listen(0, '127.0.0.1', resolve))
  const origin = 'http://127.0.0.1:' + server.address().port
  async function request(path, token, expected = 200, action) {
    const response = await fetch(origin + path, {
      method: action ? 'POST' : 'GET',
      headers: {
        Origin: origin,
        'Content-Type': 'application/json',
        ...(token ? { 'X-Player': token } : {}),
      },
      body: action ? JSON.stringify(action) : undefined,
    })
    const data = await response.json()
    assert.equal(response.status, expected, data.error || path)
    return data
  }
  const user =
    (token = randomUUID()) =>
    (action, expected) =>
      request(action ? '/api/action' : '/api/state', token, expected, action)
  return {
    request,
    user,
    advance: (ms) => {
      now += ms
    },
  }
}

const play = (game, samples) => ({ type: 'challenge12', game, samples })
const withdraw = (game) => ({ type: 'challenge12', game, withdraw: true })
const board = (state) => state.leaderboard12 || []

test('反应挑战需自愿提交三轮有效成绩，服务端过滤无效输入，按项目留个人最佳', async (t) => {
  const { user } = await fixture(t)
  const key = randomUUID(),
    player = user(key),
    spectator = user()
  const { me } = await player()
  assert.deepEqual(board(await spectator()), [])
  for (const samples of [null, [], [1, 2], [1, 2, 3, 4], [0, 1, 2], [1, 2, 60001], [1, 2, 3.1], ['1', 2, 3]])
    await player(play('delta', samples), 400)
  await player(play('missing', [150, 170, 190]), 400)
  assert.deepEqual(board(await spectator()), [])
  await player({ ...play('delta', [120, 230, 190]), average: 1 })
  await player(play('delta', [150, 150, 151]))
  const state = await spectator()
  assert.deepEqual(board(state), [{ ...me, results: { delta: { average: 150, fastest: 120, spread: 1 } } }])
  assert.ok(!JSON.stringify(state).includes(key))
})

test('挑战榜支持按游戏撤回，清除下机只清除本人，过期会话自动退榜', async (t) => {
  const { user, advance } = await fixture(t)
  const a = user(),
    b = user(),
    spectator = user()
  const { me: first } = await a(play('delta', [130, 160, 180]))
  await a(play('val', [190, 180, 190]))
  const { me: second } = await b(play('delta', [230, 260, 250]))
  await b({ ...withdraw('val'), id: first.id })
  assert.ok(board(await spectator()).find((p) => p.id === first.id).results.val)
  await a(withdraw('delta'))
  const now = board(await spectator())
  assert.equal(now.length, 2)
  assert.deepEqual(Object.keys(now.find((p) => p.id === first.id).results), ['val'])
  await a(withdraw('val'))
  assert.deepEqual(
    board(await spectator()).map((p) => p.id),
    [second.id],
  )
  await a(play('delta', [250, 260, 270]))
  const reset = await a({ type: 'reset' })
  assert.notEqual(reset.me.id, first.id)
  assert.deepEqual(
    board(await spectator()).map((p) => p.id),
    [second.id],
  )
  advance(30 * 60 * 1000)
  assert.deepEqual(board(await spectator()), [])
})

test('机位配置要求有效会话和游戏标识。新机位只能返回硬件与空实测，不能混入参考跑分', async (t) => {
  const { request } = await fixture(t)
  const key = randomUUID(),
    route = '/api/seat-config?game=delta'
  await request(route, null, 401)
  await request('/api/seat-config?game=no_such_game', key, 404)
  await request(route, key, 405, { type: 'write' })
  const { machine, records } = await request(route, key)
  assert.deepEqual(Object.keys(machine).sort(), ['cpu', 'gpu', 'memoryGB', 'platform'])
  assert.ok(machine.platform)
  assert.deepEqual(records, [])
  assert.deepEqual(await request('/api/public-game?game=dota&region=unsupported', key), { unavailable: true })
})
