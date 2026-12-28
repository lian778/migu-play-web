import { test } from 'node:test'
import assert from 'node:assert/strict'
import { seatToken } from './src/endSeat15.js'
import { warmupBest203, saveWarmup203, migrateWarmup203 } from './src/warmupScore203.js'
import { previousMatches19, records19 } from './src/records19.js'
import { statScope202, followStat202 } from './src/statQuery202.js'
import { packet202, voiceScript202 } from './src/voiceScript202.js'

class Storage {
  getItem(k) {
    return this[k] ?? null
  }
  setItem(k, value) {
    this[k] = String(value)
  }
  removeItem(k) {
    delete this[k]
  }
}

function browser(t) {
  const globals = {
    localStorage: new Storage(),
    sessionStorage: new Storage(),
    location: { hash: '#home', pathname: '/' },
    history: { replaceState() {} },
  }
  for (const [name, value] of Object.entries(globals)) {
    const before = Object.getOwnPropertyDescriptor(globalThis, name)
    Object.defineProperty(globalThis, name, { configurable: true, value })
    t.after(() => {
      if (before) Object.defineProperty(globalThis, name, before)
      else delete globalThis[name]
    })
  }
}

test('热身成绩只存在当前标签，刷新保留，新上机清空，上一位不能迟到写入', (t) => {
  browser(t)
  const first = seatToken({})
  assert.equal(saveWarmup203(first, 301), true)
  saveWarmup203(first, 323)
  assert.equal(warmupBest203(seatToken({})), 301)
  assert.deepEqual(Object.keys(localStorage), [])
  assert.ok(Object.keys(sessionStorage).every((key) => !key.includes(first)))
  const second = seatToken({ newPlayer: true })
  assert.equal(warmupBest203(second), null)
  assert.equal(saveWarmup203(first, 208), false)
  assert.equal(saveWarmup203(second, 250), true)
  assert.equal(warmupBest203(first), null)
  assert.equal(warmupBest203(second), 250)
})

test('只迁移当前玩家的旧成绩，取更佳值，写入失败不丢失原值', (t) => {
  browser(t)
  const id = seatToken({})
  const own = 'migu.warmup.v1.' + id
  const other = 'migu.warmup.v1.other'
  localStorage.setItem(own, 304)
  localStorage.setItem(other, 222)
  sessionStorage.setItem = () => {
    throw Error('quota exceeded')
  }
  migrateWarmup203(id)
  assert.equal(localStorage.getItem(own), '304')
  delete sessionStorage.setItem
  migrateWarmup203(id)
  assert.equal(warmupBest203(id), 304)
  assert.equal(localStorage.getItem(own), null)
  localStorage.setItem(own, 399)
  migrateWarmup203(id)
  assert.equal(warmupBest203(id), 304)
  assert.equal(localStorage.getItem(other), '222')
})

test('未指定范围沿用近五场，追问近十场可扩大范围，当前局和锐评保持原选择', () => {
  const queryRows = records19('lol')
  const rows = queryRows.slice(0, 5)
  const ctx = { rows, queryRows, active: rows[2] }
  const kind = followStat202('那最近十场呢？', 'statWins')
  const answer = (scope) => voiceScript202(packet202('lol', ctx, kind, scope))
  assert.match(answer('all').text, /这5场.*80%/)
  assert.match(answer(statScope202('那最近十场呢？')).text, /这10场.*70%/)
  assert.match(answer(3).text, /这3场.*67%/)
  assert.match(answer('current').text, /只看这1场.*是0%/)
  assert.equal(packet202('lol', ctx, 'roast', 10).rows.length, 4)
})

test('明确数量不足时只看同一玩家同一英雄，字幕和声音都说明不足', () => {
  const queryRows = records19('lol', [], 1).filter((r) => r.role === '九尾妖狐')
  const ctx = { rows: queryRows.slice(0, 2), queryRows, other: true }
  const packet = packet202('lol', ctx, 'statWins', 10)
  const answer = voiceScript202(packet)
  assert.match(answer.text, /没凑够10场.*这4场这位玩家.*50%/)
  assert.match(answer.speech, /没凑够十场.*这四场这位玩家.*百分之五十/)
  assert.doesNotMatch(JSON.stringify(packet), /九尾妖狐|demo-lol/)
  for (const requested of [0, 3, 4, 11, '10', true])
    assert.equal(voiceScript202({ ...packet, requested }), null)
  const limited = packet202(
    'lol',
    { rows: ctx.rows, queryRows: ctx.rows, other: true, live: true },
    'statWins',
    10,
  )
  assert.equal(limited.rows.length, 2)
  assert.match(voiceScript202(limited).text, /没凑够10场.*这2场/)
})

test('重看赛后报告只含本局及严格更早的记录，十场查询不扩大点评的五场基线', () => {
  const game = (endedAt, kills) => ({
    uid: 'p-' + endedAt + '-' + kills,
    game: 'lol',
    demo: true,
    endedAt,
    match19: { ...records19('lol')[0], key: 'g-' + endedAt + '-' + kills, kills },
  })
  const r = game(10, 12)
  const plays = [game(11, 101), r, game(10, 100), ...Array.from({ length: 10 }, (_, i) => game(9 - i, i + 1))]
  const queryRows = previousMatches19(r, plays, 9)
  const rows = previousMatches19(r, plays)
  assert.equal(rows.length, 5)
  const ctx = { rows, queryRows, active: r.match19, post: true }
  assert.deepEqual(
    packet202('lol', ctx, 'statKills', 10).rows.map((r) => r.kills),
    [12, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  )
  assert.equal(packet202('lol', ctx, 'statKills').rows.length, 6)
  assert.equal(packet202('lol', ctx, 'roast').rows.length, 5)
})
