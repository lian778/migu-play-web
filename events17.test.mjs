import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import { createEvents17 } from './events17.mjs'
const check = (c, status, message) => {
  if (!c) throw Object.assign(new Error(message), { status })
}
function setup(t) {
  const dataDir = mkdtempSync(join(tmpdir(), 'activity17-'))
  t.after(() => rmSync(dataDir, { recursive: true, force: true }))
  let now = Date.parse('2026-12-12T09:00:00+08:00')
  const reload = () => createEvents17({ dataDir, clock: () => now, check })
  const act = reload()
  const ops = (a) => act(null, a, true)
  const get = (game, who = 'a') => act(who).events.find((item) => item.game === game)
  const match = (e, v = {}) => ({
    type: 'demoMatch',
    match: randomUUID(),
    id: e.id,
    version: e.version,
    kills: 20,
    deaths: 4,
    penta: false,
    ...v,
  })
  return { act, ops, get, match, reload, advance: () => (now += 86400000) }
}
test('本店活动按计费账号入账，榜单更新不重发，重启后保留', (t) => {
  const { act, get, match, reload } = setup(t)
  const val = get('val')
  const win = match(val)
  assert.equal(act('a', match(val, { kills: 19 })).balance, 0)
  assert.equal(act('a', win).balance, 500)
  assert.equal(act('a', win).result.duplicate, true)
  assert.throws(() => act('a', { ...win, kills: 99 }), /其他战绩/)
  assert.equal(act('a', match(val, { kills: 27 })).balance, 500)
  assert.equal(act('b', match(val, { kills: 28 })).balance, 500)
  assert.equal(get('val').rows[1].score, 27)
  assert.equal(get('val').rows[1].me, true)
  assert.equal(reload()('a').awards.length, 1)
  assert.equal(get('val', 'c').rows.filter((r) => r.me).length, 0)
  assert.equal(act('c').balance, 0)
})
test('五杀要求明确五杀回执，K/D 支持零死亡，活动互不影响', (t) => {
  const { act, get, match } = setup(t)
  const lol = get('lol'),
    delta = get('delta')
  assert.equal(act('a', match(lol, { kills: 5 })).balance, 0)
  assert.equal(get('lol').rows.length, 0)
  assert.throws(() => act('a', match(lol, { kills: 4, penta: true })), /核对/)
  assert.equal(act('a', match(lol, { kills: 5, penta: true })).balance, 1000)
  assert.equal(act('a', match(delta, { kills: 7, deaths: 4 })).balance, 1000)
  assert.equal(act('a', match(delta, { kills: 2, deaths: 0 })).balance, 1800)
  assert.equal(get('delta').best, 2)
})
test('仅店员可配置，规则冲突拒绝，名额与暂停有效，关闭榜单后不公开战绩', (t) => {
  const { act, ops, get, match } = setup(t)
  const val = get('val')
  const body = { type: 'configure', ...val, target: 12, limit: 1, board: false }
  assert.throws(() => act('a', body), /入口/)
  assert.throws(() => ops({ ...body, id: null }), /已有活动/)
  assert.throws(() => ops({ ...body, cents: -1 }), /网费/)
  assert.throws(() => ops({ ...body, rule: 'invent' }), /不支持/)
  assert.throws(() => ops({ ...body, target: 0 }), /达标值/)
  assert.throws(() => ops(match(val)), /入口/)
  ops(body)
  assert.throws(() => act('a', match(val)), /变更/)
  let v = get('val')
  assert.equal(act('a', match(v, { kills: 12 })).balance, 500)
  assert.equal(act('b', match(v)).result.full, true)
  assert.equal(get('val').rows.length, 0)
  assert.throws(() => ops({ ...body, version: v.version }), /已有战绩/)
  ops({ type: 'toggle', id: v.id, version: v.version, active: false })
  assert.equal(get('val'), undefined)
  assert.equal(act('a').balance, 500)
  const paused = ops().events.find((e) => e.id === v.id)
  assert.throws(() => act('a', match(paused)), /活动已暂停/)
  ops({ type: 'toggle', id: v.id, version: paused.version, active: true })
  assert.equal(get('val').earned, true)
})
test('可选未包月游戏发布活动，截止即下线，已发网费留在计费档案', (t) => {
  const { act, ops, get, match, advance } = setup(t)
  const rule = {
    type: 'configure',
    game: 'cs2',
    rule: 'kd',
    target: 1.5,
    limit: 15,
    cents: 300,
    board: true,
    end: Date.parse('2026-12-13T00:00:00+08:00'),
  }
  assert.throws(() => ops({ ...rule, game: 'bogus' }), /游戏/)
  ops(rule)
  const cs = get('cs2')
  assert.throws(() => act(null, match(cs)), /绑定/)
  assert.equal(act('a', match(cs, { kills: 6, deaths: 4 })).balance, 300)
  advance()
  assert.equal(get('cs2'), undefined)
  assert.equal(act('a').balance, 300)
  assert.throws(() => act('a', match(cs)), /已结束/)
})

test('HTTP 演练按计费会员保存，换机保留记录，其他会员和下机凭证不能读取', async (t) => {
  const { createMiguServer } = await import('./server.mjs')
  const dataDir = mkdtempSync(join(tmpdir(), 'activity17-'))
  const server = createMiguServer({ dataDir })
  await new Promise((r) => server.listen(0, '127.0.0.1', r))
  t.after(() => {
    server.closeAllConnections()
    server.close()
    rmSync(dataDir, { recursive: true, force: true })
  })
  const base = 'http://127.0.0.1:' + server.address().port + '/api/'
  async function request(token, path, body, status = 200) {
    const r = await fetch(base + path, {
      method: body ? 'POST' : 'GET',
      headers: { 'Content-Type': 'application/json', 'X-Player': token },
      body: body ? JSON.stringify(body) : undefined,
    })
    assert.equal(r.status, status)
    return r.json()
  }
  const token = randomUUID()
  const p = await request(token, 'billing17')
  const { events } = await request(token, 'events17')
  const e = events.find((row) => row.game === 'lol')
  const body = {
    type: 'demoMatch',
    id: e.id,
    version: e.version,
    match: randomUUID(),
    kills: 5,
    deaths: 2,
    penta: true,
  }
  await request(token, 'events17?view=ops', null, 403)
  const before = await request(token, 'events17', body)
  assert.equal(before.balance, 1000)
  assert(!JSON.stringify(before).includes(token))
  const { next } = await request(token, 'billing17', { type: 'move', version: p.version })
  await request(token, 'events17', null, 401)
  const after = await request(next, 'events17')
  assert.equal(after.balance, 1000)
  assert.equal((await request(next, 'events17', { ...body, match: randomUUID() })).balance, 1000)
  const other = await request(randomUUID(), 'events17')
  assert.equal(other.balance, 0)
  assert.equal(other.awards.length, 0)
})
