import assert from 'node:assert/strict'
import { test } from 'node:test'
import { previewRank18, rank18, standings18 } from './src/rank18.js'

function sample(member, day, order = 1, score = 175) {
  return { member, day, score, match: day + '-' + order, order, ranked: true, verified: true }
}
test('本店竞技榜只展示已配置的两款游戏，名次、追赶和目标分一致', () => {
  for (const id of ['delta', 'constructor', null]) assert.equal(rank18(id), null)
  for (const id of ['val', 'lol']) {
    const b = rank18(id)
    assert.equal(b.rows.length, b.total)
    assert.equal(b.rows.filter((r) => r.me).length, 1)
    assert.equal(b.rows.find((r) => r.me).rank, b.rank)
    assert.equal(b.target.rank, b.rank - 1)
    assert.equal(b.follower.rank, b.rank + 1)
    assert.equal(b.change, 2)
    assert.equal(+(b.target.score - b.score + 0.1).toFixed(1), b.gap)
    assert.equal(+(b.score - b.follower.score).toFixed(1), b.lead)
    const scoreBefore = b.score
    assert(previewRank18(id, b.nextScore).score > b.target.score)
    const step = id === 'val' ? 1 : 0.1
    assert(previewRank18(id, b.nextScore - step).score <= b.target.score)
    assert.equal(rank18(id).score, scoreBefore)
  }
  assert.equal(previewRank18('lol', 101), null)
  assert.equal(previewRank18('val', NaN), null)
})
test('每个计费会员一个名次，每天按完局顺序只计算前三场，重复回执不挤占名额', () => {
  const member = 'a'
  const raw = [
    sample(member, -2),
    sample(member, -1),
    sample(member, 0),
    sample(member, 0, 2),
    sample(member, 0, 3),
    sample(member, 0, 4, 450),
    sample(member, 0, 5, 450),
  ]
  raw.push(sample(member, 0), sample(member, 0, 3))
  const table = standings18('val', raw.reverse())
  assert.equal(table.length, 1)
  assert.equal(table[0].score, 175)
  assert.equal(table[0].games, 5)
  assert.equal(table[0].daily, 3)
})
test('七日窗口过滤无效、未核验、非排位和窗口外战绩，至少五场有效成绩才上榜', () => {
  const valid = [-6, -5, -3, -2, -1].map((day) => sample(1, day))
  const invalid = [
    { ...sample(1, 0), verified: false },
    { ...sample(1, 0, 2), ranked: false },
    sample(1, -7),
    sample(1, 1),
  ]
  assert.equal(standings18('val', [...valid, ...invalid])[0].games, 5)
  assert.equal(standings18('val', [...valid, ...invalid])[0].daily, 0)
  assert.deepEqual(standings18('val', [...valid.slice(0, 4), ...invalid]), [])
  assert.deepEqual(standings18('val', valid, 1), [])
  assert.deepEqual(standings18('lol', valid), [])
})
test('相同对局的不同会员独立计入，平分并列、下一位跳号', () => {
  const matches = [70, 70, 66].flatMap((score, i) =>
    [-4, -3, -2, -1, 0].map((day) => sample(i, day, 1, score)),
  )
  assert.deepEqual(
    standings18('lol', matches).map((row) => row.rank),
    [1, 1, 3],
  )
})
