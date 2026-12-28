import test from 'node:test'
import assert from 'node:assert/strict'
import { challenge18, resultChoices21, round18 } from './src/round18.js'
import { finished19 } from './src/records19.js'
import { score18 } from './src/eventScore18.js'

const val = { rule: 'kills', target: 20, cents: 500, remaining: 2 }
const lol = { rule: 'penta', target: 1, cents: 1000, remaining: 2 }

test('无畏契约单局可选差 1 杀、达标或冲榜，切换和还原均不跨局累计', () => {
  const picks = resultChoices21('val', val)
  assert.deepEqual(
    picks.map((x) => x.kills),
    [17, 19, 20, 23],
  )
  const games = [...picks, picks[1], picks[0]].map(({ step }, index) => {
    const match = round18('val', step, val)
    const record = finished19('val', match, 'r' + index, 0)
    assert.equal(score18(val, match), record.kills)
    return challenge18(val, match)
  })
  assert.equal(games[1].hint, '还差 1 次击杀')
  assert.deepEqual(
    games.map((x) => x.met),
    [false, false, true, true, false, false],
  )
  assert.deepEqual(
    games.map((x) => x.value),
    [17, 19, 20, 23, 19, 17],
  )
  assert.equal(games[3].ratio, 1)
})

test('英雄联盟的击杀数与五杀明确分开，局内、赛后和记账口径一致', () => {
  const picks = resultChoices21('lol', lol)
  assert.deepEqual(
    picks.map((x) => x.kills),
    [7, 11, 12],
  )
  for (const { step, penta } of picks) {
    const match = round18('lol', step, lol)
    assert.equal(challenge18(lol, match).met, penta)
    assert.equal(score18(lol, match), Number(penta))
    assert.equal(finished19('lol', match, 'r', 0).penta, penta)
  }
  assert.equal(challenge18(lol, round18('lol', 'near', lol)).status, '尚未五杀')
  assert.equal(challenge18(lol, round18('lol', 3, lol)).status, '五杀达成')
  const privateEvent = { ...lol, earned: true, board: false }
  assert.doesNotMatch(challenge18(privateEvent, round18('lol', 3, lol)).hint, /名次/)
})

test('仅默认玩法提供切换，无活动或不同规则沿用门店配置', () => {
  for (const [game, event] of [
    ['val', null],
    ['lol', null],
    ['val', lol],
    ['lol', val],
    ['val', { ...val, target: 25 }],
    ['val', { rule: 'kd', target: 2.75 }],
    ['cs2', val],
  ]) {
    assert.deepEqual(resultChoices21(game, event), [])
    if (event) {
      assert.equal(challenge18(event, round18(game, 0, event)).met, false)
      assert.equal(challenge18(event, round18(game, 3, event)).met, true)
    }
  }
})
