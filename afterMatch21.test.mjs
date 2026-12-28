import { test } from 'node:test'
import assert from 'node:assert/strict'
import { result21, retry21, previous21, rankHint21 } from './src/afterMatch21.js'
import { line202 } from './src/voiceScript202.js'
const start = { id: 'evt', version: 2, kills: 19, deaths: 10, penta: false }
const event = {
  id: 'evt',
  version: 2,
  game: 'val',
  rule: 'kills',
  target: 20,
  board: true,
  cents: 500,
  remaining: 3,
  best: null,
  rows: [],
}
function game(kills, penta = false) {
  const match = { ...start, kills, penta }
  return {
    demo: true,
    game: 'val',
    uid: 'my-round',
    endedAt: 80,
    inPlay: { challenge: match },
    match19: { ...match, assists: 7, score: 268, key: 'my-round' },
  }
}
const read = (r, patch = {}, awards = []) =>
  result21(r, { signedIn: true, events: [{ ...event, ...patch }], awards })
test('待提交与未达标记录分离，提交后才播报名次', () => {
  const r = game(19)
  assert.equal(read(r).action, '提交上榜')
  assert.equal(read(r, { board: false }).action, '记录本局')
  const s = read(r, {
    best: 19,
    rows: [{ me: true, score: 19, rank: 2 }],
    myAttempts21: [{ id: r.uid, score: 19 }],
    ahead21: { rank: 1, score: 20 },
  })
  assert.equal(s.action, null)
  assert.equal(s.packet.activity.rank, 2)
  assert.match(rankHint21(s), /冲第 1 名 · 单局需 21 杀/)
})
test('网费只提示给获奖的这一局，已领取仍可刷新个人最佳', () => {
  const r = game(23)
  assert.equal(read(r).action, '确认并领网费')
  const eventState = { earned: true, best: 20 }
  const other = { id: 'other', event: 'evt', game: 'val', cents: 500, rule: 'kills', target: 20 }
  const notPaid = read(r, eventState, [other])
  assert.equal(notPaid.action, '更新成绩')
  assert.doesNotMatch(notPaid.note, /已到账/)
  const paid = read(r, eventState, [{ ...other, id: r.uid }])
  assert.match(paid.note, /本局 ¥5 模拟网费已到账/)
  assert.equal(paid.action, null)
  assert.equal(read(r, { remaining: 0, board: false }).action, null)
})
test('关联上一局仅在指定同款游戏、同版活动中保留目标', () => {
  const prev = game(19)
  const r = { ...game(23), from21: prev.uid, uid: 'new', endedAt: 110 }
  assert.equal(previous21(r, [prev]).kills, 19)
  assert.equal(previous21({ ...r, endedAt: 60 }, [prev]), null)
  assert.equal(previous21({ ...r, game: 'lol' }, [prev]), null)
  assert.equal(retry21('val', prev.uid, [prev], { ...event, version: 3 }), null)
  assert.equal(retry21('lol', prev.uid, [prev], event), null)
  assert.match(retry21('val', prev.uid, [prev], event).goal, /本局冲 20 杀/)
  assert.match(retry21('val', prev.uid, [game(23)], event).goal, /上局报告/)
})
test('门店变更规则、暂停、断网、战绩错配时不可结算', () => {
  const r = game(23)
  for (const e of [{ version: 1 }, { active: false }, { game: 'lol' }, { expired: true }])
    assert.ok(!read(r, e).action)
  assert.ok(!result21(r, { signedIn: true, events: [event], awards: [], offline: true }).action)
  assert.ok(!read({ ...r, match19: { ...r.match19, kills: 5 } }).action)
})
test('无畏契约自定义五杀、隐藏排名时可点评，不口播虚假名次', () => {
  const e = { rule: 'penta', target: 1, board: false }
  const r = game(12, true)
  assert.match(line202(read(r, e).packet).text, /五杀/)
  assert.doesNotMatch(line202(read(game(11), e).packet).text, /参团率|排名|已到账/)
  assert.doesNotMatch(retry21('val', r.uid, [game(11)], { ...event, ...e }).goal, /排名/)
})
