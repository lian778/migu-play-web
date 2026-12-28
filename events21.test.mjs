import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createEvents17 } from './events17.mjs'

function fixture(t, game = 'val') {
  const dataDir = mkdtempSync(join(tmpdir(), 'migu21-results-'))
  t.after(() => rmSync(dataDir, { recursive: true, force: true }))
  let now = Date.parse('2026-12-28T12:00:00+08:00')
  const check = (ok, status, message) => {
    if (!ok) throw Object.assign(new Error(message), { status })
  }
  const load = () => createEvents17({ dataDir, check, clock: () => now })
  let run = load()
  const store = (action) => run(null, action, true)
  const get = (who = 'me') => run(who).events.find((e) => e.game === game)
  const submit = (account, match, kills, fields = {}) => {
    const { id, version } = get(account)
    return run(account, { id, version, type: 'demoMatch', match, kills, deaths: 2, penta: false, ...fields })
  }
  return {
    get,
    store,
    submit,
    now: () => now,
    tick: () => now++,
    reload: () => {
      run = load()
    },
    file: join(dataDir, 'events17.json'),
  }
}

test('提交时的活动榜名次与当前榜分开，刷新和重放仍返回本局的原始成绩和入账', (t) => {
  const { get, submit, tick, now, reload } = fixture(t)
  submit('me', 'attempt01', 19)
  const first = {
    id: 'attempt01',
    score: 19,
    credit: 0,
    at: now(),
    rankBefore: null,
    rankAfter: 1,
    bestBefore: null,
    bestAfter: 19,
  }
  assert.deepEqual(get().myAttempts21, [first])
  tick()
  submit('other', 'attempt02', 22)
  assert.deepEqual(get().ahead21, { rank: 1, score: 22, label: '玩家 02' })
  tick()
  assert.equal(submit('me', 'attempt03', 23).balance, 500)
  const win = {
    id: 'attempt03',
    score: 23,
    credit: 500,
    at: now(),
    rankBefore: 2,
    rankAfter: 1,
    bestBefore: 19,
    bestAfter: 23,
  }
  tick()
  submit('third', 'attempt04', 24)
  tick()
  assert.equal(submit('me', 'attempt05', 20).balance, 500)
  const last = {
    id: 'attempt05',
    score: 20,
    credit: 0,
    at: now(),
    rankBefore: 2,
    rankAfter: 2,
    bestBefore: 23,
    bestAfter: 23,
  }
  const replay = submit('me', 'attempt03', 23)
  assert.equal(replay.result.duplicate, true)
  assert.equal(replay.result.credit, 0)
  assert.equal(replay.balance, 500)
  assert.throws(() => submit('me', 'attempt03', 25), /其他战绩/)
  reload()
  assert.deepEqual(get().myAttempts21, [first, win, last])
  assert.equal(get().rows.find((r) => r.me).rank, 2)
  assert.equal(get().ahead21.score, 24)
})

test('同分保留原排序，第七名也能找到第六名，互不泄露同店玩家回执', (t) => {
  const { get, submit, store, tick } = fixture(t)
  for (let i = 1; i <= 7; i++) submit('member' + i, 'private0' + i, 20)
  const seventh = get('member7')
  assert.deepEqual(
    seventh.rows.map((r) => r.rank),
    [1, 2, 3, 4, 5, 7],
  )
  assert.deepEqual(seventh.ahead21, { rank: 6, score: 20, label: '玩家 06' })
  assert.equal(seventh.myAttempts21[0].rankAfter, 7)
  assert.equal(get('member1').ahead21, null)
  assert.equal(get('outside').ahead21, null)
  assert.deepEqual(get('outside').myAttempts21, [])
  assert.ok(!JSON.stringify(seventh).includes('private06'))
  assert.ok(!JSON.stringify(seventh).includes('member6'))
  assert.ok(!JSON.stringify(store()).includes('private'))
  assert.ok(!JSON.stringify(get(null)).includes('private'))
  tick()
  submit('member7', 'private08', 21)
  tick()
  submit('member1', 'private09', 21)
  assert.equal(get('member1').myAttempts21.at(-1).rankAfter, 2)
  assert.equal(get('member7').rows[0].me, true)
})

test('英雄联盟只有五杀上榜，重复五杀保留首次名次，奖池用尽仍可上榜', (t) => {
  const { get, submit, tick, store } = fixture(t, 'lol')
  store({ type: 'configure', ...get(), limit: 1 })
  submit('me', 'attempt01', 12)
  assert.equal(get().best, 0)
  assert.equal(get().myAttempts21[0].rankAfter, null)
  assert.equal(get().ahead21, null)
  assert.equal(get().count, 0)
  tick()
  submit('winner', 'attempt02', 5, { penta: true })
  tick()
  assert.equal(submit('me', 'attempt03', 5, { penta: true }).balance, 0)
  assert.deepEqual(get().ahead21, { rank: 1, score: 1, label: '玩家 02' })
  assert.equal(get().myAttempts21[1].rankBefore, null)
  assert.equal(get().myAttempts21[1].bestBefore, 0)
  assert.equal(get().myAttempts21[1].rankAfter, 2)
  tick()
  assert.equal(submit('winner', 'attempt04', 8, { penta: true }).balance, 1000)
  assert.equal(get('winner').myAttempts21[1].credit, 0)
  assert.equal(get('winner').myAttempts21[1].rankAfter, 1)
})

test('关榜时保留个人成绩和本局金额，名次与邻位始终为空', (t) => {
  const { get, submit, store } = fixture(t)
  store({ type: 'configure', ...get(), board: false })
  submit('winner', 'attempt01', 25)
  submit('me', 'attempt02', 15)
  submit('me', 'attempt03', 21)
  assert.equal(get().best, 21)
  assert.deepEqual(get().rows, [])
  assert.equal(get().ahead21, null)
  for (const row of get().myAttempts21) {
    assert.equal(row.rankBefore, null)
    assert.equal(row.rankAfter, null)
  }
  assert.equal(get().myAttempts21.at(-1).credit, 500)
})

test('首局未达标也锁定规则，旧对局不能被同一会员再次用于新一期活动', (t) => {
  const { get, submit, store } = fixture(t)
  const v = get()
  submit('me', 'attempt01', 18)
  assert.throws(() => store({ type: 'configure', ...v, target: 18 }), /已有战绩/)
  store({ type: 'toggle', id: v.id, version: v.version, active: false })
  store({ ...v, id: null, type: 'configure', target: 18 })
  assert.deepEqual(get().myAttempts21, [])
  assert.throws(() => submit('me', 'attempt01', 18), /其他活动/)
  assert.equal(submit('friend', 'attempt01', 18).balance, 500)
  assert.equal(submit('me', 'attempt02', 18).balance, 500)
})

test('无历史名次字段的旧活动可以重建，K/D 计分和并列名次保持一致', (t) => {
  const { file, get, submit, reload, tick } = fixture(t, 'delta')
  submit('me', 'attempt01', 5, { deaths: 3 })
  tick()
  submit('leader', 'attempt02', 6, { deaths: 3 })
  tick()
  submit('me', 'attempt03', 6, { deaths: 3 })
  const expected = get()
  const events = JSON.parse(readFileSync(file, 'utf8'))
  for (const e of events)
    for (const r of e.attempts)
      for (const key of ['rankBefore', 'rankAfter', 'bestBefore', 'bestAfter']) delete r[key]
  writeFileSync(file, JSON.stringify(events))
  reload()
  assert.deepEqual(get(), expected)
  assert.deepEqual(
    get().myAttempts21.map((r) => [r.score, r.rankBefore, r.rankAfter]),
    [
      [1.66, null, 1],
      [2, 2, 2],
    ],
  )
  assert.equal(submit('me', 'attempt04', 3, { deaths: 0 }).balance, 800)
  assert.equal(get().myAttempts21.at(-1).rankAfter, 1)
})
